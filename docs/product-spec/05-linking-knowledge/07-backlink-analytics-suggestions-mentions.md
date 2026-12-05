# 05.07 Backlink analytics, link suggestions and unlinked mentions

**Status:** reachable - `apps/web/src/server/handlers/links/health/route.ts` exists and the import graph reaches it; `packages/core/tests/link-stats.test.ts` imports it; not driven in a browser.

The reading side of linking: what the link index can tell a user about their own vault, how the app proposes links the user did not make, and how a mention that is plain text becomes a link. KNW-001 owns the link index, KNW-002 the backlinks panel, KNW-004 rename safety, KNW-080 the graph data contract and KNW-087 orphans and unresolved targets. This file specifies the reports, the suggestion pipeline and the mention workflow without restating those entries.

Research: `../research/obsidian-inventory-01-links.md` (backlinks, unlinked mentions and the mention toggle), `../research/obsidian-inventory-04-graph.md` (graph counts and orphan display), `../research/capacities-inventory-02-linking-graph-dates.md` (object linking and backlink surfaces), `../research/anytype-inventory-02-queries-collections-views-graph.md` (graph and relation views), `../research/logseq-inventory-03-journals-graph-search.md` (graph and search surfaces). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `note_links` in `packages/db/src/schema.ts` (line 61) stores `fromNoteId`, `toNoteId`, `type`, `context` and `createdAt`, with an index on each side. There is no link count, no orphan query and no mention table.
- `packages/core/src/notes.ts` provides `wikilinkParse` and `extractBacklinks`, so backlinks are derived from note bodies at read time.
- `packages/core/src/knowledge-graph/` holds `content.ts`, `traversal.ts` (with `computeOptimalLearningPath`, `identifyCurriculumBottlenecks`, `suggestCrossDomainSyntheses`), `schema-distillation.ts` and `spatial-constellation.ts`. Those are learning-path and constellation functions, not link analytics.
- `packages/core/src/tasks/mentions.ts` parses `@name` mentions in task notes as plain text with `mentionConfigSchema` (`people`, `projects`, `onlyKnownNames`). It sends no notification and creates no link. There is no unlinked mention detector for pages.

### KNW-160 [ ] Backlink and link analytics report

- **Parent / sub-features:** parent KNW-002. Children KNW-160.1 per page counts, KNW-160.2 vault summary, KNW-160.3 per link type and context coverage.
- **What it does:** A report over the link index: for one page, how many distinct pages link to it, how many links in total, which link types are used and how many links carry a `context` note. For the vault, the distribution of in-degree and out-degree, the count of pages with no incoming link and the count of unresolved targets.
- **Rules and edge cases:**
  1. Counts are distinct by source page for in-degree and by target page for out-degree, and a page that links twice to the same target counts once in in-degree and twice in the raw link count, with both numbers labelled.
  2. A link to a trashed page counts as a link with state `trashed`, and a link to a missing target counts as `unresolved`; neither is dropped from the counts, and the report separates the three states.
  3. The vault summary counts a page as an orphan only when it has no incoming link and no parent page, so a child page is not reported as orphaned, and the orphan list links to the pages.
  4. Context coverage is the share of links that carry a non-empty `context`, shown as a count and a share, because the Zettelkasten rule in the schema makes context the point of a link.
  5. The report is computed from the index and states the time it was computed, and a report older than the last index write shows a stale marker with a refresh action.
  6. A workspace with no links shows an empty state that explains what a link is, not a zero table.
  7. A page with more than 500 backlinks shows the count and the first 500 in the panel with a "load more" that pages by source title, and the report keeps the true total.
  8. The report never includes a page the viewer cannot read; a shared page's counts exclude sources outside the viewer's access, and the panel says the count is limited to visible pages.
