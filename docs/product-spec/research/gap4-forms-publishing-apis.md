> CAUTION: docs only, nothing tested. Correction from the author: the Tana source unit is characters (5,000), with 1 call per second per token, 100 nodes per call and POST only. The earlier warning came from a wrong unit in a parent summary, and section 6 of this file is correct. Vendor numbers are still not ours to adopt. Webhook retry descriptions are vendor wording, not measured guarantees. "No REST docs found" is a bounded unknown, not "no API". The Coda discoverability default needs a current check. Shorthand source URLs expand from the file root sources section. Airtable, Coda, Tana and Capacities items overlap the earlier inventories and count once.

# Chunk 44 — Gap 4: forms, publishing, APIs, webhooks, rate limits

Scope: gap 4 deltas (forms, public publishing, automation surfaces, integrations/webhooks/public APIs/rate limits) for my lane. Wikis: nothing distinct beyond Coda publishing and delivered Craft/Tana publish chunks surfaced in official sources [U — no dedicated wiki mechanic found in lane products' official docs]. All sources official/primary. Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown.

## 1. Airtable Web API rate limits [V]

- 5 requests/second per base; plus 50 requests/second across ALL traffic from one user's/service account's personal access tokens.
- Over limit → 429, then a mandatory 30-second wait before requests succeed again; official JS client has built-in back-off/retry; docs recommend a caching proxy for high read volume; Airtable reserves the right to tier limits by plan.

## 2. Airtable Webhooks API [V]

- Endpoints: create, delete, list, toggle notifications, list webhook payloads, refresh. Auth: PAT or OAuth (OAuth sees only its own webhooks); `webhook:manage` scope always required, plus data scopes per specification; server-side calls only (token exposure rule). Same 5 rps/base limit.
- Delivery is ping-then-pull: the POST carries only base ID, webhook ID, timestamp; the client then calls list webhook payloads. Authenticity via HMAC-SHA256 over the body in `X-Airtable-Content-MAC`.
- At-least-once semantics with documented coalescing (rapid changes → one ping); per-webhook sequential transaction numbers let clients dedupe.
- Failure policy: non-200/204 or >25 s → up to 13 retries with exponential backoff from 10 s (~1 day), then notifications auto-disable but payload generation continues, so a fixed endpoint can catch up via toggle notifications.
- Expiration: PAT/OAuth webhooks die after 7 days unless refreshed (refresh or payload-list extends 7 days); metadata and payloads readable 7 more days after expiry. Legacy User API key webhooks never expire but are Enterprise-only and can no longer be created.

## 3. Airtable forms [V]

- 50 forms max per base; only Owner/Creator create, publish, share; anyone (incl. read-only collaborators) can submit when share settings allow.
- Share-setting tier matrix: Anyone on the web (all plans), specific domain (paid+), anyone at your organization (Business/Enterprise), only users with base access (all plans), password protection (all plans).
- Feature matrix: cover image/logo/hide-branding/data validation are paid; conditional fields on all plans; conditional groups Business/Enterprise only.
- "See who submitted a response" forces submitter login and auto-adds a Created By field. Legacy `shr` form links keep accepting anonymous submissions until individually changed — a stale-link trap. Interface-only collaborators cannot submit base-access-restricted forms.

## 4. Coda forms [V]

- A form is a display type of a table (`/form` or convert an existing table); responses land in the table; multiple layouts per form can feed one table with different visible columns.
- Validation is formula-based but deliberately sandboxed: a validation formula cannot reference other tables, rows, or anything outside the form — the docs give privacy as the reason. No branching logic [D as retrieved].
- Publishing a form hosts only render-necessary data at the link: relation/select source tables are NOT copied by default ("Include all relation columns" toggle, default off, also required for relation-referencing formulas); quick-add of new select options is builder-only because letting external users alter the form "would violate the security principles" of the feature.
- Privacy toggles: Allow submissions, Require login, Include hidden columns for URL parameters, Include people (default off — keeps teammate names out of options); plus submit-once and branding toggles. Unpublished forms inherit the doc's sharing.
- An editor cannot retrieve a form's published link if the doc owner disabled "editors can change permissions and share" (cross-ref chunk 43's advanced sharing toggle).

## 5. Coda public publishing [V]

- Owner-only; requires creating a public maker profile first. Three interaction modes: View (controls disabled), Play (anyone incl. logged-out users can interact, changes NOT saved — quizzes/calculators), Edit (sign-in required, changes saved — crowdsourcing).
- Discoverable-by-anyone defaults ON (search-engine indexing + doc gallery; category picker); audience choice anyone-shared / domain / internet; customizable URL; custom domain support; appearance toggles (cover, subtitle, top-nav tabs); optional sign-up modal that earns the publisher Coda credit.

## 6. Tana Input API [V]

- Write-only HTTP JSON API (read access on the roadmap [D as retrieved]); POST only; 1 call/second/token; max 100 nodes per call; 5,000-character payload cap; does not sync on workspaces over 750k nodes (cross-ref chunk 43).
- Per-workspace tokens (Workspace Tokens tab); `addToNoteV2` endpoint with targetNodeId (Library default, SCHEMA, INBOX, any nodeID); typed node creation (plain/field/url/date/reference/boolean/file) with markdown-ish inline formatting; supertag/field creation via system IDs; "Show API Schema" per supertag.

## 7. Capacities API [V]

