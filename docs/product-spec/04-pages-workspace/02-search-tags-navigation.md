# 04.02 Search, tags, bookmarks, outline and navigation

**Status:** reachable - `apps/web/app/search/page.tsx` exists and the import graph reaches it; `apps/web/tests/dom/search-page-marks.test.tsx` imports it; not driven in a browser.

Research: `../research/obsidian-inventory-12-tags-navigation.md` (tags, folders, bookmarks, outline), `../research/obsidian-inventory-08-search.md`, `../research/logseq-inventory-03-journals-graph-search.md`, and the AppFlowy inventory for workspace search. Nested tag rules differ by surface in the sources (tag search, text, Bases) and are not universal; this file therefore pins one rule per surface of our own. Repeated alias, link rename and delete, and loose file material are covered by KNW and PGS-030 and are not re-specified here.

Merge note: PGS-053 (quick switcher) and PGS-054 (breadcrumbs, back and forward, tabs) are superseded by the dedicated files in this folder. Their ids are kept so old references still resolve, and their entries now only record the merge. The live specifications are PGS-063 and PGS-064 (palette jump and create), PGS-080 to PGS-082 (breadcrumbs, history, session restore) and PGS-008 (tabs and split view).

## What exists

Global search with Arabic aware matching (`packages/db/src/repos/search.ts`, `apps/web/app/search/page.tsx`), semantic embeddings (`packages/core/src/embeddings`), a natural language keyword planner (`/api/search/nl`, plans keywords only), tags on cards and notes, and a command palette (`apps/web/src/components/CommandPalette.tsx`). Search covers 17 surfaces through FTS5 with a LIKE fallback, plus tasks through `searchTasks` in `packages/core/src/tasks/search.ts`. Notes are a Markdown textarea, so there is no page tree, no outline and no bookmarks.

### PGS-040 [~] Workspace search across pages, blocks and rows

- **Parent / sub-features:** parent area 04. Children PGS-040.1 to PGS-040.7.
- **What it does:** One search spans pages (title and body), blocks, database rows and their property values, comments and files with extracted text. Results group by type and rank by a blend of match quality, recency and link count.
- **Rules and edge cases:**
  1. The index is incremental: editing a block updates its document within one second and never reindexes the workspace.
  2. Normalization folds Arabic letter variants (alef forms, ya, ta marbuta), strips tashkeel and tatweel, maps Arabic-Indic digits and lowercases Latin, so a query in any variant finds any variant.
  3. A page the user cannot read returns no result and no count, because the access check runs at query time and not at index time.
  4. Index data stays on the device and is excluded from sync, and it rebuilds on another device.
  5. A query over 200 characters is truncated, matching the cap already applied in `/api/search`.
  6. A hit in a block returns the page with an anchor, and two hits in the same page collapse into one row with a hit count.
  7. When FTS5 is unavailable the search falls back to LIKE and reports `mode: 'like'` so the UI can disclose the degraded ranking.
- **Data:** a derived index `search_docs(doc_id, kind, page_id, block_id, title, body_normalized, updated_at, rank_boost)` rebuilt from source rows and never the source of truth, plus `search_terms` for prefix matching.
- **API and events:** `GET /api/search?q=&kinds=&limit=` returns `{hits, mode}`; emits `search.index.updated` per batch.
- **UI:** results grouped by kind with counts, a preview pane on wide screens, Enter opens and scrolls to the block, Shift Enter opens in a side peek.
- **Repo placement:** indexer `packages/db/src/repos/search.ts` (extend), normalizer `packages/core/src/search/normalize.ts` (new), tests `packages/core/tests/search-normalize.test.ts` (new).
- **Dependencies:** BLK-001, DBS-001, existing search.
- **Acceptance:**
  - [ ] Editing a block updates its document within one second without a full reindex.
  - [ ] A query in one Arabic letter variant finds a title in another.
  - [ ] A denied page yields no result and no count.
  - [ ] The degraded engine mode is reported to the client.