- **Data:** `link_stats(page_id, in_degree, out_degree, raw_in, raw_out, unresolved_in, trashed_in, context_links, computed_at)` as a materialized table refreshed on index write, or a computed query when the vault is small. New migration, number assigned at implementation.
- **API and events:** `GET /api/links/stats?pageId=`, `GET /api/links/stats/vault`; emits `links.stats.recomputed`.
- **UI:** a report panel with three state counts, a per-type breakdown, a context coverage row, an orphan list, a stale marker and a load more control.
- **Repo placement:** `packages/core/src/knowledge-graph/link-stats.ts` (new), `packages/db/src/repos/link-stats.ts` (new), handler `apps/web/src/server/handlers/links/stats/route.ts` (new), panel `apps/web/src/components/links/LinkStatsPanel.tsx` (new), tests `packages/core/tests/link-stats.test.ts` (new).
- **Dependencies:** KNW-001, KNW-002, KNW-087, PGS-021.
- **Acceptance:**
  - [ ] In-degree counts distinct sources and raw counts every link, both labelled.
  - [ ] Trashed and unresolved targets are counted in their own state.
  - [ ] A child page is never reported as an orphan.
  - [ ] A page over 500 backlinks keeps its true total in the report.
- **Test plan:** unit tests with a fixture of 6 pages and 9 links covering duplicate links, a trashed target and an unresolved target; permission test with a source outside the viewer's access; stale marker test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (backlink counts and unlinked mentions, fetched 2026-11-29), `../research/obsidian-inventory-04-graph.md` (orphan display).
- **Baseline:** [~] `note_links` and `extractBacklinks` exist; there is no count, no orphan query and no report.
- **Arabic and RTL:** Counts use the interface numeral setting. Link type labels follow the interface language, and page titles in the orphan list keep their own direction.

### KNW-161 [ ] Link health report: broken, orphaned and overloaded pages

- **Parent / sub-features:** parent KNW-001. Children KNW-161.1 broken and unresolved links, KNW-161.2 orphans, KNW-161.3 hubs and long link lists.
- **What it does:** A maintenance report listing the problems the index can find: links to missing targets, links to trashed pages, orphan pages, pages with an unusually high in-degree (hubs) and pages with an unusually long link list. Each row opens the page or the link and offers the one action that fixes it.
- **Rules and edge cases:**
  1. An unresolved link row offers create the target, retarget to an existing page, or remove the link, and the create action uses the exact text the link used so the link resolves immediately.
  2. A hub is a page whose in-degree is more than three times the median in-degree of pages with at least one backlink, and the threshold is stated in the report so the label is not a mystery.
  3. A page with more than 200 outgoing links is listed with its count, because a link list that long is usually a directory page that wants a different structure.
  4. Every row carries the reason it is listed, and a row that the user marks as intentional is excluded for 90 days and can be restored from the report's ignored list.
  5. The report groups by problem type, counts each group, and shows a total, and each group collapses independently.
  6. A fix applies immediately and the row disappears from its group with an undo action that restores both the link and the report row.
  7. The report is read only for a viewer without edit rights, and the fix actions are absent rather than disabled, with one line naming the reason.
  8. A vault with no problems shows a clean state naming the three checks that ran, so an empty report is distinguishable from a report that failed to load.
- **Data:** `link_health_ignored(id, link_id, page_id, reason, ignored_by, ignored_until)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/links/health?group=`, `POST /api/links/health/ignore`, `POST /api/links/health/fix`; emits `links.health.fixed`, `links.health.ignored`.
- **UI:** grouped report with counts, a reason column, fix actions per row, an ignored list, and a clean state naming the checks.
- **Repo placement:** `packages/core/src/knowledge-graph/link-health.ts` (new), handler `apps/web/src/server/handlers/links/health/route.ts` (new), page `apps/web/app/links/health/page.tsx` (new), tests `packages/core/tests/link-health.test.ts` (new).
- **Dependencies:** KNW-001, KNW-087, KNW-160, PGS-021.
- **Acceptance:**
  - [ ] Creating a target from an unresolved link uses the link's exact text.
  - [ ] The hub threshold is stated in the report and is three times the median in-degree.
  - [ ] An ignored row is excluded for 90 days and restorable.
  - [ ] A viewer without edit rights sees no fix actions and one reason line.
