import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "https://shulehub.us.ci",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const mailtrapToken = Deno.env.get("MAILTRAP_API_TOKEN");
  const cfToken = Deno.env.get("CLOUDFLARE_API_TOKEN");
  const cfAccount = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
  if (!supabaseUrl || !anonKey || !serviceKey || !mailtrapToken || !cfToken || !cfAccount) {
    return json({ error: "Mipangilio ya uthibitishaji wa tovuti au email haijakamilika." }, 503);
  }

  let schoolIdForFailure = "";
  let adminForFailure: ReturnType<typeof createClient> | null = null;
  try {
    const bearer = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!bearer) return json({ error: "Unauthorized" }, 401);
    const auth = createClient(supabaseUrl, anonKey, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${bearer}` } } });
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (authError || !user) return json({ error: "Unauthorized" }, 401);

    const { school_id: schoolId } = await req.json();
    schoolIdForFailure = typeof schoolId === "string" ? schoolId : "";
    if (typeof schoolId !== "string" || !/^[0-9a-f-]{36}$/i.test(schoolId)) return json({ error: "school_id si sahihi." }, 400);
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    adminForFailure = admin;

    const { data: membership, error: memberError } = await admin.from("memberships")
      .select("role,status").eq("school_id", schoolId).eq("user_id", user.id).eq("status", "active").maybeSingle();
    if (memberError) throw memberError;
    if (!membership || membership.role !== "school_owner") return json({ error: "Ni mmiliki wa shule pekee anayeweza kuthibitisha tovuti." }, 403);

    const [{ data: school, error: schoolError }, { data: domain, error: domainError }, { data: levels, error: levelsError }] = await Promise.all([
      admin.from("schools").select("name,slug").eq("id", schoolId).single(),
      admin.from("school_domains").select("hostname,status").eq("school_id", schoolId).maybeSingle(),
      admin.from("branch_levels").select("level").eq("school_id", schoolId),
    ]);
    if (schoolError) throw schoolError;
    if (domainError) throw domainError;
    if (levelsError) throw levelsError;
    if (!domain || domain.status !== "configured") return json({ ready: false, reason: "domain_not_configured" });
    const hostname = String(domain.hostname);
    if (hostname !== `${String(school.slug).toLowerCase()}.shulehub.us.ci`) return json({ error: "Hostname verification failed." }, 409);

    const project = Deno.env.get("CLOUDFLARE_PAGES_PROJECT") || "shulehub-website";
    const cfUrl = `https://api.cloudflare.com/client/v4/accounts/${cfAccount}/pages/projects/${encodeURIComponent(project)}/domains/${encodeURIComponent(hostname)}`;
    const cfResponse = await fetch(cfUrl, { headers: { Authorization: `Bearer ${cfToken}` } });
    const cfData = await cfResponse.json().catch(() => ({}));
    if (!cfResponse.ok || cfData?.success === false) return json({ ready: false, reason: "cloudflare_domain_pending" });
    const cfStatus = String(cfData?.result?.status ?? "").toLowerCase();
    if (cfStatus !== "active") return json({ ready: false, reason: "cloudflare_domain_pending" });

    let httpsResponse: Response;
    try {
      httpsResponse = await fetch(`https://${hostname}/`, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(12000) });
    } catch {
      return json({ ready: false, reason: "https_not_ready" });
    }
    if (httpsResponse.status >= 500) return json({ ready: false, reason: "https_not_ready" });

    const { data: owner, error: ownerError } = await admin.auth.admin.getUserById(user.id);
    if (ownerError) throw ownerError;
    const recipient = owner.user?.email;
    if (!recipient || !owner.user?.email_confirmed_at) return json({ ready: false, reason: "owner_email_not_verified" });

    const { error: insertError } = await admin.from("school_site_ready_email_deliveries").upsert({
      school_id: schoolId, hostname, owner_user_id: user.id, recipient_email: recipient,
      status: "pending", updated_at: new Date().toISOString(),
    }, { onConflict: "school_id", ignoreDuplicates: true });
    if (insertError) throw insertError;

    const { data: claim, error: claimError } = await admin.from("school_site_ready_email_deliveries")
      .update({ status: "sending", attempts: 1, last_error: null, updated_at: new Date().toISOString() })
      .eq("school_id", schoolId).in("status", ["pending", "failed"]).select("id").maybeSingle();
    if (claimError) throw claimError;
    if (!claim) {
      const { data: existing } = await admin.from("school_site_ready_email_deliveries")
        .select("status").eq("school_id", schoolId).maybeSingle();
      return json({ ready: true, email: existing?.status === "sent" ? "already_sent" : "in_progress" });
    }

    const levelLabels: Record<string, string> = { primary: "Primary", secondary: "Secondary / O-Level", advanced: "Advanced / A-Level" };
    const levelText = (levels ?? []).map((x: {level:string}) => levelLabels[x.level] ?? x.level).join(", ") || "Ngazi zilizosajiliwa";
    const safeSchool = escapeHtml(String(school.name));
    const safeLevels = escapeHtml(levelText);
    const url = `https://${hostname}`;
    const html = `<!doctype html><html lang="sw"><body style="margin:0;background:#f3f6fb;font-family:Arial,sans-serif;color:#172b45;padding:28px 12px"><main style="max-width:600px;margin:auto;background:#fff;border-radius:16px;overflow:hidden"><header style="background:#102746;padding:28px 32px;color:#fff;font-size:24px;font-weight:bold">Shule<span style="color:#e4b85b">Hub</span></header><section style="padding:32px"><p style="color:#13804a;font-weight:bold">TOVUTI YAKO IKO HEWANI</p><h1 style="font-size:26px;color:#102746">Hongera!</h1><p>Tovuti ya <b>${safeSchool}</b> imekamilika na inapatikana kwa usalama kupitia HTTPS.</p><div style="background:#f6f8fc;padding:18px;border-radius:10px;margin:22px 0"><p style="margin:0 0 8px;color:#7b8ba0;font-size:12px">ANWANI YA TOVUTI</p><a href="${url}" style="font-size:17px;color:#1559a6;word-break:break-word">${url}</a><p style="margin:18px 0 5px;color:#7b8ba0;font-size:12px">NGAZI ZA ELIMU</p><b>${safeLevels}</b><p style="margin:18px 0 0;color:#13804a;font-weight:bold">✓ DNS imeunganishwa · ✓ Cloudflare Pages imethibitisha domain · ✓ HTTPS inafanya kazi</p></div><p>Unaweza kushiriki anwani hii na wazazi, wanafunzi na jamii ya shule.</p><p style="text-align:center;margin:28px 0"><a href="${url}" style="display:inline-block;background:#d6a943;color:#102746;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:8px">Fungua tovuti ya shule</a></p></section><footer style="padding:20px 32px;background:#f8fafc;color:#7b8ba0;font-size:12px">ShuleHub · Teknolojia inayorahisisha usimamizi wa elimu.</footer></main></body></html>`;
    const mail = await fetch("https://send.api.mailtrap.io/api/send", {
      method: "POST",
      headers: { Authorization: `Bearer ${mailtrapToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: { email: "noreply@shulehub.us.ci", name: "ShuleHub" },
        to: [{ email: recipient }],
        subject: `Tovuti ya ${String(school.name)} iko tayari — ShuleHub`,
        category: "ShuleHub Site Ready",
        html,
      }),
    });
    const mailBody = await mail.text();
    if (!mail.ok) throw new Error(`Mailtrap error (${mail.status}): ${mailBody.slice(0, 350)}`);
    const { error: sentError } = await admin.from("school_site_ready_email_deliveries")
      .update({ status: "sent", sent_at: new Date().toISOString(), last_error: null, updated_at: new Date().toISOString() })
      .eq("school_id", schoolId).eq("status", "sending");
    if (sentError) throw sentError;
    return json({ ready: true, email: "sent" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Email delivery failed";
    if (schoolIdForFailure && adminForFailure) {
      await adminForFailure.from("school_site_ready_email_deliveries")
        .update({ status: "failed", last_error: message.slice(0, 500), updated_at: new Date().toISOString() })
        .eq("school_id", schoolIdForFailure).eq("status", "sending");
    }
    return json({ error: "Imeshindikana kutuma email kwa sasa; mfumo utajaribu tena baadaye." }, 500);
  }
});
