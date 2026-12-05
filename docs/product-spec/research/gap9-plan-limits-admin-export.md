> CAUTION: docs only, nothing tested. Anytype nonrenewal, Notion admin and export, Reader full export. Obsidian plan and storage items overlap obsidian-inventory-05-sync.md and get credit only where distinct. Notion pricing columns are ambiguous, so no prices are stated from this. An export listing is not proven round-trip recovery. Reader index-only evidence keeps the earlier completeness limits.

# Learning Hub research: Gap 9 chunk 1 — Plan limits, workspace/team admin, full export

Area: gap 9. Only mechanics missing from earlier chunks are documented here; the overlap section lists what earlier chunks already own. Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary sources: official Anytype pricing page and docs, official Notion Help and pricing page, official Obsidian pricing and Sync help pages, plus the already-fetched Readwise Reader docs (Exporting FAQ). Hosted pages: no version pin available; retrieved 2026-11-29. Anytype memberships doc shows "Last updated 3 months ago" as displayed. [V][D]
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29): batch 1 (anytype.io pricing, Anytype memberships doc, Notion export, Notion workspace settings): 01:15:36.489–01:15:36.856 (0.37 s, 4 pages). Batch 2 (Obsidian pricing, Obsidian Sync plans, Notion pricing): 01:15:36.857–01:15:37.482 (0.63 s, 3 pages). [V]
- Notion's pricing page rendered with columns detached from headers in extraction; only rows whose values could be attributed unambiguously are claimed [V]; one row is flagged ambiguous inline. Nothing was inaccessible.

## 2. Plan limits

### 2.1 Anytype membership tiers (official pricing + docs)

- Four tiers with remote-storage and shared-channel limits: Free (100 MB remote storage, 10 shared channels, unlimited private channels), Plus ($4/mo: 1 GB, unlimited shared), Pro ($8/mo: 10 GB), Ultra ($16/mo: 100 GB). ANY ID handle unlocks at paid tiers with symbol-length floors per tier (9+/7+/5+). Business offering: SSO, admin panel, self-hosting. [V — anytype.io/pricing]
- Documented consequences of non-renewal: the global name is released one or three years after first purchase (depending on membership kind); all shared-space participants get a popup with Delete or Export options, and only export-then-reimport preserves access (unsynced); encrypted backups on the Anytype backup node are deleted after 30 days. Exceeding storage limits stops sync through the backup node; local sync/storage continues. [V — memberships doc]
- Discount mechanics: 50% for active contributors, 50% for students/faculty; self-hosters manage their own viewer/editor limits. [V — memberships doc]

### 2.2 Obsidian licensing and Sync plan limits (official pricing + help)

- The app itself is free without limits; the pricing FAQ states a commercial license is not required even for work use ($50/user/year optional, supports development; Catalyst $25 one-time for beta access). Add-on services are priced per unit: Sync $4/user/month (annual), Publish $8/site/month (annual). 40% education/nonprofit discount on Sync and Publish; 7-day refunds on Sync/Publish only. [V — obsidian.md/pricing]
- Sync plan ladder: Standard (1 synced vault, 5 MB max file, 1 GB total, 1-month version history) vs Plus (10 vaults, 200 MB max file, 10-100 GB, 12-month version history); devices unlimited on both. [V — help/sync/plans]
- Storage accounting: version history and attachments count toward the account-wide limit; hitting the limit stops syncing until a prune. Downgrade mechanics: vault count must fit the lower tier; attachments linger in version history up to two weeks, so the documented fast downgrade path is a fresh remote vault (losing version history), or waiting out the two-week purge to preserve it. [V — help/sync/plans]

### 2.3 Notion plan limits (official pricing page)

- Per-seat ladder: Free $0, Plus $10/seat/mo, Business $20/seat/mo, Enterprise custom. File uploads: 5 MB on Free, 5 GB on paid plans. File storage: 512 MB (Free), 256 GB + 5 GB per added seat (Plus), 512 GB + 10 GB per added seat (Business), custom (Enterprise). [V — notion.com/pricing; D — page as rendered 2026-11-29]
- A history row shows "7 days" and "30 days" values, but the extraction detached it from plan columns; attribution is ambiguous and not claimed. [U]
- Enterprise-tier features documented: SAML SSO, user provisioning (SCIM), audit log, granular database permissions, private teamspaces, domain verification/management, security/compliance connections (DLP, SIEM), zero data retention with LLM providers; AI usage metered in per-seat monthly credits with admin-purchasable top-ups. [V — notion.com/pricing]

## 3. Workspace/team admin

### 3.1 Notion workspace administration (official help)

- Settings search with permission-aware results (members only see settings they can access). Sidebar presets: admins choose which tabs new members get automatically. [V — workspace-settings]
- Allowed email domains: people with matching domains are prompted to join as members (or owners on Free Plan); new domains must already exist among members' email domains. [V]
- Member export: Business/Enterprise can export a member CSV (email, name, role, permission groups, user ID). [V]
- Security toggles by plan: page access requests from non-members (all but Enterprise), member-request toggles (Plus+); Enterprise-only: disable publishing sites/forms (takes live ones down), disable duplicating pages to other workspaces, disable export. Workspace deletion is permanent, requires typing the workspace name, and deletes for everyone including private pages. [V]

## 4. Full export

### 4.1 Notion export (official help)