- **Test plan:** fixture test for the median threshold with five pages; fix and undo test; ignore expiry test with a clock; permission test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (orphans and unresolved nodes, behavior only); our hub threshold.
- **Baseline:** [ ] no health report exists; `note_links` has no state for a missing target.
- **Arabic and RTL:** Group headers follow the interface language, link text is shown in its original direction, and counts use the interface numerals.

### KNW-162 [ ] Link suggestion inputs and ranking

- **Parent / sub-features:** parent KNW-001. Children KNW-162.1 candidate sources, KNW-162.2 ranking signals, KNW-162.3 local only option.
- **What it does:** For the page being read, the app proposes pages that are likely to belong in it: pages whose title appears in the body without a link, pages that share tags or properties, pages that are two hops away through existing links, and pages with a high text similarity. The proposal list states which signal produced each suggestion.
- **Rules and edge cases:**
  1. Each suggestion carries its signal (`title in text`, `shared tag`, `shared property`, `two hops`, `text similarity`) and its score, so a user can judge why it appeared.
  2. Title-in-text candidates are matched case-insensitively on the exact title and on declared aliases, and a title shorter than three characters is ignored to avoid matching common words.
  3. Two-hop candidates exclude pages already linked from this page, and a page reached by two hops appears once with the count of connecting paths.
  4. Text similarity uses a local index built from the page bodies, with no network call, and the score is capped so a long page does not dominate every list.
  5. Suggestions exclude the page itself, its ancestors and its descendants, because those relations are already expressed by the tree.
  6. A page the viewer cannot read is never suggested, and the local option excludes pages marked private in any case.
  7. The local only option turns off text similarity and leaves the three structural signals, and the setting is per workspace with a note that it changes nothing else.
  8. At most 20 suggestions are computed per page and the list shows the top 10 with a "more" control, and the compute budget is 150 ms per page open on a 10,000 page vault, stated as a proposal.
  9. A suggestion that the user dismissed is not proposed again for the same page pair until the page body changes, tracked by content hash.
- **Data:** `link_suggestions(page_id, target_page_id, signal, score, computed_at, dismissed_until_hash)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/pages/[id]/link-suggestions`, `POST /api/pages/[id]/link-suggestions/dismiss`; emits `links.suggestions.computed`, `links.suggestions.dismissed`.
- **UI:** suggestion panel under the backlinks panel with signal labels, scores hidden behind a details toggle, a more control and a dismiss action per row.
- **Repo placement:** `packages/core/src/knowledge-graph/link-suggestions.ts` (new), `packages/db/src/repos/link-suggestions.ts` (new), handler `apps/web/src/server/handlers/pages/link-suggestions/route.ts` (new), component `apps/web/src/components/links/LinkSuggestions.tsx` (new), tests `packages/core/tests/link-suggestions.test.ts` (new).
- **Dependencies:** KNW-001, KNW-002, KNW-031, PGS-021.
- **Acceptance:**
  - [ ] Every suggestion states the signal that produced it.
  - [ ] Titles shorter than three characters are ignored as candidates.
  - [ ] Ancestors and descendants are never suggested.
  - [ ] A dismissed pair is not proposed again until the body hash changes.
