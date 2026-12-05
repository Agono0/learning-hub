# 05.17 Unlinked mentions and orphan pages

**Status:** reachable - `packages/core/src/links/dead-ends.ts` exists and the import graph reaches it; `packages/core/tests/dead-ends.test.ts` imports it; not driven in a browser.

Finding text that names a page without linking to it, and pages that nothing links to. KNW-060 to 094 own backlink analytics and suggestions at the index level; this file owns the unlinked mention scan, the link-it action, and the orphan and dead end lists with exact definitions.

Research: `../research/obsidian-inventory-01-links.md` (unlinked mentions), `../research/obsidian-inventory-04-graph.md` (orphans), `../research/logseq-inventory-03-journals-graph-search.md` (unlinked references). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `noteLinks` (line 61) holds typed links. No scan for plain text mentions exists and no orphan list exists.

### KNW-310 [ ] Unlinked mention scan rules

- **Parent / sub-features:** parent KNW-310. Children .1 match, .2 skip, .3 limits.
- **What it does:** A scan finds plain text that equals a page title or alias but is not linked.
- **Rules and edge cases:**
  1. A match is a whole word or phrase equal by the normalized form to a title or alias of another page.
  2. Titles shorter than 3 characters are never matched, so common short words do not flood results.
  3. Text inside links, code, quotes marked as source, and property values is skipped.
  4. The page itself is not matched against its own title.
  5. Matches are limited to the first 3 per page per title, with a count of more.
  6. A title shared by two pages lists both candidates for each match.
  7. The scan runs on demand per page and as a background job for the workspace, at most once a day.
  8. Pages the person cannot read are never scanned or shown.
- **Data:** `mention_findings(workspace_id, source_page_id, target_page_id, offset, state)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/mentions/scan`; emits `mentions.scanned`.
- **UI:** an unlinked mentions panel.
- **Repo placement:** `packages/core/src/links/unlinked-scan.ts` (new).
- **Dependencies:** KNW-001, KNW-290.
- **Acceptance:**
  - [ ] Short titles are skipped.
  - [ ] Links and code are skipped.
  - [ ] Two candidates are both listed.
- **Test plan:** match fixtures; skip tests; limit test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our scan rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Matching uses the Arabic folding rules and whole word boundaries by ICU, not by spaces only.

### KNW-311 [ ] Link it action

- **Parent / sub-features:** parent KNW-310. Children .1 one, .2 many, .3 undo.
- **What it does:** A person turns an unlinked mention into a link with one action.
- **Rules and edge cases:**
  1. Link it wraps the matched text in a link to the chosen target, keeping the typed text as the alias if it differs from the title.
  2. Link all for a target asks confirmation with the count and applies in one undo step.
  3. The action needs edit rights on the source page; pages without rights are listed and skipped.
  4. An ignore action hides one match and is remembered by source, target and offset text.
  5. Ignore for a target hides all future matches of that title on the page.
  6. A mention that changed since the scan is rechecked before linking and skipped if it moved.
  7. The result shows how many linked, skipped and ignored.
  8. A linked mention is removed from the list at once.
- **Data:** uses `mention_findings.state`.
- **API and events:** `POST /api/mentions/[id]/link`, `POST /api/mentions/[id]/ignore`; emits `mention.linked`.
- **UI:** buttons per row and a bulk action.
- **Repo placement:** `apps/web/src/components/links/UnlinkedMentions.tsx` (new).
- **Dependencies:** KNW-310.
- **Acceptance:**
  - [ ] Link all asks with a count.
  - [ ] Moved mentions are skipped.
  - [ ] Ignore is remembered.
- **Test plan:** link test; moved test; ignore test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our scan rules.
- **Baseline:** [~] Built on live scans and the existing tables, not on a stored findings table. The routes' rules live in `packages/db/src/repos/page-graph.ts` (`storedUnlinkedMentions`, `linkStoredMentions`, `linkStoredMention`); this PR adds `packages/core/src/links/link-mentions.ts` (plan, apply, ignores, link-all confirmation), which no route calls yet. The per-mention action in `POST /api/pages/:id/mentions` with `linkStoredMention`; link all in `POST /api/pages/:id/mentions/link-all` with `linkStoredMentions`; ignores in `POST /api/mentions/ignore` with `mention_ignores`; the panel actions in `LinksPanel.tsx`. The spec's `mention_findings.state` is not built and is not needed: findings are computed from the blocks on every read, so a stored copy could drift from the text it describes.
- **Arabic and RTL:** The alias keeps the typed Arabic form.

### KNW-312 [ ] Orphan page definition

- **Parent / sub-features:** parent KNW-310. Children .1 incoming, .2 exempt, .3 list.
- **What it does:** An orphan is a page that has no incoming links and no parent other than the space root.
- **Rules and edge cases:**
  1. Incoming links count typed links, block references and database relations from readable pages.
  2. A page with a parent page is not an orphan only because of the parent; the rule is about links.
  3. Daily pages, templates and pages in trash are exempt from the orphan list.
  4. A page created in the last 24 hours is exempt.
  5. The list sorts by created time, oldest first.
  6. A page with outgoing links but no incoming is still an orphan.
  7. The list shows the page title, space and created time, with an open and a link action.
  8. The orphan count shows in the workspace health panel.
