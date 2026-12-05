> CAUTION: Craft seats and export, Airtable counting and billable permissions, Coda doc limits and export, RemNote groups. Airtable failure counting is already in the earlier Airtable chunk (zero credit despite the novelty claim). Coda figures are that page envelope only. Per-table CSV does not prove there is no other whole-base export. The AppFlowy forum post has unverified authorship and is historical only. No prices as decisions.

# Chunk 45 — Gap 9: plan limits, team admin, full export (lane deltas)

Scope: gap 9 deltas (plan limits, team admin, full export) for RemNote, Roam, Tana, Capacities, Heptabase, AFFiNE, AppFlowy, Coda, Craft, Airtable. Obsidian skipped (covered by the Logseq/Anytype worker's gap-9 chunk per main). All sources official/primary except where tagged. Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown. Products whose delivered chunks already cover gap 9 (Roam 21/22, Tana 27/28, Capacities 33/34, Heptabase 36, RemNote 16/17) are not re-covered; only new deltas below.

## 1. Craft plans and limits (first Craft pricing coverage) [V]

- Starter (Free): 1,500 content blocks, 1 GB storage, 25 MB/file, 7-day version history, 15 AI credits.
- Plus: $96/yr or $10/mo — unlimited docs, 10 spaces, 1 TB per space, 5 GB/file, 30-day history, 50 AI credits/mo, custom domains, share analytics.
- Education: free with school email; 5 spaces, 50 GB/space, 2 GB/file; Plus features minus custom domains, share analytics, Max AI model; one-time 15 AI credits.
- Family: $180/yr or $18/mo, up to 6 members, 5 shared family spaces; personal non-commercial use only; each member's own account upgraded to Plus; shared family spaces are created from Team Settings, not My Spaces.
- Team: $60/member/yr or $6/member/mo, 3-99 members, up to 25 shared team spaces; adding a seat beyond allocation bills immediately pro-rata, but removing a member does NOT lower the price automatically — support contact required to reduce seats.
- Base prices in USD with regional pricing; legacy Pro tier grandfathered; a cancel-subscription article titled "Cancel your Craft subscription while keeping all your data" exists (title-level evidence only [V]).

## 2. Craft export [V]

- Per-document formats by platform: macOS/iOS/Web get PDF, Word (.docx), Image, Markdown, TextBundle (md + assets), Email; Windows lacks Word and Email.
- PDF options sheet: paper size, font size, title/page-number/watermark/tags toggles (watermark default ON), per-subpage new page, style, dark mode; settings remembered per last export; sidebar Table of Contents is never exported.
- Collection export (Mac/iOS only): one Markdown file per item with properties as YAML frontmatter (multi-select/relation/person as lists, empty skipped, media excluded), plus an index.md table of the whole collection and per-item .assets folders; CSV alternative; on Web/Windows collections export as CSV only.
- Bulk export (Mac/iPad): multi-select documents → Markdown/TextBundle/PDF. Daily-notes export (Mac/iOS): all or a date range, days without notes skipped.
- Tables to Excel go through Word copy/paste; sharing vs exporting is an explicit documented distinction (Share Links to collaborate, Public Links to publish).

## 3. Airtable plan limits [V] (article "Last updated 1 month ago" [D])

- Free: 1,000 records/base, 1,000 API calls/workspace/month, 1 GB attachments/base, 2-week revision+snapshot history; unlimited read-only collaborators but max 5 Editor/Creator and 50 Commenter collaborators.
- Team ($24/$20 per collaborator/mo): 50,000 records/base, 100k API calls/workspace/month, 20 GB attachments, 1-year history.
- Business ($54/$45): 125,000 records/base, unlimited API calls, 100 GB attachments, 1-year history, admin panel, two-way sync.
- Structural caps (all plans): 1,500 bases/workspace, 1,000 tables/base, 1,000 views/base, 500 fields/table; record limits are cumulative across tables in a base.
- Billing granularity: Team bills Commenter-and-up workspace/base collaborators (incl. interface Editor/Commenter collaborators); Business bills Editor-and-up and includes commenters free.
- Trials/discounts: first workspace auto-gets a 14-day Team trial (adding a payment method during trial auto-converts to paid); .edu users get a 120-day trial; student plan free Team 6-24 months minus Run-a-script/premium forms; non-profit 50% off Team; Business/Enterprise require private (non-Gmail-class) email domains; Free-plan workspaces cannot transfer ownership (paid-only).
- AI credits per plan: Free 500/editor/mo, Team 15,000, Business 20,000, Enterprise 25,000 per paid user/mo.
- Automation-run housekeeping: limits reset on the 1st of the month regardless of billing date; unused runs don't carry over; failed and canceled runs count (cross-ref chunk 42).

## 4. Airtable export [V]

- CSV export is per grid view, per table; exporting an entire base as one file is explicitly not supported on the cited page [V — scoped statement].

## 5. Coda doc limits (exact numbers; resolves chunk 40's quota drift) [V]

- Objects/rows: Free SHARED docs capped at 50 objects (pages/tables/views/controls/canvas buttons/canvas formulas — table buttons and table formulas don't count) and 1,000 rows incl. hidden rows; personal unshared docs unlimited; Pro/Team/Enterprise unlimited.
- Over-limit path: 14-day grace with warnings, then the doc locks read-only; Coda does not delete content; upgrades apply new limits immediately.
- Attachments: Free 1 GB/doc and 10 MB/file; Pro 5 GB/doc, 250 MB/file; Team/Enterprise unlimited per-doc.
- Version history: Free 7 days doc-level; Pro 30 days pages+docs; Team/Enterprise unlimited.
- Automations (per doc per month): Free 35 time-based + 100 event-based; Pro 100 + 500; Team/Enterprise unlimited. Event-based = row changed, form submitted, webhook invoked. (Chunk 40 recorded only "monthly per-doc quota" with tier-name drift; these are the exact figures from the doc-limits article, same retrieval date.)
- AI credits: Pro 2,000 / Team 6,000 / Enterprise 12,000 per Doc Maker/month, pooled workspace-wide; a la carte credit packages purchasable without upgrading.
- Sync tables: Free max 100 rows per sync table incl. Cross-doc, manual refresh only; Pro 10,000 rows + daily auto refresh; Team/Enterprise 10,000 rows + hourly.
- Hard technical ceilings, all plans: 325 MB formula-calculation limit (exceeding it pauses formulas, buttons, automations, syncs until reduced); docs over 125 MB (excluding attachments) lose API access and can't be new Cross-doc sources; 2,048-character URL-parameter limit for pre-filled forms and webhook automations.
- API rate limits (plan-independent, per user across docs): reads 100 req/6 s; writes 10 req/6 s; doc-content writes 3 req/10 s; list docs 4 req/6 s; analytics 100 req/6 s.

## 6. Coda export [V]

- Per-doc: copy/paste (canvas + tables), print pages, export doc or pages as PDF, per-table Download as CSV, external embed as a living auto-updating copy.
- Full export: Account Settings > Advanced > Export My Data generates .txt and .csv files for docs you OWN only; workspace-wide export of others' docs is not offered except to Enterprise org admins via the Admin API. Slow-export factors: >50 pages, embedded Miro/Figma files; re-login resets a stuck export queue.

## 7. RemNote Groups (team-admin delta) [V, D 2026-08-21]

- Groups are read-only shared spaces (Shared Knowledge Bases are the co-editing alternative); private = email invitation only, unlisted = invite link (revocable by switching to private, which kills the link immediately).
- Admin model is creator-only: the group Admin can remove members; more granular roles are announced as planned, not shipped [D].
- Save-copy flow: shared docs open as preview with a flashcard practice strip; saving copies into your KB as an ordinary document, with a choice of flashcards arriving active or paused; re-sharing pushes updates. Referral: inviting a non-user earns both sides a free month of Pro.

## 8. AppFlowy and AFFiNE export (scoped)

- AppFlowy: the vendor's official forum states (2024-12-03 [D]) that export is Markdown or CSV one page at a time, with no whole-workspace export; a separate forum reply announces bulk export intent [V — official vendor forum, dated; current state unverified against docs, no docs page found]. [U on current state]
- AFFiNE: no export documentation found in the official pages fetched (docs.affine.pro sections used for chunk 37; searches surfaced only blog/third-party pages) [U — absence in fetched pages].

## 9. Proposal-marked Learning Hub hints

- (proposal) Craft's asymmetric seat billing (instant charge to add, support ticket to reduce) is the anti-pattern to avoid; publish both directions' mechanics.
- (proposal) Coda's shared-vs-personal limit split makes the free tier genuinely unlimited solo and only meters collaboration — a cleaner free-tier shape than record caps.
- (proposal) Hard technical ceilings (Coda's 325 MB calc limit, 125 MB API cutoff) documented with user-facing recovery steps beat silent degradation.
- (proposal) RemNote's active-or-paused flashcard choice at save-copy time is a learning-specific import decision worth copying.
- (proposal) RemNote's read-only groups + save-copy + re-share loop is a no-merge-conflict collaboration model for study content.

## 10. Proposed acceptance checks

- [ ] A Craft Team plan over-seat invite bills immediately; member removal leaves the seat count unchanged until support intervenes.
- [ ] Airtable: a base with two 25,000-record tables hits the Team limit exactly as a single 50,000-record table does.
- [ ] Airtable: whole-base single-file export is absent; only per-table CSV exists.
- [ ] Coda: a Free shared doc over 50 objects locks read-only after 14 days with content intact.
- [ ] Coda: a 126 MB doc (excluding attachments) refuses API calls with the documented Statistics-panel message.
- [ ] RemNote: switching an unlisted group to private immediately kills its invite link.

## 11. Overlap with delivered chunks

- Duplicates: Airtable automation unique/run limits table is chunk 42's (only the reset-on-the-1st/carryover/failed-runs-count housekeeping is new); Coda pricing tiers and automation quota drift are chunk 40's (§5 supplies the exact numbers and cites the drift resolution); RemNote pricing/discounts stay in chunk 17 (classroom licenses already noted there); Craft document/publish mechanics stay in chunk 41. Roam (21/22), Tana (27/28), Capacities (33/34), Heptabase (36) gap-9 areas are already delivered — nothing re-counted.
- Distinct semantics counted: Craft's full plan matrix + export matrix + seat-billing mechanics, Airtable's per-tier records/API/storage/history numbers + structural caps + billable-permission rules + trial/discount machinery + per-table-only export, Coda's exact doc-limit envelope + 325/125 MB ceilings + owner-only Export My Data + Admin-API org export, RemNote's group admin model + save-copy flashcard choice, AppFlowy's per-page-only export statement.

## 12. Sources (measured times, 2026-11-29 ~01:19-01:21 EET)

- https://support.craft.do/en/account-and-subscription/subscription-plans/plans-and-pricing [V] (search 255 ms; fetch batch 179 ms)
- https://support.craft.do/en/import-and-export/export/document [V] (same batch)
- https://support.airtable.com/articles/2277136852-airtable-plans-overview [V, "Last updated 1 month ago" D] (search 262 ms; same batch)
- https://help.coda.io/hc/en-us/articles/39555760015757-Overview-Doc-limits [V] (search 235 ms; same batch)
- https://help.coda.io/hc/en-us/articles/39555767136013-Overview-Export-data-from-Coda [V] (fetch batch 178 ms)
- https://help.coda.io/hc/en-us/articles/39555798022797-Doc-limits-on-Free-plan [V] (same batch)
- https://help.remnote.com/en/articles/8119315-groups [V, dated 2026-08-21] (fetch batch 179 ms)
- https://forum.appflowy.com/t/hi-690610941871652954-we-currently-do-not-support-this-feature-at-the-moment-we-only-support-exporting-markdown-or-csv-files-one-page-at-a-time/3186 [V — official vendor forum, post dated 2024-12-03] (same batch; search 229/261 ms)
- AFFiNE export: not found in official docs pages fetched [U] (search 260/282 ms)