- **Test plan:** unit test for normalization across alef, ya, ta marbuta, tashkeel and Arabic-Indic digits; incremental index test; access leak test.
- **Sources:** `../research/obsidian-inventory-08-search.md` (search behavior, verified), repo `packages/db/src/repos/search.ts` (verified).
- **Baseline:** [~] FTS5 over 17 surfaces exists with a LIKE fallback; pages, blocks, comments and files do not exist yet, and there is no access check in the query path.
- **Arabic and RTL:** Normalization is the direction authority for Arabic matching here: letter folding, diacritic stripping, digit mapping and a strict toggle that turns folding off. Result snippets render in their own direction with the match highlighted on the original characters.

### PGS-041 [ ] Search operators and saved searches

- **Parent / sub-features:** parent PGS-040. Children PGS-041.1 to PGS-041.4.
- **What it does:** A small operator language: `tag:#biology`, `path:Courses/`, `title:"exact"`, `in:comments`, `has:attachment`, `due:<7d`, `is:unchecked`, `created:>2026-01-01`, boolean `OR`, `-` negation and quoted phrases. Content search and path matching are separate operators and are never mixed silently.
- **Rules and edge cases:**
  1. Every operator parses to a typed AST, and an unknown operator is reported as unknown rather than treated as text.
  2. A tag operator matches the exact tag and all its descendants, while text search for `#bio` matches the literal text only. Both rules are stated in the help panel.
  3. A quoted phrase keeps internal spaces and operators as literal text, and an unbalanced quote is an error with its position.
  4. `-` before a term negates only that term, and a negated operator applies to the whole operator result.
  5. A saved search stores its text and appears in the sidebar, and its results refresh live against current data.
  6. A saved search whose operator references a deleted tag or path shows a warning chip and still runs the rest of the query.
  7. The parser never throws into the UI: every failure is a typed error with a character range that the input underlines.
- **Data:** `saved_searches(id, workspace_id, user_id, name, query, position)`; migration 056.
- **API and events:** `GET /api/search?q=` accepts the operator syntax; `POST /api/saved-searches`; emits `saved_search.created`.
- **UI:** an input with inline error underlines, an operator help sheet, autocomplete for operator names, and saved searches in the sidebar.
- **Repo placement:** parser `packages/core/src/search/query-parser.ts` (new), executor in `packages/db/src/repos/search.ts` (extend), tests `packages/core/tests/query-parser.test.ts` (new).
- **Dependencies:** PGS-040.
- **Acceptance:**
  - [ ] Every operator parses to a typed AST and unknown operators are reported.
  - [ ] A tag operator matches descendants and literal text does not.
  - [ ] An unbalanced quote produces an error with a position.
  - [ ] A saved search with a dead tag reference warns and still runs.
- **Test plan:** a table of 50 queries with expected ASTs and error positions; executor tests per operator; live refresh test for a saved search.
- **Sources:** `../research/obsidian-inventory-08-search.md` (operators, verified), `../research/logseq-inventory-02-queries.md` (query ideas, AGPL, ideas only).
- **Baseline:** [ ] there are no operators and no saved searches.
- **Arabic and RTL:** Operators are ASCII keywords, so an Arabic query never collides with them. Operator values may be Arabic, and the error underline positions count characters, not bytes.

### PGS-042 [ ] Search with meaning and its limits

- **Parent / sub-features:** parent PGS-040. Children PGS-042.1 to PGS-042.3.
- **What it does:** A toggle adds embedding similarity to ranking. It never replaces exact matches, and every semantic hit is labeled so a learner can tell a lexical match from a guess.
- **Rules and edge cases:**
  1. Semantic search works with the local embedding model offline; a remote provider is used only after the disclosure required by COL-040.3.
  2. The "why this result" popover shows the matched lexical terms or the similarity score, never both blurred into one number.
  3. Disabling semantic search removes its influence immediately and leaves lexical results in the same order they would have had.
  4. A semantic hit with no lexical overlap is labeled "similar meaning" and sorted after lexical hits at the same kind.
  5. The index covers blocks, not only whole notes, and a block level hit carries its anchor.
  6. An embedding failure degrades to lexical search with a one line notice, and it never blocks the query.
  7. The toggle is per device and is off by default, because a semantic hit costs more to explain than a lexical one.
