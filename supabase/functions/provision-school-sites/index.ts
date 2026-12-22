import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors });

async function readJson(response: Response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.success === false) {
    const message = data?.errors?.map((x: { message?: string }) => x.message).filter(Boolean).join("; ")
      || data?.message || data?.error || `HTTP ${response.status}`;
    throw new Error(message);
  }
  return data;
}

async function dnsheRequest(endpoint: string, action: string, method: "GET" | "POST", body?: unknown, params: Record<string,string> = {}) {
  const url = new URL("https://api005.dnshe.com/index.php");
  url.searchParams.set("m", "domain_hub");
  url.searchParams.set("endpoint", endpoint);
  url.searchParams.set("action", action);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return readJson(await fetch(url, {
    method,
    headers: {
      "X-API-Key": Deno.env.get("DNSHE_API_KEY")!,
      "X-API-Secret": Deno.env.get("DNSHE_API_SECRET")!,
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: method === "POST" ? JSON.stringify(body ?? {}) : undefined,
  }));
}

async function cloudflareRequest(path: string, method: "GET" | "POST", body?: unknown) {
  const response = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    method,
    headers: {
      "Authorization": `Bearer ${Deno.env.get("CLOUDFLARE_API_TOKEN")!}`,
      "Content-Type": "application/json",
    },
    body: method === "POST" ? JSON.stringify(body ?? {}) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.success === false) {
    const message = data?.errors?.map((x: { message?: string }) => x.message).filter(Boolean).join("; ")
      || `Cloudflare API HTTP ${response.status}`;
    throw new Error(message);
  }
  return data;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ success: false, message: "Method not allowed" }, 405);

  const required = ["DNSHE_API_KEY", "DNSHE_API_SECRET", "CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"];
  const missing = required.filter((key) => !Deno.env.get(key));
  if (missing.length) return json({
    success: false,
    code: "PROVISIONING_NOT_CONFIGURED",
    message: "Usanidi wa DNS automation haujakamilika. Msimamizi anahitaji kuweka secrets kwenye Supabase.",
    missing,
  }, 503);

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) return json({ success: false, message: "Authentication required" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return json({ success: false, message: "Session si sahihi au imeisha muda." }, 401);

  const service = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  let schoolId = "";
  let stage = "request_body";
  try {
    const body = await req.json();
    schoolId = String(body?.school_id ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(schoolId)) return json({ success: false, message: "school_id si sahihi." }, 400);

    stage = "owner_membership_check";
    const { data: membership, error: memberError } = await service
      .from("memberships").select("role,status")
      .eq("school_id", schoolId).eq("user_id", authData.user.id).eq("status", "active").maybeSingle();
    if (memberError) throw memberError;
    if (!membership || membership.role !== "school_owner") {
      return json({ success: false, message: "Ni mmiliki wa shule pekee anayeweza kuanzisha DNS." }, 403);
    }

    stage = "school_and_levels_lookup";
    const [{ data: school, error: schoolError }, { data: levels, error: levelsError }] = await Promise.all([
      service.from("schools").select("slug,status").eq("id", schoolId).single(),
      service.from("branch_levels").select("level").eq("school_id", schoolId),
    ]);
    if (schoolError) throw schoolError;
    if (levelsError) throw levelsError;
    if (!school || !["trial", "active"].includes(school.status)) throw new Error("Shule haipo au haijaruhusiwa kuwa na tovuti ya umma.");
    const slug = String(school.slug ?? "").toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("Slug ya shule si salama kwa hostname.");
    const hostname = `${slug}.shulehub.us.ci`;
    stage = "save_domain_record";
    const { data: domainRow, error: domainUpsertError } = await service.from("school_domains").upsert({
      school_id: schoolId, hostname, status: "pending", last_error: null,
    }, { onConflict: "school_id" }).select("id").single();
    if (domainUpsertError) throw domainUpsertError;
    const domainRowId = domainRow.id;

    stage = "dnshe_list_subdomains";
    // Use the documented search filter only. Some DNSHE deployments do not
    // support the optional rootdomain filter consistently across API versions.
    const dnsheList = await dnsheRequest("subdomains", "list", "GET", undefined, {
      search: "shulehub.us.ci", per_page: "500", page: "1",
    });
    // DNSHE API deployments may wrap list results differently. Normalize
    // supported response shapes before deciding that the parent domain is absent.
    const listCandidates = [
      dnsheList.subdomains,
      dnsheList.data?.subdomains,
      dnsheList.result?.subdomains,
      dnsheList.data,
      dnsheList.result,
      dnsheList.items,
    ];
    const dnsheSubdomains = listCandidates.find((value) => Array.isArray(value)) ?? [];
    const dnsheDomain = dnsheSubdomains.find((x: { id?: string | number; full_domain?: string; subdomain?: string; rootdomain?: string; status?: string }) => {
      const fullDomain = String(x.full_domain ?? (x.subdomain && x.rootdomain ? `${x.subdomain}.${x.rootdomain}` : "")).toLowerCase();
      const status = String(x.status ?? "").trim().toLowerCase();
      // DNSHE may label an owned root domain as "Registered" while child
      // subdomains and DNS records use "active". Both are valid parent states.
      return fullDomain === "shulehub.us.ci" && ["active", "registered"].includes(status);
    });
    if (!dnsheDomain?.id) {
      const candidates = dnsheSubdomains.slice(0, 12).map((x: { id?: string | number; full_domain?: string; subdomain?: string; rootdomain?: string; status?: string }) => ({
        id: x.id ?? null,
        domain: x.full_domain ?? (x.subdomain && x.rootdomain ? `${x.subdomain}.${x.rootdomain}` : null),
        status: x.status ?? null,
      }));
      const diagnostic = {
        code: "DNSHE_PARENT_DOMAIN_NOT_VISIBLE",
        response_keys: Object.keys(dnsheList ?? {}),
        array_count: dnsheSubdomains.length,
        candidates,
        expected_domain: "shulehub.us.ci",
      };
      console.error("DNSHE subdomain list diagnostic", diagnostic);
      throw new Error(`DNSHE haijarudisha parent domain hai. Uchunguzi: ${JSON.stringify(diagnostic)}`);
    }

    stage = "dnshe_list_records";
    const dnsRecordsResponse = await dnsheRequest("dns_records", "list", "GET", undefined, {
      subdomain_id: String(dnsheDomain.id),
    });
    const dnsRecords = dnsRecordsResponse.records ?? [];

    stage = "cloudflare_list_pages_domains";
    const accountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID")!;
    const project = Deno.env.get("CLOUDFLARE_PAGES_PROJECT") || "shulehub-website";
    const pagesPath = `/accounts/${accountId}/pages/projects/${encodeURIComponent(project)}/domains`;
    const existingPages: Array<{ id?: string; name?: string }> = [];
    let totalPages = 1;
    for (let page = 1; page <= totalPages && page <= 4; page++) {
      const pageResponse = await cloudflareRequest(`${pagesPath}?page=${page}&per_page=25`, "GET");
      existingPages.push(...(pageResponse.result ?? []));
      totalPages = Number(pageResponse.result_info?.total_pages ?? 1);
    }
    const results = [];
    try {
      stage = "cloudflare_add_or_check_pages_domain";
      const oldRecord = dnsRecords.find((x: { name?: string; type?: string }) =>
        String(x.name ?? "").toLowerCase() === hostname.toLowerCase());
      if (oldRecord && (String(oldRecord.type).toUpperCase() !== "CNAME" ||
          String((oldRecord as {content?: string}).content ?? "").toLowerCase() !== "shulehub-website.pages.dev")) {
        throw new Error(`DNSHE tayari ina record tofauti kwa ${hostname}; haijabadilishwa kwa usalama.`);
      }
      let pageDomain = existingPages.find((x: { name?: string }) =>
        String(x.name ?? "").toLowerCase() === hostname.toLowerCase());
      if (!pageDomain) {
        if (existingPages.length >= 100) throw new Error("Kikomo cha Cloudflare Pages Free cha custom domains 100 kimefikiwa.");
        const added = await cloudflareRequest(pagesPath, "POST", { name: hostname });
        pageDomain = added.result;
        existingPages.push(pageDomain);
      }
      stage = "dnshe_create_cname_if_missing";
      let dnsRecordId = oldRecord?.id ? String(oldRecord.id) : null;
      if (!oldRecord) {
        const addedRecord = await dnsheRequest("dns_records", "create", "POST", {
          subdomain_id: Number(dnsheDomain.id), name: hostname, type: "CNAME",
          content: "shulehub-website.pages.dev", ttl: 600,
        });
        dnsRecordId = addedRecord.id ? String(addedRecord.id) : null;
      }
      stage = "save_configured_status";
      const { error: updateError } = await service.from("school_domains").update({
        status: "configured", dnshe_record_id: dnsRecordId,
        pages_domain_id: pageDomain?.id ? String(pageDomain.id) : null,
        last_error: null, updated_at: new Date().toISOString(),
      }).eq("id", domainRowId);
      if (updateError) throw updateError;
      results.push({ hostname, status: "configured" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "DNS provisioning failed";
      await service.from("school_domains").update({ status: "failed", last_error: message, updated_at: new Date().toISOString() }).eq("id", domainRowId);
      results.push({ hostname, status: "failed", message });
    }

    const success = results.every((x: { status: string }) => x.status === "configured");
    return json({
      success,
      message: success
        ? "DNS records na Cloudflare Pages domains zimewekwa. HTTPS inaweza kuchukua muda kuanza kufanya kazi."
        : "Baadhi ya tovuti hazikuweza kusanidiwa. Angalia hali na ujaribu tena baada ya kurekebisha sababu.",
      domains: results,
      custom_domain_limit: 100,
    }, success ? 200 : 207);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Provisioning failed";
    if (schoolId) {
      await service.from("school_domains").update({
        status: "failed", last_error: message, updated_at: new Date().toISOString(),
      }).eq("school_id", schoolId).eq("status", "pending");
    }
    return json({ success: false, stage, message }, 500);
  }
});
