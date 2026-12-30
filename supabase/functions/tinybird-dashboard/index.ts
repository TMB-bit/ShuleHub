import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type, x-staff-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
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
function adminClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("SUPABASE_SERVER_CONFIGURATION_MISSING");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function tenantAccess(req: Request, schoolId: string, branchId: string) {
  const admin = adminClient();
  const { data: branch, error: branchError } = await admin.from("branches")
    .select("id").eq("id", branchId).eq("school_id", schoolId).maybeSingle();
  if (branchError || !branch) return false;

  const staffToken = req.headers.get("x-staff-token") ?? "";
  if (staffToken) {
    if (staffToken.length < 30 || staffToken.length > 200) return false;
    const { data: session, error } = await admin.from("staff_sessions")
      .select("id,staff_id,expires_at,revoked_at,staff_accounts(id,school_id,branch_id,status)")
      .eq("token_hash", await sha256(staffToken))
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    const staff = Array.isArray(session?.staff_accounts) ? session?.staff_accounts[0] : session?.staff_accounts;
    return !error && !!session && !!staff && staff.status === "active" &&
      staff.school_id === schoolId && staff.branch_id === branchId;
  }

  const authorization = req.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return false;
  const jwt = authorization.slice(7).trim();
  const { data: authData, error: authError } = await admin.auth.getUser(jwt);
  if (authError || !authData.user) return false;

  const { data: memberships, error } = await admin.from("memberships")
    .select("school_id,branch_id,role,status")
    .eq("user_id", authData.user.id).eq("school_id", schoolId).eq("status", "active");
  return !error && !!memberships?.some((m) => m.role === "school_owner" || m.branch_id === branchId);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ ok: false, error: "Method not allowed" }, 405);

  try {
    let body: Record<string, unknown>;
    try {
      const parsed = await req.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("INVALID_BODY");
      body = parsed as Record<string, unknown>;
    } catch {
      return reply({ ok: false, error: "Body must be a JSON object" }, 400);
    }

    const schoolId = body.school_id;
    const branchId = body.branch_id;
    const days = Number(body.days ?? 30);
    if (typeof schoolId !== "string" || typeof branchId !== "string") {
      return reply({ ok: false, error: "school_id and branch_id are required" }, 400);
    }
    if (!Number.isInteger(days) || days < 1 || days > 180) {
      return reply({ ok: false, error: "days must be an integer between 1 and 180" }, 400);
    }
    if (!await tenantAccess(req, schoolId, branchId)) {
      return reply({ ok: false, error: "Unauthenticated or outside this school branch" }, 401);
    }

    const token = Deno.env.get("TINYBIRD_READ_TOKEN");
    if (!token) return reply({ ok: false, error: "A read-only TINYBIRD_READ_TOKEN has not been configured" }, 503);
    const rawHost = Deno.env.get("TINYBIRD_URL") ?? "https://api.europe-west2.gcp.tinybird.co";
    let endpoint: URL;
    try {
      const host = new URL(rawHost);
      if (host.protocol !== "https:") throw new Error("HTTPS_REQUIRED");
      endpoint = new URL("/v0/pipes/shulehub_daily_activity.json", host);
    } catch {
      return reply({ ok: false, error: "TINYBIRD_URL must be a valid HTTPS workspace API URL" }, 500);
    }
    endpoint.searchParams.set("school_id", schoolId);
    endpoint.searchParams.set("branch_id", branchId);
    endpoint.searchParams.set("days", String(days));

    const upstream = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!upstream.ok) {
      console.error("Tinybird dashboard query failed; status:", upstream.status);
      return reply({ ok: false, error: "Tinybird dashboard query failed; verify endpoint deployment and read-token scope" }, 502);
    }
    return reply({ ok: true, data: await upstream.json() });
  } catch (error) {
    console.error("Tinybird dashboard request failed:", error instanceof Error ? error.name : "unknown");
    return reply({ ok: false, error: "Tinybird analytics is temporarily unavailable" }, 502);
  }
});
