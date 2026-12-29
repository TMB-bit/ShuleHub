import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-staff-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

const encoder = new TextEncoder();

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return reply({ ok: false, error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ??
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const tinybirdToken = Deno.env.get("TINYBIRD_TOKEN") ?? "";
  const tinybirdUrl = (Deno.env.get("TINYBIRD_URL") ??
    "https://api.europe-west2.gcp.tinybird.co").replace(/\/+$/, "");

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return reply({ ok: false, error: "Supabase environment is not configured" }, 500);
  }
  if (!tinybirdToken) {
    return reply({ ok: false, error: "Tinybird token is not configured" }, 503);
  }

  // Require exactly one authentication method. Never accept a staff token as a JWT.
  const authorization = req.headers.get("Authorization") ?? "";
  const staffToken = req.headers.get("x-staff-token") ?? "";
  if (authorization && staffToken) {
    return reply({ ok: false, error: "Use one authentication method only" }, 400);
  }

  let actorId: string;
  let schoolId: string | null = null;

  if (staffToken) {
    if (staffToken.length < 30 || staffToken.length > 200) {
      return reply({ ok: false, error: "Invalid staff session" }, 401);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: session, error: sessionError } = await admin
      .from("staff_sessions")
      .select("id,staff_id,expires_at,revoked_at,staff_accounts(id,school_id,status)")
      .eq("token_hash", await sha256(staffToken))
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    const staff = session?.staff_accounts as {
      id: string;
      school_id: string;
      status: string;
    } | null;

    if (sessionError || !session || !staff || staff.status !== "active") {
      return reply({ ok: false, error: "Invalid or expired staff session" }, 401);
    }

    actorId = staff.id;
    schoolId = staff.school_id;

    // Update activity timestamp; failure does not invalidate a verified session.
    await admin.from("staff_sessions")
      .update({ last_seen_at: new Date().toISOString() })
      .eq("id", session.id);
  } else {
    if (!authorization.startsWith("Bearer ")) {
      return reply({ ok: false, error: "A valid Supabase or staff session is required" }, 401);
    }
    const jwt = authorization.slice("Bearer ".length).trim();
    if (!jwt) {
      return reply({ ok: false, error: "A valid Supabase session is required" }, 401);
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await userClient.auth.getUser(jwt);
    if (error || !data.user) {
      return reply({ ok: false, error: "Invalid or expired Supabase session" }, 401);
    }
    actorId = data.user.id;
  }

  let input: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 32_768) {
      return reply({ ok: false, error: "Event payload is too large" }, 413);
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return reply({ ok: false, error: "Request body must be a JSON object" }, 400);
    }
    input = parsed as Record<string, unknown>;
  } catch {
    return reply({ ok: false, error: "Request body must be valid JSON" }, 400);
  }

  const eventType = input.event_type;
  if (typeof eventType !== "string" || !/^[a-z][a-z0-9_.-]{1,63}$/.test(eventType)) {
    return reply({ ok: false, error: "event_type must be 2-64 lowercase characters" }, 400);
  }

  const payload = input.payload ?? {};
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return reply({ ok: false, error: "payload must be a JSON object" }, 400);
  }

  const entityType = input.entity_type ?? null;
  const entityId = input.entity_id ?? null;
  if (entityType !== null && (typeof entityType !== "string" || entityType.length > 64)) {
    return reply({ ok: false, error: "entity_type must be a string up to 64 characters" }, 400);
  }
  if (entityId !== null && (typeof entityId !== "string" || entityId.length > 128)) {
    return reply({ ok: false, error: "entity_id must be a string up to 128 characters" }, 400);
  }

  const event = {
    timestamp: new Date().toISOString().slice(0, 19).replace("T", " "),
    event_id: crypto.randomUUID(),
    event_type: eventType,
    user_id: actorId,
    school_id: schoolId,
    entity_type: entityType,
    entity_id: entityId,
    payload: JSON.stringify(payload),
  };

  try {
    const upstream = await fetch(
      `${tinybirdUrl}/v0/events?name=shulehub_events&format=json&wait=true`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tinybirdToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(event),
        signal: AbortSignal.timeout(15_000),
      },
    );

    if (!upstream.ok) {
      console.error("Tinybird ingestion rejected event; status:", upstream.status);
      return reply({ ok: false, error: "Tinybird rejected the event" }, 502);
    }

    return reply({ ok: true, event_id: event.event_id });
  } catch (error) {
    console.error("Tinybird request failed:", error instanceof Error ? error.name : "unknown");
    return reply({ ok: false, error: "Could not reach Tinybird" }, 502);
  }
});
