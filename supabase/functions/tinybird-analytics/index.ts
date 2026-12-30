import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type, x-staff-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
type Actor = { id: string; role: string; schoolId: string; branchId: string };

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function createAdmin() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("SUPABASE_SERVER_CONFIGURATION_MISSING");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function resolveActor(req: Request, schoolId: string, branchId: string): Promise<Actor | null> {
  const admin = createAdmin();
  const { data: branch, error: branchError } = await admin.from("branches")
    .select("id").eq("id", branchId).eq("school_id", schoolId).maybeSingle();
  if (branchError || !branch) return null;

  const staffToken = req.headers.get("x-staff-token") ?? "";
  if (staffToken) {
    if (staffToken.length < 30 || staffToken.length > 200) return null;
    const { data: session, error } = await admin.from("staff_sessions")
      .select("id,staff_id,expires_at,revoked_at,staff_accounts(id,school_id,branch_id,role,status)")
      .eq("token_hash", await sha256(staffToken))
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    const staff = Array.isArray(session?.staff_accounts) ? session?.staff_accounts[0] : session?.staff_accounts;
    if (error || !session || !staff || staff.status !== "active" ||
        staff.school_id !== schoolId || staff.branch_id !== branchId) return null;
    await admin.from("staff_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", session.id);
    return { id: staff.id, role: String(staff.role), schoolId, branchId };
  }

  const authorization = req.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return null;
  const jwt = authorization.slice(7).trim();
  const { data: authData, error: authError } = await admin.auth.getUser(jwt);
  if (authError || !authData.user) return null;

  const { data: memberships, error } = await admin.from("memberships")
    .select("school_id,branch_id,role,status")
    .eq("user_id", authData.user.id)
    .eq("school_id", schoolId)
    .eq("status", "active");
  if (error || !memberships?.length) return null;
  const membership = memberships.find((m) => m.role === "school_owner" || m.branch_id === branchId);
  if (!membership) return null;
  return { id: authData.user.id, role: String(membership.role), schoolId, branchId };
}
function safeMetadata(value: unknown): string {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "{}";
  const allowed = new Set(["status", "level", "category", "operation", "source", "duration_ms", "count"]);
  const clean: Record<string, string | number> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (!allowed.has(key)) continue;
    if (typeof item === "number" && Number.isFinite(item) && item >= 0 && item <= 1_000_000_000) {
      clean[key] = item;
    } else if (typeof item === "string" && item.length <= 32 && /^[a-z0-9_.-]*$/i.test(item)) {
      clean[key] = item;
    }
  }
  return JSON.stringify(clean);
}
function validSlug(value: unknown): value is string {
  return typeof value === "string" && /^[a-z][a-z0-9_.-]{1,63}$/.test(value);
}
const allowedEntityTypes = new Set([
  "students", "teachers", "classes", "attendance", "exams", "results",
  "timetable", "library", "communications", "dashboard", "schools",
]);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ ok: false, error: "Method not allowed" }, 405);

  try {
    const tinybirdToken = Deno.env.get("TINYBIRD_ACTIVITY_TOKEN") ?? Deno.env.get("TINYBIRD_TOKEN") ?? "";
    const tinybirdHost = Deno.env.get("TINYBIRD_URL") ?? "https://api.europe-west2.gcp.tinybird.co";
    if (!tinybirdToken) return reply({ ok: false, error: "Tinybird append token is not configured" }, 503);

    let host: URL;
    try {
      host = new URL(tinybirdHost);
      if (host.protocol !== "https:") throw new Error("HTTPS_REQUIRED");
    } catch {
      return reply({ ok: false, error: "TINYBIRD_URL must be a valid HTTPS workspace API URL" }, 500);
    }

    const raw = await req.text();
    if (raw.length > 64_000) return reply({ ok: false, error: "Request body is too large" }, 413);
    let input: Record<string, unknown>;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("INVALID_BODY");
      input = parsed as Record<string, unknown>;
    } catch {
      return reply({ ok: false, error: "Body must be a JSON object" }, 400);
    }

    const schoolId = input.school_id;
    const branchId = input.branch_id;
    if (typeof schoolId !== "string" || typeof branchId !== "string") {
      return reply({ ok: false, error: "school_id and branch_id are required" }, 400);
    }
    const actor = await resolveActor(req, schoolId, branchId);
    if (!actor) return reply({ ok: false, error: "Unauthenticated or outside this school branch" }, 401);

    const events = Array.isArray(input.events) ? input.events : [input];
    if (events.length < 1 || events.length > 50) {
      return reply({ ok: false, error: "Send between 1 and 50 events per request" }, 400);
    }

    const timestamp = new Date().toISOString().replace("T", " ").replace("Z", "");
    const rows: Record<string, string>[] = [];
    for (const rawEvent of events) {
      if (!rawEvent || typeof rawEvent !== "object" || Array.isArray(rawEvent)) {
        return reply({ ok: false, error: "Each event must be a JSON object" }, 400);
      }
      const event = rawEvent as Record<string, unknown>;
      if (!validSlug(event.event_type)) return reply({ ok: false, error: "event_type must be a lowercase event slug" }, 400);
      const entityType = event.entity_type ?? "dashboard";
      if (typeof entityType !== "string" || !allowedEntityTypes.has(entityType)) {
        return reply({ ok: false, error: "Unsupported entity_type" }, 400);
      }
      rows.push({
        timestamp,
        event_id: crypto.randomUUID(),
        school_id: schoolId,
        branch_id: branchId,
        actor_role: actor.role,
        event_type: event.event_type,
        entity_type: entityType,
        metadata: safeMetadata(event.metadata),
      });
    }

    const endpoint = new URL("/v0/events?name=shulehub_activity&format=ndjson&wait=false", host);
    const ndjson = rows.map((row) => JSON.stringify(row)).join("\n") + "\n";
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${tinybirdToken}`, "Content-Type": "application/x-ndjson" },
      body: ndjson,
      signal: AbortSignal.timeout(10_000),
    });

    if (!upstream.ok) {
      console.error("Tinybird activity ingestion rejected request; status:", upstream.status);
      return reply({ ok: false, error: "Tinybird rejected the analytics batch; check datasource deployment and append-token scope" }, 502);
    }
    return reply({ ok: true, accepted: rows.length }, 202);
  } catch (error) {
    console.error("Tinybird activity ingestion failed:", error instanceof Error ? error.name : "unknown");
    return reply({ ok: false, error: "Tinybird analytics is temporarily unavailable" }, 502);
  }
});
