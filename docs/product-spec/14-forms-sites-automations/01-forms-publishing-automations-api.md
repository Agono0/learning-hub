# 14. Forms, public sites, automations, integrations and API

Baseline checked at commit 37105ab. `[x]` exists, `[~]` partial, `[ ]` not built, `[unverified]` not backed by research. No automation engine, form builder or site publisher exists in `packages/core/src` today. What does exist: `plugin.ts` contribution points (MCP tools, CLI commands, palette actions, dashboard widgets), the MCP, CLI and server apps, ICS import and export, and the share-channel publish path.

## 14.1 Forms

- **FRM-001** A form is a view of a database that writes rows. It has no separate data store.
  - [ ] Each form field maps to one database property.
  - [ ] Property types not safe for anonymous input (formula, rollup, created by) are not offered.
- **FRM-002** Form fields: title, help text, required flag, default value, and a visibility rule that depends on another answer.
  - [ ] Visibility rules are evaluated in the browser and again on the server. A hidden required field is not required.
- **FRM-003** Submissions validate on the server with the same property schema as the editor.
  - [ ] Text length, number range, select option membership, date format.
  - [ ] A rejected submission returns per-field errors.
- **FRM-004** Anonymous forms need spam control.
  - [ ] Rate limit per IP and per form. `[unverified]` limits.
  - [ ] A honeypot field and an optional challenge.
- **FRM-005** The confirmation page and an optional redirect are configurable. A redirect target is restricted to https URLs.
- **FRM-006** File upload fields have size and type limits and are scanned or served from a separate origin. `[unverified]` scanning approach.
- **FRM-007** A closed form says so and does not accept writes. Closing is by switch, date or response count.
- **FRM-008** Responses never expose other responses to the submitter.
- **FRM-009** Learning use: a form can create flashcards from a teacher-supplied template (front, back, tags). Entries land as drafts for review before they join a deck.

## 14.2 Public pages and sites

- **PUB-001** Publishing is separate from link sharing (PRM-013) and is off by default.
  - [ ] A confirm step states that anyone on the internet can read the page.
  - [ ] The default after confirming is read-only with search engine indexing off.
- **PUB-002** What publishes: page content, the sub-pages the user ticks, and files embedded in them. Nothing else.
  - [ ] A pre-publish checklist lists every sub-page, database and attachment that will become readable.
  - [ ] Linked databases publish only the rows visible in the published view (PRM-033).
- **PUB-003** Private references in a published page show as plain text, not as links, so private titles do not leak. `[unverified]` how competitors handle this.
- **PUB-004** A published page has an unpublish switch that takes effect immediately and a cache purge.
- **PUB-005** Custom domains need domain ownership proof (DNS record) and managed TLS. Out of scope for the first release.
- **PUB-006** Do not copy the property-based publish behavior seen in the Logseq research. The public versus publish property conflict in `research/logseq-inventory-06-publishing-export.md` is unresolved, so it is not a basis for any rule here.
- **PUB-007** Static export of a site is a separate item from hosted publishing.
  - [ ] Output is plain HTML plus assets with relative links, usable without our servers.
- **PUB-008** Published pages ship `noindex` unless the owner enables indexing, and set a restrictive referrer policy.
- **PUB-009** Wikis: a wiki is a page tree with an owner list, a verified or stale marker per page and a review interval. `[unverified]` demand, no research backs this yet.

## 14.3 Automations

- **AUT-001** An automation is a trigger, optional conditions and an ordered list of actions. It has an owner and runs with that owner's permissions, never more.
  - [ ] The run record states which principal it ran as.
  - [ ] If the owner is removed, the automation pauses.
- **AUT-002** Triggers: row created, row property changed to a value, date reached, form submitted, card due count above a threshold, review session finished, webhook received, manual button.
  - [ ] Each trigger has a documented payload shape with a schema.
  - [ ] "Property changed" fires only on user and API edits, not on edits made by automations, unless a flag allows it.
- **AUT-003** Actions: set property, create row, create page from template, send notification, send email, call webhook, add card to deck, run an AI step.
  - [ ] Each action declares its side effects and whether it can be undone.
- **AUT-004** Loop protection: an automation chain has a depth limit and a per-minute run cap.
  - [ ] Hitting a limit pauses the automation and tells the owner.
- **AUT-005** Failure handling: retries with backoff for transient errors, a dead-letter state for permanent ones, and a visible run history.
  - [ ] Run history keeps inputs, per-step result and error text for 30 days. `[unverified]` retention.
