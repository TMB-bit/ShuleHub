import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const encoder = new TextEncoder();
const toHex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (value: string) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
async function hmacHex(value: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value))));
}
async function hashPin(pin: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", encoder.encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 310000, hash: "SHA-256" }, key, 256);
  return { salt: toBase64(salt), hash: toBase64(new Uint8Array(bits)) };
}
async function verifyPin(pin: string, saltValue: string, expected: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: fromBase64(saltValue), iterations: 310000, hash: "SHA-256" }, key, 256));
  const stored = fromBase64(expected);
  if (bits.length !== stored.length) return false;
  let diff = 0;
  for (let i = 0; i < bits.length; i++) diff |= bits[i] ^ stored[i];
  return diff === 0;
}
const validPassword = (value: unknown): value is string => typeof value === "string" && /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,12}$/.test(value);
const validLegacyPin = (value: unknown): value is string => typeof value === "string" && /^\d{8,12}$/.test(value);

Deno.serve(async (req) => {
  let stage = "request";
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
  stage = "configuration";
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json({ error: "Authentication service is not configured." }, 500);
  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const pepper = serviceKey;
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }
  const action = body.action;
  const authorizeOwner = async (schoolId: string) => {
    const bearer = req.headers.get("Authorization");
    if (!bearer) throw new Error("Owner sign-in is required.");
    const userClient = createClient(url, anonKey, { global: { headers: { Authorization: bearer } }, auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error } = await userClient.auth.getUser();
    if (error || !data.user) throw new Error("Owner session is invalid or expired.");
    const { data: school, error: schoolError } = await admin.from("schools").select("id,owner_user_id").eq("id", schoolId).maybeSingle();
    if (schoolError || !school || school.owner_user_id !== data.user.id) throw new Error("Only the school owner can manage Secretary PIN accounts.");
    const { data: membership, error: membershipError } = await admin.from("memberships").select("id").eq("school_id", schoolId).eq("user_id", data.user.id).eq("role", "school_owner").eq("status", "active").maybeSingle();
    if (membershipError || !membership) throw new Error("Active school-owner permission is required.");
    return data.user;
  };
  stage = "request-authentication";
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const clientKey = await hmacHex(ip, pepper);

  if (action === "login") {
    const password = body.password ?? body.pin;
    if (!validPassword(password) && !validLegacyPin(password)) return json({ error: "Password si sahihi. Tumia herufi na namba 8 hadi 12." }, 400);
    const { data: limit } = await admin.from("secretary_pin_login_attempts").select("*").eq("client_key", clientKey).maybeSingle();
    if (limit?.locked_until && new Date(limit.locked_until).getTime() > Date.now()) return json({ error: "Umejaribu mara nyingi. Subiri dakika 15 kisha ujaribu tena." }, 429);
    const lookup = await hmacHex(password as string, pepper);
    const { data: credential } = await admin.from("secretary_pin_credentials").select("id,user_id,school_id,branch_id,display_name,pin_hash,pin_salt,failed_attempts,locked_until").eq("pin_lookup_hash", lookup).maybeSingle();
    if (!credential || (credential.locked_until && new Date(credential.locked_until).getTime() > Date.now())) {
      const recent = !!limit && Date.now() - new Date(limit.window_started_at).getTime() < 15 * 60 * 1000;
      const attempts = recent ? limit.failed_attempts + 1 : 1;
      await admin.from("secretary_pin_login_attempts").upsert({ client_key: clientKey, failed_attempts: attempts, window_started_at: recent ? limit.window_started_at : new Date().toISOString(), locked_until: attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null, updated_at: new Date().toISOString() });
      return json({ error: "Password si sahihi au akaunti haipo." }, 401);
    }
    const matches = await verifyPin(password as string, credential.pin_salt, credential.pin_hash);
    if (!matches) {
      const attempts = credential.failed_attempts + 1;
      await admin.from("secretary_pin_credentials").update({ failed_attempts: attempts, locked_until: attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null }).eq("id", credential.id);
      const recent = !!limit && Date.now() - new Date(limit.window_started_at).getTime() < 15 * 60 * 1000;
      const ipAttempts = recent ? limit.failed_attempts + 1 : 1;
      await admin.from("secretary_pin_login_attempts").upsert({ client_key: clientKey, failed_attempts: ipAttempts, window_started_at: recent ? limit.window_started_at : new Date().toISOString(), locked_until: ipAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null, updated_at: new Date().toISOString() });
      return json({ error: "Password si sahihi au akaunti haipo." }, 401);
    }
    const { data: authUser, error: authUserError } = await admin.auth.admin.getUserById(credential.user_id);
    if (authUserError || !authUser.user?.email) return json({ error: "Akaunti haipatikani. Wasiliana na mmiliki wa shule." }, 401);
    const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email: authUser.user.email });
    const tokenHash = link?.properties?.hashed_token;
    if (linkError || !tokenHash) return json({ error: "Imeshindikana kuanzisha session. Jaribu tena." }, 500);
    const publicClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: verified, error: verifyError } = await publicClient.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
    if (verifyError || !verified.session) return json({ error: "Imeshindikana kuthibitisha password. Jaribu tena." }, 401);
    await admin.from("secretary_pin_credentials").update({ failed_attempts: 0, locked_until: null }).eq("id", credential.id);
    await admin.from("secretary_pin_login_attempts").delete().eq("client_key", clientKey);
    return json({ session: verified.session, display_name: credential.display_name });
  }

  if (!["create", "reset", "list"].includes(String(action))) return json({ error: "Unknown action." }, 400);
  const schoolId = typeof body.school_id === "string" ? body.school_id : "";
  if (!schoolId) return json({ error: "School is required." }, 400);
  let owner;
  try { owner = await authorizeOwner(schoolId); } catch (e) { return json({ error: e instanceof Error ? e.message : "Not authorized." }, 403); }

  if (action === "list") {
    const { data: accounts, error } = await admin.from("secretary_pin_credentials").select("id,user_id,branch_id,display_name,created_at").eq("school_id", schoolId).order("created_at", { ascending: false });
    if (error) return json({ error: "Imeshindikana kusoma akaunti za Secretary." }, 500);
    const branchIds = [...new Set((accounts ?? []).map((a) => a.branch_id))];
    const { data: branches } = branchIds.length ? await admin.from("branches").select("id,name").in("id", branchIds) : { data: [] };
    const branchMap = new Map((branches ?? []).map((b) => [b.id, b.name]));
    return json({ accounts: (accounts ?? []).map((a) => ({ id: a.id, user_id: a.user_id, branch_id: a.branch_id, branch_name: branchMap.get(a.branch_id) ?? "Tawi", display_name: a.display_name, created_at: a.created_at })) });
  }

  stage = "password-validation";
  const password = body.password ?? body.pin;
  if (!validPassword(password)) return json({ error: "Password lazima iwe na herufi na namba, urefu wa herufi 8 hadi 12." }, 400);
  const { hash, salt } = await hashPin(password);
  const lookup = await hmacHex(password, pepper);

  if (action === "create") {
    const name = typeof body.display_name === "string" ? body.display_name.trim() : "";
    const branchId = typeof body.branch_id === "string" ? body.branch_id : "";
    if (name.length < 2 || name.length > 120) return json({ error: "Jina liwe na herufi 2 hadi 120." }, 400);
    const { data: branch } = await admin.from("branches").select("id").eq("id", branchId).eq("school_id", schoolId).maybeSingle();
    if (!branch) return json({ error: "Kampasi haipo kwenye shule hii." }, 400);
    const { data: duplicate } = await admin.from("secretary_pin_credentials").select("id").eq("pin_lookup_hash", lookup).maybeSingle();
    if (duplicate) return json({ error: "Password hii tayari inatumika. Chagua password nyingine ya kipekee." }, 409);
    const syntheticId = crypto.randomUUID();
    const email = `secretary-${syntheticId}@pin.shulehub.invalid`;
    const randomPassword = `${crypto.randomUUID()}!`; // Keep the internal Supabase Auth password below its 72-character limit.
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email, password: randomPassword, email_confirm: true,
      user_metadata: { full_name: name, login_method: "secretary_pin" },
      app_metadata: { role: "secretary", auth_method: "pin" },
    });
    if (createError || !created.user) return json({ error: createError?.message ?? "Imeshindikana kutengeneza akaunti." }, 500);
    const userId = created.user.id;
    const { error: membershipError } = await admin.from("memberships").insert({ school_id: schoolId, branch_id: branchId, user_id: userId, role: "secretary", status: "active", created_by: owner.id });
    if (membershipError) {
      await admin.auth.admin.deleteUser(userId);
      return json({ error: "Imeshindikana kuunganisha akaunti na shule." }, 500);
    }
    const { error: credentialError } = await admin.from("secretary_pin_credentials").insert({ user_id: userId, school_id: schoolId, branch_id: branchId, display_name: name, pin_lookup_hash: lookup, pin_hash: hash, pin_salt: salt, created_by: owner.id });
    if (credentialError) {
      await admin.from("memberships").delete().eq("user_id", userId).eq("school_id", schoolId);
      await admin.auth.admin.deleteUser(userId);
      if (credentialError.code === "23505") return json({ error: "Password hii tayari inatumika. Chagua password nyingine." }, 409);
      return json({ error: "Imeshindikana kuhifadhi password ya akaunti." }, 500);
    }
    const { data: saved } = await admin.from("secretary_pin_credentials").select("id").eq("user_id", userId).single();
    return json({ success: true, account: { id: saved?.id, display_name: name, branch_id: branchId } }, 201);
  }

  if (action === "reset") {
    const credentialId = typeof body.credential_id === "string" ? body.credential_id : "";
    const { data: credential } = await admin.from("secretary_pin_credentials").select("id").eq("id", credentialId).eq("school_id", schoolId).maybeSingle();
    if (!credential) return json({ error: "Akaunti ya Secretary haipatikani." }, 404);
    const { error } = await admin.from("secretary_pin_credentials").update({ pin_lookup_hash: lookup, pin_hash: hash, pin_salt: salt, failed_attempts: 0, locked_until: null, updated_at: new Date().toISOString() }).eq("id", credentialId);
    if (error?.code === "23505") return json({ error: "Password hii tayari inatumika. Chagua password nyingine." }, 409);
    if (error) return json({ error: "Imeshindikana kubadilisha password." }, 500);
    return json({ success: true });
  }
  return json({ error: "Unknown action." }, 400);
  } catch (error) {
    console.error("secretary-pin-auth failure", { stage, message: error instanceof Error ? error.message : String(error) });
    return json({ error: "Hitilafu imetokea wakati wa kushughulikia akaunti ya Secretary. Jaribu tena; ikiwa itaendelea, wasiliana na msimamizi wa ShuleHub.", stage }, 500);
  }
});