- REST API bound one-space-per-token (`cap-api-` prefix), scopes `api:read`/`api:write`, version header `X-Capacities-Api-Version`, TypeScript SDK `@capacities/api`, OpenAPI 3.0 JSON reference doubling as a playground.
- Rate limiting: per-token, per-endpoint, per-window quotas listed per endpoint; every response carries an IETF draft-8 `RateLimit: limit=N, remaining=M, reset=S` header, including 429s; guidance: watch `remaining`, wait exactly `reset` on 429, layer exponential backoff, cache.
- Separate creation quota: 10,000 objects hard cap per user, auto-increasing +500/month once reached; exhaustion returns 403 `objectCreationQuotaReached`; bulk import in the app is the documented alternative. Concurrency is last-write-wins; errors use `cap_*` codes.

## 8. Heptabase, RemNote, AFFiNE integration surfaces [V/scoped]

- Heptabase: no public REST API covering app operations (stated on its help center [V]); the supported integration surfaces are Heptabase MCP and the desktop-app CLI; internal endpoints and direct DB access are explicitly unsupported.
- RemNote: the official developer surface is the plugin SDK (official GitHub org); no official public REST API appeared in official sources checked [U — scoped to searched sources].
- AFFiNE: self-host stack (Docker Compose) covers data location, domain, backups, user administration [V]; a GraphQL API is discussed in community channels, not verified in official docs fetched [U].

## 9. Proposal-marked Learning Hub hints

- (proposal) Ping-then-pull webhooks with HMAC verification, transaction-number dedupe, and disable-don't-delete failure policy (Airtable) is a complete reference design.
- (proposal) A published-form "render-necessary data only" boundary with explicit opt-in toggles (Coda) turns privacy into defaults, not discipline.
- (proposal) Rate-limit responses that always carry limit/remaining/reset (Capacities) let clients self-throttle before failure.
- (proposal) Play mode (interactive but unsaved) is a third publishing state between view and edit worth stealing for demos and worksheets.

## 10. Proposed acceptance checks

- [ ] A 6th request within one second to the Airtable API on one base returns 429 and fails for 30 s.
- [ ] An Airtable webhook with a dead endpoint auto-disables after ~13 retries but still accumulates payloads for catch-up.
- [ ] A published Coda form does not expose relation-table rows until "Include all relation columns" is toggled on.
- [ ] A Coda form validation formula referencing another table is rejected.
- [ ] Tana Input API rejects a payload over 5,000 characters / over 100 nodes.
- [ ] Capacities API 429 responses still include the RateLimit header with remaining=0.

## 11. Overlap with delivered chunks

- Duplicates: Coda automation triggers (incl. webhook-invoked), quotas and error classes are chunk 40's; Airtable automation limits/trigger list and form-view basics are chunk 42's; Roam's backend/append/local APIs with their limits are chunk 23's (cross-referenced, still the richest API in the lane); Tana's 750k-node sync limit appeared in chunk 43 (mechanics new here); Capacities export is chunk 34's. Craft/Tana/Obsidian publishing are chunks 41/24/sibling-chunk-05's.
- Distinct semantics counted: Airtable 5rps+30s-penalty shape, webhook ping-then-pull with HMAC and coalescing, 13-retry auto-disable-with-catch-up, 7-day webhook expiry cycle, 50-form cap, form tier matrices, legacy shr-link trap, Coda form validation sandboxing, render-necessary-only publishing, Play mode, discoverable-default-ON, Tana write-only API envelope limits, Capacities token-per-space binding with IETF RateLimit header and creation-quota auto-increase, Heptabase MCP/CLI-only stance.

## 12. Sources (measured times, 2026-11-29 ~01:17-01:18 EET)

- https://airtable.com/developers/web/api/rate-limits [V] (search 221 ms; fetch batch 190 ms)
- https://airtable.com/developers/web/api/webhooks-overview [V] (same batch)
- https://support.airtable.com/articles/4485740655-airtable-form-permissions [V] (search 292 ms; fetch batch 184 ms)
- https://help.coda.io/hc/en-us/articles/39555807336461-Create-and-customize-a-form [V] (search 279 ms; fetch batch 190 ms)
- https://help.coda.io/hc/en-us/articles/39555831041933-Share-your-Coda-form [V] (fetch batch 184 ms)
- https://help.coda.io/hc/en-us/articles/39555764981133-Publish-your-docs-to-the-world [V] (search 247 ms; fetch batch 190 ms)
- https://outliner.tana.inc/learn/features/input-api [V] (search 246 ms; fetch batch 184 ms)
- https://developers.capacities.io/api/overview [V] (search 236 ms; fetch batch 178 ms)
- https://developers.capacities.io/api/overview/rate-limiting and .../authentication [V] (fetch batch 198 ms)
- https://support.heptabase.com/en/articles/10447604-does-heptabase-provide-a-public-api [V, "Updated over 3 weeks ago" D] (search 261 ms; fetch batch 178 ms)
- https://docs.affine.pro/self-host-affine/ [V] (search 256 ms; same batch)
- RemNote developer surface: https://github.com/remnoteio (official org; no docs page fetched) [U] (search 257 ms)

## Full source URLs (added at assembly)

- Tana input API: https://outliner.tana.inc/learn/features/input-api
- Capacities authentication: https://developers.capacities.io/api/overview/authentication
- Capacities rate limiting: https://developers.capacities.io/api/overview/rate-limiting
- Heptabase public API question: https://support.heptabase.com/en/articles/10447604-does-heptabase-provide-a-public-api . MCP and CLI are supported, internal endpoints and direct database access are not. That means no current public REST covering all operations, not no REST at all.
- RemNote REST API: unknown.