- **Data:** computed from the link index.
- **API and events:** `GET /api/pages/orphans`; emits none.
- **UI:** an orphan list.
- **Repo placement:** `packages/core/src/links/orphans.ts` (new).
- **Dependencies:** KNW-001.
- **Acceptance:**
  - [ ] Daily pages are exempt.
  - [ ] Parent alone does not rescue.
  - [ ] New pages are exempt for 24 hours.
- **Test plan:** definition fixtures.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our scan rules.
- **Baseline:** [~] Core list exists in `packages/core/src/links/orphans.ts`; the API route and the list UI are not built yet.
- **Arabic and RTL:** Created times use the user calendar.

### KNW-313 [ ] Dead end page definition

- **Parent / sub-features:** parent KNW-310. Children .1 outgoing, .2 exempt, .3 action.
- **What it does:** A dead end is a page that links to nothing.
- **Rules and edge cases:**
  1. A page with no outgoing page links, references or relations is a dead end.
  2. Pages under 20 words are exempt, since they are stubs.
  3. External links do not count as outgoing.
  4. The list sorts by incoming count, highest first, because a much linked dead end is most worth expanding.
  5. Each row offers a suggested link list of up to 5 pages from the link suggester (KNW-070).
  6. Dead end and orphan are separate lists and a page can be in both.
  7. Exempt pages are listed in a collapsed group with the reason.
  8. The count shows in the workspace health panel.
- **Data:** computed from the link index.
- **API and events:** `GET /api/pages/dead-ends`.
- **UI:** a dead end list.
- **Repo placement:** `packages/core/src/links/dead-ends.ts` (new).
- **Dependencies:** KNW-001, KNW-070.
- **Acceptance:**
  - [ ] Stubs are exempt.
  - [ ] External links do not count.
  - [ ] Sort is by incoming count.
- **Test plan:** definition fixtures; sort test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our scan rules.
- **Baseline:** [~] Core list exists in `packages/core/src/links/dead-ends.ts`; the API route, the suggester wiring and the list UI are not built yet.
- **Arabic and RTL:** Word counting follows PGS-370 segmentation.

### KNW-314 [ ] Workspace link health panel

- **Parent / sub-features:** parent KNW-310. Children .1 metrics, .2 trends, .3 actions.
- **What it does:** One panel shows counts for broken links, orphans, dead ends and unlinked mentions.
- **Rules and edge cases:**
  1. Four counts show with a link to each list.
  2. Each count is exact and shows the time it was computed.
  3. A recompute action runs the scans and shows progress.
  4. A weekly line chart shows each count over the last 12 weeks, from stored weekly snapshots.
  5. Snapshots are taken on the first run each week and kept 52 weeks.
  6. The panel is visible to members with edit rights, not to guests.
  7. A target can be set per count by an admin, and a count over target is marked with a word.
  8. The panel never auto fixes anything.
- **Data:** `link_health_snapshots(workspace_id, week_start, broken, orphans, dead_ends, unlinked)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/links/health`; emits `links.health.computed`.
- **UI:** a panel with four counts and a chart.
- **Repo placement:** `apps/web/src/components/links/LinkHealth.tsx` (new).
- **Dependencies:** KNW-310 to KNW-313, KNW-294.
- **Acceptance:**
  - [ ] Counts show their compute time.
  - [ ] Snapshots keep 52 weeks.
  - [ ] No auto fix.
- **Test plan:** snapshot test; target test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our scan rules.
- **Baseline:** [~] Counts exist in `packages/core/src/links/link-health.ts` and `packages/core/src/links/health-scan.ts`; the panel UI, weekly snapshots and stored targets are not built yet.
- **Arabic and RTL:** The chart axes mirror in RTL and digits follow the setting.

### KNW-315 [ ] Suggested links for a page

- **Parent / sub-features:** parent KNW-310. Children .1 sources, .2 score, .3 accept.
- **What it does:** A page can show a few link suggestions built from shared tags, shared words and shared links.
- **Rules and edge cases:**
  1. Candidates come from pages sharing at least 2 tags, at least 1 outgoing link target, or at least 5 uncommon words.
  2. Uncommon words are words that appear in under 5 percent of pages.
  3. The score is 3 per shared link target, 2 per shared tag and 1 per 5 shared uncommon words, with a cap of 20.
  4. The panel shows up to 5 suggestions with the reason as a sentence.
  5. Accept inserts a link in a Related section at the end of the page, created if missing.
  6. Dismiss hides one suggestion for that page and is remembered.
  7. Suggestions are computed locally on the server and never sent to a third party.
  8. No suggestion is shown for pages the person cannot read.
- **Data:** `link_suggestion_dismissals(page_id, target_page_id)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/pages/[id]/suggested-links`; emits `links.suggestion.accepted`.
- **UI:** a related panel.
- **Repo placement:** `packages/core/src/links/suggest-links.ts` (new).
- **Dependencies:** KNW-001.
- **Acceptance:**
  - [ ] Cap is 20.
  - [ ] Accept creates a Related section.
  - [ ] Dismiss is remembered.
- **Test plan:** score fixtures; accept test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our scan rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Word statistics use ICU segmentation for Arabic.
