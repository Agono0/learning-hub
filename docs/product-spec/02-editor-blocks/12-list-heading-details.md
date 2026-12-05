# 02.12 Heading and list editing details (full template entries)

**Status:** reachable - `apps/web/app/notes/page.tsx` exists and the import graph reaches it; `packages/core/tests/designer-divider.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/obsidian-inventory-11-editing-syntax.md` (list and heading Markdown forms, verified), `../research/notion-inventory-02-blocks.md` (block type behaviors, verified where cited).

These entries deepen the text block types with per-type editing rules. Marks and selection rules live in the 10-inline file; conversion framework rules live in BLK-036 (turn-into) and the 06-autoformat file; this file owns per-type behavior.

### BLK-223 Heading editing rules

- **Parent / sub-features:** BLK-037 family (paragraph and headings). Children: BLK-151 (table of contents), BLK-231 (anchors).
- **What it does:** heading levels 1 to 3, their editing behaviors and their place in page structure.
- **Rules and edge cases:**
  1. Levels are 1, 2, 3 only (BLK-162 rule 6 pins clamping); the turn-into menu and markdown shortcuts (`#` to `###`) produce exactly these.
  2. Enter at the end of a heading creates a paragraph, not another heading (proposal; headings are not lists).
  3. Backspace at the start of a heading demotes it to a paragraph (level then type; a level-2 heading backspaces to level 1, then paragraph, proposal).
  4. Heading text is single-line: paste flattens newlines to spaces (BLK-219 rule 2 pattern), and Enter never splits a heading into two headings (it creates the paragraph and moves the tail text into it, proposal).
  5. The table of contents block (BLK-151) derives from headings live; editing a heading updates every TOC on the page in the same render pass (proposal).
  6. Headings support all marks and mentions (BLK-200 rules); code marks in headings render mono at heading weight (proposal).
- **Data:** heading block `{ level: 1|2|3 }` per the block registry (BLK-003).
- **API and events:** none.
- **UI:** per-level sizes from design tokens (verified anchor `packages/core/src/design-tokens.ts`).
- **Repo placement:** the heading kind is registered in `BUILTIN_SPECS` in `packages/core/src/blocks/specs.ts`, with the behaviour in `packages/core/src/blocks/markdown.ts`, `packages/core/src/blocks/outline.ts` and `packages/core/src/blocks/refs.ts`. `packages/core/src/blocks/heading.ts` never existed.
- **Dependencies:** BLK-003, BLK-036, BLK-151, BLK-162, BLK-200, BLK-219.
- **Acceptance:**
  - [ ] Enter, Backspace and split rules tested per level.
  - [ ] TOC same-pass update tested.
- **Test plan:** unit; UI.
- **Sources:** heading syntax per `obsidian-inventory-11-editing-syntax.md` section 2 (verified); behaviors proposal.
- **Baseline:** [x] partial (text editing exists per `apps/web/app/notes/page.tsx`, verified anchor; block model new).
- **Arabic and RTL:** heading alignment follows block direction (BLK-108); sizes unchanged.

### BLK-224 Bullet list editing rules

- **Parent / sub-features:** BLK-038 family (lists). Children: BLK-229, BLK-230.
- **What it does:** bulleted lists with nesting.
- **Rules and edge cases:**
  1. Marker is always `-` in storage and export (BLK-161 pins marker normalization); display marker cycles disc, circle, square by depth (proposal).
  2. Indent (Tab) nests under the previous sibling; at depth 8 indenting refuses silently (the keystroke does nothing, BLK-115 keeps typing latency; depth cap proposal).
  3. Outdent (Shift+Tab) past the top level converts the item to a paragraph (proposal).
  4. Enter on an empty item outdents it one level; on an empty top-level item converts to paragraph (proposal; the standard list exit).
  5. A bullet item's children are bullet items or other block types; mixed children keep their own types (proposal; a bullet can parent a paragraph or an image).
  6. Dragging an item moves its whole subtree (BLK-102).
