# 70.01 Obsidian links as built

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: spec read on `pr/206` at 8232eca1, code read at `origin/main` 16a06ea13e61649d8dfd4b29c2e7480225160483, where #324 (editor), #325 (heading order fix) and #319 (links, embeds, graph) are all merged. Template: `../00-entry-template.md`. Prefix `OLG` and folder 70 are absent on every remote ref as checked 2026-11-30 02:35. This file records the shipped `[[Page#Heading]]`, `[[Page#^ID]]` and `![[Page]]` behavior, the document order heading resolver, the link index, the graph model, unlinked mentions, rename follow, the anchor list and the Links panel. The three graph and links routes are specified in SPR-803 (`68-handlers-gap-scan-as-built/01-session-pages-graph-and-forms-resume-handlers.md`) and the session note routes in SPR-802; neither is repeated here. Nothing from unmerged work (#326, #322, #323) is described. Limits are read from code and are `[unverified]` as behavior under load.

### OLG-001 Wikilink syntax with heading, block anchor and embed

- **Parent / sub-features:** no parent entry cites this syntax. No children.
- **What it does:** turns `[[Page]]`, `[[Page|alias]]`, `[[Page#Heading]]`, `[[Page#^ID]]`, `[[#Heading]]` and `![[Page]]` in Markdown into one page ref on a text run, and writes the same forms back out.
- **Rules and edge cases:**
  - 1. Parse: the text between `[[` and `]]` is split at the first `|` into target and alias, then the target at the first `#` into title and fragment. An empty alias is dropped.
  - 2. A fragment that is `^` plus exactly 26 Crockford base32 characters (case-insensitive) is a block id and is stored upper-cased in `blockId`. Any other non-empty fragment is stored as `heading`. A `^` fragment of another length is heading text.
  - 3. A leading `!` before `[[` sets `embed: true`. The ref is still kind `page`.
  - 4. A link whose inner text holds a line break is not a wikilink and stays literal text. An unclosed `[[` is literal.
  - 5. Write: `wikilinkTarget` returns null, and the ref is then written some other way, when the title contains `#` or starts with `^`, when title, alias or heading contains `|`, `[`, `]`, a backslash or a line break, when a heading and a block id are both set, or when the title is empty and there is no fragment.
  - 6. Write form: `Title#Heading`, `Title#^ID` or `Title`, then `|alias` if an alias exists, wrapped in `[[ ]]`, or `![[ ]]` for an embed. Only a ref with no `pageId` is written as a wikilink; a ref bound to a page id is written by the other branch.
  - 7. The ref schema accepts `heading`, `blockId` (strings) and `embed` (only the literal `true`).
- **Data:** inline ref on a text run: `{ kind: 'page', pageId?, title?, alias?, heading?, blockId?, embed? }`. Index columns are in OLG-002.
- **API and events:** none. Runs inside Markdown import, export and block text parsing.
- **UI:** none in this entry. The panel is OLG-005.
- **Repo placement:** `packages/core/src/blocks/markdown-inline.ts` (`wikilinkTarget`, `BLOCK_ID_TOKEN`), `packages/core/src/blocks/text.ts` (ref schema), test `packages/core/tests/obsidian-links.test.ts` ("round-trips heading, block anchor, alias and embed wikilinks").
- **Dependencies:** block and inline model in folder 60 (`02-block-markdown-as-built.md`); entry numbers there are not repeated.
- **Acceptance:**
  - [x] `[[Plan#^01ARZ3NDEKTSV4RRFFQ69G5FAV|see]]` parses to a block id, an alias and no heading, and writes back unchanged.
  - [x] `[[Plan#^SHORT]]` parses as heading text `^SHORT`.
  - [x] A title containing `#` is not written as a wikilink.
  - [x] `![[Plan]]` round trips with `embed` true.
- **Test plan:** the existing round trip test; `packages/core/tests/obsidian-link-syntax.test.ts` adds cases for rules 1 to 7 (wrong-length and non-base32 block fragments, lower-case ids, empty alias, `#` and `|` splitting, line break and unclosed `[[` as literal text, each write refusal in rule 5, the page-id branch, and the ref schema). Ran locally with vitest, eslint, prettier and a targeted tsc. Not run: the db-level cross-workspace check (OLG-003) and any browser check.
- **Sources:** `packages/core/src/blocks/markdown-inline.ts`, `packages/core/src/blocks/text.ts`, commit 91b9747b; read.
- **Baseline:** `[x]` parse and write. `[ ]` no escaping form for a title that holds `#` (rule 5 makes it fall to the other write branch).
- **Arabic and RTL:** titles, headings and aliases are carried as Unicode text with no direction work. Fragment matching is in OLG-002.

### OLG-002 Link index and target resolution