- **Data:** `embeddings(doc_id, vector, model, dims, updated_at)`; the model name is stored so a model change can invalidate old vectors.
- **API and events:** `POST /api/search/semantic` returns scored ids; `/api/search` merges when the toggle is on.
- **UI:** a toggle next to the query, a per hit label, and a why popover.
- **Repo placement:** `packages/core/src/embeddings` (exists, extend), merge in `packages/core/src/search/hybrid.ts` (new), tests `packages/core/tests/search-hybrid.test.ts` (new).
- **Dependencies:** PGS-040, COL-040.3.
- **Acceptance:**
  - [ ] Semantic search runs offline with the local model.
  - [ ] Every semantic hit carries a label and an explanation.
  - [ ] Disabling the toggle restores the exact lexical order.
  - [ ] A model change invalidates vectors rather than mixing models.
- **Test plan:** offline run; explanation test per label; order restoration test; model mismatch test.
- **Sources:** repo `packages/core/src/embeddings` (verified), `../research/obsidian-inventory-08-search.md` (search modes, verified at the claim level).
- **Baseline:** [~] embeddings exist with a `SemanticIndexPanel`; there is no hybrid ranking, labeling or model invalidation.
- **Arabic and RTL:** The local model is evaluated on Arabic text before it is enabled for Arabic workspaces, and a weak result shows the lexical hits first. Labels are localized.

### PGS-050 [ ] Tags as first class objects

- **Parent / sub-features:** parent area 04. Children PGS-050.1 to PGS-050.5.
- **What it does:** A tag registry with a name, color, optional description and a parent for nesting with `/`. Inline `#tag` text, a page level tags property and database multi-select tags all resolve to the same registry entry.
- **Rules and edge cases:**
  1. Names are unique after normalization (case folded and Arabic normalized), and a second attempt at the same name opens the existing tag.
  2. Renaming or merging is one transaction and one undo step, and usages in text are rewritten through the block model, never by string replace.
  3. A nested tag appears under its parent in the tree, and deleting a parent asks before deleting children.
  4. Tag names may contain Arabic letters and are never truncated at the first non ASCII character.
  5. Tag counts exclude archived pages unless the toggle says otherwise, and the toggle state is remembered.
  6. A tag with more than 10,000 usages shows a count without loading every row, and its filtered view paginates.
  7. A color must pass a contrast check against both themes before it is saved, and a failing color is reported with the measured ratio.
- **Data:** `tags(id, name_normalized, display_name, color, parent_id, created_at)` and `tag_links(tag_id, target_kind, target_id)`; migration 057.
- **API and events:** `POST /api/tags`, `PATCH /api/tags/[id]` with `{rename_to}` or `{merge_into}`, `DELETE /api/tags/[id]`; emits `tag.renamed`, `tag.merged`, `tag.deleted`.
- **UI:** a tag pane with a tree and counts, a tag page with a filtered view, and rename and merge dialogs that preview affected items.
- **Repo placement:** repo `packages/db/src/repos/tags.ts` (new), pane `apps/web/src/components/TagPane.tsx` (new), tests `packages/db/tests/tags.test.ts` (new).
- **Dependencies:** DBS-014, BLK-026, PGS-001.
- **Acceptance:**
  - [ ] Rename and merge are one transaction and one undo step.
  - [ ] A nested tag shows under its parent and parent deletion asks first.
  - [ ] Arabic tag names are stored and matched without truncation.
  - [ ] A failing color is refused with the measured contrast ratio.