- **Test plan:** fixture with six signal cases; alias matching test; ancestor exclusion test; dismissal and hash change test; timing check on a generated 10,000 page index.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/anytype-inventory-02-queries-collections-views-graph.md` (linking surfaces, behavior only); our signals and budgets.
- **Baseline:** [ ] no suggestion code exists; `note_links` is written only from explicit links.
- **Arabic and RTL:** Title matching normalizes Arabic diacritics and the tatweel before comparing, so a suggestion fires on a title written with or without them. Signal labels follow the interface language and suggested titles keep their own direction.

### KNW-163 [ ] Suggestion review, accept and undo

- **Parent / sub-features:** parent KNW-162. Children KNW-163.1 accept one, KNW-163.2 accept several, KNW-163.3 undo and dismissal memory.
- **What it does:** Accepting a suggestion inserts a link at the right place in the body, with the display text the user chooses, as one undo step. Accepting several applies them in one batch and reports each result.
- **Rules and edge cases:**
  1. Accept inserts a wikilink around the first matching occurrence of the title or alias, keeps the original casing, and scrolls the editor to the change.
  2. When the title appears more than once, the panel shows the occurrences and asks which to link, with "all occurrences" as one option that is one undo step.
  3. When the title appears only in a heading or a code block, the suggestion offers to link the next occurrence outside those, and refuses silently editing a code block.
  4. Accepting several links the first occurrence in each suggestion and reports `linked`, `skipped` and `failed` counts, and never leaves a partial batch without a report.
  5. Undo restores the body exactly, including the casing and the surrounding text, and the suggestion returns to the list.
  6. A page locked at content level refuses accept with the lock reason, and the accept action is absent rather than disabled.
  7. A page whose body changed since the suggestions were computed shows a stale marker and recomputes before accept, so a link is never inserted at a stale offset.
  8. A dismissed suggestion stays visible in a collapsed dismissed list with a restore action, so a dismissal is not a silent delete.
- **Data:** reuse `link_suggestions`; add `link_suggestion_actions(id, page_id, target_page_id, action, actor, at)` where action is `accepted`, `dismissed` or `restored`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/link-suggestions/accept` with `{targetPageId, occurrence}` or `{targetPageIds}`; emits `links.suggestion.accepted` with `linked`, `skipped` and `failed`.
- **UI:** occurrence picker, accept and accept all, a batch report, a stale marker with recompute, and a collapsed dismissed list.
- **Repo placement:** `packages/core/src/knowledge-graph/link-accept.ts` (new), handler `apps/web/src/server/handlers/pages/link-suggestions/accept/route.ts` (new), tests `apps/web/tests/link-accept.test.ts` (new).
- **Dependencies:** KNW-162, KNW-004, PGS-143.
- **Acceptance:**
  - [ ] Accept preserves the original casing of the matched text.
  - [ ] A match inside a code block is never edited.
  - [ ] A batch reports linked, skipped and failed counts.
  - [ ] A stale suggestion recomputes before accept.
- **Test plan:** unit tests for casing, multiple occurrences, heading and code block matches; batch test with one failure; stale recompute test; locked page test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (link insertion behavior only); our occurrence rules.
- **Baseline:** [ ] no accept path exists.
- **Arabic and RTL:** Inserted link text keeps the direction of the matched text. The occurrence picker shows each occurrence with its line, and a match inside Arabic text keeps Arabic punctuation.

### KNW-164 [ ] Unlinked mentions detection

- **Parent / sub-features:** parent KNW-002. Children KNW-164.1 detection pass, KNW-164.2 per page mention list, KNW-164.3 excluded contexts.
- **What it does:** The backlinks panel gains a mentions section: places where this page's title or alias appears as plain text in another page without a link. Each mention shows the surrounding sentence and a link action.
- **Rules and edge cases:**
  1. Detection matches the exact title and every declared alias, case-insensitively, with Arabic diacritics and tatweel normalized before comparison.
  2. A mention inside an existing wikilink or Markdown link to any page is not listed, and a mention inside a code span, a code block, a URL or a frontmatter block is not listed.
  3. A mention inside an embed or a transclusion is not listed, because the embedded page already carries its own mentions.
  4. The surrounding sentence is shown with the matched text marked, trimmed to 160 characters with an ellipsis at the cut, and the panel links to the exact line.
  5. A title of two characters or fewer is not detected, and a title that is a common word in the workspace language requires an exact word boundary match in addition to case folding.
  6. The mention list is capped at 100 per page with a true total, sorted by most recent edit of the source page.
  7. Mentions respect access: a source page the viewer cannot read is never listed, and the count states it is limited to visible pages.
  8. A page that mentions this page 40 times lists the source page once with the count and expands to the occurrences, because 40 rows from one page hide every other source.
  9. Detection runs on index write and on demand from the panel, and the panel shows when it last ran.
