import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 410) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

// Legacy Secretary PIN login created synthetic auth.users identities.
// It is intentionally disabled: all staff accounts now live in staff_accounts
// and authenticate through staff-auth without creating Supabase Auth users.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  return json({
    error: "Njia ya zamani ya Secretary imefungwa. Sasisha portal kutumia staff-auth na staff-data.",
    replacement: "staff-auth",
  }, 410);
});