- **Parent / sub-features:** child of OLG-001 for the data it indexes. No children.
- **What it does:** extracts every page link from a block tree, stores it with its fragment and embed flag, and resolves a link target to a page, to ambiguity, or to nothing.
- **Rules and edge cases:**
  - 1. `normalizePageTarget` applies NFKC, removes Arabic diacritics and tatweel, folds alef variants to a plain alef, trims, collapses runs of whitespace to one space and lower-cases. Two titles that differ only in those ways are the same target.
  - 2. `resolvePageTarget` matches by page id first, then by alias or title after normalization, and answers `resolved`, `ambiguous` (more than one page matches) or `unresolved`.
  - 3. `resolveFragment` works on the live blocks of the page in document order (`documentOrderBlocks`: parents before children, siblings by position; a block whose parent is missing goes after the tree in position order). A block anchor matches by id, case-insensitive. A heading matches the first `heading` block, in that order, whose plain text equals the fragment after `normalizePageTarget`, so the fold in rule 1 and trimmed, single-spaced text apply to headings too. The stored array order does not matter: #325 changed this from array order. No match returns null and the link keeps pointing at the page.
  - 4. `extractPageLinks` reads same-page `[[#Heading]]` and block refs and embeds. Each link carries `targetHeading` and `embed`.
  - 5. Storage: `workspace_page_links` gains `target_heading` TEXT and `is_embed` INTEGER NOT NULL DEFAULT 0. The migration checks `PRAGMA table_info` first, so it can run twice.
  - 6. `storedOutgoingLinks(pageId)` returns for each link `sourceBlockId`, `occurrence`, `rawTarget`, `kind` (`page` or `block`), `embed`, `targetHeading`, `targetPageId`, `targetBlockId`, `targetTitle` and `resolved`. The response shape is in SPR-803.
- **Data:** `workspace_page_links` with the two new columns.
- **API and events:** read by `GET /api/pages/:id/links` (OLG-003).
- **UI:** the Outgoing links list in OLG-005.
- **Repo placement:** `packages/core/src/pages/links.ts` (`documentOrderBlocks`, `resolveFragment`), `packages/db/src/migrations/061-link-fragments.ts` (number is as read at f3ce0e6c), `packages/db/src/repos/page-graph.ts` (`storedOutgoingLinks`), tests `packages/core/tests/obsidian-links.test.ts`, `packages/core/tests/resolve-fragment-order.test.ts` (duplicate headings, either array order), `packages/db/tests/page-graph-repo.test.ts` ("indexes heading targets and embeds, and lists outgoing links"), `packages/db/tests/link-fragments-migration.test.ts`.
- **Dependencies:** OLG-001; page store entries in folder 67.
- **Acceptance:**
  - [ ] `[[مَكتبة]]` resolves to a page titled `مكتبة`.
  - [ ] Two pages sharing a normalized title give `ambiguous`.
  - [ ] Two `Same` headings stored in reverse array order still resolve to the one first by position.
  - [ ] Running migration 061 twice changes nothing the second time.
  - [ ] An embed and a plain link to one page are two rows with `embed` false and true.
- **Test plan:** the existing tests above; add an ambiguity case and a heading with no match.
- **Sources:** `packages/core/src/pages/links.ts` (`documentOrderBlocks`, `resolveFragment`), `packages/db/src/repos/page-graph.ts`, `packages/db/src/migrations/061-link-fragments.ts`; read in full.
- **Baseline:** `[x]` all rules. `[ ]` an ambiguous link is stored with no target and shows as not found in the panel; nothing asks the author to pick.
- **Arabic and RTL:** rule 1 is the Arabic handling. Hamza and ya/alef-maqsura folding beyond alef variants is not done; `[unverified]` whether the other folds are wanted.

### OLG-003 Link graph model and local graph semantics

- **Parent / sub-features:** sibling of OLG-002. The three read routes are in SPR-803 and are not re-specified. No children.
- **What it does:** defines how the pure core builds the workspace graph, the neighbourhood of one page and the orphan list, which the routes and the panel read.
- **Rules and edge cases:**
  - 1. `buildLinkGraph` makes a node per live page with a `degree`, collapses repeated links between the same two pages into one edge with a `weight`, drops self-links and links that cross a workspace, and sorts for stable output. SPR-803 rules 3 to 5 give the exact ordering and degree.
  - 2. `localGraph` walks links in both directions by breadth-first search with depth clamped to 1 to 5 and returns empty for a page not in the graph (SPR-803 rule 6 gives the handler side).
  - 3. `orphanPages` lists pages with no edge in either direction. No route or panel reads it at the code read above; it is core only. `[unverified]` whether a surface is planned.
  - 4. The graph is built from stored links, so a link written but not yet saved is absent until the page is saved.