- **AUT-006** Runs are idempotent where an action allows it. Webhook triggers carry an idempotency key.
- **AUT-007** Quotas: a plan limit on runs per month, shown in the UI before the limit is hit. `[unverified]` numbers. Pricing and quota behavior in the Coda notes is unsettled, so do not copy it.
- **AUT-008** AI steps are opt-in per automation, and their output goes to a draft, not straight into shared content.
- **AUT-009** A dry run shows what would change without changing it.
- **AUT-010** Where runs execute: local-first runs on the device only while the app is open. Server-side runs need the worker and are labeled "runs in the cloud". `[unverified]` whether a cloud runner will exist.

## 14.4 Integrations and webhooks

- **INT-001** Each integration has a connect screen that lists the scopes it needs in plain words and a disconnect that revokes the token.
- **INT-002** Tokens are stored encrypted and never returned to the client after saving. Secrets are never put in URLs.
- **INT-003** Outgoing webhooks are signed with an HMAC and include a timestamp so receivers can reject replays.
  - [x] `signed-request.ts` exists in the worker as a reference for request signing.
  - [x] `constantTimeEqual` and HMAC helpers exist in `crypto-sync.ts`.
- **INT-004** Incoming webhooks verify a signature or a secret path token and bound the body size.
  - [x] `bounded-body.ts` in share-channels bounds reads.
- **INT-005** Outgoing requests go through the pinned-fetch host policy, so a webhook cannot be aimed at a private network address.
  - [x] `host-policy.ts` exists. Add a test for private ranges and redirects.
- **INT-006** Calendar: see CAL-006. Email-to-page and web clipper are separate items with their own entries once research lands.

## 14.5 Public API, CLI and MCP

- **API-001** One versioned API surface backs the web app, CLI and MCP tools. Breaking changes need a new version.
  - [~] CLI, MCP and server apps exist. Write down the shared contract and check for drift.
- **API-002** API keys are scoped (read, write, admin) and per workspace, can be revoked and show last use.
- **API-003** Every list endpoint paginates with a cursor and a bounded page size.
  - [x] `rowLimit` caps at 10,000. Lower the API default and document it.
- **API-004** Rate limits return a standard status and a retry hint.
- **API-005** Errors have a stable machine code and a human message, and never include stack traces or internal paths.
- **API-006** A plugin can add MCP tools and CLI commands only through the contribution interfaces in `plugin.ts`.
  - [x] Contribution types exist.
  - [ ] Document the trust boundary. Do not claim plugin isolation is a security boundary unless it is tested. Research on Logseq says its isolation is not a proven boundary either.
- **API-007** Agent safety: an MCP tool that mutates data states that in its description and honors the caller's role from PRM-003.
- **API-008** An OpenAPI description is generated from the same schemas the handlers validate with, so docs cannot drift. `[unverified]` tooling.

## 14.6 Additional acceptance criteria (gap 4 research)

Research input: `../research/gap4-forms-publishing-apis.md` (docs only, nothing tested). These are tests for our design, not claims about any vendor. We do not adopt any vendor limit number from it.

- **FRM-020** Field validation rules (required, min and max, pattern, option membership) live in the property schema and run for the editor, forms, API and import alike. One schema, one validator, tested on all four paths.
- **FRM-021** Input size limits are stated in bytes and characters separately in the docs and the API errors. A limit that is ambiguous in units is a defect. Pick one unit per limit and test with multi-byte Arabic text.
- **FRM-022** Form submission and API writes return the same error shape (API-005).
- **PUB-020** New published pages are not discoverable by search engines or an in-app directory until the owner enables it. We test the default instead of copying any vendor default, since the Coda default needs a current check.
- **PUB-021** Publishing asks which parts are included and shows the resulting public URL before it goes live.
- **PUB-022** Unpublished and deleted pages return the same not-found response.
- **AUT-020** Outgoing webhooks deliver at least once with retries and backoff, and receivers deduplicate by delivery id. We measure our own retry behavior in tests and publish the measured schedule, not a promise.
- **AUT-021** A failing webhook endpoint is disabled after repeated failures, the owner is notified and can re-enable it.
- **AUT-022** Webhook payloads carry change ids and a cursor so a consumer can fetch missed changes after downtime.
- **API-020** Rate limits are documented per key and per workspace, return a retry hint and are tested under load. Our numbers are chosen from our own capacity, `[unverified]` against any competitor.
- **API-021** Auth scopes for API keys and OAuth apps are least-privilege and listed on the consent screen (INT-001).
- **API-022** Plan quotas on API calls are visible in a usage endpoint and the UI (PLN-003).
- **API-023** If a vendor's docs show no REST API in the pages we fetched, that is a bounded unknown and never "no API" in our competitor notes.
