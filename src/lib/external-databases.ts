import type { SupabaseClient } from "@supabase/supabase-js";

type InvokeOptions = { staffToken?: string };

function headers(options?: InvokeOptions): Record<string, string> {
  return options?.staffToken ? { "x-staff-token": options.staffToken } : {};
}

async function invoke<T>(
  client: SupabaseClient,
  functionName: string,
  body: Record<string, unknown>,
  options?: InvokeOptions,
): Promise<T> {
  const { data, error } = await client.functions.invoke(functionName, {
    body,
    headers: headers(options),
  });
  if (error) throw new Error(error.message);
  if (!data?.ok) throw new Error(data?.error ?? `${functionName} failed`);
  return data as T;
}

export type SchoolDocumentNamespace =
  | "lesson-plans"
  | "curriculum-content"
  | "school-content"
  | "report-snapshots";

export type SchoolDocumentCommand = {
  action: "list" | "get" | "upsert" | "delete" | "health";
  school_id: string;
  branch_id: string;
  namespace: SchoolDocumentNamespace;
  document_id?: string;
  title?: string | null;
  payload?: Record<string, unknown>;
  limit?: number;
};

export function invokeMongoSchoolContent(
  client: SupabaseClient,
  command: SchoolDocumentCommand,
  options?: InvokeOptions,
) {
  return invoke<Record<string, unknown>>(client, "mongodb-content", command, options);
}

export type SchoolActivityEvent = {
  event_type: string;
  entity_type?: string;
  metadata?: Record<string, string | number>;
};

export function trackSchoolActivity(
  client: SupabaseClient,
  input: {
    school_id: string;
    branch_id: string;
    events: SchoolActivityEvent[];
  },
  options?: InvokeOptions,
) {
  return invoke<{ ok: true; accepted: number }>(
    client,
    "tinybird-analytics",
    input,
    options,
  );
}

export function getSchoolActivityAnalytics(
  client: SupabaseClient,
  input: { school_id: string; branch_id: string; days?: number },
  options?: InvokeOptions,
) {
  return invoke<{ ok: true; data: unknown }>(
    client,
    "tinybird-dashboard",
    input,
    options,
  );
}
