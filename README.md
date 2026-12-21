# ShuleHub

ShuleHub ni jukwaa la usimamizi wa shule nyingi (multi-tenant), linalotumia React, TypeScript, Vite, Supabase Auth na PostgreSQL.

## Mfumo uliopo sasa

- Kuingia na kujisajili kwa **Google OAuth pekee** kupitia Supabase Auth.
- Usajili wa shule na mmiliki wake kwa operesheni moja ya database.
- Ngazi za elimu: Primary, Secondary/O-Level na Advanced/A-Level.
- Muundo wa school → branches/campuses → users/memberships.
- Majukumu: School Owner, Secretary na Teacher.
- Data za wanafunzi, walimu, madarasa, masomo, mahudhurio, mitihani, matokeo na ratiba.
- Mialiko ya Secretary/Teacher inayofungwa kwa email ya Google na kuisha baada ya siku 7.
- Row Level Security (RLS), tenant-aware foreign keys na profile trigger.
- Jaribio la miezi sita kwa shule mpya.
- UI inayojirekebisha kwa simu na desktop.

## Local development

Mahitaji: Node.js 22+ na npm.

```bash
npm install
npm run dev
npm run build
```

Vite hutumia mipangilio hii ya Supabase (publishable key ni public client key; usiweke service-role/secret key kwenye frontend):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Project ya ShuleHub kwa sasa ina fallback ya public project URL na publishable key kwenye `src/lib/supabase.ts`. Unaweza kuzibadilisha kwa environment variables bila kubadilisha code.

## Google OAuth setup — lazima kabla ya login

1. Fungua Supabase project **Shule hub**.
2. Nenda **Authentication → Sign In / Providers → Google** na uwashe Google.
3. Tengeneza OAuth Client ID na Client Secret kwenye Google Cloud Console.
4. Weka redirect URI ya Google OAuth kama:

   `https://fboeeftlgrtqtpowudro.supabase.co/auth/v1/callback`

5. Kwenye Supabase **Authentication → URL Configuration**, weka Site URL kuwa `https://shulehub.pages.dev` na ongeza redirect URLs zinazotumika, ikiwemo:
   - `https://shulehub.pages.dev/**`
   - `https://shulehub.us.ci/**`
   - `https://www.shulehub.us.ci/**`
   - `http://localhost:5173/**`

Google Client Secret ni siri: iweke ndani ya Supabase Dashboard pekee. Usiweke kwenye GitHub, frontend, au mazungumzo.

## Deployment

GitHub Actions hujenga na kupeleka `dist` kwenda Cloudflare Pages project `shulehub` baada ya mabadiliko kwenye `main`. Workflow inahitaji GitHub Actions secrets:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Supabase URL na publishable key si siri; zinaweza kutolewa kupitia Vite environment variables.

## Database

Database iko kwenye Supabase project ref `fboeeftlgrtqtpowudro`. Migrations zimetumika kwenye project hii:

- `shulehub_core_school_management`
- `shulehub_role_permissions_and_invitations`
- `shulehub_secure_google_invitations`
- `shulehub_security_and_tenant_integrity`
- `shulehub_private_rpc_hardening`
- `shulehub_timetable_teacher_delete_fix`

TypeScript schema snapshot ipo `src/lib/database.types.ts`.

## Mambo yanayohitaji kukamilishwa kabla ya production

- Kuwasha na kuthibitisha Google OAuth credentials kwenye Supabase/Google Cloud.
- End-to-end testing ya login, onboarding, invitation, na role permissions.
- Kuboresha fomu za attendance/results/timetable ili kutumia dropdowns zinazotokana na records badala ya kuandika UUID.
- Academic-year setup, student enrollment, teacher-subject assignment na report-card export.
- School public websites na routing ya subdomains tatu kwa kila shule; Cloudflare Pages haitengenezi subdomains za kila tenant moja kwa moja bila domain-routing/DNS implementation.
- Billing/payment integration, subscription enforcement, backups, audit log na production monitoring.

Usichukulie vipengele vilivyo kwenye orodha ya mwisho kuwa vimekamilika kwa sababu vimeonyeshwa kwenye roadmap.


## Anwani za tovuti za kila ngazi

Wakati mmiliki anaposajili shule, mfumo hutengeneza slug moja ya shule na URL kwa kila ngazi iliyochaguliwa:

- `{slug}-primary.shulehub.us.ci`
- `{slug}-secondary.shulehub.us.ci`
- `{slug}-advanced.shulehub.us.ci`

URL hizi zinaonekana kwenye dashboard ya mmiliki. Public website hutumia RPC `resolve_public_school_site(hostname)` kutambua shule na ngazi husika. Uelekezaji wa subdomain unahitaji wildcard DNS na Cloudflare Worker iliyo kwenye repo `TMB-bit/ShuleHub-website`.
