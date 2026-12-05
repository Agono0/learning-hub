# 02.18 Page and paragraph details (full template entries)

**Status:** reachable - `apps/web/app/notes/page.tsx` exists and the import graph reaches it; `packages/core/tests/designer-code.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-02-blocks.md` (page concepts, verified where cited), `../research/obsidian-inventory-11-editing-syntax.md` (code fence and syntax details, verified where cited).

These entries cover paragraph-level editing, page chrome (title, icon, cover), page creation, sub-page blocks, page display settings and code block editing.

### BLK-288 Paragraph editing details

- **Parent / sub-features:** BLK-037 family. Children: BLK-230 (list keyboard table cousin).
- **What it does:** the default block's split, merge and soft-break behaviors.
- **Rules and edge cases:**
  1. Enter splits at the caret: tail text with its marks moves to a new paragraph (BLK-230 rule 2 pattern, pinned here for paragraphs).
  2. Shift+Enter inserts a soft line break within the block (proposal; the verse block BLK-191 is the multi-soft-break alternative).
  3. Backspace at start merges with the previous block when it is a text block (marks concatenate per BLK-200); when it is not, Backspace selects it (proposal; two-step safety).
  4. A soft break exports as a trailing-double-space line or backslash break per the target flavor (BLK-160 flavor table, proposal).
  5. Empty paragraphs are valid blocks (proposal; they are vertical rhythm, not errors) but three or more consecutive empty paragraphs normalize to two on save (proposal).
- **Data:** paragraph block per BLK-003; soft break as a run token (BLK-020).
- **API and events:** none.
- **UI:** none beyond editing.
- **Repo placement:** core `packages/core/src/blocks/paragraph.ts` (new), tests (new).
- **Dependencies:** BLK-003, BLK-020, BLK-160, BLK-191, BLK-200, BLK-230.
- **Acceptance:**
  - [ ] Split, merge, soft-break and normalization rules tested.
  - [ ] Export fixtures for soft breaks.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** soft breaks keep direction; empty-paragraph normalization is direction-neutral.

### BLK-289 Page title editing

