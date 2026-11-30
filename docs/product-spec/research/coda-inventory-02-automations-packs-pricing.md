# Chunk 40 — Coda: automations, Packs, Cross-doc, pricing

Scope: automation rule engine, Pack extension system, Cross-doc sync, plan tiers. Sources: help.coda.io and coda.io/pricing (official, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown.

## 1. Automations [V]

- Structure: When (trigger) + Then (action), with optional If (condition) and unlimited And Then (sequential actions); rules get names and descriptions; per-rule On/Off toggle; optional expiration date after which the rule disables itself.
- Triggers: Row changed (only manually/button/API-edited columns; formula columns, canvas-column edits, and comments never trigger), Time-based (hourly 1/2/4/6/8/12h, daily, weekly, monthly — monthly skips the 29th-31st in short months), Form submitted, Webhook invoked (POST to a URL).
- Actions: add/modify/delete/duplicate rows, duplicate pages, notify in-doc, push buttons, change control values, Pack actions (Slack, Gmail) — actions can be written as formulas.
- Step 1 Result: formula reference to the rows matched by the When step, usable in If/Then/And Then.
- Identity: run as Automation Bot (editable by any editor; shared Pack accounts only) or as yourself (owner-only editing; required for private Pack accounts; ownership transferable via "Claim rule ownership").
- Testing/ops: Test rule button (random row — manual live test recommended for row triggers), per-rule Activity audit trail with error details; documented error classes: formula-set columns (unable to modify row), disabled buttons, timeouts on 100+ row batches (move logic into a button), private-Pack access, and no automation-triggers-automation (loop prevention; use And Then chains).
- Quotas: the help article states Free/Pro tiers have a monthly per-doc automation quota and Team/Enterprise do not [V]; the current pricing page says Business has unlimited automations [V] — tier names differ between the two pages (recorded as a docs/pricing drift, both retrieved 2026-11-29). [D]
- Cross-doc row changes trigger automations only after a sync-table re-sync.
- No doc-wide aggregated activity view (per-rule only).

## 2. Packs [V]

- Packs are Coda's extension system supplementing core building blocks; Coda-made and community-made (600+ cited); four uses: Pack sync tables (live external data), Pack buttons (actions), Pack column formats (data from URLs), Pack formulas (type the Pack name in the formula builder).
- Pack Marketplace: individual Pack purchases separate from tier-bundled Packs; some Packs free for all tiers.
- Security designed "from the ground up" (dedicated article, not fetched [U]); private vs shared Pack accounts govern automations.
- Deprecation process: advance email notice, find-alternative guidance, Enterprise Pack-approvals tab lists org usage per doc, "Keep un-synced rows" toggle preserves current data after a sync stops.
- Build-your-own Pack platform exists.

## 3. Cross-doc [V]

- Cross-doc (itself a Pack) copies table data from a source doc into a sync doc: one-to-many distribution (roadmap into trackers, roster into docs); `/cross-doc` or Insert > Packs.
- Only base tables are listed as sources; a filtered view can be chosen under Advanced. Source-base-table filters are disregarded on sync (all rows sync); collaborative filters on a source view do apply to the sync; personal filters (filter bar, personal controls) do not.
- Sync filters apply at sync time and keep rows out of the sync doc entirely (performance + security), unlike secondary view filters that merely hide rows.
- Column inclusion selectable for base-table sources; view-sourced syncs inherit the view's visible columns; "Add newly found columns" option; subitems toggle; "ghost rows" (faded parents) appear when a subitem matches a filter but its parent does not.
- Refresh: manual, hourly, or daily automatic.

## 4. Pricing (coda.io/pricing) [V]

- The pricing page is now branded "Superhuman Docs" (Coda's current identity) — plan names/scope may reflect the merged product. [D as retrieved]
- Free $0: collaborative docs, connected tables/views/forms, formulas and automations, Docs AI trial, MCP trial, Grammarly/Go trials.
- Pro $12/month: unlimited doc size, AI write/edit/ask (Beta), AI trackers/pages/views (Beta), MCP with Claude, 30-day version history, hide pages, custom icons/branding/domains.
- Business $33/month: unlimited automations, unlimited version history, private folders, subfolders, doc and page locking, cross-doc sync and actions, group trainings.
- Enterprise (custom): SAML SSO, SCIM, AI admin controls, governance, audit events, SOC 2 Type 2, HIPAA.
- Whether prices are per doc-maker or per member is not stated in the fetched content. [U]

## 5. Proposal-marked Learning Hub hints

- (proposal) "Take actions as Bot vs owner" with claimable ownership makes automation authority explicit and transferable.
- (proposal) Sync-time filters (data never arrives) vs view filters (data hidden) is a security-relevant distinction worth copying verbatim into any sync design.
- (proposal) A documented Pack deprecation playbook (notice, usage inventory, keep-un-synced-rows) treats extensions as a lifecycle, not a store.
- (proposal) Forbidding automation-triggered automations while offering And Then chains is a simple loop-safety rule.

## 6. Proposed acceptance checks

- [ ] A formula-column change never fires a row-changed automation.
- [ ] A personal filter on a source view does not restrict the Cross-doc sync; a collaborative filter does.
- [ ] A webhook POST fires the automation; an expired rule shows toggled off.
- [ ] Automation Bot cannot use a private Pack account.

## 7. Overlap with delivered chunks

- Duplicates: trigger/action automations overlap Airtable-style concepts (chunk 41 pending) and Tana events (24/26); sync tables overlap Capacities Readwise-type integrations; pricing-tier structure overlaps all prior pricing chunks. Distinct semantics counted: trigger exclusions (formula columns/comments), automation identity model + ownership claiming, Step 1 Result, sync-vs-view filter semantics with ghost rows, Pack marketplace + deprecation lifecycle, monthly-quota vs unlimited tiering, Superhuman Docs rebranding state.

## 8. Sources

- https://help.coda.io/hc/en-us/articles/39555778179853-Automations-in-Coda [V]
- https://help.coda.io/hc/en-us/articles/39555769996429-Overview-Use-Packs-in-Coda [V]
- https://help.coda.io/hc/en-us/articles/39555763704461-Set-up-Cross-doc-sync-tables [V]
- https://coda.io/pricing [V]