- **Data:** reads pages and `workspace_page_links`. No writes.
- **API and events:** none new. See SPR-803.
- **UI:** OLG-005.
- **Repo placement:** `packages/core/src/pages/link-graph.ts` (`buildLinkGraph`, `localGraph`, `orphanPages`), `packages/db/src/repos/page-graph.ts` (`storedLinkGraph`, `storedLocalGraph`), tests `packages/core/tests/obsidian-links.test.ts` ("builds the link graph, a local graph and the orphan list"), `packages/db/tests/page-graph-repo.test.ts`.
- **Dependencies:** OLG-002, SPR-803.
- **Acceptance:**
  - [ ] A page with no links in or out is in `orphanPages` and has `degree` 0.
  - [ ] A link to a page in another workspace adds no edge.
- **Test plan:** existing tests cover the graph, local graph and orphans; add the cross-workspace drop at the db level.
- **Sources:** `packages/core/src/pages/link-graph.ts`, `packages/db/src/repos/page-graph.ts`; read in full.
- **Baseline:** `[x]` rules 1 to 3. `[ ]` no orphan surface; no pagination on the graph, `[unverified]` for large workspaces.
- **Arabic and RTL:** titles are returned as stored.

### OLG-004 Unlinked mentions and rename follow

- **Parent / sub-features:** child of OLG-002. No children.
- **What it does:** finds text in other pages that names this page without linking it, and rewrites title links in other pages when a page is renamed.
- **Rules and edge cases:**
  - 1. Names are the title and aliases that have no `legacyNoteId`. A name under 2 characters is ignored. Longest names are tried first.
  - 2. A match is whole-word and case-insensitive. Text inside refs and inside code is masked. A page never matches itself. Matches do not overlap. At most 200 mentions return.
  - 3. Each mention carries `pageId`, `blockId`, `pageTitle`, `match` and a `snippet` of 40 characters either side.
  - 4. A block that already links to the page is skipped.
  - 5. Rename: `rewriteLinksForRename` changes only refs with no `pageId` whose normalized title equals an old name. The alias is kept, so only the target moves. Deleted blocks are untouched. Each changed block gets a new `updatedAt`.
  - 6. `renameLinksInWorkspace` is skipped when the title did not change or when another live page holds the same old title, because those links would then be ambiguous. Each edited page gets a history snapshot.
  - 7. The rewrite runs in the same transaction as the rename in `updateStoredPage`. A failure rolls both back.
- **Data:** page blocks, history snapshots, `workspace_page_links`.
- **API and events:** mentions through `GET /api/pages/:id/mentions` (`apps/web/src/server/handlers/pages/[id]/mentions/route.ts`, same `workspaceId` and 400 and 404 rules as SPR-803; not listed in SPR-803). Rename runs inside the page update route.
- **UI:** the Unlinked mentions list in OLG-005.
- **Repo placement:** `packages/core/src/pages/mentions.ts`, `packages/core/src/pages/rename.ts`, `packages/db/src/repos/page-graph.ts` (`storedUnlinkedMentions`, `renameLinksInWorkspace`), `packages/db/src/repos/pages.ts` (`updateStoredPage`), tests `packages/core/tests/obsidian-links.test.ts`, `packages/db/tests/page-graph-repo.test.ts`.
- **Dependencies:** OLG-002, history entries in folder 67.
- **Acceptance:**
  - [ ] A page called `Spacing` is found in a block with `spacing helped` and not in `[[Spacing]]`.
  - [ ] A page named `A` (1 character) yields no mentions.
  - [ ] Renaming `Old` to `New` turns `[[Old]]` into `[[New]]` and `[[Old|x]]` into `[[New|x]]`.
  - [ ] Two live pages titled `Old` mean no link is rewritten.
- **Test plan:** the existing tests; add the ambiguity skip and the rollback case.
- **Sources:** files in Repo placement; read.
- **Baseline:** `[x]` all rules. `[ ]` a rename does not follow links held in other workspaces (the graph drops them, OLG-003 rule 1).
- **Arabic and RTL:** whole-word matching for Arabic text is `[unverified]`: the word boundary is read from code that was not run against Arabic text here.

### OLG-005 Links panel

- **Parent / sub-features:** child of OLG-003 and OLG-004. No children.
- **What it does:** shows outgoing links, unlinked mentions and a local graph under a page.
- **Rules and edge cases:**
  - 1. Mounted in the page workspace below the editor. It loads links and mentions together, and the graph separately when the depth changes.
  - 2. A failed load shows `Links could not be loaded.` in rose text; lists keep their previous values.
  - 3. An unresolved link shows the raw target and `(not found)` and cannot be opened. A resolved one opens its page. An embed is prefixed `Embed: `.
  - 4. A heading target is appended as ` # Heading`.
  - 5. The graph has no physics: the centre sits in the middle of a 240 unit square, the first 8 neighbours on a ring of radius 70, the rest on a ring of radius 108. More than 16 neighbours share the second ring. Labels over 14 characters are cut to 13 plus an ellipsis.
  - 6. The graph is drawn only when there is more than one node; otherwise `No linked pages to draw.`
  - 7. Rows use `dir="auto"`, buttons use `min-h-11` and `text-start`.