- **Data:** `page_mentions(id, source_page_id, target_page_id, alias_used, line, snippet, detected_at)` with an index on the target. New migration, number assigned at implementation.
- **API and events:** `GET /api/pages/[id]/mentions`, `POST /api/pages/[id]/mentions/refresh`; emits `links.mentions.detected`.
- **UI:** mentions section with source title, snippet with a mark, occurrence count per source, expand, a link action, and a last run time.
- **Repo placement:** `packages/core/src/knowledge-graph/mentions.ts` (new, distinct from the task mention parser in `packages/core/src/tasks/mentions.ts`), `packages/db/src/repos/page-mentions.ts` (new), handler `apps/web/src/server/handlers/pages/mentions/route.ts` (new), tests `packages/core/tests/page-mentions.test.ts` (new).
- **Dependencies:** KNW-002, KNW-001, KNW-031, PGS-021.
- **Acceptance:**
  - [ ] A mention inside an existing link, code, URL or frontmatter is not listed.
  - [ ] Arabic diacritics and tatweel are normalized before matching.
  - [ ] A source with 40 mentions is one row with a count that expands.
  - [ ] The list is capped at 100 with a true total.
- **Test plan:** fixture with 12 mention contexts including each excluded case; Arabic normalization test; access test; cap test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (unlinked mentions and the show/hide control, behavior only); our exclusion list.
- **Baseline:** [ ] `packages/core/src/tasks/mentions.ts` parses `@name` in task notes only; there is no page mention detector.
- **Arabic and RTL:** Arabic titles match across diacritic and tatweel differences, snippets keep their own direction, and the marked match uses a background that is visible in both directions.

### KNW-165 [ ] Converting a mention into a link, and undoing it

- **Parent / sub-features:** parent KNW-164. Children KNW-165.1 link one mention, KNW-165.2 link all from one source, KNW-165.3 undo and re-detection.
- **What it does:** A mention becomes a link with one action, keeping the sentence intact. Linking all mentions from one source is one step with a count. Undo restores the plain text and the mention returns to the list.
- **Rules and edge cases:**
  1. Link replaces only the matched span with a wikilink whose display text is the matched text, and leaves the rest of the line byte for byte unchanged.
  2. A mention that no longer matches when the action runs (the source changed) reports "text changed" and refreshes the list instead of inserting a link at a stale offset.
  3. Linking all from one source applies to every occurrence in that source, reports the count, and is one undo step.
  4. Undo restores the plain text, re-runs detection for that source and puts the mention back in the list with its position.
  5. The action writes the link type `related` and leaves `context` empty, and the panel offers an optional one-line context field before linking, which fills the schema's context column.
  6. A source page locked at content level refuses the action with the lock reason.
  7. Linking a mention in a page the viewer can read but not edit shows the action absent with one reason line.
  8. A mention linked twice from two panels at once results in one link, and the second action reports "already linked" and refreshes.
- **Data:** reuse `page_mentions`; writes go to `note_links`. No new table.
- **API and events:** `POST /api/pages/[id]/mentions/link` with `{sourcePageId, line, all}`; emits `links.mention.linked` with the count.
- **UI:** link action per mention, link all per source, an optional context field, a changed-text report, and an undo action.
- **Repo placement:** `packages/core/src/knowledge-graph/mention-link.ts` (new), handler `apps/web/src/server/handlers/pages/mentions/link/route.ts` (new), tests `apps/web/tests/mention-link.test.ts` (new).
- **Dependencies:** KNW-164, KNW-004, KNW-163.
- **Acceptance:**
  - [ ] Only the matched span changes and the rest of the line is unchanged.
  - [ ] A stale mention reports text changed and never links at a stale offset.
  - [ ] Link all is one undo step with a count.
  - [ ] A concurrent second link reports already linked.
