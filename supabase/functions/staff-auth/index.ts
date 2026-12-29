import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-staff-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const encoder = new TextEncoder();
const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromB64 = (value: string) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
async function digest(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
}
async function hmac(value: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value))));
}
async function passwordHash(password: string, saltValue?: string) {
  const salt = saltValue ? fromB64(saltValue) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 310000, hash: "SHA-256" }, key, 256);
  return { salt: b64(salt), hash: b64(new Uint8Array(bits)) };
}
async function verifyPassword(password: string, salt: string, expected: string) {
  const actual = await passwordHash(password, salt);
  const a = fromB64(actual.hash), b = fromB64(expected);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
const validPassword = (value: unknown): value is string =>
  typeof value === "string" && value.length >= 10 && value.length <= 64 &&
  /[A-Z]/.test(value) && /[a-z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value);
function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return b64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return json({ error: "Authentication service is not configured." }, 500);
  const admin = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } });
  const pepper = service;

  async function staffFromToken(token: string) {
    if (!token || token.length < 30 || token.length > 200) return null;
    const { data } = await admin.from("staff_sessions")
      .select("id,staff_id,expires_at,revoked_at,staff_accounts(id,owner_user_id,school_id,branch_id,role,teacher_id,login_number,username,display_name,status,schools(name,logo_path,status,trial_ends_at),branches(name))")
      .eq("token_hash", await digest(token)).is("revoked_at", null).gt("expires_at", new Date().toISOString()).maybeSingle();
    const staff = data?.staff_accounts as any;
    if (!data || !staff || staff.status !== "active") return null;
    const school = staff.schools as any;
    if (!school || !["active", "trial"].includes(school.status)) return null;
    if (school.status === "trial" && school.trial_ends_at && new Date(school.trial_ends_at).getTime() <= Date.now()) return null;
    await admin.from("staff_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", data.id);
    return { sessionId: data.id, ...staff };
  }
  async function ownerFor(schoolId: string) {
    const bearer = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!bearer) throw new Error("Owner sign-in is required.");
    const userClient = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${bearer}` } }, auth: { autoRefreshToken: false, persistSession: false } });
    const { data: auth, error: authError } = await userClient.auth.getUser();
    if (authError || !auth.user) throw new Error("Owner session is invalid or expired.");
    const { data: school } = await admin.from("schools").select("id,owner_user_id").eq("id", schoolId).maybeSingle();
    if (!school || school.owner_user_id !== auth.user.id) throw new Error("Only the school owner can manage staff accounts.");
    const { data: membership } = await admin.from("memberships").select("id")
      .eq("school_id", schoolId).eq("user_id", auth.user.id).eq("role", "school_owner").eq("status", "active").maybeSingle();
    if (!membership) throw new Error("Active school-owner permission is required.");
    return auth.user;
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }
  const action = String(body.action ?? "");

  if (action === "login") {
    const loginNumber = typeof body.login_number === "string" ? body.login_number.trim() : "";
    const schoolCode = typeof body.school_code === "string" ? body.school_code.trim().toLowerCase() : "";
    const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    const password = body.password;
    const numericLogin = /^[0-9]{6,18}$/.test(loginNumber);
    const legacyLogin = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(schoolCode) &&
      /^[a-z0-9][a-z0-9._-]{2,39}$/.test(username);
    if (!numericLogin && !legacyLogin) {
      return json({ error: "Weka namba ya mtumishi yenye tarakimu 6 hadi 18." }, 400);
    }
    if (typeof password !== "string" || password.length < 10 || password.length > 64) {
      return json({ error: "Password si sahihi." }, 400);
    }

    const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const clientKey = await hmac(ip, pepper);
    const { data: limit } = await admin.from("staff_login_attempts").select("*").eq("client_key", clientKey).maybeSingle();
    if (limit?.locked_until && new Date(limit.locked_until).getTime() > Date.now()) {
      return json({ error: "Umejaribu mara nyingi. Subiri dakika 15 kisha ujaribu tena." }, 429);
    }

    let staff: any = null;
    if (numericLogin) {
      const { data } = await admin.from("staff_accounts")
        .select("id,owner_user_id,school_id,branch_id,role,teacher_id,login_number,username,display_name,status,schools(name,logo_path,status,trial_ends_at),branches(name)")
        .eq("login_number", loginNumber).maybeSingle();
      staff = data;
    } else {
      const { data: school } = await admin.from("schools").select("id,status,trial_ends_at").eq("slug", schoolCode)
        .in("status", ["trial", "active"]).maybeSingle();
      if (school?.status === "trial" && school.trial_ends_at && new Date(school.trial_ends_at).getTime() <= Date.now()) {
        return json({ error: "Muda wa majaribio wa shule hii umeisha. Wasiliana na mmiliki wa shule." }, 403);
      }
      if (school) {
        const { data } = await admin.from("staff_accounts")
          .select("id,owner_user_id,school_id,branch_id,role,teacher_id,login_number,username,display_name,status,schools(name,logo_path,status,trial_ends_at),branches(name)")
          .eq("school_id", school.id).eq("username", username).maybeSingle();
        staff = data;
      }
    }
    const staffSchool = staff?.schools as any;
    if (staff && (!staffSchool || !["active", "trial"].includes(staffSchool.status))) staff = null;
    if (staff && staffSchool?.status === "trial" && staffSchool.trial_ends_at &&
      new Date(staffSchool.trial_ends_at).getTime() <= Date.now()) {
      return json({ error: "Muda wa majaribio wa shule hii umeisha. Wasiliana na mmiliki wa shule." }, 403);
    }
    const { data: credential } = staff
      ? await admin.from("staff_credentials")
          .select("staff_id,password_hash,password_salt,failed_attempts,locked_until")
          .eq("staff_id", staff.id).maybeSingle()
      : { data: null };

    const valid = !!credential && !!staff && staff.status === "active" &&
      (!credential.locked_until || new Date(credential.locked_until).getTime() <= Date.now()) &&
      await verifyPassword(password, credential.password_salt, credential.password_hash);
    if (!valid) {
      const recent = !!limit && Date.now() - new Date(limit.window_started_at).getTime() < 15 * 60 * 1000;
      const attempts = recent ? Number(limit.failed_attempts) + 1 : 1;
      await admin.from("staff_login_attempts").upsert({
        client_key: clientKey, failed_attempts: attempts,
        window_started_at: recent ? limit.window_started_at : new Date().toISOString(),
        locked_until: attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null,
        updated_at: new Date().toISOString(),
      });
      if (credential?.staff_id) {
        const count = Number(credential.failed_attempts ?? 0) + 1;
        await admin.from("staff_credentials").update({
          failed_attempts: count,
          locked_until: count >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null,
        }).eq("staff_id", credential.staff_id);
      }
      return json({ error: numericLogin
        ? "Namba ya mtumishi au password si sahihi; au akaunti haipo/imesimamishwa."
        : "School code, username au password si sahihi; au akaunti haipo/imesimamishwa." }, 401);
    }
    if (body.portal_role && body.portal_role !== staff.role) {
      return json({ error: "Akaunti hii haihusiani na portal hii." }, 403);
    }
    if (!["teacher", "secretary"].includes(staff.role)) {
      return json({ error: "Akaunti hii si akaunti ya mtumishi." }, 403);
    }

    const token = randomToken();
    const expires = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
    const { error: sessionError } = await admin.from("staff_sessions").insert({
      staff_id: staff.id, token_hash: await digest(token), expires_at: expires,
      ip_hash: await hmac(ip, pepper), user_agent: req.headers.get("user-agent")?.slice(0, 500) ?? null,
    });
    if (sessionError) return json({ error: "Imeshindikana kuanzisha session." }, 500);
    await admin.from("staff_credentials").update({ failed_attempts: 0, locked_until: null }).eq("staff_id", staff.id);
    await admin.from("staff_login_attempts").delete().eq("client_key", clientKey);
    return json({ token, expires_at: expires, staff: {
      id: staff.id, owner_user_id: staff.owner_user_id, school_id: staff.school_id, branch_id: staff.branch_id,
      role: staff.role, teacher_id: staff.teacher_id, login_number: staff.login_number,
      username: staff.username ?? String(staff.login_number), display_name: staff.display_name,
      school: staff.schools, branch: staff.branches,
    } });
  }

  if (action === "session") {
    const staff = await staffFromToken(req.headers.get("x-staff-token") ?? "");
    if (!staff) return json({ error: "Session imeisha muda au imefutwa. Ingia tena." }, 401);
    if (body.portal_role && body.portal_role !== staff.role) return json({ error: 'Akaunti hii haihusiani na portal hii.' }, 403);
    return json({ staff: {
      id: staff.id, owner_user_id: staff.owner_user_id, school_id: staff.school_id, branch_id: staff.branch_id,
      role: staff.role, teacher_id: staff.teacher_id, login_number: staff.login_number,
      username: staff.username ?? String(staff.login_number), display_name: staff.display_name,
      school: staff.schools, branch: staff.branches,
    } });
  }
  if (action === "logout") {
    const token = req.headers.get("x-staff-token") ?? "";
    if (token) await admin.from("staff_sessions").update({ revoked_at: new Date().toISOString() })
      .eq("token_hash", await digest(token)).is("revoked_at", null);
    return json({ success: true });
  }

  if (action === "change_password" || action === "update_profile") {
    const token = req.headers.get("x-staff-token") ?? "";
    const staff = await staffFromToken(token);
    if (!staff) return json({ error: "Session imeisha muda au imefutwa. Ingia tena." }, 401);
    if (body.portal_role && body.portal_role !== staff.role) {
      return json({ error: "Akaunti hii haihusiani na portal hii." }, 403);
    }

    if (action === "change_password") {
      if (!["teacher", "secretary"].includes(staff.role)) {
        return json({ error: "Akaunti hii hairuhusiwi kubadilisha password hapa." }, 403);
      }
      const currentPassword = body.current_password;
      const newPassword = body.new_password;
      if (typeof currentPassword !== "string" || currentPassword.length < 10 || currentPassword.length > 64) {
        return json({ error: "Password ya sasa si sahihi." }, 400);
      }
      if (!validPassword(newPassword)) {
        return json({ error: "Password mpya iwe na herufi kubwa, ndogo, namba na alama; urefu wa herufi 10–64." }, 400);
      }
      if (currentPassword === newPassword) {
        return json({ error: "Password mpya lazima iwe tofauti na ya sasa." }, 400);
      }
      const { data: credential, error: credentialError } = await admin.from("staff_credentials")
        .select("staff_id,password_hash,password_salt,failed_attempts,locked_until")
        .eq("staff_id", staff.id).maybeSingle();
      if (credentialError) return json({ error: "Imeshindikana kuthibitisha password ya sasa." }, 500);
      if (!credential) return json({ error: "Taarifa za usalama wa akaunti hazijapatikana." }, 404);
      if (credential.locked_until && new Date(credential.locked_until).getTime() > Date.now()) {
        return json({ error: "Akaunti imefungwa kwa muda baada ya majaribio mengi. Jaribu tena baadaye." }, 429);
      }
      const currentIsValid = await verifyPassword(currentPassword, credential.password_salt, credential.password_hash);
      if (!currentIsValid) {
        const failedAttempts = Number(credential.failed_attempts ?? 0) + 1;
        await admin.from("staff_credentials").update({
          failed_attempts: failedAttempts,
          locked_until: failedAttempts >= 5
            ? new Date(Date.now() + 15 * 60 * 1000).toISOString()
            : null,
        }).eq("staff_id", staff.id);
        return json({
          error: failedAttempts >= 5
            ? "Umejaribu mara nyingi. Akaunti imefungwa kwa dakika 15; mmiliki anaweza pia kuweka password upya."
            : "Password ya sasa si sahihi.",
        }, failedAttempts >= 5 ? 429 : 401);
      }
      const lookup = await hmac(newPassword, pepper);
      const { hash, salt } = await passwordHash(newPassword);
      const { error: updateError } = await admin.from("staff_credentials").update({
        password_lookup_hash: lookup,
        password_hash: hash,
        password_salt: salt,
        failed_attempts: 0,
        locked_until: null,
        updated_at: new Date().toISOString(),
      }).eq("staff_id", staff.id);
      if (updateError) return json({ error: "Imeshindikana kuhifadhi password mpya." }, 500);

      const { error: revokeError } = await admin.from("staff_sessions").update({
        revoked_at: new Date().toISOString(),
      }).eq("staff_id", staff.id).neq("id", staff.sessionId).is("revoked_at", null);
      if (revokeError) {
        console.error("Failed to revoke other staff sessions after password change:", revokeError.message);
        return json({
          success: true,
          sessions_revoked: false,
          message: "Password imebadilishwa, lakini baadhi ya vikao vingine havikuweza kutolewa.",
        });
      }
      return json({
        success: true,
        sessions_revoked: true,
        message: "Password imebadilishwa na vikao vingine vimetolewa.",
      });
    }

    if (action === "update_profile") {
      if (staff.role !== "teacher" || !staff.teacher_id) {
        return json({ error: "Wasifu huu unaweza kubadilishwa na mwalimu mwenye rekodi iliyounganishwa." }, 403);
      }
      const displayName = typeof body.display_name === "string" ? body.display_name.trim().replace(/\s+/g, " ") : "";
      if (displayName.length < 2 || displayName.length > 120) {
        return json({ error: "Jina kamili liwe na herufi 2 hadi 120." }, 400);
      }
      const names = displayName.split(" ").filter(Boolean);
      const { data: previousTeacher, error: readTeacherError } = await admin.from("teachers")
        .select("id,first_name,last_name")
        .eq("id", staff.teacher_id)
        .eq("school_id", staff.school_id)
        .eq("branch_id", staff.branch_id)
        .maybeSingle();
      if (readTeacherError) return json({ error: "Imeshindikana kusoma wasifu wa mwalimu." }, 500);
      if (!previousTeacher) return json({ error: "Rekodi ya mwalimu haipo kwenye shule au kampasi hii." }, 404);

      const { error: teacherError } = await admin.from("teachers")
        .update({
          first_name: names[0],
          last_name: names.slice(1).join(" ") || "",
        })
        .eq("id", staff.teacher_id)
        .eq("school_id", staff.school_id)
        .eq("branch_id", staff.branch_id);
      if (teacherError) return json({ error: "Imeshindikana kusasisha taarifa za mwalimu." }, 500);

      const { error: accountError } = await admin.from("staff_accounts")
        .update({ display_name: displayName, updated_at: new Date().toISOString() })
        .eq("id", staff.id)
        .eq("school_id", staff.school_id);
      if (accountError) {
        const { error: rollbackError } = await admin.from("teachers")
          .update({ first_name: previousTeacher.first_name, last_name: previousTeacher.last_name })
          .eq("id", staff.teacher_id)
          .eq("school_id", staff.school_id)
          .eq("branch_id", staff.branch_id);
        if (rollbackError) console.error("Failed to roll back teacher profile after staff account update failure:", rollbackError.message);
        return json({ error: "Imeshindikana kuhifadhi jina kwenye akaunti ya mtumishi. Jaribu tena." }, 500);
      }
      return json({ success: true, staff: { display_name: displayName } });
    }
  }

  if (!["create", "list", "reset", "disable", "enable"].includes(action)) return json({ error: "Unknown action." }, 400);
  const schoolId = typeof body.school_id === "string" ? body.school_id : "";
  if (!schoolId) return json({ error: "School is required." }, 400);
  let owner;
  try { owner = await ownerFor(schoolId); } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Not authorized." }, 403);
  }

  if (action === "list") {
    const { data, error } = await admin.from("staff_accounts")
      .select("id,school_id,branch_id,role,teacher_id,login_number,username,display_name,status,created_at,branches(name),teachers(first_name,last_name,employee_number)")
      .eq("school_id", schoolId).order("created_at", { ascending: false });
    if (error) return json({ error: "Imeshindikana kusoma akaunti za watumishi." }, 500);
    return json({ accounts: data ?? [] });
  }

  const staffId = typeof body.staff_id === "string" ? body.staff_id : "";
  if (action === "disable" || action === "enable") {
    const { data: account } = await admin.from("staff_accounts").select("id")
      .eq("id", staffId).eq("school_id", schoolId).maybeSingle();
    if (!account) return json({ error: "Akaunti haipatikani." }, 404);
    const status = action === "disable" ? "disabled" : "active";
    const { error } = await admin.from("staff_accounts").update({ status, updated_at: new Date().toISOString() }).eq("id", staffId);
    if (error) return json({ error: "Imeshindikana kubadilisha hali ya akaunti." }, 500);
    if (action === "disable") await admin.from("staff_sessions").update({ revoked_at: new Date().toISOString() }).eq("staff_id", staffId).is("revoked_at", null);
    return json({ success: true });
  }

  if (action === "create") {
    const name = typeof body.display_name === "string" ? body.display_name.trim() : "";
    const role = body.role === "teacher" ? "teacher" : body.role === "secretary" ? "secretary" : "";
    const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    const branchId = typeof body.branch_id === "string" ? body.branch_id : "";
    const teacherId = typeof body.teacher_id === "string" ? body.teacher_id : null;
    const password = body.password;
    if (!role) return json({ error: "Chagua role ya Secretary au Teacher." }, 400);
    if (name.length < 2 || name.length > 120) return json({ error: "Jina liwe na herufi 2 hadi 120." }, 400);
    if (username && !/^[a-z0-9][a-z0-9._-]{2,39}$/.test(username)) return json({ error: "Username ya zamani si sahihi." }, 400);
    if (!validPassword(password)) return json({ error: "Password iwe na herufi kubwa, ndogo, namba na alama; urefu wa herufi 10–64." }, 400);
    const { data: branch } = await admin.from("branches").select("id").eq("id", branchId).eq("school_id", schoolId).maybeSingle();
    if (!branch) return json({ error: "Kampasi haipo kwenye shule hii." }, 400);
    if (role === "teacher") {
      if (!teacherId) return json({ error: "Chagua rekodi ya mwalimu iliyosajiliwa kwanza." }, 400);
      const { data: teacher } = await admin.from("teachers").select("id").eq("id", teacherId).eq("school_id", schoolId).eq("branch_id", branchId).maybeSingle();
      if (!teacher) return json({ error: "Mwalimu huyo hayupo kwenye kampasi hii." }, 400);
    } else if (teacherId) return json({ error: "Teacher ID hairuhusiwi kwa Secretary." }, 400);
    if (username) {
      const { data: duplicateUsername } = await admin.from("staff_accounts").select("id")
        .eq("school_id", schoolId).eq("username", username).maybeSingle();
      if (duplicateUsername) return json({ error: "Username hii tayari inatumika ndani ya shule hii." }, 409);
    }
    const lookup = await hmac(password, pepper);
    const { hash, salt } = await passwordHash(password);
    const { data: account, error: accountError } = await admin.from("staff_accounts").insert({
      owner_user_id: owner.id, school_id: schoolId, branch_id: branchId, role, teacher_id: teacherId,
      username: username || null, display_name: name, created_by: owner.id,
    }).select("id,login_number").single();
    if (accountError || !account) return json({ error: "Imeshindikana kutengeneza akaunti ya mtumishi." }, 500);
    const { error: credentialError } = await admin.from("staff_credentials").insert({
      staff_id: account.id, password_lookup_hash: lookup, password_hash: hash, password_salt: salt,
    });
    if (credentialError) {
      await admin.from("staff_accounts").delete().eq("id", account.id);
      if (credentialError.code === "23505") return json({ error: "Password hii tayari inatumika. Chagua nyingine." }, 409);
      return json({ error: "Imeshindikana kuhifadhi password." }, 500);
    }
    return json({ success: true, account: {
      id: account.id, login_number: account.login_number, display_name: name,
      role, branch_id: branchId, teacher_id: teacherId,
    } }, 201);
  }

  if (action === "reset") {
    if (!staffId || !validPassword(body.password)) return json({ error: "Weka akaunti na password mpya yenye herufi 10–64, herufi kubwa/ndogo, namba na alama." }, 400);
    const { data: account } = await admin.from("staff_accounts").select("id")
      .eq("id", staffId).eq("school_id", schoolId).maybeSingle();
    if (!account) return json({ error: "Akaunti haipatikani." }, 404);
    const lookup = await hmac(body.password, pepper);
    const { hash, salt } = await passwordHash(body.password);
    const { error } = await admin.from("staff_credentials").update({
      password_lookup_hash: lookup, password_hash: hash, password_salt: salt,
      failed_attempts: 0, locked_until: null, updated_at: new Date().toISOString(),
    }).eq("staff_id", staffId);
    if (error) return json({ error: "Imeshindikana kubadilisha password." }, 500);
    await admin.from("staff_sessions").update({ revoked_at: new Date().toISOString() })
      .eq("staff_id", staffId).is("revoked_at", null);
    return json({ success: true });
  }
  return json({ error: "Unknown action." }, 400);
});
