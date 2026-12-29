import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-staff-token, x-rest-path, prefer, accept, range",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS, HEAD",
};
const encoder = new TextEncoder();
const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
async function digest(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

const READ_TABLES = new Set([
  "schools", "branches", "branch_levels", "school_domains", "academic_years",
  "announcements", "events", "library",
  "students", "teachers", "classes", "subjects", "teacher_subjects", "student_enrollments",
  "attendance", "exams", "exam_results", "timetable_entries", "class_combinations",
  "combination_subjects", "result_requests", "result_request_subjects",
  "result_request_students", "exam_result_audit", "staff_notifications",
]);
const SECRETARY_WRITE = new Set([
  "announcements", "events", "library", "students", "teachers", "classes", "subjects", "teacher_subjects", "attendance",
  "exams", "exam_results", "timetable_entries", "student_enrollments",
]);
const TEACHER_WRITE = new Set(["attendance", "staff_notifications", "teachers"]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = Deno.env.get("SUPABASE_URL");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !service) return json({ error: "Data service is not configured." }, 500);
  const token = req.headers.get("x-staff-token") ?? "";
  if (!token || token.length < 30 || token.length > 200) return json({ error: "Staff session is required." }, 401);

  const admin = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: session } = await admin.from("staff_sessions")
    .select("id,staff_id,expires_at,revoked_at,staff_accounts(id,owner_user_id,school_id,branch_id,role,teacher_id,status,schools(status,trial_ends_at))")
    .eq("token_hash", await digest(token)).is("revoked_at", null)
    .gt("expires_at", new Date().toISOString()).maybeSingle();
  const staff = session?.staff_accounts as any;
  if (!session || !staff || staff.status !== "active") return json({ error: "Session imeisha muda au imefutwa. Ingia tena." }, 401);
  const school = staff.schools as any;
  if (!school || !["active", "trial"].includes(school.status)) {
    return json({ error: "Shule hii imesimamishwa au haijawezeshwa." }, 403);
  }
  if (school.status === "trial" && school.trial_ends_at && new Date(school.trial_ends_at).getTime() <= Date.now()) {
    return json({ error: "Muda wa majaribio wa shule hii umeisha." }, 403);
  }

  const rawPath = req.headers.get("x-rest-path") ?? "";
  if (!rawPath.startsWith("/rest/v1/") || rawPath.includes("..") || rawPath.includes("/rpc/")) {
    return json({ error: "Endpoint hairuhusiwi." }, 400);
  }
  const [resource, queryString = ""] = rawPath.slice("/rest/v1/".length).split("?", 2);
  if (!/^[a-z_][a-z0-9_]*$/i.test(resource) || !READ_TABLES.has(resource)) {
    return json({ error: "Taarifa hii haipatikani kupitia akaunti ya staff." }, 403);
  }
  const method = req.method.toUpperCase();
  if (!["GET", "HEAD", "POST", "PATCH", "DELETE"].includes(method)) return json({ error: "Method hairuhusiwi." }, 405);
  if (method !== "GET" && method !== "HEAD") {
    const allowed = staff.role === "teacher" ? TEACHER_WRITE.has(resource) : SECRETARY_WRITE.has(resource);
    if (!allowed) return json({ error: "Huna ruhusa ya kubadilisha taarifa hii." }, 403);
    if (staff.role === "teacher" && resource === "staff_notifications" && !["PATCH", "DELETE"].includes(method)) {
      return json({ error: "Mwalimu anaweza kusasisha au kufuta arifa zake tu." }, 403);
    }
    if (staff.role === "teacher" && resource === "attendance" && method !== "POST") {
      return json({ error: "Mwalimu anaweza kurekodi mahudhurio mapya tu; urekebishaji unahitaji sekretarieti." }, 403);
    }
    if (staff.role === "teacher" && resource === "teachers" && method !== "PATCH") {
      return json({ error: "Mwalimu anaweza kusasisha wasifu wake tu." }, 403);
    }
  }

  const params = new URLSearchParams(queryString);
  const selected = params.get("select") ?? "*";
  for (const match of selected.matchAll(/([a-z_][a-z0-9_]*)\s*\(/gi)) {
    if (!READ_TABLES.has(match[1].toLowerCase())) return json({ error: "Umeomba uhusiano wa jedwali usioruhusiwa." }, 403);
  }
  if (resource === "schools") {
    params.set("id", "eq." + staff.school_id);
  } else if (resource === "branches") {
    params.set("id", "eq." + staff.branch_id);
  } else if (resource === "branch_levels" || resource === "school_domains") {
    params.set("school_id", "eq." + staff.school_id);
  } else {
    params.set("school_id", "eq." + staff.school_id);
    params.set("branch_id", "eq." + staff.branch_id);
  }
  if (staff.role === "teacher") {
    const { data: teacherAssignments } = await admin.from("teacher_subjects").select("class_id,subject_id")
      .eq("teacher_id", staff.teacher_id).eq("school_id", staff.school_id).eq("branch_id", staff.branch_id);
    const classIds = [...new Set((teacherAssignments ?? []).map((item: any) => item.class_id).filter(Boolean))];
    const subjectIds = [...new Set((teacherAssignments ?? []).map((item: any) => item.subject_id).filter(Boolean))];
    if (resource === "classes") params.set("id", classIds.length ? "in.(" + classIds.join(",") + ")" : "eq.00000000-0000-0000-0000-000000000000");
    if (resource === "subjects") params.set("id", subjectIds.length ? "in.(" + subjectIds.join(",") + ")" : "eq.00000000-0000-0000-0000-000000000000");
    if (resource === "student_enrollments" || resource === "students") {
      const { data: enrollments } = classIds.length
        ? await admin.from("student_enrollments").select("student_id").eq("school_id", staff.school_id)
          .eq("branch_id", staff.branch_id).in("class_id", classIds).eq("status", "active")
        : { data: [] };
      const studentIds = [...new Set((enrollments ?? []).map((item: any) => item.student_id).filter(Boolean))];
      if (resource === "student_enrollments") params.set("class_id", classIds.length ? "in.(" + classIds.join(",") + ")" : "eq.00000000-0000-0000-0000-000000000000");
      if (resource === "students") params.set("id", studentIds.length ? "in.(" + studentIds.join(",") + ")" : "eq.00000000-0000-0000-0000-000000000000");
    }
    if (resource === "teachers") params.set("id", "eq." + staff.teacher_id);
    if (resource === "teacher_subjects") params.set("teacher_id", "eq." + staff.teacher_id);
    if (resource === "timetable_entries") params.set("teacher_id", "eq." + staff.teacher_id);
    if (resource === "result_request_students") params.set("teacher_id", "eq." + staff.teacher_id);
    if (resource === "result_request_subjects" || resource === "result_requests" || resource === "exam_results") {
      const { data: assignments } = await admin.from("result_request_students")
        .select("request_subject_id,student_id").eq("teacher_id", staff.teacher_id)
        .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id);
      const subjectIds = [...new Set((assignments ?? []).map((item: any) => item.request_subject_id).filter(Boolean))];
      const assignedStudentIds = [...new Set((assignments ?? []).map((item: any) => item.student_id).filter(Boolean))];
      if (resource === "result_request_subjects") {
        params.set("id", subjectIds.length ? "in.(" + subjectIds.join(",") + ")" : "eq.00000000-0000-0000-0000-000000000000");
      } else {
        const { data: requestSubjects } = subjectIds.length
          ? await admin.from("result_request_subjects").select("id,request_id")
              .in("id", subjectIds).eq("school_id", staff.school_id).eq("branch_id", staff.branch_id)
          : { data: [] };
        if (resource === "result_requests") {
          const requestIds = [...new Set((requestSubjects ?? []).map((item: any) => item.request_id).filter(Boolean))];
          params.set("id", requestIds.length ? "in.(" + requestIds.join(",") + ")" : "eq.00000000-0000-0000-0000-000000000000");
        } else {
          params.set("result_request_subject_id", subjectIds.length ? "in.(" + subjectIds.join(",") + ")" : "eq.00000000-0000-0000-0000-000000000000");
          params.set("student_id", assignedStudentIds.length ? "in.(" + assignedStudentIds.join(",") + ")" : "eq.00000000-0000-0000-0000-000000000000");
        }
      }
    }
    if (resource === "staff_notifications") {
      params.set("recipient_staff_id", "eq." + staff.id);
      if (method === "DELETE") params.set("read_at", "not.is.null");
    }
    if (resource === "attendance") params.set("marked_by_staff_id", "eq." + staff.id);
  }

  let body: string | undefined;
  if (method === "POST" || method === "PATCH") {
    const text = await req.text();
    if (text.length > 1_000_000) return json({ error: "Taarifa ni kubwa mno." }, 413);
    try {
      const parsed = JSON.parse(text);
      const normalize = (row: any) => {
        if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("Invalid row.");
        if (row.school_id && row.school_id !== staff.school_id) throw new Error("School scope mismatch.");
        if (row.branch_id && row.branch_id !== staff.branch_id) throw new Error("Branch scope mismatch.");
        row.school_id = staff.school_id;
        if (resource !== "schools" && resource !== "branch_levels" && resource !== "school_domains") row.branch_id = staff.branch_id;
        if (resource === "attendance") {
          row.marked_by = staff.owner_user_id;
          row.marked_by_staff_id = staff.id;
        }
        if (resource === "exam_results") {
          row.entered_by = staff.owner_user_id;
          row.entered_by_staff_id = staff.id;
        }
        if (resource === "teachers" && staff.role === "teacher") {
          const allowed = new Set(["first_name", "last_name", "email", "phone"]);
          for (const key of Object.keys(row)) {
            if (!allowed.has(key) && !["school_id", "branch_id"].includes(key)) delete row[key];
          }
        }
        return row;
      };
      if (staff.role === "teacher" && method === "POST" && resource === "attendance") {
        const rows = Array.isArray(parsed) ? parsed : [parsed];
        for (const row of rows) {
          if (!row?.student_id || !row?.class_id) throw new Error("Mwanafunzi na darasa vinahitajika kwenye mahudhurio.");
          const [{ data: assignment }, { data: enrollment }] = await Promise.all([
            admin.from("teacher_subjects").select("id").eq("teacher_id", staff.teacher_id)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id)
              .eq("class_id", row.class_id).maybeSingle(),
            admin.from("student_enrollments").select("id").eq("student_id", row.student_id)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id)
              .eq("class_id", row.class_id).eq("status", "active").maybeSingle(),
          ]);
          if (!assignment || !enrollment) {
            throw new Error("Unaweza kurekodi mahudhurio ya wanafunzi hai kwenye madarasa uliyopangiwa pekee.");
          }
        }
      }
      if (["POST", "PATCH"].includes(method) && resource === "teacher_subjects") {
        const rows = Array.isArray(parsed) ? parsed : [parsed];
        for (const row of rows) {
          if (!row?.teacher_id || !row?.class_id || !row?.subject_id) {
            throw new Error("Mwalimu, darasa na somo vinahitajika kwenye mgawanyo.");
          }
          const [{ data: teacher }, { data: classRow }, { data: subjectRow }] = await Promise.all([
            admin.from("teachers").select("id").eq("id", row.teacher_id)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id)
              .eq("status", "active").maybeSingle(),
            admin.from("classes").select("id,level").eq("id", row.class_id)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id).maybeSingle(),
            admin.from("subjects").select("id,level,is_offered").eq("id", row.subject_id)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id).maybeSingle(),
          ]);
          if (!teacher || !classRow || !subjectRow || !subjectRow.is_offered || classRow.level !== subjectRow.level) {
            throw new Error("Mwalimu, darasa na somo lazima viwe hai na viwe vya shule, tawi na ngazi moja.");
          }
        }
      }
      if (["POST", "PATCH"].includes(method) && resource === "attendance") {
        const rows = Array.isArray(parsed) ? parsed : [parsed];
        for (const row of rows) {
          if (!row?.student_id || !row?.class_id) throw new Error("Mwanafunzi na darasa vinahitajika kwenye mahudhurio.");
          const { data: enrollment } = await admin.from("student_enrollments").select("id")
            .eq("student_id", row.student_id).eq("class_id", row.class_id)
            .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id)
            .eq("status", "active").maybeSingle();
          if (!enrollment) throw new Error("Mwanafunzi lazima awe active kwenye darasa hili na tawi hili.");
        }
      }
      if (["POST", "PATCH"].includes(method) && resource === "exam_results") {
        const rows = Array.isArray(parsed) ? parsed : [parsed];
        for (const row of rows) {
          if (!row?.student_id || !row?.exam_id || !row?.subject_id) {
            throw new Error("Mwanafunzi, mtihani na somo vinahitajika kwenye matokeo.");
          }
          const [{ data: student }, { data: exam }, { data: subject }, { data: enrollment }] = await Promise.all([
            admin.from("students").select("id").eq("id", row.student_id)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id).maybeSingle(),
            admin.from("exams").select("id,level").eq("id", row.exam_id)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id).maybeSingle(),
            admin.from("subjects").select("id,level").eq("id", row.subject_id)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id).maybeSingle(),
            admin.from("student_enrollments").select("class_id").eq("student_id", row.student_id)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id)
              .eq("status", "active").maybeSingle(),
          ]);
          if (!student || !exam || !subject || !enrollment || exam.level !== subject.level) {
            throw new Error("Mwanafunzi, mtihani na somo lazima viwe ndani ya shule/tawi na ngazi zinazolingana.");
          }
          const { data: classRow } = await admin.from("classes").select("id,level")
            .eq("id", enrollment.class_id).eq("school_id", staff.school_id)
            .eq("branch_id", staff.branch_id).maybeSingle();
          if (!classRow || classRow.level !== exam.level) {
            throw new Error("Mwanafunzi lazima awe kwenye darasa la ngazi inayolingana na mtihani na somo.");
          }
          if (staff.role === "secretary" && row.marks != null &&
              (!Number.isFinite(Number(row.marks)) || Number(row.marks) < 0 || Number(row.marks) > 100)) {
            throw new Error("Alama lazima ziwe kati ya 0 na 100.");
          }
        }
      }
      if (["POST", "PATCH"].includes(method) && resource === "student_enrollments") {
        const rows = Array.isArray(parsed) ? parsed : [parsed];
        for (const row of rows) {
          const studentId = row.student_id;
          const classId = row.class_id;
          const yearId = row.academic_year_id;
          if (!studentId || !classId || !yearId) {
            throw new Error("Mwanafunzi, darasa na mwaka wa masomo vinahitajika.");
          }
          const [{ data: student }, { data: classRow }, { data: academicYear }] = await Promise.all([
            admin.from("students").select("id").eq("id", studentId)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id).maybeSingle(),
            admin.from("classes").select("id").eq("id", classId)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id).maybeSingle(),
            admin.from("academic_years").select("id").eq("id", yearId)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id).maybeSingle(),
          ]);
          if (!student || !classRow || !academicYear) {
            throw new Error("Mwanafunzi, darasa na mwaka lazima viwe kwenye shule na tawi hili hili.");
          }
        }
      }
      if (["POST", "PATCH"].includes(method) && resource === "timetable_entries") {
        const rows = Array.isArray(parsed) ? parsed : [parsed];
        for (const row of rows) {
          if (!row?.class_id || !row?.subject_id) throw new Error("Chagua darasa na somo.");
          const [{ data: classRow }, { data: subjectRow }] = await Promise.all([
            admin.from("classes").select("id,level").eq("id", row.class_id)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id).maybeSingle(),
            admin.from("subjects").select("id,level").eq("id", row.subject_id)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id).maybeSingle(),
          ]);
          if (!classRow || !subjectRow || classRow.level !== subjectRow.level) {
            throw new Error("Darasa na somo lazima viwe vya shule, tawi na ngazi moja.");
          }
          if (row.teacher_id) {
            const [{ data: teacher }, { data: assignment }] = await Promise.all([
              admin.from("teachers").select("id").eq("id", row.teacher_id)
                .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id)
                .eq("status", "active").maybeSingle(),
              admin.from("teacher_subjects").select("id").eq("teacher_id", row.teacher_id)
                .eq("class_id", row.class_id).eq("subject_id", row.subject_id)
                .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id).maybeSingle(),
            ]);
            if (!teacher || !assignment) throw new Error("Mwalimu lazima awe hai na amepangiwa darasa na somo hili.");
          }
        }
      }
      if (method === "POST") {
        const rows = (Array.isArray(parsed) ? parsed : [parsed]).map(normalize);
        if (staff.role === "teacher" && resource === "exam_results") {
          for (const row of rows) {
            const { data: enrollment } = await admin.from("student_enrollments").select("class_id")
              .eq("student_id", row.student_id).eq("school_id", staff.school_id)
              .eq("branch_id", staff.branch_id).eq("status", "active").maybeSingle();
            const { data: assignment } = enrollment ? await admin.from("teacher_subjects").select("id")
              .eq("teacher_id", staff.teacher_id).eq("school_id", staff.school_id)
              .eq("branch_id", staff.branch_id).eq("class_id", enrollment.class_id)
              .eq("subject_id", row.subject_id).maybeSingle() : { data: null };
            const { data: exam } = await admin.from("exams").select("id").eq("id", row.exam_id)
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id).maybeSingle();
            if (!assignment || !exam || !enrollment) throw new Error("Mtihani, mwanafunzi au somo halipo kwenye majukumu yako.");
            const { data: existing } = await admin.from("exam_results").select("id,entered_by_staff_id")
              .eq("school_id", staff.school_id).eq("branch_id", staff.branch_id)
              .eq("exam_id", row.exam_id).eq("student_id", row.student_id).eq("subject_id", row.subject_id).maybeSingle();
            if (existing && existing.entered_by_staff_id !== staff.id) throw new Error("Matokeo haya tayari yameingizwa na mtumishi mwingine.");
          }
        }
        body = JSON.stringify(Array.isArray(parsed) ? rows : rows[0]);
      }
      else {
        if (parsed.school_id && parsed.school_id !== staff.school_id) throw new Error("School scope mismatch.");
        if (parsed.branch_id && parsed.branch_id !== staff.branch_id) throw new Error("Branch scope mismatch.");
        delete parsed.school_id;
        delete parsed.branch_id;
        if (resource === "attendance") {
          parsed.marked_by = staff.owner_user_id;
          parsed.marked_by_staff_id = staff.id;
        }
        if (resource === "exam_results") {
          parsed.entered_by = staff.owner_user_id;
          parsed.entered_by_staff_id = staff.id;
        }
        if (resource === "teachers" && staff.role === "teacher") {
          const allowed = new Set(["first_name", "last_name", "email", "phone"]);
          for (const key of Object.keys(parsed)) {
            if (!allowed.has(key)) delete parsed[key];
          }
        }
        if (resource === "staff_notifications" && staff.role === "teacher") {
          const allowed = new Set(["read_at"]);
          for (const key of Object.keys(parsed)) {
            if (!allowed.has(key)) delete parsed[key];
          }
          if (method === "PATCH") parsed.recipient_staff_id = staff.id;
        }
        body = JSON.stringify(parsed);
      }
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : "Taarifa si sahihi." }, 400);
    }
  }

  const target = new URL(`${url}/rest/v1/${resource}`);
  target.search = params.toString();
  const headers = new Headers({
    apikey: service,
    Authorization: `Bearer ${service}`,
    "Accept-Profile": "public",
    "Content-Profile": "public",
  });
  for (const name of ["accept", "content-type", "prefer", "range"]) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (body !== undefined && !headers.has("content-type")) headers.set("content-type", "application/json");
  try {
    await admin.from("staff_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", session.id);
    const upstream = await fetch(target, { method, headers, body });
    const responseHeaders = new Headers(cors);
    for (const name of ["content-type", "content-range", "preference-applied"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    responseHeaders.set("Cache-Control", "no-store");
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return json({ error: "Imeshindikana kuwasiliana na data service." }, 502);
  }
});