- **Data:** list item block per BLK-003 with nesting per BLK-001.
- **API and events:** none.
- **UI:** depth markers; indent guides optional (BLK-110 preference).
- **Repo placement:** core `packages/core/src/blocks/list.ts` (new), tests `packages/core/tests/list.test.ts` (new).
- **Dependencies:** BLK-001, BLK-003, BLK-036, BLK-102, BLK-161.
- **Acceptance:**
  - [ ] Indent, outdent, exit-empty and depth-cap rules tested.
  - [ ] Mixed children tested.
- **Test plan:** unit.
- **Sources:** list syntax per `obsidian-inventory-11-editing-syntax.md` section 2 (verified); behaviors proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** markers sit on the inline-start side (right in RTL); indent guides mirror.

### BLK-225 Numbered list editing rules

- **Parent / sub-features:** BLK-038 family. Children: BLK-229, BLK-230.
- **What it does:** numbered lists with renumbering and start offsets.
- **Rules and edge cases:**
  1. Numbers are computed from position; the stored data is the list, not the numbers (proposal; edits renumber instantly, no stored stale numbers).
  2. A list interrupted by a non-list block restarts at 1; the interruption is the boundary (proposal; Markdown's lazy continuation is not adopted, BLK-161 ambiguity rules).
  3. Start offset: the first item can carry `start: n` (from `3. ` auto-format or manual setting); siblings follow from it (proposal; export writes the explicit numbers per BLK-160).
  4. Number style cycles decimal, lower-alpha, lower-roman by depth (proposal).
  5. Renumbering is display-only and never an edit event: it does not dirty the document or bump updated time (DBS-019 analogue for pages, proposal).
  6. Nested numbered items number within their parent (1, 1.1-style compound numbering is not used; each level restarts, proposal).
- **Data:** list item `{ start?: number }` on the first item only.
- **API and events:** none.
- **UI:** per-depth styles; start setting in the item menu.
- **Repo placement:** as BLK-224.
- **Dependencies:** BLK-003, BLK-036, BLK-160, BLK-161, BLK-224.
- **Acceptance:**
  - [ ] Restart-on-interruption and start-offset tested.
  - [ ] No-dirty-on-renumber asserted.
  - [ ] Depth styles tested visually.
- **Test plan:** unit; visual.
- **Sources:** ordered list syntax per `obsidian-inventory-11-editing-syntax.md` section 2 (verified); numbering design proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** numerals follow the editor's numbering setting (LAN-006); markers sit inline-start.

### BLK-226 Todo list editing rules

- **Parent / sub-features:** BLK-038 family, DBS-015 (checkbox property cousin). Children: BLK-229, BLK-230.
- **What it does:** checkable items with states and optional sorting behaviors.
- **Rules and edge cases:**
  1. States are unchecked and checked only (proposal; no indeterminate state on editor todos; the parent-rollup of child states is display-only per rule 3).
  2. Checking an item does not move it; an optional per-page setting sorts checked items to the bottom of their list (proposal, default off).
  3. A parent todo shows a fraction badge (2/5) when it has todo children; the badge is display-only, clicking it expands the children (proposal).
  4. Checked items render with the checked style (dimmed, no strikethrough by default; strikethrough is a mark the user adds, proposal decision recorded).
  5. Enter on a checked item creates an unchecked sibling (proposal).
  6. Export writes `- [ ]` and `- [x]` (BLK-160); import maps both, plus `- [>]` and other Obsidian checkbox variants to unchecked with the variant noted in the envelope (proposal; variant fidelity is v2).
- **Data:** todo item `{ checked: bool }`.
- **API and events:** none.
- **UI:** checkbox, badge, checked style, the sort setting.
- **Repo placement:** as BLK-224.
- **Dependencies:** BLK-003, BLK-036, BLK-160, BLK-161, DBS-015.
- **Acceptance:**
  - [ ] Badge fraction and expand tested.
  - [ ] Sort-checked setting tested (off default).
  - [ ] Export and import fixture set including variant mapping.
- **Test plan:** unit fixtures.
- **Sources:** checkbox syntax per `obsidian-inventory-11-editing-syntax.md` section 2 (verified); state rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** checkboxes sit inline-start; the badge localizes.

### BLK-227 Toggle list editing rules

- **Parent / sub-features:** BLK-038 family. Children: BLK-152 (synced content inside toggles allowed).
- **What it does:** collapsible list items whose children hide behind a disclosure control.
- **Rules and edge cases:**
  1. Collapse state persists per user per block (local storage keyed by block id, proposal; it is view state, not content, so it is not in the document and not synced to other users).
  2. A toggle with no children behaves as a bullet (the disclosure control hides, proposal).
  3. Dropping blocks into a closed toggle opens it (proposal; dropping into an invisible target is a trap).
  4. Keyboard: Enter at the end of an open toggle's text creates the first child; on a closed toggle creates a sibling (proposal); Ctrl+Enter toggles collapse.
  5. Export writes toggles as nested lists with the marker convention of BLK-160 (plus the envelope if the target flavor lacks toggles).
  6. Find-in-page (04 lane) expands closed toggles that contain a match (proposal; search must not hide hits).
- **Data:** toggle item block per BLK-003; collapse state local.
- **API and events:** none.
- **UI:** disclosure control, empty-toggle bullet state.
- **Repo placement:** as BLK-224; UI state hook `apps/web/src/components/editor/useCollapse.ts` (new).
- **Dependencies:** BLK-001, BLK-003, BLK-160, 04-lane search.
- **Acceptance:**
  - [ ] Persistence per user tested (reload keeps state, other user unaffected).
  - [ ] Drop-opens and keyboard rules tested.
  - [ ] Search-expand tested with the 04 lane's search.
- **Test plan:** unit; UI.
- **Sources:** toggle lists exist per `notion-inventory-02-blocks.md` (verified as a concept); behaviors proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the disclosure control mirrors (points inline-start).

### BLK-228 Quote editing rules

- **Parent / sub-features:** BLK-040 family. Children: none.
- **What it does:** quote blocks with optional nested content.
- **Rules and edge cases:**
  1. A quote holds text with marks; a quote can parent nested blocks (lists, paragraphs) created by indenting or pasting inside (proposal).
  2. Enter at the end twice exits the quote to a paragraph after it (proposal; single Enter continues inside).
  3. Backspace at the start of a quote removes the quote formatting and keeps the text as a paragraph (proposal).
  4. The verse block (BLK-191) is the line-break-preserving sibling; quotes collapse soft line breaks per BLK-218 rule 1, verse keeps them (cross-reference for the turn-into choice).
  5. Export writes `> ` lines; nested blocks in quotes export as nested quoted lines where the flavor supports it, else the envelope (BLK-160).
- **Data:** quote block per BLK-003.
- **API and events:** none.
- **UI:** quote bar styling from design tokens.
- **Repo placement:** core `packages/core/src/blocks/quote.ts` (new), tests there.
- **Dependencies:** BLK-003, BLK-160, BLK-191, BLK-218.
- **Acceptance:**
  - [ ] Exit, unformat and nesting rules tested.
  - [ ] Export nested-quote fixture.
- **Test plan:** unit.
- **Sources:** quote syntax per `obsidian-inventory-11-editing-syntax.md` section 2 (verified); behaviors proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the quote bar sits inline-start.

### BLK-229 List conversion matrix

- **Parent / sub-features:** BLK-036 (turn-into). Children: BLK-224, BLK-225, BLK-226, BLK-227.
- **What it does:** converting between list types and paragraphs: what is kept, what is lost, per pair.
- **Rules and edge cases:**
  1. The matrix (bullet, numbered, todo, toggle, paragraph, heading) times (same set) is data with a conformance test; every cell states keep-children, keep-marks, keep-state (checked, collapse), or loss (proposal).
  2. Todo to bullet or numbered drops checked state (loss noted in the matrix); bullet to todo adds unchecked state (proposal).
  3. Toggle to bullet keeps children visible (collapse state is view state, BLK-227 rule 1, so nothing to lose).
  4. List to heading keeps marks but drops children into following siblings (heading cannot parent list items, BLK-223; children outdent to top level after the heading, proposal).
  5. Converting a multi-block selection converts each block by the same matrix cell (proposal).
- **Data:** the matrix as data in core.
- **API and events:** none.
- **UI:** turn-into menu per BLK-036.
- **Repo placement:** core `packages/core/src/blocks/convert.ts` (new), tests `packages/core/tests/convert.test.ts` (new) with the matrix conformance test.
- **Dependencies:** BLK-036, BLK-223 to BLK-227.
- **Acceptance:**
  - [ ] Matrix conformance test over every pair.
  - [ ] Multi-block conversion tested.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none beyond block direction rules.

### BLK-230 List keyboard behaviors

- **Parent / sub-features:** BLK-103. Children: BLK-224 to BLK-227.
- **What it does:** the complete Enter, Tab, Shift+Tab, Backspace, Delete behavior table per list type and caret position.
- **Rules and edge cases:**
  1. The behavior table is data: rows for (list type) times (caret at start, middle, end, empty item, collapsed toggle) with the resulting action, tested exhaustively (proposal; this table is the single source the editor implements).
  2. Enter splits at the caret, moving the tail to the new item, keeping marks at the split point (proposal; the new item inherits trailing marks only when the caret was at the very end).
  3. Backspace at start merges into the previous item (text concatenation with a space rule: no added space when joining after sentence punctuation, proposal).
  4. Delete at end pulls the next block up, converting it to text when it is a text block, or ending the list when it is not (proposal).
  5. Ctrl+Shift+Arrow moves the item with its subtree (BLK-102 keyboard path).
- **Data:** behavior table in core.
- **API and events:** none.
- **UI:** none (keyboard only).
- **Repo placement:** core `packages/core/src/blocks/list-keys.ts` (new), tests `packages/core/tests/list-keys.test.ts` (new) generated from the table.
- **Dependencies:** BLK-102, BLK-103, BLK-224 to BLK-227.
- **Acceptance:**
  - [ ] Exhaustive table test (every row executed).
  - [ ] Mark inheritance at split tested.
- **Test plan:** unit, table-driven.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** caret positions are logical (BLK-108 rule); Backspace merges in logical order.

### BLK-231 Heading anchors

- **Parent / sub-features:** BLK-223. Children: BLK-201 (link editor anchor input), BLK-151.
- **What it does:** stable anchor links to headings (`page#heading`) for links, TOC jumps and cross-page references.
- **Rules and edge cases:**
  1. Anchors are by heading block id, not slug: links store `lh://block/<id>`; the URL fragment for sharing derives from the id, so renaming the heading never breaks links (proposal; slug-based anchors are the common design and the common breakage, decision recorded).
  2. The share-URL fragment includes a readable slug for humans (`#block-id-slug`); the id leads, the slug is decorative (proposal).
  3. A deleted heading leaves links pointing at the page top with the deleted pattern (BLK-201 rule 6).
  4. Markdown export of an internal heading link writes the id-based target; on plain-Markdown export (no app to resolve ids) it writes the heading text as a GitHub-style slug with the rename-break caveat noted in the export report (proposal; BLK-176 family pattern of honest degradation).
  5. TOC entries jump by id anchor with the BLK-002.3 highlight.
- **Data:** no new fields (block id reuse).
- **API and events:** none.
- **UI:** "copy link to heading" in the heading menu.
- **Repo placement:** core in `packages/core/src/blocks/links.ts` (new), tests there; export slugs in the BLK-160 exporter.
- **Dependencies:** BLK-002, BLK-151, BLK-160, BLK-201, BLK-223.
- **Acceptance:**
  - [ ] Rename-stability test (link survives heading rename and text change).
  - [ ] Export slug degradation noted in the export report test.
- **Test plan:** unit.
- **Sources:** proposal; slug fragility is the reason for id-first, recorded.
- **Baseline:** [ ] new.
- **Arabic and RTL:** slugs transliterate to ASCII with a fallback to the bare id when the heading is all non-Latin (proposal; Arabic headings get id-only fragments).

### BLK-232 Heading auto-numbering option

- **Parent / sub-features:** BLK-223. Children: BLK-151.
- **What it does:** an optional per-page display of computed heading numbers (1, 1.1, 1.1.1).
- **Rules and edge cases:**
  1. Off by default; enabling is a page setting (proposal) that prefixes computed numbers in the editor, TOC, print and export (consistent surfaces, proposal).
  2. Numbers are computed, never stored (BLK-225 rule 1 analogue); toggling the setting changes no content.
  3. Numbering follows document order of headings regardless of nesting depth in the block tree (headings are flat; lists own hierarchy, proposal).
  4. Arabic documents number with Arabic-Indic digits when LAN-006 applies (display only).
- **Data:** page setting (page settings schema per BLK-110's storage, `unknown` until that lands).
- **API and events:** none.
- **UI:** setting toggle; numbers in editor, TOC, print, export.
- **Repo placement:** core numbering compute `packages/core/src/blocks/heading-numbering.ts` (new), tests there.
- **Dependencies:** BLK-110, BLK-114, BLK-151, BLK-223, LAN-006.
- **Acceptance:**
  - [ ] Compute order test over a nested fixture.
  - [ ] No-content-change assertion on toggle.
  - [ ] Four-surface consistency tested (editor, TOC, print, export).
- **Test plan:** unit; visual for print.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** digit choice per LAN-006; numbers sit inline-start of the heading.

### BLK-233 Divider and spacer behaviors

- **Parent / sub-features:** BLK-041. Children: BLK-160 (`---`).
- **What it does:** the horizontal divider block: insertion, selection, deletion.
- **Rules and edge cases:**
  1. Inserted by `---` auto-format (BLK-120 family) or the slash menu; creates a divider and a following empty paragraph when at document end (proposal; the caret needs somewhere to go).
  2. The divider is selectable as a block (BLK-034 selection); Backspace with the divider selected deletes it without a confirm (proposal).
  3. Enter with a divider selected creates a paragraph after it (proposal).
  4. A divider never has children, marks, or comments anchored to text (comments anchor to the block, BLK-208).
  5. Export writes `---` surrounded by blank lines; consecutive dividers export as one (normalization, proposal).
- **Data:** divider block, no fields.
- **API and events:** none.
- **UI:** selection ring on focus.
- **Repo placement:** core `packages/core/src/blocks/divider.ts` (new), tests there.
- **Dependencies:** BLK-003, BLK-034, BLK-120, BLK-160, BLK-208.
- **Acceptance:**
  - [ ] Insert, delete, Enter-after rules tested.
  - [ ] Consecutive-divider export normalization tested.
- **Test plan:** unit.
- **Sources:** `---` syntax per `obsidian-inventory-11-editing-syntax.md` section 2 (verified); behaviors proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none (direction-neutral).

### BLK-234 List Markdown round-trip fixtures

- **Parent / sub-features:** BLK-160. Children: BLK-224 to BLK-227.
- **What it does:** the fixture corpus that proves list Markdown round-trips byte-stable.
- **Rules and edge cases:**
  1. One fixture per rule in BLK-224 to BLK-227 that touches Markdown: markers, depth, todos, toggles, start offsets, interruptions (proposal; the corpus is the executable form of the list entries).
  2. Round-trip means export(import(x)) equals x for every fixture (BLK-160 rule 1, pinned).
  3. Import-only fixtures (non-canonical input like `*` bullets) assert the normalized export (BLK-161).
  4. Arabic list fixtures cover RTL nesting and Arabic-Indic numbering input (`١.` parses as an ordered list with the value, proposal).
  5. The corpus lives in the repo and runs in CI; a failed fixture blocks merge (proposal).
- **Data:** fixture files.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/fixtures/lists/` (new) with the runner in `packages/core/tests/markdown-roundtrip.test.ts` (new).
- **Dependencies:** BLK-160, BLK-161, BLK-224 to BLK-227, LAN-006.
- **Acceptance:**
  - [ ] Every fixture passes in CI.
  - [ ] Arabic fixtures present and passing.
- **Test plan:** this entry is the test plan.
- **Sources:** list syntax per `obsidian-inventory-11-editing-syntax.md` (verified).
- **Baseline:** [ ] new.
- **Arabic and RTL:** the Arabic fixtures are the core of this entry.
