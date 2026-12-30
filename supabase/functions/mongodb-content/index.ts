import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { MongoClient, ObjectId, type Db } from "npm:mongodb@6.12.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type, x-staff-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
type Actor = { id: string; kind: "auth_user" | "staff"; role: string };
type Namespace = "lesson-plans" | "curriculum-content" | "school-content" | "report-snapshots";
const namespaces = new Set<Namespace>(["lesson-plans", "curriculum-content", "school-content", "report-snapshots"]);
let mongoDbPromise: Promise<Db> | null = null;

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
function isUuid(v: unknown): v is string {
  return typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
}
function validObjectId(v: unknown): v is string {
  return typeof v === "string" && /^[a-f0-9]{24}$/i.test(v);
}
async function sha256(v: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function adminClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("SUPABASE_SERVER_CONFIGURATION_MISSING");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function resolveActor(req: Request, admin: ReturnType<typeof adminClient>, schoolId: string, branchId: string): Promise<Actor | null> {
  const { data: branch, error: branchError } = await admin.from("branches")
    .select("id").eq("id", branchId).eq("school_id", schoolId).maybeSingle();
  if (branchError || !branch) return null;

  const staffToken = req.headers.get("x-staff-token") ?? "";
  if (staffToken) {
    if (staffToken.length < 30 || staffToken.length > 200) return null;
    const { data: session, error } = await admin.from("staff_sessions")
      .select("id,staff_id,expires_at,revoked_at,staff_accounts(id,school_id,branch_id,role,status)")
      .eq("token_hash", await sha256(staffToken))
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    const staff = Array.isArray(session?.staff_accounts) ? session?.staff_accounts[0] : session?.staff_accounts;
    if (error || !session || !staff || staff.status !== "active" ||
        staff.school_id !== schoolId || staff.branch_id !== branchId) return null;
    await admin.from("staff_sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", session.id);
    return { id: staff.id, kind: "staff", role: String(staff.role) };
  }

  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return null;
  const jwt = auth.slice(7).trim();
  if (!jwt) return null;
  const { data, error: authError } = await admin.auth.getUser(jwt);
  if (authError || !data.user) return null;

  const { data: memberships, error } = await admin.from("memberships")
    .select("school_id,branch_id,role,status")
    .eq("user_id", data.user.id).eq("school_id", schoolId).eq("status", "active");
  if (error || !memberships?.length) return null;
  const membership = memberships.find((m) => m.role === "school_owner" || m.branch_id === branchId);
  if (!membership) return null;
  return { id: data.user.id, kind: "auth_user", role: String(membership.role) };
}
function isManager(role: string) { return role === "school_owner" || role === "secretary"; }
function canRead(role: string, ns: Namespace) {
  if (ns === "report-snapshots") return isManager(role);
  return ["school_owner", "secretary", "teacher"].includes(role);
}
function canWrite(role: string, ns: Namespace) {
  if (ns === "report-snapshots" || ns === "school-content") return isManager(role);
  return ["school_owner", "secretary", "teacher"].includes(role);
}
async function getMongoDb(): Promise<Db> {
  const uri = Deno.env.get("MONGODB_URI");
  if (!uri) throw new Error("MONGODB_URI_MISSING");

  if (!mongoDbPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      minPoolSize: 0,
      maxIdleTimeMS: 30_000,
      serverSelectionTimeoutMS: 10_000,
      connectTimeoutMS: 10_000,
    });

    mongoDbPromise = client.connect()
      .then(async (connected) => {
        const db = connected.db("shule_hub");
        await db.collection("school_content").createIndexes([
          {
            key: { school_id: 1, branch_id: 1, namespace: 1, updated_at: -1 },
            name: "tenant_namespace_updated_idx",
          },
          {
            key: { school_id: 1, branch_id: 1, namespace: 1, deleted_at: 1 },
            name: "tenant_namespace_deleted_idx",
          },
        ]);
        return db;
      })
      .catch((error) => {
        mongoDbPromise = null;
        throw error;
      });
  }

  return await mongoDbPromise;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ ok: false, error: "Method not allowed" }, 405);

  try {
    const admin = adminClient();
    const raw = await req.text();
    if (raw.length > 300_000) return reply({ ok: false, error: "Request body is too large" }, 413);
    let input: Record<string, unknown>;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("INVALID_BODY");
      input = parsed as Record<string, unknown>;
    } catch {
      return reply({ ok: false, error: "Body must be a JSON object" }, 400);
    }

    const schoolId = input.school_id;
    const branchId = input.branch_id;
    const namespace = input.namespace;
    const action = input.action;
    if (!isUuid(schoolId) || !isUuid(branchId)) return reply({ ok: false, error: "Valid school_id and branch_id are required" }, 400);
    if (typeof namespace !== "string" || !namespaces.has(namespace as Namespace)) {
      return reply({ ok: false, error: "Unsupported document namespace" }, 400);
    }

    const actor = await resolveActor(req, admin, schoolId, branchId);
    if (!actor) return reply({ ok: false, error: "Unauthenticated or outside this school branch" }, 401);
    const ns = namespace as Namespace;

    if (action === "health") {
      await (await getMongoDb()).command({ ping: 1 });
      return reply({ ok: true, service: "mongodb", database: "shule_hub" });
    }
    if (!["list", "get", "upsert", "delete"].includes(String(action))) return reply({ ok: false, error: "Unsupported action" }, 400);
    if (!canRead(actor.role, ns)) return reply({ ok: false, error: "You do not have access to this document type" }, 403);

    const db = await getMongoDb();
    const collection = db.collection("school_content");
    const baseFilter = { school_id: schoolId, branch_id: branchId, namespace: ns, deleted_at: null };

    if (action === "list") {
      const n = Number(input.limit ?? 25);
      const limit = Number.isFinite(n) ? Math.max(1, Math.min(50, Math.floor(n))) : 25;
      const { data: refs, error } = await admin.from("mongo_document_refs")
        .select("mongo_document_id,title,created_at,updated_at")
        .eq("school_id", schoolId).eq("branch_id", branchId).eq("namespace", ns)
        .is("deleted_at", null).order("updated_at", { ascending: false }).limit(limit);
      if (error) throw new Error("MONGO_REFERENCE_LIST_FAILED");
      const ids = (refs ?? []).map((r) => r.mongo_document_id).filter(validObjectId).map((id) => new ObjectId(id));
      if (!ids.length) return reply({ ok: true, documents: [] });
      const docs = await collection.find({ _id: { $in: ids }, ...baseFilter }).toArray();
      const byId = new Map(docs.map((d) => [String(d._id), d]));
      const ordered = (refs ?? []).flatMap((r) => {
        const d = byId.get(r.mongo_document_id);
        return d ? [{ id: String(d._id), namespace: ns, title: d.title ?? null, payload: d.payload, created_at: d.created_at, updated_at: d.updated_at }] : [];
      });
      return reply({ ok: true, documents: ordered });
    }

    const documentId = input.document_id;
    if (action !== "upsert" && !validObjectId(documentId)) return reply({ ok: false, error: "A valid document_id is required" }, 400);

    if (action === "get") {
      const { data: ref, error } = await admin.from("mongo_document_refs").select("mongo_document_id")
        .eq("mongo_document_id", documentId).eq("school_id", schoolId).eq("branch_id", branchId)
        .eq("namespace", ns).is("deleted_at", null).maybeSingle();
      if (error) throw new Error("MONGO_REFERENCE_LOOKUP_FAILED");
      if (!ref) return reply({ ok: false, error: "Document not found" }, 404);
      const doc = await collection.findOne({ _id: new ObjectId(documentId as string), ...baseFilter });
      if (!doc) return reply({ ok: false, error: "Document not found" }, 404);
      return reply({ ok: true, document: { id: String(doc._id), namespace: ns, title: doc.title ?? null, payload: doc.payload, created_at: doc.created_at, updated_at: doc.updated_at } });
    }

    if (action === "delete") {
      if (!isManager(actor.role)) return reply({ ok: false, error: "Only school managers can delete these documents" }, 403);
      const { data: ref, error } = await admin.from("mongo_document_refs").select("mongo_document_id")
        .eq("mongo_document_id", documentId).eq("school_id", schoolId).eq("branch_id", branchId)
        .eq("namespace", ns).is("deleted_at", null).maybeSingle();
      if (error) throw new Error("MONGO_REFERENCE_LOOKUP_FAILED");
      if (!ref) return reply({ ok: false, error: "Document not found" }, 404);
      const now = new Date();
      await collection.updateOne({ _id: new ObjectId(documentId as string), ...baseFilter }, { $set: { deleted_at: now, updated_at: now } });
      const { error: updateError } = await admin.from("mongo_document_refs")
        .update({ deleted_at: now.toISOString(), updated_at: now.toISOString() })
        .eq("mongo_document_id", documentId).eq("school_id", schoolId).eq("branch_id", branchId).eq("namespace", ns);
      if (updateError) throw new Error("MONGO_REFERENCE_DELETE_FAILED");
      return reply({ ok: true, deleted: true, document_id: documentId });
    }

    if (!canWrite(actor.role, ns)) return reply({ ok: false, error: "Your role cannot write this document type" }, 403);
    const payload = input.payload;
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return reply({ ok: false, error: "payload must be a JSON object" }, 400);
    const payloadBytes = new TextEncoder().encode(JSON.stringify(payload)).length;
    if (payloadBytes > 262_144) return reply({ ok: false, error: "Document payload exceeds 256 KB; store files in Supabase Storage instead" }, 413);
    const title = input.title == null ? null : String(input.title).trim();
    if (title !== null && title.length > 240) return reply({ ok: false, error: "title cannot exceed 240 characters" }, 400);
    const now = new Date();

    if (validObjectId(documentId)) {
      const { data: ref, error } = await admin.from("mongo_document_refs").select("mongo_document_id")
        .eq("mongo_document_id", documentId).eq("school_id", schoolId).eq("branch_id", branchId)
        .eq("namespace", ns).is("deleted_at", null).maybeSingle();
      if (error) throw new Error("MONGO_REFERENCE_LOOKUP_FAILED");
      if (!ref) return reply({ ok: false, error: "Document not found" }, 404);
      const updated = await collection.updateOne(
        { _id: new ObjectId(documentId), ...baseFilter },
        { $set: { title, payload, updated_at: now } },
      );
      if (!updated.matchedCount) return reply({ ok: false, error: "Document not found" }, 404);
      const { error: registryError } = await admin.from("mongo_document_refs")
        .update({ title, updated_at: now.toISOString() })
        .eq("mongo_document_id", documentId).eq("school_id", schoolId).eq("branch_id", branchId).eq("namespace", ns);
      if (registryError) throw new Error("MONGO_REFERENCE_UPDATE_FAILED");
      return reply({ ok: true, document_id: documentId, updated_at: now.toISOString() });
    }

    const inserted = await collection.insertOne({
      ...baseFilter, title, payload, created_by: actor.id, created_by_kind: actor.kind,
      created_at: now, updated_at: now,
    });
    const mongoId = inserted.insertedId.toHexString();
    const { error: registryError } = await admin.from("mongo_document_refs").insert({
      mongo_document_id: mongoId, school_id: schoolId, branch_id: branchId, namespace: ns,
      title, created_by: actor.id, created_by_kind: actor.kind,
      created_at: now.toISOString(), updated_at: now.toISOString(),
    });
    if (registryError) {
      await collection.deleteOne({ _id: inserted.insertedId }).catch(() => undefined);
      throw new Error("MONGO_REFERENCE_CREATE_FAILED");
    }
    return reply({ ok: true, document_id: mongoId, created_at: now.toISOString() }, 201);
  } catch (error) {
    console.error("MongoDB content operation failed:", error instanceof Error ? error.name : "unknown");
    return reply({ ok: false, error: "MongoDB content service is temporarily unavailable" }, 503);
  }
});
