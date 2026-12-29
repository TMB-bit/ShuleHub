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
async function digest(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const url = Deno.env.get("SUPABASE_URL");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !service) return json({ error: "Service haijasanidiwa." }, 500);
  const token = req.headers.get("x-staff-token") ?? "";
  if (token.length < 30 || token.length > 200) return json({ error: "Staff session inahitajika." }, 401);
  const db = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: session, error: sessionError } = await db.from("staff_sessions")
    .select("id,staff_id,expires_at,revoked_at,staff_accounts(id,school_id,branch_id,role,display_name,status,schools(status,trial_ends_at))")
    .eq("token_hash", await digest(token)).is("revoked_at", null)
    .gt("expires_at", new Date().toISOString()).maybeSingle();
  const staff = session?.staff_accounts as any;
  const school = staff?.schools as any;
  if (sessionError || !session || !staff || staff.status !== "active" ||
      !school || !["active", "trial"].includes(school.status) ||
      (school.status === "trial" && school.trial_ends_at && new Date(school.trial_ends_at).getTime() <= Date.now())) {
    return json({ error: "Session imeisha au shule hii imesimamishwa. Ingia tena au wasiliana na mmiliki." }, 401);
  }
  let body: any;
  try { body = await req.json(); } catch { return json({ error: "Request body si sahihi." }, 400); }
  const schoolId = staff.school_id;
  const branchId = staff.branch_id;
  const staffId = staff.id;
  const touch = async () => {
    await db.from("staff_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", session.id);
  };
  const isMember = async (conversationId: string) => {
    const { data } = await db.from("staff_conversation_members").select("id")
      .eq("conversation_id", conversationId).eq("staff_id", staffId)
      .eq("school_id", schoolId).eq("branch_id", branchId).maybeSingle();
    return !!data;
  };

  try {
    if (body.action === "list_people") {
      const { data: people, error } = await db.from("staff_accounts")
        .select("id,display_name,role,teacher_id")
        .eq("school_id", schoolId).eq("branch_id", branchId)
        .eq("status", "active").neq("id", staffId)
        .order("display_name", { ascending: true });
      if (error) throw error;
      await touch();
      return json({ ok: true, people: (people ?? []).map((person: any) => ({
        id: person.id, profile_id: person.id, full_name: person.display_name,
        role: person.role, teacher_id: person.teacher_id,
      })) });
    }

    if (body.action === "create_conversation") {
      const participants = Array.isArray(body.participant_staff_ids)
        ? body.participant_staff_ids.map(String).filter((x: string) => x.length > 0)
        : [];
      const { data, error } = await db.rpc("create_staff_conversation_atomic", {
        p_school_id: schoolId,
        p_branch_id: branchId,
        p_creator_staff_id: staffId,
        p_participant_staff_ids: participants,
        p_conversation_type: body.conversation_type === "group" ? "group" : "direct",
        p_title: body.title == null ? null : String(body.title).slice(0, 100),
      });
      if (error) throw error;
      await touch();
      return json({ ok: true, conversation_id: data });
    }

    if (body.action === "list_conversations") {
      const { data: memberships, error } = await db.from("staff_conversation_members")
        .select("conversation_id,last_read_at").eq("staff_id", staffId)
        .eq("school_id", schoolId).eq("branch_id", branchId);
      if (error) throw error;
      const ids = (memberships ?? []).map((x: any) => x.conversation_id);
      if (!ids.length) return json({ ok: true, conversations: [] });
      const { data: conversations, error: convError } = await db.from("staff_conversations")
        .select("id,conversation_type,title,created_at,updated_at,last_message_at,created_by_staff_id")
        .in("id", ids).eq("school_id", schoolId).eq("branch_id", branchId)
        .order("last_message_at", { ascending: false, nullsFirst: false });
      if (convError) throw convError;
      const { data: members, error: membersError } = await db.from("staff_conversation_members")
        .select("conversation_id,staff_id,last_read_at,staff_accounts(id,display_name,role)")
        .in("conversation_id", ids).eq("school_id", schoolId).eq("branch_id", branchId);
      if (membersError) throw membersError;
      const { data: recent, error: recentError } = await db.from("staff_messages")
        .select("id,conversation_id,sender_staff_id,body,created_at")
        .in("conversation_id", ids).eq("school_id", schoolId).eq("branch_id", branchId)
        .order("created_at", { ascending: false }).limit(Math.min(ids.length * 2, 200));
      if (recentError) throw recentError;
      const result = (conversations ?? []).map((conv: any) => ({
        ...conv,
        members: (members ?? []).filter((m: any) => m.conversation_id === conv.id),
        last_message: (recent ?? []).find((m: any) => m.conversation_id === conv.id) ?? null,
        last_read_at: (memberships ?? []).find((m: any) => m.conversation_id === conv.id)?.last_read_at ?? null,
      }));
      await touch();
      return json({ ok: true, conversations: result });
    }

    if (body.action === "list_messages") {
      const conversationId = String(body.conversation_id ?? "");
      if (!conversationId || !(await isMember(conversationId))) return json({ error: "Mazungumzo hayapo au huna ruhusa." }, 403);
      const limit = Math.max(1, Math.min(Number(body.limit) || 50, 100));
      let query = db.from("staff_messages")
        .select("id,sender_staff_id,body,created_at,edited_at,deleted_at")
        .eq("conversation_id", conversationId).eq("school_id", schoolId).eq("branch_id", branchId)
        .order("created_at", { ascending: false }).limit(limit);
      if (body.before) query = query.lt("created_at", String(body.before));
      const { data, error } = await query;
      if (error) throw error;
      await db.from("staff_conversation_members").update({ last_read_at: new Date().toISOString() })
        .eq("conversation_id", conversationId).eq("staff_id", staffId);
      await touch();
      return json({ ok: true, messages: (data ?? []).reverse() });
    }

    if (body.action === "send_message") {
      const conversationId = String(body.conversation_id ?? "");
      const message = typeof body.body === "string" ? body.body.trim() : "";
      if (!conversationId || message.length < 1 || message.length > 4000) return json({ error: "Ujumbe si sahihi." }, 400);
      if (!(await isMember(conversationId))) return json({ error: "Huna ruhusa ya kutuma ujumbe kwenye mazungumzo haya." }, 403);
      const { data: inserted, error: insertError } = await db.from("staff_messages").insert({
        school_id: schoolId, branch_id: branchId, conversation_id: conversationId,
        sender_staff_id: staffId, body: message,
      }).select("id,sender_staff_id,body,created_at").single();
      if (insertError) throw insertError;
      const { data: recipients, error: recipientsError } = await db.from("staff_conversation_members")
        .select("staff_id").eq("conversation_id", conversationId)
        .eq("school_id", schoolId).eq("branch_id", branchId).neq("staff_id", staffId);
      if (recipientsError) throw recipientsError;
      const recipientIds = (recipients ?? []).map((x: any) => x.staff_id);
      if (recipientIds.length) {
        const { data: accounts } = await db.from("staff_accounts").select("id")
          .in("id", recipientIds).eq("school_id", schoolId).eq("branch_id", branchId).eq("status", "active");
        if (accounts?.length) {
          await db.from("staff_notifications").insert(accounts.map((x: any) => ({
            school_id: schoolId, branch_id: branchId, recipient_staff_id: x.id,
            notification_type: "chat_message", title: "Ujumbe mpya",
            message: message.slice(0, 180), entity_type: "staff_conversation", entity_id: conversationId,
          })));
        }
      }
      await touch();
      return json({ ok: true, message: inserted });
    }

    if (body.action === "mark_read") {
      const conversationId = String(body.conversation_id ?? "");
      if (!conversationId || !(await isMember(conversationId))) return json({ error: "Mazungumzo hayapo au huna ruhusa." }, 403);
      const { error } = await db.from("staff_conversation_members").update({ last_read_at: new Date().toISOString() })
        .eq("conversation_id", conversationId).eq("staff_id", staffId)
        .eq("school_id", schoolId).eq("branch_id", branchId);
      if (error) throw error;
      await touch();
      return json({ ok: true });
    }

    return json({ error: "Action haijulikani." }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Kosa la mawasiliano." }, 400);
  }
});