- **Test plan:** migration test mapping today's free text tags with reported collisions; rename test that text usages are rewritten through blocks; contrast test per theme.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (tags and nested tags, verified), `../research/notion-inventory-01-databases.md` (multi select, verified at the claim level).
- **Baseline:** [~] notes and cards have free text tags with no registry, nesting, color or rename safety.
- **Arabic and RTL:** Normalization folds alef and ya variants for uniqueness, the display name keeps the user's exact characters, and the tree indents from the reading start in both directions.

### PGS-051 [ ] Bookmarks and pinned items

- **Parent / sub-features:** parent area 04. Children PGS-051.1 to PGS-051.3.
- **What it does:** Bookmark a page, block, search, tag, graph view or external URL into named groups in the sidebar. A bookmark to a block survives a block move.
- **Rules and edge cases:**
  1. A bookmark stores a ref (page id, block id), never a path, so a rename or move does not break it.
  2. A bookmark to a deleted target shows as broken with a remove action and does not disappear on its own.
  3. Dragging reorders within and across groups with fractional keys, and the order syncs across devices.
  4. An external URL bookmark stores the URL and a title snapshot, and it opens in a new tab after a first click confirmation per session.
  5. Group names are unique per user, and deleting a group asks whether to keep its bookmarks at the top level.
  6. A bookmark to a block whose page is later trashed is broken until the page is restored, then it works again with no action.
  7. The bookmark action is available from the page header, a block menu and the palette, and all three write the same row.
- **Data:** `bookmarks(id, workspace_id, user_id, kind, target, title, group_id, sort_key)`; migration 058.
- **API and events:** `POST /api/bookmarks`, `PATCH /api/bookmarks/[id]`, `DELETE /api/bookmarks/[id]`; emits `bookmark.changed`.
- **UI:** a Bookmarks section with groups, drag handles, broken state and a remove action.
- **Repo placement:** repo `packages/db/src/repos/bookmarks.ts` (new), section `apps/web/src/components/Bookmarks.tsx` (new), tests `apps/web/tests/bookmarks.test.ts` (new).
- **Dependencies:** PGS-001, PGS-089.
- **Acceptance:**
  - [ ] A bookmark survives a rename and a move.
  - [ ] A deleted target shows broken with a remove action.
  - [ ] Reordering syncs across devices.
  - [ ] A restored page revives its block bookmarks with no action.
- **Test plan:** rename and move test; trash and restore test; cross device order test.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (bookmarks, verified at the claim level).
- **Baseline:** [ ] no bookmarks exist.
- **Arabic and RTL:** Group names and titles render in their own direction, and drag handles sit at the reading end.

### PGS-052 [ ] Outline and table of contents

- **Parent / sub-features:** parent PGS-011. Children PGS-052.1 to PGS-052.3.
- **What it does:** A side panel and an optional block listing headings with nesting, click to scroll, current section highlight while scrolling, and folding.
- **Rules and edge cases:**
  1. Skipped heading levels (h1 then h3) nest correctly, and an empty heading is listed with its level and no crash.
  2. Highlighting follows scroll through an intersection observer, not a scroll handler, so there is no layout jank.
  3. Indentation mirrors in Arabic pages, and the panel sits at the reading start.
  4. Folding a heading hides its descendants in the outline only and never collapses the page content.
  5. A page with more than 500 headings renders the first level and loads deeper levels on expand.
  6. The table of contents block updates live as headings change, and it stores only its depth setting.
  7. Clicking an entry scrolls with the sticky header offset accounted for, so the heading is not hidden under the header.
- **Data:** block props `{max_depth}` for the block form; nothing for the panel.
- **API and events:** none.
- **UI:** panel with indentation and fold controls, and a block variant with a depth picker.
- **Repo placement:** `apps/web/src/components/Outline.tsx` (new), tests `apps/web/tests/outline.test.ts` (new).
- **Dependencies:** BLK-040, BLK-066, PGS-011.
- **Acceptance:**
  - [ ] Skipped levels nest correctly and an empty heading does not crash.
  - [ ] Highlighting uses an intersection observer.
  - [ ] Folding affects the outline only.
  - [ ] Clicking accounts for the sticky header offset.
