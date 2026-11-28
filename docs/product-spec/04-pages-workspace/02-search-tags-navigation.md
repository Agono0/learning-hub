# 04.02 Search, tags, bookmarks, outline and navigation

Research: `../research/obsidian-inventory-12-tags-navigation.md` (tags, folders, bookmarks, outline), `../research/obsidian-inventory-08-search.md`, `../research/logseq-inventory-03-journals-graph-search.md`, and the AppFlowy inventory for workspace search. Nested-tag rules differ by surface in the sources (tag search, text, Bases) and are not universal; this file therefore pins one rule per surface of our own. Repeated alias, link rename and delete, and loose-file material are covered by KNW and PGS-030 and are not re-specified here.

## What exists

Global search with Arabic-aware matching (`packages/core/src/search`, `apps/web/src/components/CommandPalette.tsx`), semantic embeddings (`packages/core/src/embeddings`), a natural-language keyword planner (`/api/search/nl`, plans keywords only), tags on cards and notes, and a command palette. Notes are a Markdown textarea, so there is no page tree, no outline and no bookmarks.

### PGS-040 [~] Workspace search across pages, blocks and rows

Source: Notion (search with filters), Obsidian (search operators), AppFlowy (workspace search), Learning HUB (search exists for cards, notes, decks)
Priority: P0 Effort: L Depends on: BLK-001, DBS-001, existing search
Existing code: `packages/core/src/search`, `/api/search`
Summary: One search that spans pages (title and body), blocks, database rows and their property values, comments, and files with extracted text. Results are grouped by type and ranked by a blend of match quality, recency and link count.
Data model: a derived index table `search_docs(doc_id, kind, page_id, block_id, title, body_normalized, updated_at, rank_boost)` rebuilt from source rows, never the source of truth. A separate `search_terms` table holds normalized tokens for prefix matching.
UX: opens from the palette or a shortcut; shows a preview pane; Enter opens the hit and scrolls to the block; Shift+Enter opens in a side pane.
Acceptance:

- The index is incremental: editing a block updates its doc within one second and never reindexes the workspace.
- Normalization folds Arabic letter variants (alef forms, ya, ta marbuta), strips tashkeel and tatweel, maps Arabic-Indic digits, and lowercases Latin. A query in any variant finds any variant.
- Searching a title in a page the user cannot read returns nothing and no count (access check at query time, not index time).
- Index data stays on device and is excluded from sync (it is rebuilt on the other device).
  Sub-features:
- [~] PGS-040.1 Page titles and bodies (cards and notes exist today, pages do not).
- [ ] PGS-040.2 Block-level hits with anchors.
- [ ] PGS-040.3 Database row and property hits.
- [ ] PGS-040.4 Comment hits (COL-020).
- [ ] PGS-040.5 File text hits (PDF text, OCR optional).
- [ ] PGS-040.6 Ranking blend with explainable score in a debug view.
- [ ] PGS-040.7 Typo tolerance with edit distance 1 for terms over 4 characters.

### PGS-041 [ ] Search operators and saved searches

Source: Obsidian (operators such as path, tag, file, line, section, task), Logseq (queries, ideas only)
Priority: P1 Effort: M Depends on: PGS-040
Summary: A small operator language: `tag:#biology`, `path:Courses/`, `title:"exact"`, `in:comments`, `has:attachment`, `due:<7d`, `is:unchecked`, `created:>2026-01-01`, boolean `OR`, `-` negation, and quoted phrases. Content search and path matching are separate operators, never mixed silently.
Acceptance:

- Every operator parses to a typed AST; unknown operators are reported as such, not treated as text.
- `tag:#bio` matches nested tags `#bio/cell` only when `tag:#bio/` or `tag:#bio*` is not required; the rule is: a tag operator matches the exact tag and all its descendants, text search for `#bio` matches the literal text only. Both rules are documented in the help panel.
- A saved search stores its text and operators and appears in the sidebar; results refresh live.
  Sub-features:
- [ ] PGS-041.1 Parser and AST with error positions.
- [ ] PGS-041.2 Operator help and autocomplete.
- [ ] PGS-041.3 Saved searches in the sidebar.
- [ ] PGS-041.4 Search-embedded query blocks that update live (DBS-040 family).

### PGS-042 [ ] Search with meaning (semantic) and its limits

Source: Learning HUB (embeddings exist)
Priority: P2 Effort: M Depends on: PGS-040, existing embeddings
Existing code: `packages/core/src/embeddings`, `SemanticIndexPanel.tsx`
Summary: A toggle that adds embedding similarity to ranking. It never replaces exact matches, and every semantic hit is labeled as such so the learner can tell a lexical match from a guess.
Acceptance:

- Works with the local embedding model offline; with a remote provider only after the disclosure in COL-040.3.
- The "why this result" popover shows the matched lexical terms or the similarity score.
- Disabling semantic search removes its influence immediately and leaves lexical results unchanged.
  Sub-features:
- [ ] PGS-042.1 Hybrid ranking.
- [ ] PGS-042.2 Result labels and explanation.
- [ ] PGS-042.3 Index maintenance for blocks, not just whole notes.

### PGS-050 [ ] Tags as first-class objects