- **Test plan:** byte comparison test on the surrounding line; stale offset test; concurrent link test; locked and read-only page tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` (mention conversion behavior only); our context field rule.
- **Baseline:** [ ] no mention conversion exists.
- **Arabic and RTL:** The inserted link keeps the matched text's direction and its trailing Arabic punctuation stays outside the link. The context field follows the interface direction.

### KNW-166 [ ] Mention scope, exclusions and false positives

- **Parent / sub-features:** parent KNW-164. Children KNW-166.1 per page ignore, KNW-166.2 workspace exclusions, KNW-166.3 title rules.
- **What it does:** A user can stop a page or a folder from producing mentions, stop a specific title from being detected, and see the rules that are active. The settings page lists each exclusion with where it came from and one action to remove it.
- **Rules and edge cases:**
  1. Ignoring a page for mentions keeps its existing links and only stops future mention detection from it, and the ignore is reversible from the settings list.
  2. A folder exclusion applies to every page inside it including pages created later, and the list states the count of pages it currently covers.
  3. A title exclusion is by exact title or alias and is workspace wide, and the mention panel of that page shows a line saying detection is off for this title with a re-enable action.
  4. An exclusion never hides an existing backlink, because a link is a deliberate act and a mention is a hint.
  5. Removing an exclusion recomputes detection for the affected pages and reports how many mentions came back.
  6. The settings list shows the source of each exclusion (user, workspace default, a page property) and a workspace default cannot be removed by a member without settings rights, only muted for that member.
  7. A title exclusion on a page that is later renamed to a different title stops applying and the list says so with the old title.
  8. Exclusions are included in the workspace export as settings, and an import applies them without asking, with a line in the import report.
- **Data:** `mention_exclusions(id, kind, value, scope, created_by, created_at)` where kind is `page`, `folder` or `title` and scope is `workspace` or `member`. New migration, number assigned at implementation.
- **API and events:** `GET/POST/DELETE /api/links/mentions/exclusions`; emits `links.mentions.exclusion.added`, `links.mentions.exclusion.removed`.
- **UI:** exclusions list in linking settings with kind, value, source and remove action, a mute control for members, and a re-enable line in the mention panel.
- **Repo placement:** `packages/core/src/knowledge-graph/mention-exclusions.ts` (new), handler `apps/web/src/server/handlers/links/mentions/exclusions/route.ts` (new), settings section `apps/web/src/components/settings/MentionExclusions.tsx` (new), tests `packages/core/tests/mention-exclusions.test.ts` (new).
- **Dependencies:** KNW-164, PGS-034, PGS-120.
- **Acceptance:**
  - [ ] Ignoring a page keeps its links and stops only new mentions.
  - [ ] A folder exclusion covers pages created later and states its page count.
  - [ ] An exclusion never hides an existing backlink.
  - [ ] Removing an exclusion reports how many mentions returned.
- **Test plan:** unit tests for the three kinds; folder exclusion with a later created page; rename test; export and import round trip.
- **Sources:** our design; `../research/obsidian-inventory-01-links.md` for the existence of a mention toggle only.
- **Baseline:** [ ] no exclusion model exists.
- **Arabic and RTL:** Exclusion values keep their own direction in the list, the settings section follows the interface language, and counts use the interface numerals.

### KNW-167 [ ] Analytics and suggestion limits, performance and offline

- **Parent / sub-features:** parent KNW-160. Children KNW-167.1 compute budget, KNW-167.2 large vault behavior, KNW-167.3 offline behavior.
- **What it does:** The reports and suggestions have stated budgets and a defined behavior on a large vault and with no network. Nothing in this file blocks the editor while it computes, and every panel has a loading, slow and failed state.
- **Rules and edge cases:**
  1. Stats, health and suggestions run in a worker or after the page paint, and the editor is interactive before any of them returns.
  2. A vault under 2,000 pages computes all three on demand within 200 ms each, stated as a proposal; above that the stats table is materialized on index write and the panels read it.
  3. A computation that passes 2 seconds shows a slow state with a cancel action, and a cancelled computation leaves the previous report visible with its timestamp.
  4. A failed computation shows the failure reason and a retry, and never an empty report, because an empty report reads as "no problems".
  5. Offline, the panels show the last stored report with its timestamp and a "not current" line, and the fix actions that need a write are queued or absent with the reason.
  6. The mention detector caps work per index write at 2,000 changed pages and defers the rest to the next write, and the panel says when detection is behind.
  7. Memory for the text similarity index is capped and the index drops the least recently used page bodies first, and the cap is a setting with a stated default.
  8. Suggestion computation is skipped entirely when the page is under 200 characters, and the panel says why.
- **Data:** reuse `link_stats` and `link_suggestions` with `computed_at`; add a settings key for the index memory cap. New migration, number assigned at implementation.
- **API and events:** none new; the existing routes return `{stale: true, computedAt}` when serving stored data.
- **UI:** loading, slow with cancel, failed with retry, offline with a not-current line, and a detection-behind line.
- **Repo placement:** `packages/core/src/knowledge-graph/compute-budget.ts` (new), worker entry `apps/worker/src/links-index.ts` (new), tests `apps/web/tests/links-panel-states.test.ts` (new).
- **Dependencies:** KNW-160, KNW-162, PGS-030, PGS-031.
- **Acceptance:**
  - [ ] The editor is interactive before any panel computation returns.
  - [ ] A cancelled computation leaves the previous report with its timestamp.
  - [ ] A failure shows a reason and a retry, never an empty report.
  - [ ] Offline panels show stored data with a not-current line.
- **Test plan:** slow computation test with an artificial delay; cancel test; failure injection; offline test with a stored report; large vault timing run.
- **Sources:** our design; budgets marked as proposals.
- **Baseline:** [ ] none of these computations exist.
- **Arabic and RTL:** State messages follow the interface language. Timestamps follow the interface calendar setting and the interface numerals.

### KNW-168 [ ] Exporting link analytics

- **Parent / sub-features:** parent KNW-160. Children KNW-168.1 CSV export, KNW-168.2 report as Markdown page, KNW-168.3 scope and redaction.
- **What it does:** A user can export the link report, the health report or the mention list as CSV or as a Markdown page inside the vault, with the scope stated in the file.
- **Rules and edge cases:**
  1. CSV columns are fixed and named in the first row, and a value containing a comma, a quote or a newline is quoted, so the file opens in a spreadsheet without repair.
  2. The Markdown export creates a page in a chosen folder with a table and the computed timestamp, and it links each row's page so the exported report is navigable.
  3. The export states its scope (this page, this folder, the whole vault) and whether it was limited by access, in a header row and in the file name.
  4. An export over 10,000 rows asks for confirmation with the count and streams the file, and a cancelled export leaves no partial file.
  5. A page title that starts with a formula character is escaped in CSV so a spreadsheet does not execute it, and the escape is visible in the cell.
  6. Exported mentions never include a source page the viewer cannot read, and the header says the count is access limited.
  7. The export carries no user identifiers beyond the display names already visible in the app.
- **Data:** none new; reads from the report tables.
- **API and events:** `GET /api/links/stats/export?format=csv|md&scope=`; emits `links.report.exported` with the row count.
- **UI:** export control with format and scope, a confirmation over 10,000 rows, and a progress state for a streamed file.
- **Repo placement:** `packages/core/src/knowledge-graph/report-export.ts` (new), handler `apps/web/src/server/handlers/links/stats/export/route.ts` (new), tests `packages/core/tests/report-export.test.ts` (new).
- **Dependencies:** KNW-160, KNW-161, KNW-164, PGS-106.
- **Acceptance:**
  - [ ] A value with a comma, quote or newline is quoted in CSV.
  - [ ] A title starting with a formula character is escaped.
  - [ ] The header states scope and access limitation.
  - [ ] A cancelled large export leaves no partial file.
- **Test plan:** CSV round trip through a parser; formula escape test; 10,001 row confirmation test; cancelled stream test.
- **Sources:** our design; `../research/capacities-inventory-06-import-export.md` for export surface shape only.
- **Baseline:** [ ] no export exists for any report.
- **Arabic and RTL:** CSV is UTF-8 with a byte order mark so Arabic titles open correctly in a spreadsheet. The Markdown page follows the interface direction, and Arabic titles inside tables keep their own direction.

### KNW-169 [ ] Accessibility and RTL for analytics, suggestions and mentions

- **Parent / sub-features:** parent KNW-160. Children KNW-169.1 panels and lists, KNW-169.2 actions, KNW-169.3 direction and numerals.
- **What it does:** One contract for the surfaces in this file: how the panels are labelled, how counts and states are announced, how the actions are reachable without a pointer, and how Arabic text inside a Latin panel behaves.
- **Rules and edge cases:**
  1. Each panel is a labelled region with a heading that includes its count, so a screen reader user hears "Backlinks, 12" on entry.
  2. A count that changes after a fix is announced through a polite live region once, and the announcement names the group that changed.
  3. Every row action (link, create target, ignore, restore) is a button in the tab order, and no action is available only on hover.
  4. The suggestion list exposes signal and score through the row's accessible description, and the score toggle does not change the accessible name.
  5. A snippet with a marked match exposes the match through a `<mark>` element with an accessible label, not only a background color.
  6. The health report's groups are a list of lists, each group with an expand button that reports its state, and collapsing a group does not remove its count from the heading.
  7. Arabic titles, snippets and link text keep their own direction inside a Latin panel, and a mixed sentence does not reorder its punctuation.
  8. Counts, scores, dates and percentages follow the interface numeral and calendar settings, and a Latin script value keeps Latin digits.
  9. The export control is a labelled button with the format and scope in its name, and the confirmation over 10,000 rows is a dialog with focus moved into it and restored after.
  10. At 200 percent zoom the panels reflow to one column and every row action stays visible without horizontal scrolling.
- **Data:** none.
- **API and events:** none.
- **UI:** labelled regions with counts in headings, live regions for count changes, `<mark>` for matches, list semantics for groups, and a reflow rule.
- **Repo placement:** `apps/web/src/components/links/` (new components above), `packages/core/src/a11y/wcag.ts` (exists, checklist reference), tests `apps/web/tests/links-a11y.test.ts` (new).
- **Dependencies:** KNW-160 to KNW-168, PGS-012.
- **Acceptance:**
  - [ ] Each panel heading includes its count.
  - [ ] A count change is announced once and names the group.
  - [ ] No row action is hover only.
  - [ ] A marked match is a `<mark>` with an accessible label.
- **Test plan:** axe run per panel; keyboard script for link, ignore and restore; screen reader check of a count change; RTL visual check with mixed Arabic and Latin; 200 percent zoom check.
- **Sources:** our design; `../research/obsidian-inventory-01-links.md` for the panel surfaces only.
- **Baseline:** [~] `packages/core/src/a11y/wcag.ts` holds a checklist; these panels do not exist.
- **Arabic and RTL:** This entry is the direction contract for the file: numeral and calendar settings, own-direction text inside a Latin panel, and punctuation order in mixed sentences.