- Per-page/database: PDF (Business/Enterprise add include-subpages zip; custom emoji excluded; a failed PDF export falls back to HTML), HTML (optionally including comments, resolved and unresolved), Markdown & CSV (databases become CSV with Markdown subpages; callouts export as HTML). Database exports capture only the current or default view, not all views. Form views cannot be exported. [V — export-your-content]
- Workspace export: HTML/Markdown/CSV (Business/Enterprise add PDF); a workspace owner's full export includes every teamspace, even private teamspaces they have not joined; other people's private pages are excluded by default; no teamspace can be excluded, and a teamspace's Disable page exports setting blocks single-page exports only, not the full export. Includes a locally-linked sitemap (index.html). Delivery: email link expiring after 7 days, processing up to 30 hours; desktop/web only; the export cannot be re-uploaded to recreate the workspace. [V]
- Enterprise beta: an admin API to start workspace/teamspace exports programmatically and check completion (requires an admin bot and token set up by an organization owner). [V]

### 4.2 Readwise Reader full export (official docs, fetched earlier, never chunked)

- Account-level exports from the profile page or command palette: full-content ZIP of uploaded files and saved articles (generated asynchronously, emailed download link), library CSV, subscriptions OPML. Document-level: annotations export to Markdown with an editable Jinja2 template (variables: url, tags, title, author, summary, category, image_url, site_name, document_note, highlights), per-tag export with print option, and Print-with-annotations to PDF (web only). [V — reader docs faqs/exporting, retrieved 2026-11-29]

### 4.3 Obsidian's no-export-needed model

- The pricing FAQ states data is stored locally on the device and inaccessible to Obsidian; the app collects no telemetry. Full export is trivially the local folder; no first-party export feature was found in the pages fetched. [V — pricing page]

## 5. Proposed Learning Hub design (proposal, not source documentation)

Per-capability data-model hints. All of section 5 is proposal.

- Plan limits as named, countable resources (remote storage GB, shared-space count, synced-vault count, max file size, version-history depth) rather than feature flags alone; Anytype and Obsidian both publish exact numbers. [I — informed by 2.1, 2.2]
- Publish downgrade/non-renewal semantics as part of the plan contract: what happens to names, shared spaces, backups, and sync when payment lapses (Anytype documents this unusually completely). [I — informed by 2.1]
- Version history and attachments counting toward storage limits is a billing-relevant accounting rule users hit in practice; the prune workflow and downgrade friction belong in the design, not just the FAQ. [I — informed by 2.2]
- Export contract decisions to copy deliberately: owner's full export includes unjoined private teamspaces but not others' private pages; export-disable settings scope to single pages only; async generation with an expiring email link; a sitemap for navigability; honest "cannot re-import" statement. [I — informed by 4.1]
- An admin-API export path for scheduled compliance exports (Notion's Enterprise beta) as the automation counterpart to manual export. [I — informed by 4.1]
- Local-first removes the export problem entirely (Obsidian); when cloud state exists, a full-content ZIP plus structured CSV/OPML sidecars (Reader) is the workable pattern. [I — informed by 4.2, 4.3]

## 6. Acceptance checks (proposed tests only)

- [ ] Each plan tier lists exact numbers for storage, shared-space count, file size, and version-history depth. (Tests 2.1, 2.2)
- [ ] Non-renewal produces the documented sequence: name release timer, Delete/Export prompt for shared spaces, backup deletion after 30 days, local-only sync over limit. (Tests 2.1)
- [ ] A full workspace export includes unjoined private teamspaces, excludes others' private pages, arrives as an expiring emailed link, and states it cannot be re-imported. (Tests 4.1)
- [ ] Disabling exports blocks single-page export but not the owner's full export. (Tests 4.1)
- [ ] A database export captures only the chosen view. (Tests 4.1)

## 7. Overlap with already delivered chunks (credited, not re-documented)

- Pricing tiers: quizlet-02, mochi-02 (incl. AI quotas), duolingo-01 (Super/Max), brainscape-01 (Pro limits), busuu-01 (Premium/Premium Plus gating), coursera-edx-01 (180-day payment validity) own their products' tiers; this chunk adds Anytype, Obsidian, Notion only.
- Team admin: anytype-03 (space roles ladder), quizlet-02 (classes, teacher/student) covered; new here: Notion workspace administration and member CSV export.
- Full export: logseq-06 (Logseq export scope x format matrix), gap8-01 (Anki .apkg/.colpkg export semantics), mochi-01 (`.mochi` export) covered; new here: Notion export, Reader full export, Obsidian's local-files model.
- E2EE framing: anytype-04 and the Obsidian sync chunk own it; Obsidian's AES-256 Sync claim is not repeated beyond plan-limit context.
- Wonderspace accounts chunk: separate product's account model; no overlap.

Distinct content in this chunk: Anytype's tier numbers with non-renewal contract (name release, Delete/Export prompt, 30-day backup deletion), Obsidian's free-core licensing model with optional commercial license and Sync plan ladder with storage accounting and downgrade friction, Notion's per-seat storage/upload numbers and Enterprise control list, Notion workspace admin mechanics (allowed domains, member CSV, security toggles, deletion ritual), Notion's export contract (teamspace inclusion, expiring links, no re-import, admin-API export beta), Reader's full-content ZIP/CSV/OPML and Jinja2-templated annotation export.

## 8. Source ledger (exact URLs)

No version pin available; retrieved 2026-11-29:

1. https://anytype.io/pricing/
2. https://doc.anytype.io/anytype/resources/memberships ("Last updated 3 months ago" as displayed)
3. https://obsidian.md/pricing
4. https://obsidian.md/help/sync/plans
5. https://www.notion.com/pricing
6. https://www.notion.com/help/export-your-content
7. https://www.notion.com/help/workspace-settings
8. Readwise Reader docs Exporting FAQ via https://docs.readwise.io/reader/llms.txt (retrieved 2026-11-29)