- **Data:** none.
- **API and events:** SPR-803 routes and the mentions route in OLG-004.
- **UI:** three sections with headings `Outgoing links`, `Unlinked mentions`, `Local graph` and a depth select of 1, 2, 3.
- **Repo placement:** `apps/web/src/components/pages/LinksPanel.tsx`, `apps/web/src/components/pages/PageWorkspace.tsx`, test `apps/web/tests/links-panel-layout.test.ts` (layout only).
- **Dependencies:** OLG-003, OLG-004, SPR-803.
- **Acceptance:**
  - [ ] 11 neighbours give 12 distinct positions.
  - [ ] An Arabic title renders right to left inside its row.
  - [ ] A failed request shows the rose notice.
- **Test plan:** the layout unit test exists. Rendering, RTL and click behavior have no test; they need a Playwright spec in `apps/web/tests/ui` (CI only).
- **Sources:** `apps/web/src/components/pages/LinksPanel.tsx`; read in full.
- **Baseline:** `[x]` layout. `[x]` graph nodes other than the centre are `role=button` with a title label, `tabIndex` 0 and Enter or Space to open (a4/spec-05-graph-a11y); the centre is not a control. `[ ]` no Playwright keyboard spec yet.
- **Arabic and RTL:** `dir="auto"` per row; the SVG labels are not direction aware.

### OLG-006 Anchor list for the link menu

- **Parent / sub-features:** child of OLG-001 and OLG-002. No children.
- **What it does:** lists what a `[[Page#` link can point at on one page, so the editor menu can offer headings and block ids after the `#`.
- **Rules and edge cases:**
  - 1. `GET /api/pages/:id/anchors?workspaceId=` is read only. It uses `pageScope` and `pageAction`, so a missing or malformed workspace id answers 400 and an id outside the workspace answers 404 (same mapping as SPR-803).
  - 2. The answer is `{ headings: [{ id, level, text }], blocks: [{ id, type, preview }] }` over the live blocks of the page in tree order.
  - 3. Blocks with no text after whitespace collapse are skipped. A heading is listed once per normalized text, the first one, matching `resolveFragment` (OLG-002 rule 3), and only when its text is linkable: not empty and with none of `|`, `]`, `[`, backslash or a line break. A missing `level` prop is 1.
  - 4. `blocks` holds the first 200 text blocks (`ANCHOR_BLOCK_LIMIT`) of any type, each preview cut to 80 characters plus `...`.
  - 5. `filterAnchors(items, needle)` keeps the items whose heading text or preview contains the needle after `normalizePageTarget` on both sides; an empty needle keeps all. The editor menu calls it on every keystroke after `#`.
  - 6. The editor fetches once per target page and keeps the result in a per-menu cache. A failed fetch shows an empty list, not an error.
- **Data:** reads the page tree. No writes.
- **API and events:** `GET /api/pages/:id/anchors`. No events.
- **UI:** the `[[Page#` and `[[Page#^` menu in the editor lists headings, then blocks.
- **Repo placement:** `packages/core/src/pages/anchors.ts`, `packages/db/src/repos/pages.ts` (`storedPageAnchors`), `apps/web/src/server/handlers/pages/[id]/anchors/route.ts`, `apps/web/src/lib/pages-api.ts` (`fetchPageAnchors`), `apps/web/src/components/pages/editor/menus/useEditorMenus.tsx`, tests `packages/core/tests/page-anchors.test.ts`, `apps/web/tests/pages-anchors-api.test.ts`.
- **Dependencies:** OLG-001, OLG-002, SPR-803 for the error mapping.
- **Acceptance:**
  - [ ] Two headings with the same text list once, the first by position.
  - [ ] A heading containing `|` is not listed.
  - [ ] A page with 300 text blocks lists 200.
  - [ ] An Arabic needle without diacritics finds a heading that has them.
- **Test plan:** the two existing test files; add the 200 block cap and the filter cases if absent. `[unverified]` which of these they already hold: the test bodies were not read in full.
- **Sources:** files in Repo placement except the tests; read.
- **Baseline:** `[x]` rules 1 to 5 in code. `[ ]` the menu behavior in rule 6 was read from the hook, not run.
- **Arabic and RTL:** the filter uses `normalizePageTarget`, so diacritics, tatweel and alef variants are folded. Previews are cut by code point, not by display width.
