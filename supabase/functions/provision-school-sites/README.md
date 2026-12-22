# Automatic school-site DNS provisioning

The `provision-school-sites` Edge Function creates the DNS CNAME records in DNSHE and attaches the same hostnames to the Cloudflare Pages project.

## Required production Edge Function secrets

Set these in Supabase Dashboard → Edge Functions → Secrets:

- `DNSHE_API_KEY` — create under DNSHE Client Area → Free Domain Management → API Management.
- `DNSHE_API_SECRET` — shown once when the DNSHE API key is created.
- `CLOUDFLARE_API_TOKEN` — Cloudflare API token with **Pages Write** permission scoped to the ShuleHub Cloudflare account.
- `CLOUDFLARE_ACCOUNT_ID` — ShuleHub Cloudflare account ID.
- `CLOUDFLARE_PAGES_PROJECT` — `shulehub-website`.

Never put these values in frontend code, GitHub source files, screenshots, or chat messages. Supabase's built-in `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are read by the function runtime.

## DNSHE API requirements

The DNSHE key must be created in **Free Domain Management → API Management**, which exposes the `domain_hub` API. The function looks up the active `shulehub.us.ci` subdomain under `us.ci`, lists its records, and creates a CNAME only if the hostname does not already have a conflicting record.

The function does not change nameservers, the apex `@` record, `www`, or Mailtrap records. Existing conflicting host records are left untouched and reported as failures.

## Provisioning behavior

When a school is registered, each selected education level is processed:

- `{slug}-primary.shulehub.us.ci`
- `{slug}-secondary.shulehub.us.ci`
- `{slug}-advanced.shulehub.us.ci`

Each hostname is attached to the Pages project and gets a DNSHE CNAME to `shulehub-website.pages.dev`. The function is owner-authenticated and checks the active school-owner membership before making external changes. The owner can retry provisioning from the school dashboard.

Cloudflare Pages Free currently allows 100 custom domains per project. With three separate hostnames per school, the theoretical maximum is 33 schools if every school enables all three levels. SSL activation may take time after DNS records are created.
