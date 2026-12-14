# Cobblemon Realms Wiki Analytics

**Source review: 13 December 2026.** This document describes the local analytics candidate. Production remains on V4 until the candidate is reviewed and separately released.

## Runtime architecture

The site uses the Cloudflare Worker binding `WIKI_DB` declared in `wrangler.jsonc`. The active request chain in this repository is `worker-entry-v8.mjs` through the V7, V6 and V5 wrappers to `worker-entry.mjs` and `worker.mjs`. Application analytics are stored in Cloudflare D1. The repository has no Analytics Engine binding or active Analytics Engine dataset; the historical dataset name `cobblemon_realms_wiki` is not used.

`analytics_events` stores lifetime counters grouped by event, normalized wiki path, fixed category or destination, and language. `analytics_hourly` stores the same dimensions in UTC-hour buckets for period reporting and comparison. A D1 `batch()` updates the cumulative and hourly rows atomically. The two tables remain because one supports lifetime counts and the other supports bounded period queries.

## Tables and event flow

| Table | Purpose | Data notes |
| --- | --- | --- |
| `analytics_events` | Lifetime totals for pageview, not-found, search, result-click, no-result and outbound events | No visitor identifier; paths are limited to the generated search index except sanitized not-found paths. |
| `analytics_hourly` | UTC-hour counts for period filters and comparisons | Same event dimensions as lifetime totals. |
| `search_zero_terms` | Historical free-text no-result telemetry | Retained for history; the new endpoints no longer write to or display it. Do not query or delete it without separate approval. |
| `search_query_events` | Historical free-text search/click/zero telemetry | Retained for history; the new endpoints no longer write to or display it. Do not query or delete it without separate approval. |
| `article_feedback` | Aggregate yes/no votes by page and language | Separate editorial feedback data. |
| `article_feedback_comments` | Voluntary comments and moderation state | Free text; restricted to authenticated Admin V8 views. Not exported in aggregate analytics reports. |
| `admin_logs` | Administrative actions | Contains actor/target information; it is not visitor analytics. |

The public event endpoint accepts `pageview`, `not_found`, `search_zero`, `search`, `search_click` and `outbound`. Search events carry only a fixed topic category and language. The legacy `/api/search-zero-term` and `/api/search-query-event` routes return `204` for POST compatibility and do not read request bodies or write data. Historical raw search rows are not silently migrated or deleted.

`assets/analytics-client-policy.js` applies the production-host check, Global Privacy Control, Do Not Track and the local `cr-wiki-analytics-opt-out` preference to both public telemetry callers. Search input is used only in page memory to search locally, categorize the topic and deduplicate events within that page; it is not sent to analytics. Client-side deduplication is scoped to the current page lifetime, so page reloads can generate new events.

The Worker bounds analytics JSON bodies to 1 KiB, requires JSON, validates language, event and category, and rejects malformed paths. Pageview, search and outbound paths must match a generated wiki page. Not-found routes are sanitized and new not-found path rows are capped. Event requests without D1 or with an analytics write failure do not block public content. There is no request-rate limit, so event counts can still be inflated by repeated automated requests; values are observed events, not verified people.

## Outbound destinations

Allowed categories are `curseforge`, `discord`, `github`, `bisecthosting`, `gitbook`, `modrinth`, `patreon` and `external`. The client classifies exact provider hostnames and valid subdomains; it sends no complete external URL, URL parameters, affiliate identifier or referrer. Previously grouped `external` counts remain unchanged and are not retroactively classified.

The visible server badge links to Discord, while server-status refreshes happen automatically. No explicit copy-server-address or direct-connect action was found in the interface reviewed for this candidate. Server refreshes, badge impressions, whitelist applications and successful connections are therefore not counted as player actions.

## Admin V8 reporting

Analytics use the existing authenticated Admin V8 statistics interface. Time filters include 24 hours, 7, 28, 30 and 90 days, and all recorded history; language filters include all, English and French. Period totals are aggregated directly in SQL rather than derived from top-page result limits. Empty history is shown as no data; a previously observed event with no events in a selected window is shown as zero. The dashboard does not display raw search text.

Historical time-series completeness is imperfect. At the 13 December 2026 aggregate snapshot, the cumulative and hourly tables differ by 34 pageview events and one outbound event, while other event counts agree. Earlier independent insert writes could partially fail. New paired writes use D1 batch atomicity, but this cannot repair historical gaps. Historical raw search telemetry is available only in the legacy tables and is excluded from current Admin reporting.

## Read-only D1 query examples

```sql
SELECT event, language, SUM(count) AS events
FROM analytics_hourly
WHERE bucket >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-28 days')
  AND bucket < strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
GROUP BY event, language
ORDER BY event, language;
```

```sql
SELECT detail AS destination, language, SUM(count) AS click_events
FROM analytics_hourly
WHERE event = 'outbound'
  AND bucket >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-28 days')
  AND bucket < strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
GROUP BY detail, language
ORDER BY click_events DESC;
```

Do not select `query` or comment fields for routine reports. Only aggregate outputs should be copied to local reports.

## Storage, retention and legal status

The observed production D1 database was 13.1 MB at the 13 December 2026 inspection. Wrangler reported 56,652 read queries, 2,276 write queries, 887,767 rows read and 5,422 rows written in the preceding 24 hours. These are database-wide counters, not analytics-only usage. No scheduled analytics retention/deletion job was found. The source does not establish a universal retention period or backup deletion schedule.

Do not activate retention, delete historical query data, change the legal basis, or modify production D1 without separate review and approval. The legal checklist still requires verification of legal basis, retention and backup/deletion procedures, processor and transfer details, and other listed items. This documentation does not claim full GDPR compliance.
