import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-staff-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const digest = async (value: string) => {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  return [...bytes].map(byte => byte.toString(16).padStart(2, "0")).join("");
};
const safePath = (value: string) =>
  value.length > 0 && value.length <= 500 &&
  !value.includes("..") && !value.startsWith("/") &&
  /^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+\.[a-z0-9]+$/i.test(value);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const publishable = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !publishable || !service) return json({ error: "Storage service is not configured." }, 500);

  const token = req.headers.get("x-staff-token") ?? "";
  if (token.length < 30 || token.length > 200) return json({ error: "Staff session is required." }, 401);

  const admin = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: session, error: sessionError } = await admin.from("staff_sessions")
    .select("id,expires_at,revoked_at,staff_accounts(id,school_id,branch_id,role,status,schools(status,trial_ends_at))")
    .eq("token_hash", await digest(token))
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  const staff = session?.staff_accounts as any;
  const school = staff?.schools as any;
  if (sessionError || !session || !staff || staff.status !== "active" ||
      staff.role !== "secretary" || !school || !["active", "trial"].includes(school.status) ||
      (school.status === "trial" && school.trial_ends_at && new Date(school.trial_ends_at).getTime() <= Date.now())) {
    return json({ error: "Session imeisha, shule imesimamishwa au akaunti haina ruhusa ya kupakia faili." }, 401);
  }

  const storageBase = url + "/storage/v1/object";
  const authHeaders = {
    apikey: service,
    Authorization: "Bearer " + service,
  };

  let action = "";
  let project = "";
  let path = "";

  if (req.headers.get("content-type")?.includes("multipart/form-data")) {
    let form: FormData;
    try { form = await req.formData(); } catch { return json({ error: "Upload request is invalid." }, 400); }
    action = String(form.get("action") ?? "");
    project = String(form.get("project") ?? "");
    if (action !== "upload") return json({ error: "Unknown media action." }, 400);
    if (!["announcements", "events", "library"].includes(project)) return json({ error: "Media category is invalid." }, 400);
    const file = form.get("file");
    if (!(file instanceof File) || file.size <= 0) return json({ error: "Chagua faili halali." }, 400);
    if (file.size > 15 * 1024 * 1024) return json({ error: "Faili lazima liwe chini ya MB 15." }, 413);

    const allowed = project === "events"
      ? new Set(["image/jpeg", "image/png", "image/webp", "image/gif"])
      : new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"]);
    if (!allowed.has(file.type)) return json({ error: "Aina hii ya faili hairuhusiwi." }, 415);

    const extensionByType: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "image/gif": "gif",
      "application/pdf": "pdf",
    };
    const extension = extensionByType[file.type];
    const objectPath = `${staff.school_id}/${staff.branch_id}/${crypto.randomUUID()}.${extension}`;
    const uploadResponse = await fetch(`${storageBase}/school-media/${objectPath}`, {
      method: "POST",
      headers: {
        ...authHeaders,
        "Content-Type": file.type,
        "x-upsert": "false",
        "cache-control": "3600",
      },
      body: file,
    });
    if (!uploadResponse.ok) {
      const detail = await uploadResponse.json().catch(() => ({}));
      return json({ error: detail?.message || detail?.error || "Faili halikupakiwa kwenye Storage." }, uploadResponse.status);
    }
    const publicUrl = `${url}/storage/v1/object/public/school-media/${objectPath.split("/").map(encodeURIComponent).join("/")}`;
    await admin.from("staff_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", session.id);
    return json({ success: true, path: objectPath, url: publicUrl });
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }
  action = String(body.action ?? "");
  project = String(body.project ?? "");
  path = String(body.path ?? "");
  if (action !== "delete" || !["announcements", "events", "library"].includes(project)) {
    return json({ error: "Unknown media action." }, 400);
  }
  if (!safePath(path) || !path.startsWith(`${staff.school_id}/${staff.branch_id}/`)) {
    return json({ error: "Huna ruhusa ya kufuta faili hili." }, 403);
  }
  const deleteResponse = await fetch(`${storageBase}/school-media/${path.split("/").map(encodeURIComponent).join("/")}`, {
    method: "DELETE",
    headers: authHeaders,
  });
  if (!deleteResponse.ok) {
    const detail = await deleteResponse.json().catch(() => ({}));
    return json({ error: detail?.message || detail?.error || "Faili halikufutwa." }, deleteResponse.status);
  }
  await admin.from("staff_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", session.id);
  return json({ success: true, deleted: path });
});
