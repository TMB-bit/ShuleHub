import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://shulehub.us.ci",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const mailtrapToken = Deno.env.get("MAILTRAP_API_TOKEN");
    if (!supabaseUrl || !anonKey || !serviceKey || !mailtrapToken) {
      throw new Error("Mpangilio wa huduma ya email haujakamilika.");
    }

    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return Response.json({ error: "Unauthorized" }, { status: 401, headers: cors });

    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user?.email) return Response.json({ error: "Unauthorized" }, { status: 401, headers: cors });

    const createdAt = new Date(user.created_at).getTime();
    if (!Number.isFinite(createdAt) || Date.now() - createdAt > 10 * 60 * 1000 || createdAt > Date.now() + 60_000) {
      return Response.json({ skipped: true, reason: "not_a_new_signup" }, { headers: cors });
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: existing } = await admin.from("welcome_email_deliveries").select("status").eq("user_id", user.id).maybeSingle();
    if (existing?.status === "sent") return Response.json({ sent: true, alreadySent: true }, { headers: cors });

    const { error: claimError } = await admin.from("welcome_email_deliveries").upsert({
      user_id: user.id, email: user.email, status: "pending", error_message: null, sent_at: null
    }, { onConflict: "user_id" });
    if (claimError) throw claimError;

    const name = String(user.user_metadata?.full_name || user.user_metadata?.name || user.email.split("@")[0]).trim();
    const safeName = name.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
    const response = await fetch("https://send.api.mailtrap.io/api/send", {
      method: "POST",
      headers: { "Authorization": `Bearer ${mailtrapToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: { email: "noreply@shulehub.us.ci", name: "ShuleHub" },
        to: [{ email: user.email }],
        subject: "Karibu ShuleHub — safari yako inaanza hapa",
        category: "ShuleHub Welcome",
        html: `<!doctype html><html lang="sw"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:#f3f6fb;font-family:Arial,Helvetica,sans-serif;color:#172b45"><div style="display:none;max-height:0;overflow:hidden">Akaunti yako ya ShuleHub imeundwa kikamilifu.</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f6fb;padding:36px 12px"><tr><td align="center"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#fff;border-radius:18px;overflow:hidden"><tr><td style="background:#102746;padding:28px 36px"><div style="font-size:25px;font-weight:800;letter-spacing:-1px;color:#fff">Shule<span style="color:#e4b85b">Hub</span></div><div style="color:#d9e4f2;font-size:12px;letter-spacing:2px;margin-top:8px">USIMAMIZI WA ELIMU KWA UJANJA</div></td></tr><tr><td style="padding:40px 36px 24px"><div style="display:inline-block;background:#fff7e5;color:#946b1c;border-radius:30px;padding:8px 13px;font-size:12px;font-weight:bold">KARIBU KWENYE SHULEHUB</div><h1 style="font-size:28px;line-height:1.25;margin:20px 0 12px;color:#102746">Habari ${safeName}!</h1><p style="font-size:16px;line-height:1.7;color:#52647b;margin:0 0 16px">Tunafurahi kukuona ShuleHub. Akaunti yako imetengenezwa kikamilifu kupitia Google na sasa unaweza kuendelea kuanzisha mazingira ya shule yako.</p><div style="background:#f6f8fc;border:1px solid #e6ebf2;border-radius:12px;padding:18px 20px;margin:24px 0"><div style="font-size:13px;color:#7b8ba0;margin-bottom:6px">ANWANI YA AKAUNTI</div><div style="font-size:15px;font-weight:bold;color:#203b5d;word-break:break-word">${user.email}</div></div><p style="font-size:15px;line-height:1.7;color:#52647b">Hatua inayofuata ni kukamilisha usajili wa shule yako ili uweze kusimamia kampasi, wanafunzi, walimu na shughuli za masomo sehemu moja.</p><p style="text-align:center;margin:30px 0"><a href="https://shulehub.us.ci" style="display:inline-block;background:#d6a943;color:#102746;text-decoration:none;font-weight:bold;padding:15px 28px;border-radius:9px">Endelea na ShuleHub</a></p><p style="font-size:13px;line-height:1.7;color:#7b8ba0">Ikiwa hukufungua akaunti ya ShuleHub, unaweza kupuuza ujumbe huu. Kwa usalama wako, usimpe mtu mwingine taarifa zako za kuingia.</p></td></tr><tr><td style="background:#f8fafc;border-top:1px solid #edf0f5;padding:22px 36px"><div style="font-size:13px;color:#52647b;font-weight:bold">ShuleHub</div><div style="font-size:12px;line-height:1.7;color:#8996a8;margin-top:5px">Teknolojia inayorahisisha usimamizi wa elimu.<br><a href="https://shulehub.us.ci" style="color:#9b762b;text-decoration:none">shulehub.us.ci</a></div></td></tr></table><div style="font-size:11px;color:#9aa6b5;margin-top:18px">© ${new Date().getFullYear()} ShuleHub. Haki zote zimehifadhiwa.</div></td></tr></table></body></html>`
      })
    });
    const mailBody = await response.text();
    if (!response.ok) throw new Error(`Mailtrap error (${response.status}): ${mailBody.slice(0, 500)}`);

    const { error: updateError } = await admin.from("welcome_email_deliveries").update({ status: "sent", sent_at: new Date().toISOString(), error_message: null }).eq("user_id", user.id);
    if (updateError) throw updateError;
    return Response.json({ sent: true }, { headers: cors });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Imeshindikana kutuma email.";
    return Response.json({ error: message }, { status: 500, headers: cors });
  }
});