- **Test plan:** unit test for nesting with skipped levels; scroll highlight test; header offset test.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (outline and heading navigation, verified at the claim level).
- **Baseline:** [ ] no outline exists.
- **Arabic and RTL:** Indentation and fold chevrons mirror, heading text renders in its own direction, and the panel moves to the right in RTL.

### PGS-053 [ ] Quick switcher (merged)

- **Parent / sub-features:** parent PGS-040. Superseded by PGS-063 and PGS-064.
- **What it does:** This entry is closed as a separate feature. The quick switcher behavior it described is specified in PGS-063 (jump to a page by title and alias, recency bonus, fuzzy tolerance) and PGS-064 (create a page from a query). PGS-091 specifies the recent items list it mentioned.
- **Rules and edge cases:**
  1. Implement PGS-063, PGS-064 and PGS-091; do not implement a second switcher surface.
  2. Any link or document that cites PGS-053 resolves here and forwards to those ids.
  3. The 100 ms open budget it stated is carried by PGS-072 (palette performance).
  4. The alias display rule it stated is carried by PGS-063 rule 2.
  5. The per device recents rule it stated is carried by PGS-091 rule 3.
  6. This entry adds no acceptance criteria of its own and is not counted as a feature.
  7. If the three target entries are renumbered, update this forwarding note in the same change.
- **Data:** none. See the target entries.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** PGS-063, PGS-064, PGS-091.
- **Acceptance:**
  - [ ] No code is written against PGS-053 directly.
  - [ ] Every reference to PGS-053 resolves to this note.
- **Test plan:** none; this is a bookkeeping entry.
- **Sources:** not applicable; the sources are recorded on the target entries.
- **Baseline:** [~] `CommandPalette.tsx` exists; the target entries cover it.
- **Arabic and RTL:** Not applicable; the target entries own direction behavior.

### PGS-054 [ ] Breadcrumbs, back and forward, tabs (merged)

- **Parent / sub-features:** parent PGS-002. Superseded by PGS-080, PGS-081, PGS-008 and PGS-082.
- **What it does:** This entry is closed as a separate feature. Breadcrumbs are PGS-080, per tab back and forward is PGS-081, tabs and split panes are PGS-008, and session restore is PGS-082.
- **Rules and edge cases:**
  1. Implement the four target entries; do not implement a second breadcrumb or history surface.
  2. The deleted page skip rule it stated is carried by PGS-081 rule 5.
  3. The per device tab state rule it stated is carried by PGS-008 rule 1.
  4. The mobile tab switcher rule it stated is carried by PGS-008 rule 6 and the phone shell in PGS-085.
  5. The research note that AppFlowy multi window is unknown still holds, so PGS-092 states its own rule and makes no claim about AppFlowy.
  6. This entry adds no acceptance criteria of its own and is not counted as a feature.
  7. If the target entries are renumbered, update this forwarding note in the same change.
- **Data:** none. See the target entries.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** PGS-080, PGS-081, PGS-008, PGS-082.
- **Acceptance:**
  - [ ] No code is written against PGS-054 directly.
  - [ ] Every reference to PGS-054 resolves to this note.
- **Test plan:** none; this is a bookkeeping entry.
- **Sources:** not applicable; the sources are recorded on the target entries.
- **Baseline:** [ ] no breadcrumb or tab state exists; the target entries cover the work.
- **Arabic and RTL:** Not applicable; the target entries own direction behavior.

## Research input

`../research/obsidian-inventory-17-mobile.md` (Obsidian mobile) informs the mobile behavior of the phone shell (PGS-085) and the editor toolbar on small screens. OS and device bounds stay as the source states them, and desktop to mobile parity is unknown. A data loss warning before discarding unsynced edits is a requirement for us, not evidence that Obsidian's flow warns.

Research input: `../research/craft-inventory-01-documents-sharing-dailynotes.md` (documents, sharing and daily notes; official mutable docs, untested).