- **Parent / sub-features:** page chrome (04/05 lane owns page entity; this entry owns the editor surface, coordinate). Children: BLK-286 rule 4 (focus).
- **What it does:** the title field at the top of a page.
- **Rules and edge cases:**
  1. The title is plain text, single line, 500 characters max (DBS-180 rule 4 pattern, pinned); Enter moves to the first body block (creating one when empty, proposal).
  2. The placeholder is "Untitled" localized; an untitled page shows its id-derived label in lists (04 lane's list surfaces, coordinate) (proposal).
  3. Title edits autosave like body edits (BLK-284); the title is part of the same document transaction stream (proposal).
  4. Pasting into the title flattens newlines (BLK-219 rule 2, pinned).
  5. The title renders in the browser tab with the page icon (proposal).
- **Data:** title on the page record.
- **API and events:** page update events.
- **UI:** title field.
- **Repo placement:** web editor shell (new), tests (new).
- **Dependencies:** BLK-219, BLK-284, BLK-286, DBS-180.
- **Acceptance:**
  - [ ] Enter-to-body and flatten rules tested.
  - [ ] Tab title update tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [x] partial (page title editing exists per `apps/web/app/notes/page.tsx`, verified anchor; block-era behavior new).
- **Arabic and RTL:** the title follows document direction (BLK-108).

### BLK-290 Page icon and cover rules

- **Parent / sub-features:** page chrome (coordinate 04/05 lane). Children: BLK-258 (cover is an image).
- **What it does:** the optional emoji icon and cover image on a page.
- **Rules and edge cases:**
  1. Icon: one emoji or none (proposal; no image icons in v1, consistent with BLK-273 rule 1); a "random" action picks from a fixed pleasant set (proposal).
  2. Cover: an uploaded image or a built-in gradient set (proposal; no external image search integration in v1, nothing-paid rule).
  3. Cover position is adjustable by drag (focal point stored as a percentage pair, proposal).
  4. Icon and cover appear in the page header, in lists (04 lane), in mention chips (BLK-202) and in exports' frontmatter envelope (BLK-160) (proposal).
  5. Removing either is one action, undoable (BLK-244).
- **Data:** `icon`, `cover: { assetId | gradientId, focalY }` on the page record (proposal).
- **API and events:** page update events.
- **UI:** pickers, focal drag.
- **Repo placement:** web page header (new), core emoji set data (new), tests (new).
- **Dependencies:** BLK-160, BLK-202, BLK-244, BLK-258, BLK-265.
- **Acceptance:**
  - [ ] Focal point storage and render tested.
  - [ ] Envelope export tested.
- **Test plan:** UI; unit.
- **Sources:** icons and covers per `notion-inventory-02-blocks.md` (verified as concepts); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the header mirrors; emoji are direction-neutral.

### BLK-291 Sub-page block details

- **Parent / sub-features:** BLK-050 family (page links). Children: BLK-202 (mention chips), 04/05 lane (page tree).
- **What it does:** a page linked inside another page as a block: the sub-page card.
- **Rules and edge cases:**
  1. Creating a sub-page from the slash menu or the `+` action creates the page as a child in the tree and inserts its card (proposal; one action, two effects).
  2. The card shows icon, title (live), and a child-count badge (proposal); it navigates on click.
  3. Moving the card block to another page moves the tree parentage with it (proposal; the card is the tree position, decision recorded; the BLK-245 move flow handles tree updates).
  4. Deleting the card asks: remove the link only, or move the page to trash (BLK-007) (proposal).
  5. The same page can have cards in multiple places (links, not tree positions, beyond its primary one, proposal).
- **Data:** sub-page block `{ pageId }`.
- **API and events:** page tree events (04/05 lane).
- **UI:** card rendering, delete choice.
- **Repo placement:** core block (new), web card (new), tests (new).
- **Dependencies:** BLK-007, BLK-050, BLK-202, BLK-245, 04-lane tree entries.
- **Acceptance:**
  - [ ] Create-and-link single action tested.
  - [ ] Move-parentage and delete choices tested.
- **Test plan:** UI; unit.
- **Sources:** sub-pages per `notion-inventory-02-blocks.md` (verified as a concept); card-is-position decision proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** cards mirror; titles `dir="auto"`.

### BLK-292 New page creation flows

- **Parent / sub-features:** page lifecycle (04/05 lane owns; editor consumes). Children: BLK-286 rule 4, BLK-291.
- **What it does:** every way a page comes into existence from the editor.
- **Rules and edge cases:**
  1. Paths: sidebar new-page (04 lane), sub-page card (BLK-291), mention picker create (BLK-202 rule 3), template apply (DBS-075 family), duplication (page duplicate action, 04 lane) (proposal; all converge on one create function).
  2. A new page opens in the editor with the title focused (BLK-286 rule 4, pinned).
  3. Creation never blocks on content: the page exists with an empty body immediately (proposal).
  4. The create function takes the parent, an optional template, and an optional title; everything else is defaults (proposal).
- **Data:** page record per the 04/05 lane.
- **API and events:** page created event.
- **UI:** none beyond the entry points.
- **Repo placement:** core page create (new, 04/05 lane coordinate), tests (new).
- **Dependencies:** BLK-202, BLK-286, BLK-291, DBS-075.
- **Acceptance:**
  - [ ] Convergence test (all paths create equivalent pages).
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-293 Breadcrumb and page context in the editor

- **Parent / sub-features:** page chrome. Children: BLK-291.
- **What it does:** the breadcrumb above the title showing where this page lives.
- **Rules and edge cases:**
  1. The breadcrumb shows the ancestor chain (04/05 lane tree), each entry a link, collapsed to first-plus-last with an overflow menu beyond 3 (proposal).
  2. Pages with multiple parents (linked workspaces are v2) show the primary chain (proposal; multi-parent UX is v2, recorded).
  3. The breadcrumb hides on public shared pages beyond the shared root (proposal; the sharer's tree above the share root is private structure).
- **Data:** none.
- **API and events:** none.
- **UI:** breadcrumb bar.
- **Repo placement:** web editor shell (new), tests (new).
- **Dependencies:** BLK-291, 04-lane tree entries.
- **Acceptance:**
  - [ ] Overflow collapse tested.
  - [ ] Public-page hiding tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the breadcrumb mirrors (root at inline-start).

### BLK-294 Page width and typography settings

- **Parent / sub-features:** BLK-110 (editor preferences). Children: design tokens (verified anchor `packages/core/src/design-tokens.ts`).
- **What it does:** per-page display settings: width, font, text size.
- **Rules and edge cases:**
  1. Width: normal (readable measure per the design tokens) or full width, per page (proposal).
  2. Font: default, serif, mono per page (proposal; the set comes from design tokens, not arbitrary fonts, so exports and print stay consistent).
  3. Text size: small, default, large per page (proposal; a display scale, not content).
  4. These settings are display-only: they never export, never print differently by default (print uses the default measure, BLK-114, proposal), and never sync as content (proposal).
  5. Settings live with the page (per page, shared for all viewers, proposal; a reader's personal override is v2, recorded).
- **Data:** page display settings on the page record.
- **API and events:** page update events.
- **UI:** page settings menu.
- **Repo placement:** web editor shell (new), tokens from `packages/core/src/design-tokens.ts` (verified anchor), tests (new).
- **Dependencies:** BLK-110, BLK-114, design tokens.
- **Acceptance:**
  - [ ] Display-only rule tested (export and print unchanged).
- **Test plan:** UI; visual.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic font stacks come from the design tokens (verified anchor); settings localize.

### BLK-295 Editor empty states

- **Parent / sub-features:** BLK-106. Children: BLK-286.
- **What it does:** what an empty page and an empty workspace show.
- **Rules and edge cases:**
  1. Empty page: title focused, body shows the placeholder "Type / for blocks or start writing" localized (proposal).
  2. The placeholder disappears on the first keystroke and never returns once content existed in the session (proposal).
  3. A page that failed to load shows the failed state (BLK-286 rule 3), never an empty page (proposal; empty is a truth, not a fallback).
  4. First-ever page in a workspace shows the placeholder plus three hint chips (make a list, paste Markdown, open the slash menu) that dismiss forever per user after use or dismissal (proposal).
- **Data:** hint dismissal per user (local state).
- **API and events:** none.
- **UI:** placeholders, hint chips.
- **Repo placement:** web editor shell (new), tests (new).
- **Dependencies:** BLK-106, BLK-235, BLK-286.
- **Acceptance:**
  - [ ] Placeholder lifecycle tested.
  - [ ] Failed-is-not-empty tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** placeholders and chips localize and mirror.

### BLK-296 Code block editing details

- **Parent / sub-features:** BLK-045, BLK-141. Children: BLK-127 (auto-format never inside).
- **What it does:** editing inside code blocks: keys, language, copy.
- **Rules and edge cases:**
  1. Tab inserts two spaces (or a tab per the block's indent setting, proposal); Tab never moves focus while the caret is in a code block, and Escape-then-Tab is the documented focus exit (BLK-107 requirement, proposal).
  2. The language picker lists the highlighter's languages with a filter box; "plain" is a language (proposal).
  3. Enter splits lines inside the block (never creates blocks, BLK-100 rule 5 family, pinned); Mod+Enter exits to a new paragraph after the block (proposal).
  4. The copy action copies the raw code (no line numbers, no styling, proposal).
  5. Line numbers and wrap are per-block display settings (BLK-141 owns the toggles); wrap is off by default (proposal).
  6. Very long lines (over 500 characters) and very large pastes (over 10,000 lines) degrade per BLK-112 with a notice (proposal).
- **Data:** code block `{ language, code, showLineNumbers?, wrap? }`.
- **API and events:** none.
- **UI:** language picker, copy button, settings.
- **Repo placement:** core `packages/core/src/blocks/code.ts` (new), web (new), tests (new).
- **Dependencies:** BLK-045, BLK-100, BLK-107, BLK-112, BLK-127, BLK-141.
- **Acceptance:**
  - [ ] Tab and focus-exit behavior tested.
  - [ ] Mod+Enter exit tested.
  - [ ] Copy-raw tested.
- **Test plan:** UI; unit.
- **Sources:** fence syntax per `obsidian-inventory-11-editing-syntax.md` section 3 (verified); behaviors proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** code is always LTR with mono font (BLK-124, BLK-210); the picker and buttons mirror.

### BLK-297 Editor command palette integration

- **Parent / sub-features:** BLK-103. Children: 04-lane global command palette (coordinate).
- **What it does:** editor commands are addressable by id and appear in the workspace command palette.
- **Rules and edge cases:**
  1. Every editor command has a stable id, a localized label and an optional default shortcut (the requirement from `obsidian-inventory-16-commands-hotkeys.md`, pinned there: addressable by id, rebindable per device, conflicts shown at bind time).
  2. The command list is data in core; the slash menu, block menu, toolbar and palette all read it (proposal; one registry, four surfaces, per BLK-003's registry philosophy).
  3. Palette scope: when an editor has focus, editor commands rank first; otherwise they appear under an "Editor" group (proposal).
  4. Commands disabled in the current context (no selection, read-only) show greyed with the reason on hover (proposal; hidden commands are undiscoverable, greyed ones teach).
  5. Shortcut rebinding is per device (pinned from the research); conflicts show both commands at bind time (pinned).
- **Data:** command registry in core; keybindings per device (local storage, proposal).
- **API and events:** none.
- **UI:** palette integration, rebinding UI.
- **Repo placement:** core `packages/core/src/blocks/commands.ts` (new), web palette glue (new), tests (new).
- **Dependencies:** BLK-103, BLK-211, BLK-235, BLK-240, 04-lane palette.
- **Acceptance:**
  - [ ] Registry completeness test (every command has id, label, context rule).
  - [ ] Conflict display tested.
  - [ ] Context-greying with reasons tested.
- **Test plan:** unit; UI.
- **Sources:** command requirements per `obsidian-inventory-16-commands-hotkeys.md` (verified requirements as cited in the BLK-039 area research note); registry design proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic layouts tested per the pinned research requirement (physical-key versus character-key bindings).
