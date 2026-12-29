# ShuleHub: mfumo wa database wa huduma tatu

## Mgawanyo wa majukumu

| Huduma | Chanzo cha data | Hifadhi nini | Usitumie kwa |
|---|---|---|---|
| Supabase / PostgreSQL | Chanzo kikuu | Auth, watumiaji, shule, madarasa, wanafunzi, walimu, mahudhurio, mitihani, alama, ruhusa na marejeo ya nyaraka | Analytics nzito au JSON kubwa zisizohitaji joins |
| MongoDB Atlas | Hifadhi ya nyaraka | Lesson plans, curriculum content, school content na report snapshots zinazobadilika | Login, roles, school membership au matokeo ya msingi |
| Tinybird | Hifadhi ya uchambuzi | Matukio yaliyosafishwa, hesabu za matumizi, trends na takwimu za dashboards | PII, majina, emails, student IDs, alama au miamala ya msingi |

Supabase inabaki authoritative source kwa data za shule. MongoDB haihifadhi nakala za jedwali la wanafunzi/walimu/matokeo. Tinybird inapokea matukio yasiyo na taarifa binafsi na ina TTL ya siku 180.

## Mtiririko

1. Frontend hutuma ombi kwa Supabase Edge Function; haiunganishi browser moja kwa moja na MongoDB au Tinybird.
2. Edge Function huthibitisha Supabase JWT au x-staff-token, kisha inathibitisha school_id na branch_id.
3. Maudhui makubwa huandikwa MongoDB. Supabase huhifadhi pointer na metadata ndogo kwenye public.mongo_document_refs.
4. Matukio ya dashboard hutumwa kwa Tinybird kwa NDJSON batch; hakuna event payload inayohifadhiwa kwenye Supabase.
5. Dashboard husoma Tinybird kupitia Edge Function tofauti yenye read-only token.

## Security

- mongo_document_refs ina RLS imewashwa na grants zimeondolewa kwa anon na authenticated; ni service_role pekee inayoweza kuifikia.
- MongoDB URI na Tinybird tokens hubaki kwenye Supabase Function Secrets. Hazitumwi browser.
- Kila MongoDB document ina school/branch scope na index za tenant.
- Report snapshots ni za school owner/secretary pekee.
- Tinybird inaruhusiwa metadata iliyoorodheshwa tu. Usitume majina, emails, student numbers, student IDs, marks, message bodies au free-text.
- Faili halisi (PDF, picha, video) zibaki Supabase Storage/Cloudflare R2; MongoDB ihifadhi JSON content na metadata, si binary kubwa.
- Event ingestion hutumia wait=false na NDJSON ili kupunguza latency. Matukio haya si audit trail ya kisheria.

## Limits na matumizi

- MongoDB document payload: 256 KB maximum. Kwa faili kubwa tumia object storage.
- Analytics batch: events 1–50 kwa request.
- Tinybird retention: siku 180.
- Tinybird query: siku 1–180.
- MongoDB connection pool: max 10 connections kwa isolate; connection inatumika tena badala ya kuunganisha/kufunga kila request.

## Kuwezesha Tinybird workspace

Workspace ya Tinybird haijaunganishwa kwenye zana za deployment hapa, kwa hiyo datafiles hizi zimewekwa kwenye repo lakini hazijapelekwa Tinybird moja kwa moja.

1. Tumia checkout ya workspace uliyo nayo na endesha tb --cloud pull kwanza ili kuleta definitions zilizopo. Usitumie folder tupu kwa workspace yenye resources, ili kuepuka kupoteza definitions nyingine.
2. Nakili tinybird/datasources/shulehub_activity.datasource na tinybird/pipes/shulehub_daily_activity.pipe ndani ya project hiyo.
3. Endesha tb build, kisha tb --cloud deploy.
4. Tinybird itatumia resource-scoped tokens zilizotajwa kwenye datafiles:
   - shulehub_activity_ingest (APPEND)
   - shulehub_dashboard (READ)
5. Hifadhi token ya APPEND kama Supabase Function Secret TINYBIRD_ACTIVITY_TOKEN, na token ya READ kama TINYBIRD_READ_TOKEN. Usizitumie frontend.
6. Hakikisha TINYBIRD_URL ina HTTPS API host ya workspace yako.

tinybird-analytics inatumia TINYBIRD_ACTIVITY_TOKEN (au fallback ya TINYBIRD_TOKEN). Dashboard endpoint inahitaji TINYBIRD_READ_TOKEN.

## API za Edge Functions

### MongoDB

Function: mongodb-content

Body example:
~~~json
{
  "action": "upsert",
  "school_id": "SCHOOL_UUID",
  "branch_id": "BRANCH_UUID",
  "namespace": "lesson-plans",
  "title": "Mpango wa somo",
  "payload": { "topic": "Fractions", "week": 3 }
}
~~~

Actions: upsert, get, list, delete, health.

### Tinybird ingestion

Function: tinybird-analytics

~~~json
{
  "school_id": "SCHOOL_UUID",
  "branch_id": "BRANCH_UUID",
  "events": [
    {
      "event_type": "attendance.saved",
      "entity_type": "attendance",
      "metadata": { "status": "complete", "count": 42 }
    }
  ]
}
~~~

### Tinybird dashboard

Function: tinybird-dashboard

~~~json
{ "school_id": "SCHOOL_UUID", "branch_id": "BRANCH_UUID", "days": 30 }
~~~

All functions validate the actor's current tenant scope. For staff sessions, send x-staff-token; for Supabase Auth sessions, send the user's Bearer JWT.
