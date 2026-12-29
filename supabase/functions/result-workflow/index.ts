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
    .select("id,staff_id,expires_at,revoked_at,staff_accounts(id,owner_user_id,school_id,branch_id,role,teacher_id,status,schools(status,trial_ends_at))")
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
  const action = String(body.action ?? "");
  const schoolId = staff.school_id;
  const branchId = staff.branch_id;
  const staffId = staff.id;

  try {
    if (action === "create_request") {
      if (staff.role !== "secretary") return json({ error: "Sekretarieti pekee inaweza kuanzisha ombi." }, 403);
      if (!body.payload || typeof body.payload !== "object") return json({ error: "Taarifa za ombi hazipo." }, 400);
      const { data, error } = await db.rpc("create_school_result_request", {
        p_payload: body.payload, p_school_id: schoolId, p_branch_id: branchId, p_created_by_staff_id: staffId,
      });
      if (error) throw error;
      await db.from("staff_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", session.id);
      return json({ ok: true, request_id: data });
    }

    if (action === "submit_marks") {
      if (staff.role !== "teacher" || !staff.teacher_id) return json({ error: "Walimu pekee wanaweza kuingiza alama." }, 403);
      const requestSubjectId = String(body.request_subject_id ?? "");
      const entries = body.entries;
      if (!requestSubjectId || !Array.isArray(entries) || entries.length === 0 || entries.length > 1000) {
        return json({ error: "Orodha ya alama si sahihi." }, 400);
      }
      const { data: rs, error: rsError } = await db.from("result_request_subjects")
        .select("id,request_id,subject_id,max_marks,status")
        .eq("id", requestSubjectId).eq("school_id", schoolId).eq("branch_id", branchId).maybeSingle();
      if (rsError || !rs) return json({ error: "Somo la ombi halijapatikana." }, 404);
      if (rs.status === "submitted" || rs.status === "reviewed" || rs.status === "approved") {
        return json({ error: "Somo hili limewasilishwa tayari na limefungwa kwa mabadiliko." }, 409);
      }
      const { data: request, error: reqError } = await db.from("result_requests")
        .select("id,exam_id,status,class_id,academic_year_id,grading_scale")
        .eq("id", rs.request_id).eq("school_id", schoolId).eq("branch_id", branchId).maybeSingle();
      if (reqError || !request || request.status !== "open") {
        return json({ error: "Ombi halipo wazi kwa uingizaji wa alama." }, 409);
      }
      const { data: assigned, error: assignedError } = await db.from("result_request_students")
        .select("student_id").eq("request_subject_id", rs.id)
        .eq("school_id", schoolId).eq("branch_id", branchId).eq("teacher_id", staff.teacher_id);
      if (assignedError) throw assignedError;
      const assignedIds = new Set((assigned ?? []).map((x: any) => x.student_id));
      if (assignedIds.size === 0) return json({ error: "Hujapangiwa wanafunzi kwenye somo hili." }, 403);

      const seen = new Set<string>();
      const rows = [];
      for (const item of entries) {
        const studentId = String(item.student_id ?? "");
        const marks = Number(item.marks);
        if (!assignedIds.has(studentId) || seen.has(studentId) || !Number.isFinite(marks) ||
            marks < 0 || marks > Number(rs.max_marks ?? 100)) {
          return json({ error: "Kuna mwanafunzi asiye kwenye orodha yako au alama si sahihi." }, 400);
        }
        seen.add(studentId);
        const percentage = (marks / Number(rs.max_marks ?? 100)) * 100;
        const scale = Array.isArray(request.grading_scale) ? request.grading_scale : [];
        const matchedGrade = scale.find((g: any) =>
          Number(g.min) <= percentage && percentage <= Number(g.max)
        );
        const gradeValue = item.grade ?? (matchedGrade
          ? (matchedGrade.grade ?? matchedGrade.label ?? matchedGrade.name ?? matchedGrade.symbol ?? null)
          : null);
        rows.push({
          school_id: schoolId, branch_id: branchId, exam_id: request.exam_id,
          student_id: studentId, subject_id: rs.subject_id, marks,
          grade: gradeValue == null ? null : String(gradeValue).slice(0, 12),
          remarks: item.remarks == null ? null : String(item.remarks).slice(0, 500),
          entered_by: staff.owner_user_id, entered_by_staff_id: staffId,
          result_request_subject_id: rs.id,
        });
      }
      const { error: upsertError } = await db.from("exam_results")
        .upsert(rows, { onConflict: "exam_id,student_id,subject_id" });
      if (upsertError) throw upsertError;

      const { count: totalAssigned, error: rosterCountError } = await db.from("result_request_students")
        .select("id", { count: "exact", head: true })
        .eq("request_subject_id", rs.id).eq("school_id", schoolId).eq("branch_id", branchId);
      if (rosterCountError) throw rosterCountError;
      const { count: enteredCount, error: countError } = await db.from("exam_results")
        .select("id", { count: "exact", head: true })
        .eq("result_request_subject_id", rs.id);
      if (countError) throw countError;
      const complete = (enteredCount ?? 0) >= (totalAssigned ?? 0);
      const { error: statusError } = await db.from("result_request_subjects")
        .update({ status: complete ? "submitted" : "in_progress" })
        .eq("id", rs.id).eq("school_id", schoolId);
      if (statusError) throw statusError;

      const { data: subjects, error: subjectsError } = await db.from("result_request_subjects")
        .select("status").eq("request_id", request.id).eq("school_id", schoolId);
      if (subjectsError) throw subjectsError;
      if ((subjects ?? []).length > 0 && subjects!.every((x: any) => x.status === "submitted" || x.status === "approved")) {
        await db.from("result_requests").update({ status: "submitted", submitted_at: new Date().toISOString() })
          .eq("id", request.id).eq("school_id", schoolId);
        const { data: secretaries } = await db.from("staff_accounts").select("id")
          .eq("school_id", schoolId).eq("branch_id", branchId).eq("role", "secretary").eq("status", "active");
        if (secretaries?.length) {
          await db.from("staff_notifications").insert(secretaries.map((x: any) => ({
            school_id: schoolId, branch_id: branchId, recipient_staff_id: x.id,
            notification_type: "result_submitted", title: "Matokeo yamewasilishwa",
            message: "Walimu wamekamilisha kuingiza alama za ombi hili. Linaweza kuhakikiwa.",
            entity_type: "result_request", entity_id: request.id,
          })));
        }
      }
      await db.from("staff_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", session.id);
      return json({ ok: true, submitted: rows.length, assigned: assignedIds.size, completed: complete });
    }

    if (action === "clear_mark") {
      if (staff.role !== "teacher" || !staff.teacher_id) return json({ error: "Walimu pekee wanaweza kufuta alama zao." }, 403);
      const requestSubjectId = String(body.request_subject_id ?? "");
      const studentId = String(body.student_id ?? "");
      if (!requestSubjectId || !studentId) return json({ error: "Ombi la somo na mwanafunzi vinahitajika." }, 400);

      const { data: subject, error: subjectError } = await db.from("result_request_subjects")
        .select("id,request_id,status").eq("id", requestSubjectId)
        .eq("school_id", schoolId).eq("branch_id", branchId).maybeSingle();
      if (subjectError || !subject) return json({ error: "Somo la ombi halijapatikana." }, 404);
      if (["submitted", "reviewed", "approved"].includes(subject.status)) {
        return json({ error: "Somo hili limefungwa kwa mabadiliko baada ya kuwasilishwa." }, 409);
      }
      const { data: assignment } = await db.from("result_request_students").select("id")
        .eq("request_subject_id", requestSubjectId).eq("student_id", studentId)
        .eq("teacher_id", staff.teacher_id).eq("school_id", schoolId).eq("branch_id", branchId).maybeSingle();
      if (!assignment) return json({ error: "Mwanafunzi huyu hajapangiwa wewe kwenye ombi hili." }, 403);
      const { data: request } = await db.from("result_requests").select("id,status")
        .eq("id", subject.request_id).eq("school_id", schoolId).eq("branch_id", branchId).maybeSingle();
      if (!request || request.status !== "open") return json({ error: "Ombi la matokeo halipo wazi kwa marekebisho." }, 409);

      const { data: existing, error: existingError } = await db.from("exam_results")
        .select("id,entered_by_staff_id").eq("result_request_subject_id", requestSubjectId)
        .eq("student_id", studentId).eq("school_id", schoolId).eq("branch_id", branchId).maybeSingle();
      if (existingError) throw existingError;
      if (!existing) return json({ ok: true, deleted: false, message: "Hakuna alama iliyohifadhiwa." });
      if (existing.entered_by_staff_id !== staffId) {
        return json({ error: "Unaweza kufuta alama ulizoingiza wewe pekee." }, 403);
      }
      const { error: deleteError } = await db.from("exam_results").delete()
        .eq("id", existing.id).eq("school_id", schoolId).eq("branch_id", branchId)
        .eq("entered_by_staff_id", staffId);
      if (deleteError) throw deleteError;
      const { error: statusError } = await db.from("result_request_subjects")
        .update({ status: "in_progress" }).eq("id", requestSubjectId)
        .eq("school_id", schoolId).eq("branch_id", branchId);
      if (statusError) throw statusError;
      await db.from("staff_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", session.id);
      return json({ ok: true, deleted: true });
    }

    if (action === "complete_subject") {
      if (staff.role !== "teacher" || !staff.teacher_id) return json({ error: "Walimu pekee wanaweza kuwasilisha somo." }, 403);
      const requestSubjectId = String(body.request_subject_id ?? "");
      if (!requestSubjectId) return json({ error: "Somo la ombi halijatajwa." }, 400);
      const { data: subject, error: subjectError } = await db.from("result_request_subjects")
        .select("id,request_id,status").eq("id", requestSubjectId)
        .eq("school_id", schoolId).eq("branch_id", branchId).maybeSingle();
      if (subjectError || !subject) return json({ error: "Somo la ombi halijapatikana." }, 404);
      if (["submitted", "reviewed", "approved"].includes(subject.status)) {
        return json({ ok: true, status: subject.status, already_submitted: true });
      }
      const { data: assigned, error: assignedError } = await db.from("result_request_students")
        .select("student_id").eq("request_subject_id", requestSubjectId)
        .eq("school_id", schoolId).eq("branch_id", branchId).eq("teacher_id", staff.teacher_id);
      if (assignedError) throw assignedError;
      const studentIds = [...new Set((assigned ?? []).map((row: any) => row.student_id).filter(Boolean))];
      if (!studentIds.length) return json({ error: "Hujapangiwa wanafunzi kwenye somo hili." }, 403);
      const { data: marks, error: marksError } = await db.from("exam_results")
        .select("student_id,marks").eq("school_id", schoolId).eq("branch_id", branchId)
        .eq("result_request_subject_id", requestSubjectId).in("student_id", studentIds);
      if (marksError) throw marksError;
      const completeIds = new Set((marks ?? []).filter((row: any) => row.marks !== null && row.marks !== undefined).map((row: any) => row.student_id));
      if (studentIds.some((id) => !completeIds.has(id))) {
        return json({ error: "Bado kuna wanafunzi ambao hawajawekewa alama. Kamilisha orodha yote kabla ya kuwasilisha." }, 409);
      }
      const { error: updateError } = await db.from("result_request_subjects")
        .update({ status: "submitted" }).eq("id", requestSubjectId)
        .eq("school_id", schoolId).eq("branch_id", branchId);
      if (updateError) throw updateError;
      const { data: allSubjects, error: allSubjectsError } = await db.from("result_request_subjects")
        .select("status").eq("request_id", subject.request_id).eq("school_id", schoolId).eq("branch_id", branchId);
      if (allSubjectsError) throw allSubjectsError;
      if ((allSubjects ?? []).length > 0 && allSubjects.every((row: any) => ["submitted", "approved"].includes(row.status))) {
        const { error: requestUpdateError } = await db.from("result_requests")
          .update({ status: "submitted", submitted_at: new Date().toISOString() })
          .eq("id", subject.request_id).eq("school_id", schoolId).eq("branch_id", branchId);
        if (requestUpdateError) throw requestUpdateError;
        const { data: secretaries } = await db.from("staff_accounts").select("id")
          .eq("school_id", schoolId).eq("branch_id", branchId).eq("role", "secretary").eq("status", "active");
        if (secretaries?.length) await db.from("staff_notifications").insert(secretaries.map((row: any) => ({
          school_id: schoolId, branch_id: branchId, recipient_staff_id: row.id,
          notification_type: "result_submitted", title: "Matokeo yamewasilishwa",
          message: "Walimu wamekamilisha kuingiza alama za ombi hili. Linaweza kuhakikiwa.",
          entity_type: "result_request", entity_id: subject.request_id,
        })));
      }
      await db.from("staff_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", session.id);
      return json({ ok: true, request_subject_id: requestSubjectId, status: "submitted", submitted: studentIds.length });
    }

    if (["review_request", "approve_request", "publish_request", "return_request"].includes(action)) {
      if (staff.role !== "secretary") return json({ error: "Sekretarieti pekee inaweza kuhakiki au kuchapisha." }, 403);
      const requestId = String(body.request_id ?? "");
      if (!requestId) return json({ error: "Ombi halijatajwa." }, 400);
      const { data: request, error: requestError } = await db.from("result_requests")
        .select("id,status").eq("id", requestId).eq("school_id", schoolId)
        .eq("branch_id", branchId).maybeSingle();
      if (requestError || !request) return json({ error: "Ombi halijapatikana." }, 404);
      let patch: Record<string, unknown>;
      if (action === "review_request") {
        if (request.status !== "submitted") return json({ error: "Ombi lazima liwe limewasilishwa kabla ya uhakiki." }, 409);
        patch = { status: "under_review", reviewed_at: new Date().toISOString(), reviewed_by_staff_id: staffId };
      } else if (action === "approve_request") {
        if (request.status !== "under_review") return json({ error: "Ombi lazima likaguliwe kwanza." }, 409);
        patch = { status: "approved", approved_at: new Date().toISOString(), approved_by_staff_id: staffId };
      } else if (action === "return_request") {
        if (request.status !== "under_review") return json({ error: "Ombi lazima liwe kwenye uhakiki kabla ya kurudishwa." }, 409);
        patch = { status: "open", reviewed_at: null, reviewed_by_staff_id: null };
      } else {
        if (request.status !== "approved") return json({ error: "Ombi lazima liidhinishwe kabla ya kuchapishwa." }, 409);
        patch = { status: "published", published_at: new Date().toISOString() };
      }
      const { error: updateError } = await db.from("result_requests").update(patch)
        .eq("id", requestId).eq("school_id", schoolId).eq("branch_id", branchId);
      if (updateError) throw updateError;
      if (action === "review_request") {
        await db.from("result_request_subjects").update({ status: "reviewed" })
          .eq("request_id", requestId).eq("school_id", schoolId);
      } else if (action === "approve_request") {
        await db.from("result_request_subjects").update({ status: "approved" })
          .eq("request_id", requestId).eq("school_id", schoolId);
      } else if (action === "return_request") {
        await db.from("result_request_subjects").update({ status: "in_progress" })
          .eq("request_id", requestId).eq("school_id", schoolId);
        const { data: assignments } = await db.from("result_request_students")
          .select("teacher_id").eq("school_id", schoolId).eq("branch_id", branchId)
          .in("request_subject_id", (await db.from("result_request_subjects").select("id")
            .eq("request_id", requestId).eq("school_id", schoolId)).data?.map((x: any) => x.id) ?? []);
        const teacherIds = [...new Set((assignments ?? []).map((x: any) => x.teacher_id).filter(Boolean))];
        if (teacherIds.length) {
          const { data: recipients } = await db.from("staff_accounts").select("id")
            .in("teacher_id", teacherIds).eq("school_id", schoolId).eq("branch_id", branchId)
            .eq("role", "teacher").eq("status", "active");
          if (recipients?.length) await db.from("staff_notifications").insert(recipients.map((x: any) => ({
            school_id: schoolId, branch_id: branchId, recipient_staff_id: x.id,
            notification_type: "result_correction", title: "Matokeo yamerejeshwa kwa marekebisho",
            message: "Sekretarieti imeomba uhakiki na marekebisho ya alama ulizoingiza.",
            entity_type: "result_request", entity_id: requestId,
          })));
        }
      }
      await db.from("staff_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", session.id);
      return json({ ok: true, request_id: requestId, status: patch.status });
    }

    return json({ error: "Action haijulikani." }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Kosa la mfumo." }, 400);
  }
});