Source: Obsidian (tags, nested tags, tag pane), Notion (multi-select and tags as properties), Learning HUB (tags on notes and cards)
Priority: P1 Effort: M Depends on: DBS-014, BLK-026
Existing code: tag fields on notes and cards
Summary: A tag registry with name, color, optional description and parent (for nesting with `/`). Inline `#tag` text, a page-level tags property and database multi-select tags all resolve to the same registry entry.
Data model: `tags(id, name_normalized, display_name, color, parent_id, created_at)`, `tag_links(tag_id, target_kind, target_id)`. Names are unique after normalization (case-folded, Arabic-normalized).
UX: a tag pane listing counts and a tree; clicking a tag opens a filtered view; renaming a tag updates every usage atomically.
Acceptance:

- Renaming or merging tags is a single transaction and is undoable as one step; usages in text are rewritten through the block model, not by string replace.
- A nested tag shows in the tree under its parent; deleting a parent never deletes children without confirmation.
- Tag names may contain Arabic letters and are not truncated at the first non-ASCII character.
- Tag counts exclude archived pages unless the toggle says otherwise.
  Sub-features:
- [ ] PGS-050.1 Registry and migration of existing tags (a migration that maps today's free-text tags to registry rows, reporting collisions).
- [ ] PGS-050.2 Inline tag parsing and autocomplete (BLK-026).
- [ ] PGS-050.3 Tag pane with tree and counts.
- [ ] PGS-050.4 Rename, merge, delete with preview of affected items.
- [ ] PGS-050.5 Tag colors with contrast checks in both modes.

### PGS-051 [ ] Bookmarks and pinned items

Source: Obsidian (bookmarks), Notion (favorites)
Priority: P2 Effort: S Depends on: PGS-001
Summary: Bookmark a page, block, search, tag, graph view or external URL into named groups in the sidebar. Bookmarks to blocks survive block moves.
Data model: `bookmarks(id, kind, target, title, group_id, sort_key)`; `target` is a ref (page id, block id) not a path.
Acceptance:

- A bookmark to a deleted target shows as broken with an option to remove, not silently disappearing.
- Dragging reorders within and across groups; order uses fractional keys.
  Sub-features:
- [ ] PGS-051.1 Bookmark kinds and groups.
- [ ] PGS-051.2 Broken-target handling.
- [ ] PGS-051.3 Keyboard add (shortcut) from any page.

### PGS-052 [ ] Outline and table of contents

Source: Obsidian (outline), Notion (table of contents block)
Priority: P1 Effort: S Depends on: BLK-040 (headings), BLK-066 (TOC block)
Summary: A side panel and an optional block listing headings with nesting, click-to-scroll, current-section highlight while scrolling, and collapse.
Acceptance:

- Heading levels skipped in the page (h1 then h3) still nest correctly and the panel does not crash on empty headings.
- Highlighting follows scroll with no layout jank (uses IntersectionObserver, not scroll handlers).
- The outline is right-to-left aware: indentation mirrors in Arabic pages.
  Sub-features:
- [ ] PGS-052.1 Outline panel.
- [ ] PGS-052.2 TOC block.
- [ ] PGS-052.3 Fold-all-below-level control.

### PGS-053 [ ] Quick switcher and recent pages

Source: Obsidian (quick switcher), Notion (quick find), Learning HUB (command palette exists)
Priority: P0 Effort: S Depends on: PGS-040
Existing code: `CommandPalette.tsx`
Summary: Extend the existing palette with a page mode: type to jump to a page by title or alias, empty query shows recent pages, Tab toggles to create a new page with the typed title.
Acceptance:

- Alias matches (KNW alias entries) show the matched alias next to the canonical title.
- Recent list excludes pages the user has no access to and is stored per device.
- Opening results in under 100 ms from key press on a 10,000-page workspace (benchmark in CI on fixture data).
  Sub-features:
- [ ] PGS-053.1 Page mode with alias match.
- [ ] PGS-053.2 Recent pages list.
- [ ] PGS-053.3 Create-from-query.

### PGS-054 [ ] Breadcrumbs, back and forward, tabs

Source: Notion (breadcrumbs), Obsidian (tabs, back/forward), AppFlowy (tabs; windows unknown in research)
Priority: P1 Effort: M Depends on: PGS-001
Summary: A breadcrumb trail from the page tree, per-tab history with back and forward, pinned tabs, split panes for reference while writing, and restoration of the tab set after restart.
Acceptance:

- Back and forward never reopen a deleted page; they skip it with a toast.
- Tab state persists per device and is not synced.
- On mobile, tabs collapse to a switcher sheet; split panes are desktop and tablet only.
- The research notes AppFlowy multi-window as unknown; no multi-window requirement is made.
  Sub-features:
- [ ] PGS-054.1 Breadcrumb component with overflow menu.
- [ ] PGS-054.2 Per-tab history.
- [ ] PGS-054.3 Pinned tabs and restore.
- [ ] PGS-054.4 Split pane.

## Research input

`../research/obsidian-inventory-17-mobile.md` (Obsidian mobile) informs the mobile behavior of PGS-054 and the editor toolbar on small screens. OS and device bounds stay as the source states them, and desktop-mobile parity is unknown. A data-loss warning we want (for example before discarding unsynced edits) is a requirement for us, not evidence that Obsidian's flow warns.

Research input: `../research/craft-inventory-01-documents-sharing-dailynotes.md` (documents, sharing and daily notes; official mutable docs, untested).
