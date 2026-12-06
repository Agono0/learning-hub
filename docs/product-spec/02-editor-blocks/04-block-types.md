# 02.04 Block types

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `apps/web/tests/code-runner-stop.test.ts` imports it; not driven in a browser.

Each type below is one registration (BLK-003). Props are the typed `props` JSON. Text-holding types also carry `text` runs (BLK-020). "AppFlowy evidence" lines carry the research labels (verified, proposal, unknown) and describe behavior only. No code or schema from AppFlowy is used.

Numbering: 040 to 049 text and structure, 050 to 059 media and embeds, 060 to 069 layout, 070 to 079 reference and navigation, 080 to 089 learning blocks (Learning HUB originals).

### BLK-040 [ ] Paragraph and headings

Source: Notion, Obsidian, AppFlowy (paragraph default; headings H1 to H3 verified in effect through outline defaults; H4 to H6 insertable is unknown)
Priority: P0 Effort: S Depends on: BLK-003
Existing code: Markdown headings render through `apps/web/src/ui/Markdown.tsx`.
Summary: `paragraph` and `heading` (props `level` 1 to 6). We support six levels, because Markdown and Obsidian import produce them. The slash menu offers H1 to H3 and the turn-into menu offers all six.
Data model: `heading.props = { level: 1..6, toggle?: boolean }`. A heading with `toggle: true` can hold children and collapse (this replaces a separate toggle-heading type; see BLK-044).
UX: headings get a stable anchor derived from text for links (BLK-024.4). Serif display font for H1 and H2 follows the theme token `--theme-display`.
Acceptance:

- Import of `#` to `######` yields levels 1 to 6.
- Heading anchors are unique within a page (suffix on duplicates) and stable across edits that do not change the text.
- Arabic headings produce anchors that keep Arabic letters (no transliteration).
  Sub-features:
- [ ] BLK-040.1 Paragraph block with empty-state placeholder text ("Type / for commands", localized).
- [ ] BLK-040.2 Heading block with six levels.
- [ ] BLK-040.3 Anchor generation and duplicate handling.
- [ ] BLK-040.4 Heading collapse with child blocks (shared with BLK-044).

### BLK-041 [ ] Lists: bulleted, numbered, to-do

Source: Notion, Obsidian, AppFlowy (all three list types; checkbox aligned with first text line; nested lists in callouts and quotes, verified)
Priority: P0 Effort: M Depends on: BLK-040, BLK-006
Existing code: `parseBullets` in `packages/core/src/notes.ts` turns bullets into card sources.
Summary: Three list types, each a block with children for nesting. Numbering is derived at render time from sibling order, never stored. To-do carries `checked`.
Data model: `todo.props = { checked: boolean, checkedAt?: string }`. `numbered.props = { start?: number, style?: 'decimal' | 'alpha' | 'roman' | 'arabic-indic' }`.
UX: Arabic-Indic digits style option. Checking a to-do strikes through with a short animation (skipped under reduced motion). Cmd/Ctrl+Enter toggles the to-do. Completed children can be hidden by a list option.
Acceptance:

- Reordering numbered items renumbers on the next render with no stored number to fix.
- A to-do's checked state persists and syncs, and `checkedAt` records the time for the worklog.
- Nested lists to the depth cap work in callouts, quotes and table cells.
- Bullets still convert into cards as before (bullet id is the block id).
  Sub-features:
- [ ] BLK-041.1 Bulleted list with marker styles per depth.
- [ ] BLK-041.2 Numbered list with start, style and Arabic-Indic option.
- [ ] BLK-041.3 To-do with `checked`, `checkedAt` and keyboard toggle.
  - [ ] BLK-041.3.1 To-do to task link: a to-do can be promoted to a task in the existing task system (`apps/web/app/tasks`) and stays in sync.
- [ ] BLK-041.4 "Hide completed" option per list.

### BLK-042 [ ] Quote and pull quote

Source: Notion (quote), Obsidian (blockquote), AppFlowy (quote with nested lists, verified)
Priority: P1 Effort: S Depends on: BLK-040
Existing code: none
Summary: `quote` with children and an optional `cite` field. A `pull-quote` variant renders large display type for emphasis, using the theme display font.
Data model: `quote.props = { cite?: string, style: 'bar' | 'pull' }`.
Acceptance:

- Lists and paragraphs nest inside a quote.
- Export to Markdown writes `>` prefixed lines and the citation as a trailing line starting with a dash.
  Sub-features:
- [ ] BLK-042.1 Quote block with bar style.
- [ ] BLK-042.2 Pull style and citation line.

### BLK-043 [ ] Callout

Source: Notion (callout), Obsidian (callouts with types and foldable), AppFlowy (callout with quick styles, custom and uploaded icons, icon removal, nested lists, verified)
Priority: P1 Effort: M Depends on: BLK-040
Existing code: none
Summary: A tinted container with an icon, holding any child blocks. Types map to the Obsidian callout names so imports keep meaning.
Data model: `callout.props = { kind: 'note' | 'info' | 'tip' | 'success' | 'warning' | 'danger' | 'quote' | 'example' | 'custom', icon?: IconRef | null, color?: ColorToken, foldable?: boolean, folded?: boolean }`. `IconRef` is an emoji, a built-in icon name or an uploaded asset id (BLK-056).
UX: the icon opens the picker (emoji, icons, upload, remove). Kind sets default icon and tint. Foldable callouts show a chevron.
Acceptance:

- `> [!warning] Title` imports as a warning callout with the title as the first paragraph.
- Removing the icon leaves the callout intact with no gap.
- Every kind passes AA contrast for its text and icon against its tint in all palettes (token test).
  Sub-features:
- [ ] BLK-043.1 Callout block with kinds and default icons.
- [ ] BLK-043.2 Icon picker including upload and remove.
- [ ] BLK-043.3 Foldable callouts.
- [ ] BLK-043.4 Obsidian callout import and export.

### BLK-044 [ ] Toggle list and toggle heading

Source: Notion (toggle, toggle heading), AppFlowy (toggle list with revamped UI, toggle headings on mobile, verified)
Priority: P1 Effort: M Depends on: BLK-040, BLK-041
Existing code: `ToggleBlock` in `apps/web/src/components/pages/editor/renderers/ToggleBlock.tsx`; `splitSegments`, `parseToggle`, `setToggleOpen` in `packages/core/src/blocks/live-preview.ts`. Built in the toggle slice: carrier line plus indented children, chevron, shared `open` flip, per-user override on read-only pages (localStorage, keyed by title and ordinal, not by page id). Not built: toggle heading, auto-expand on find and permalink, animation, Cmd/Ctrl+Enter.
Summary: A block whose children hide behind a chevron. Collapsed state is stored per block (shared) with an optional per-user override so reading another person's page does not change their view.
Data model: `toggle.props = { collapsed: boolean }`; per-user `block_view_state(user_id, block_id, collapsed)` local table for overrides.
UX: Click the chevron or press Cmd/Ctrl+Enter on the text. Collapsing animates height (skipped under reduced motion). Typing `> ` at the start of a paragraph creates a toggle.
Acceptance:

- Collapsing hides children without deleting them, and Find (BLK-038) expands the toggle when a match is inside.
- Per-user override survives reload and does not sync to others.
- A link to a block inside a collapsed toggle expands its ancestors on open.
  Sub-features:
- [x] BLK-044.1 Toggle block and chevron.
- [ ] BLK-044.2 Toggle heading (heading with `toggle: true`).
- [~] BLK-044.3 Per-user view state table (device-local override only; no table, not keyed by page).
- [ ] BLK-044.4 Auto-expand on find and on permalink.

### BLK-045 [ ] Code block with languages and Mermaid

Source: Notion (code), Obsidian (fenced code, Mermaid), AppFlowy (language select, pinned language, caption, Turn Text into Code, Mermaid with split, preview and code modes, verified)
Priority: P1 Effort: M Depends on: BLK-040
Existing code: `apps/web/src/ui/exercises/code-runner.ts` runs code practice exercises in a sandbox.
Summary: Monospace block with syntax highlighting, a language selector, a caption and a copy button. Setting the language to Mermaid renders a diagram with a mode switch (code, split, preview).
Data model: `code.props = { language: string, caption?: string, wrap?: boolean, lineNumbers?: boolean, mode?: 'code' | 'split' | 'preview' }`; the source is the block text as a single run (no marks).
UX: the language the user last picked is pinned for the next new code block. Selecting multiple text blocks and choosing "Turn into code" joins them with newlines. Always LTR inside the block even on an RTL page.
Acceptance:

- Highlighting uses a worker or lazy chunk so a 2,000 line block does not block typing.
- Mermaid renders with `securityLevel: 'strict'`, no external fetch, and a render error shows the message under the source.
- Mermaid diagrams respect the active theme's colors.
  Sub-features:
- [ ] BLK-045.1 Code block, highlighter, copy button, caption.
- [ ] BLK-045.2 Language list with search and pin.
- [ ] BLK-045.3 Mermaid renderer and three modes.
- [ ] BLK-045.4 Turn into code from multi-block selection.
- [ ] BLK-045.5 Run button for practice languages through the existing sandbox (opt-in per block, never auto-run).

### BLK-046 [ ] Equation block

Source: Notion (equation block), Obsidian (`$$`), AppFlowy (`/math`, TeX edit, render on Enter, popup editor, multiline later, verified)
Priority: P1 Effort: S Depends on: BLK-027
Existing code: KaTeX via `Markdown.tsx`.
Summary: Display-mode math with a TeX source field. Multi-line equations render with `aligned`.
Data model: `equation.props = { tex: string, numbered?: boolean, label?: string }`.
Acceptance:

- Enter in the source field commits and renders. Shift+Enter inserts a newline.
- Labels allow `\ref`-style references from inline refs (BLK-029 pattern).
  Sub-features:
- [ ] BLK-046.1 Block and editor popover.
- [ ] BLK-046.2 Equation numbering and labels.

### BLK-047 [ ] Divider

Source: Notion, Obsidian (`---`), AppFlowy (three insertion paths: `---`, slash, plus menu, verified)
Priority: P2 Effort: S Depends on: BLK-003
Existing code: none
Summary: A horizontal rule, with optional style (line, dots, ornament) tied to the theme.
Data model: `divider.props = { style: 'line' | 'dots' | 'ornament' }`.
Acceptance: all three insertion paths create a divider between blocks; export is `---`.
Sub-features:

- [ ] BLK-047.1 Block and three styles.
- [ ] BLK-047.2 Typing `---` converts on Enter.

### BLK-048 [ ] Table (simple, in-page)

Source: Notion (simple table), Obsidian (Markdown tables), AppFlowy (Simple Table 2.0: cells hold lists, images, quotes, callouts, code; draggable rows and columns; header row and column toggles; distribute columns; resize; table to page, verified)
Priority: P1 Effort: L Depends on: BLK-001, BLK-034
Existing code: `TableEditor` (`apps/web/src/components/pages/editor/renderers/TableEditor.tsx`), `packages/core/src/blocks/table-edit.ts`, the pure grid in `table.ts`. Baseline: the live preview edits a Markdown table in place; the block-model `table` type (cells in props) is separate and has no editor UI here. Header row and column toggles, column resize, selection, paste and mobile are not built.
Summary: A grid block, separate from databases (DBS area). Cells are containers of child blocks. Good for small tables in a note. A "Convert to database" action upgrades it (DBS-090).
Data model: `table.props = { headerRow: boolean, headerCol: boolean, colWidths: number[], align: ('start'|'center'|'end')[] }`; children are `table_row` blocks, whose children are `table_cell` blocks, whose children are content blocks.
UX: drag handles on rows and columns, insert at hover points, Tab moves between cells and adds a row at the end, arrow keys move between cells at text boundaries. Pasted spreadsheet data fills cells.
Acceptance:

- Cells accept an image and a code block and persist them.
- Dragging a column reorders it for every row in one transaction.
- Toggling the header row restyles row 1 and exports as the Markdown header row.
- Keyboard-only users can create a 3 by 3 table and fill it without the mouse.
  Sub-features:
- [ ] BLK-048.1 Table, row and cell block types.
- [~] BLK-048.2 Row and column insert, delete, move and duplicate.
- [ ] BLK-048.3 Column resize and distribute evenly, fit to page width.
- [ ] BLK-048.4 Header row and column toggles.
- [ ] BLK-048.5 Paste TSV and Markdown table.
- [ ] BLK-048.6 Mobile: long-press resize and a `+` toolbar to add content to a cell.
- [~] BLK-048.7 Markdown import and export (GFM), with a lossy-cell warning when a cell holds block content GFM cannot express.

### BLK-049 [ ] Page break, spacer and placeholder blocks

Source: Notion (spacing via empty blocks), internal need for print and PDF
Priority: P3 Effort: S Depends on: BLK-003
Existing code: none
Summary: `page-break` controls PDF export pagination, `spacer` adds vertical space of a set size without empty paragraphs, and `placeholder` holds a position for a block whose plugin is missing.
Acceptance: page-break appears only in print and PDF output; spacer height is a token (small, medium, large).
Sub-features:

- [ ] BLK-049.1 Page break and PDF export support.
- [ ] BLK-049.2 Spacer.
- [ ] BLK-049.3 Placeholder for unsupported blocks keeps raw props visible in a details panel.

## Media and embeds

### BLK-050 [ ] Image block

Source: Notion, Obsidian (embedded images `![[img.png]]`), AppFlowy (caption, link target so the image acts as a button, replace, save, upload progress, retry on failure, links without extension, WebP and BMP, verified)
Priority: P0 Effort: M Depends on: BLK-056
Existing code: `MediaBlock` (`apps/web/src/components/pages/editor/renderers/MediaBlock.tsx`); `packages/core/src/blocks/media.ts` (address checks, carrier parsing, host consent list, missing-alt list); segment kind `media`. Baseline: own-line `![alt](src)` and carrier plus image line draw with alt, caption, width, align and link; external hosts wait for a one-time per-host choice kept on this device; unit and render tests pass; not run in a browser. NOT built: upload and progress, drag resize, lightbox, alt field in a menu, retry, replace, save-as, format-specific handling, the page accessibility check wiring (`imagesMissingAlt` is the rule only), and the asset store (BLK-056).
Summary: An image from an upload or an external URL, with caption, alt text, width, alignment and optional link.
Data model: `image.props = { src: AssetRef | { url }, alt?: string, caption?: string, width?: number | 'full', align?: 'start' | 'center' | 'end', href?: string }`.
UX: drag to resize, caption below, alt text field in the menu with a nudge when empty. Failed load shows a retry button and the alt text.
Acceptance:

- Uploads show progress and survive going offline mid-upload (queue and resume).
- An image with `href` navigates on click anywhere on it; without, click opens a lightbox.
- Alt text is exported to Markdown and used for screen readers. Images without alt are listed in the page accessibility check (PGS area).
- External image URLs are loaded only after a one-time per-host consent (privacy default) or proxied.
  Sub-features:
- [~] BLK-050.1 Block, upload and display.
- [~] BLK-050.2 Resize, align, caption, alt text.
- [~] BLK-050.3 Link target and lightbox.
- [ ] BLK-050.4 Retry, replace and save-as actions.
- [ ] BLK-050.5 Format support: PNG, JPEG, WebP, GIF, BMP, SVG (sanitized, never inline scripts).

### BLK-051 [ ] Bookmark card

Source: Notion (bookmark), AppFlowy (`/bookmark` fetches title, description and favicon; convertible from mention, verified)
Priority: P1 Effort: M Depends on: BLK-023
Existing code: `BookmarkBlock` (`apps/web/src/components/pages/editor/renderers/BookmarkBlock.tsx`); `packages/core/src/blocks/bookmark.ts` (carrier line, http and https only, host fallback, link to bookmark conversion); segment kind `bookmark`. Baseline: card draws from the carrier line with a plain host card when no title was fetched; unit and render tests pass; not run in a browser. NOT built: the metadata fetch endpoint with private-range and DNS-rebinding guards (BLK-051.2), icon and image, refresh action, the slash menu item, and registry registration of the `bookmark` type.
Summary: A card showing site title, description, favicon and image for a URL. Metadata is fetched through the server-side guarded fetcher and cached in props.
Data model: `bookmark.props = { url, title?, description?, icon?: AssetRef, image?: AssetRef, fetchedAt? }`.
Acceptance:

- Failed fetch shows a plain link card with the hostname, never an error wall.
- The fetcher refuses private and loopback addresses, follows at most 3 redirects, caps body size at 1 MB and times out at 5 seconds.
- Refresh action re-fetches.
  Sub-features:
- [~] BLK-051.1 Block, card UI, and graceful failure state.
- [ ] BLK-051.2 Metadata fetch endpoint using the guarded fetcher with tests for private ranges and DNS rebinding.
- [~] BLK-051.3 Convert between link, mention and bookmark.

### BLK-052 [ ] Video, audio and PDF blocks

Source: Notion, Obsidian (embedded media and PDFs), AppFlowy (upload or embed video, audio and PDF to play in place, verified)
Priority: P1 Effort: M Depends on: BLK-056
Existing code: Same `MediaBlock`: video (start time), audio and PDF (link at a page) draw from carrier lines. Baseline: native controls only; no poster, no transcript link, no inline PDF rendering or page navigation; video remembers its position on this device; not run in a browser.
Summary: Playable media in the page. PDF renders inline with page navigation and optional page-range embedding.
Data model: `video.props = { src, poster?, startAt?, caption? }`, `audio.props = { src, caption?, transcript?: pageId }`, `pdf.props = { src, page?, height?, caption? }`.
UX: audio blocks can link a transcript page (learning feature, LRN area). Video remembers position per user.
Acceptance:

- Local files play without network access.
- PDF rendering uses a worker and a page limit for preview so a 500 page file does not freeze the tab.
- Captions and transcripts are reachable by keyboard.
  Sub-features:
- [~] BLK-052.1 Video block with poster and start time.
- [~] BLK-052.2 Audio block with transcript link.
- [~] BLK-052.3 PDF block with page navigation.
- [~] BLK-052.4 Playback position memory per user: the position is kept for this device (`lh.editor.playback-positions`, rules in `core/blocks/playback.ts`), because per-user storage waits on the settings sync; a shared browser shares positions until then.

### BLK-053 [~] Embed block (allowlisted)

Source: Notion (embed), Obsidian (iframe embeds), AppFlowy (Google Drive link or account browse, verified)
Priority: P2 Effort: M Depends on: BLK-051
Existing code: `packages/core/src/blocks/embeds.ts` (provider registry, URL builders, allowlist, frame-src data), registered `embed` type, live-preview frame (`renderers/EmbedBlock.tsx`), Reader and print branches
Summary: Embeds for YouTube, Vimeo, Google Drive, Figma, Spotify and similar, through an explicit host allowlist rendered in a sandboxed iframe with no top navigation and no script access to the app.
Data model: `embed.props = { url, provider, height?, aspect? }`.
Acceptance:

- Only allowlisted hosts embed; others become bookmarks.
- The iframe uses `sandbox` with the minimum flags per provider and `referrerpolicy="no-referrer"`.
- The CSP allows frames only from the allowlist.
  Sub-features:
- [~] BLK-053.1 Provider registry with URL patterns and embed URL builders.
- [~] BLK-053.2 Sandboxed render and CSP update.
- [ ] BLK-053.3 Google Drive preview card path (link paste). Account browse is optional and needs an OAuth decision record (COL area).

### BLK-054 [ ] File attachment block

Source: Notion (file), AppFlowy (upload with progress, verified)
Priority: P1 Effort: S Depends on: BLK-056
Existing code: Same `MediaBlock`: a file carrier draws as a download link with name and size; `fileTooLarge` and `formatFileSize` in `media.ts`. Baseline: no upload, progress, cancel or size cap setting; the 50 MB cap is a helper, not enforced.
Summary: Any file as a downloadable attachment with name, size and type icon.
Data model: `file.props = { src: AssetRef, name, size, mime }`.
Acceptance: size cap per file (default 50 MB, configurable), progress and cancel, virus-scan hook point documented (none shipped).
Sub-features:

- [ ] BLK-054.1 Block, progress, cancel.
- [~] BLK-054.2 Size cap setting and error text.

### BLK-055 [ ] Gallery and image grid

Source: Notion (gallery via columns), Wonderspace-style visual boards (idea only, unverified detail)
Priority: P3 Effort: M Depends on: BLK-050, BLK-060
Existing code: none
Summary: Several images in a responsive grid with a lightbox carousel. A convenience built on columns and image blocks.
Acceptance: keyboard carousel, swipe on touch, grid reflows between 1 and 4 columns by width.
Sub-features:

- [ ] BLK-055.1 Grid block.
- [ ] BLK-055.2 Lightbox carousel.

### BLK-056 [ ] Asset storage and references

Source: general, AppFlowy (uploads, instant caching, verified at behavior level)
Priority: P0 Effort: L Depends on: db package
Existing code: `packages/db/src/limits.ts`, `archive-limits.ts` for size ideas.
Summary: Uploaded files are content-addressed (SHA-256) and stored locally, synced encrypted, deduplicated. Blocks reference `AssetRef { hash, name, mime, size }`.
Data model: `assets(hash primary key, mime, size, created_at, last_used_at)` plus a file store (OPFS on web, app data directory in native). Reference counting by scanning blocks, with a garbage collector that never deletes anything newer than 7 days.
Acceptance:

- Two uploads of the same file store one copy.
- Deleting every reference makes the asset collectable after the grace period.
- A 200 MB video does not load into memory (streamed).
- Sync uploads in chunks and resumes after network loss.
  Sub-features:
- [ ] BLK-056.1 Content-addressed store and `assets` table (migration 042).
- [ ] BLK-056.2 Upload pipeline with chunking, progress and cancel.
- [ ] BLK-056.3 Garbage collector with grace period and dry-run report.
- [ ] BLK-056.4 Encrypted sync of assets.
- [ ] BLK-056.5 Per-workspace storage quota display in Settings.

## Layout

### BLK-060 [ ] Columns

Source: Notion (columns), AppFlowy (side by side via drag or slash; match editor width; lists and outline work inside, verified)
Priority: P1 Effort: M Depends on: BLK-033
Existing code: `ColumnsBlock` (`apps/web/src/components/pages/editor/renderers/ColumnsBlock.tsx`); `packages/core/src/blocks/columns.ts` (ratios, resize, parse, rewrite); segment kind `columns` in `live-preview.ts`. Baseline: the editor draws a column list from its carrier lines, resizes by keyboard and pointer, and stacks under 600 px; unit and render tests pass; not run in a browser. The `column_list` and `column` types are NOT registered in the block registry (a carrier is kept as an unsupported block), the slash menu has no columns item, and drop-to-create and dissolve-on-delete are not wired (`shouldDissolve` is the rule only).
Summary: A `column_list` holding 2 to 6 `column` blocks, each holding any blocks. Dragging a block next to another creates the pair.
Data model: `column_list` has no props. `column.props = { ratio: number }`, the ratios sum to 1 per list.
UX: drop at a block's side to make columns; drag the divider to resize; on narrow screens columns stack in order (reading order is the DOM order, also for RTL).
Acceptance:

- Removing the second-to-last column dissolves the list back to plain blocks.
- Resizing persists ratios and never goes below 15 percent per column.
- RTL mirrors the visual order but keeps the logical order, tested.
  Sub-features:
- [~] BLK-060.1 Column list and column types.
- [ ] BLK-060.2 Drop-to-create and dissolve rules.
- [~] BLK-060.3 Resize handles.
- [~] BLK-060.4 Responsive stacking breakpoint (600 px) and touch behavior.

### BLK-061 [ ] Synced block

Source: Notion (synced blocks)
Priority: P2 Effort: L Depends on: BLK-001
Existing code: none
Summary: One source block tree shown in several places. Editing any copy edits the source.
Data model: `synced.props = { sourceId: BlockId | null }` where `null` means "I am the source". Copies render the source's children read-through.
Acceptance: deleting the source offers "unsync all copies" which materializes children into each copy; permissions follow the page the copy sits on, and a copy never reveals a source the viewer cannot read (shows a locked placeholder).
Sub-features:

- [ ] BLK-061.1 Source and copy blocks.
- [ ] BLK-061.2 Unsync and delete flow.
- [ ] BLK-061.3 Permission-safe rendering.

### BLK-062 [~] Tabs block

Source: Notion (tabs), Obsidian (community tabs plugins)
Priority: P3 Effort: M Depends on: BLK-060
Existing code: `packages/core/src/blocks/tabs.ts` (label, active-tab and ARIA key rules), registered `tabs` and `tab` types, live-preview tab bar (`renderers/TabsBlock.tsx`), Reader and print branches
Summary: Several labeled panes in one block, each holding blocks.
Acceptance: arrow-key navigation per ARIA tabs pattern; the active tab is a per-user view state, not stored in the document.
Sub-features:

- [~] BLK-062.1 Tabs and tab-panel types.
- [~] BLK-062.2 ARIA tabs behavior.

## Reference and navigation

### BLK-063 Guests on pages: scoped grants and editor behavior

- **Parent / sub-features:** BLK-002. Children: DBS-255 (database guests, 03 lane), PRM lane (roles and accounts live there, coordinate), 05 lane (page settings own the grant storage, coordinate).
- **What it does:** a person outside the workspace gets access to named pages only; the editor enforces and reflects that scope.
- **Rules and edge cases:**
  1. A guest grant names pages (or a page subtree) explicitly; a guest never gets workspace-level "everything" access (proposal; the 03/16 citation rule for databases mirrors this).
  2. In the editor, a guest sees only granted pages: navigation, search, mentions pickers and backlink panels filter to the guest's scope (proposal; enforced server-side, not just hidden in UI).
  3. Guest editing capability comes from the grant: view, comment or edit (PRM role mapping, coordinate); a view-only guest gets the BLK-113 read-only presentation (pinned).
  4. The share dialog shows guests separately from members, with their granted scope listed per page (proposal; the dialog lives in 05 lane's page settings, this entry owns the editor-side enforcement and badges).
  5. Removing a guest's last grant ends their sessions on those pages within one sync round (proposal; presence per BLK-328 drops).
- **Data:** grants stored by 05 lane (unknown schema there); editor consumes the resolved scope.
- **API and events:** scope resolution flows with the document load response (proposal).
- **UI:** guest badges in the header, filtered pickers, read-only presentation when view-only.
- **Repo placement:** web editor enforcement (new), tests (new); dialog in 05 lane (coordinate).
- **Dependencies:** BLK-002, BLK-113, BLK-328, PRM lane, 05 lane.
- **Acceptance:**
  - [ ] Scope filtering test (search and mentions stay in scope).
  - [ ] View-only read-only presentation test.
  - [ ] Grant-removal session end test.
- **Test plan:** unit scope-filter tests; UI.
- **Sources:** guest scoping concept per `notion-inventory-01-databases.md` (guest model, ideas); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** badges and dialog text localize and mirror.

### BLK-066 Heading index for outline and navigation consumers

- **Parent / sub-features:** BLK-040. Children: BLK-070 (TOC block), 04 lane outline panel (consumer, coordinate).
- **What it does:** a live, queryable index of a page's headings that outline panels, TOC blocks and anchor logic read.
- **Rules and edge cases:**
  1. The index lists every heading block in document order with: block id, level, text, anchor (BLK-040.3 rules, pinned) (proposal).
  2. The index updates incrementally on heading edits, inserts, deletes, level changes and moves, through the BLK-281 change events (pinned); it never does a full page re-scan per keystroke.
  3. Consumers render from the index alone; an empty page yields an empty index, not an error (proposal; the 04-lane outline entry's empty-heading rule reads this).
  4. Skipped levels (H1 then H3) stay in the index with their true levels; nesting interpretation is the consumer's job (proposal; pinned so outline and TOC can differ in folding policy).
  5. Headings inside collapsed toggles or hidden layouts still index (proposal; outline shows structure, not visibility).
  6. The index is derived and in-memory or cached; it is never stored in the document (proposal).
- **Data:** none stored.
- **API and events:** `getHeadingIndex(documentId)` in core (proposal) plus change events.
- **UI:** none itself; consumers render.
- **Repo placement:** core `packages/core/src/blocks/headingIndex.ts` (new), tests (new).
- **Dependencies:** BLK-002, BLK-040, BLK-070, BLK-281.
- **Acceptance:**
  - [ ] Incremental update tests per edit kind.
  - [ ] Skipped-level fidelity test.
  - [ ] Collapsed-heading inclusion test.
- **Test plan:** unit tests over edit fixtures.
- **Sources:** outline data concept per `obsidian-inventory-12-tags-navigation.md` (outline behavior, verified at claim level); index design proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** anchors keep Arabic letters per BLK-040 (pinned); index order is document order regardless of direction.

### BLK-070 [ ] Table of contents (outline) block

Source: Notion (table of contents), Obsidian (outline pane), AppFlowy (outline block, default depth H1 to H3, configurable to H1 to H6, collapsible, custom background, works in columns, verified)
Priority: P1 Effort: S Depends on: BLK-040
Existing code: none
Summary: Derived block that lists headings of the page. Stores only its settings.
Data model: `toc.props = { depth: 1..6, collapsible?: boolean, bg?: ColorToken }`.
Acceptance: adding an H2 updates the list; depth 1 shows H1 only; click scrolls to and highlights the heading; works inside a column and a toggle.
Sub-features:

- [ ] BLK-070.1 Block and live derivation.
- [ ] BLK-070.2 Depth setting and style.
- [ ] BLK-070.3 Floating side outline (page-level, from the page menu) using the same derivation.

### BLK-071 [ ] Sub-page and link-to-page blocks

Source: Notion (page block, link to page), AppFlowy (sub-pages appear in the sidebar tree, mentions do not; drag from sidebar to mention; sub-page icons, verified)
Priority: P0 Effort: M Depends on: BLK-024
Existing code: none
Summary: `subpage` creates and shows a child page (adds to the tree). `page_link` shows a card for any existing page without tree changes.
Data model: `subpage.props = { pageId }`, `page_link.props = { pageId, display: 'card' | 'inline' }`.
Acceptance: moving the block to another page moves the child page under the new parent; deleting the block asks whether to delete or detach the page.
Sub-features:

- [ ] BLK-071.1 Subpage block and tree sync.
- [ ] BLK-071.2 Link-to-page card.
- [ ] BLK-071.3 Drag from sidebar into the page.

### BLK-072 [ ] Footnote definitions block

Source: Obsidian (footnotes)
Priority: P3 Effort: S Depends on: BLK-029
Existing code: none
Summary: Holds the text of footnotes at page end, one child per footnote.
Acceptance:

- Footnote text renders at the end of the page in reference order, one child per footnote, and survives export.
- A definition whose reference was deleted stays in place with a broken-link notice instead of being dropped silently.
  Sub-features:

- [ ] BLK-072.1 Block, auto-create and remove.

### BLK-073 [ ] Breadcrumb and page-path block

Source: Notion (breadcrumb)
Priority: P3 Effort: S Depends on: PGS tree
Existing code: none
Summary: Shows the path of ancestors of the current page.
Acceptance: updates after a move; truncates long paths with a menu.
Sub-features:

- [ ] BLK-073.1 Block.

### BLK-074 [ ] Inline database view block

Source: Notion (linked and inline databases), AppFlowy (inline databases alongside free content; bulk edit applies to both; linked view stays in sync, verified)
Priority: P1 Effort: M Depends on: DBS-001
Existing code: none
Summary: A block that embeds a view of a database by `databaseId` and `viewId`. See `../03-databases/` for the data side.
Data model: `db_view.props = { databaseId, viewId, height?: number | 'auto' }`.
Acceptance: edits inside the embedded view change the source database; deleting the block does not delete the database; a missing database shows a recover prompt.
Sub-features:

- [ ] BLK-074.1 Block and embedding frame.
- [ ] BLK-074.2 Create new inline database from the slash menu.
- [ ] BLK-074.3 Link existing database.

## Learning blocks (Learning HUB originals)

These do not exist in Notion, Obsidian, AppFlowy or Wonderspace. They are why this is a learning workspace, not a copy of one.

### BLK-080 [ ] Flashcard block

Source: Learning HUB (extends the existing bullet-to-card flow)
Priority: P0 Effort: M Depends on: BLK-041, existing cards service
Existing code: `bulletSyncPlan` and `POST /api/cards/bullet`; `packages/core/src/cards.ts`; FSRS in `packages/core/src/fsrs.ts`.
Summary: A block with a front and back (children), linked to a card in the review queue. Editing the block updates the card, and the card shows due state in the block margin.
Data model: `card.props = { deckId, cardId, format: 'basic' | 'cloze' | 'reversed' }`. Cloze uses a mark on text runs (`m.cloze = n`).
UX: select text, press `Ctrl+Shift+C` to cloze it. A small chip shows next due date and stability.
Acceptance:

- Editing the front updates the card text before the next review.
- Deleting the block suspends the card (does not delete review history) and offers to restore.
- Cloze numbering is stable under edits and exports to Anki cloze syntax.
  Sub-features:
- [ ] BLK-080.1 Card block basic and reversed.
- [ ] BLK-080.2 Cloze mark and rendering.
- [ ] BLK-080.3 Due chip and history popover.
- [ ] BLK-080.4 Anki export and import mapping to blocks (uses `anki-export.ts`).

### BLK-081 [ ] Recall prompt block

Source: Learning HUB (retrieval practice research already in `docs/retrieval-forgetting.md`)
Priority: P1 Effort: M Depends on: BLK-044
Existing code: `packages/core/src/free-recall`, `retrieval-forgetting`
Summary: A hidden answer: the learner writes or says a response, then reveals the answer and rates it. Result feeds mastery.
Data model: `recall.props = { prompt, mode: 'write' | 'speak' | 'think', confidenceFirst: boolean }`, answer is the children.
Acceptance: answer stays collapsed until an attempt (or a deliberate skip, recorded); confidence rating before reveal when enabled; results appear in metrics.
Sub-features:

- [ ] BLK-081.1 Block and reveal flow.
- [ ] BLK-081.2 Speak mode through the existing speech-to-text client.
- [ ] BLK-081.3 Result logging to mastery.

### BLK-082 [ ] Quiz block

Source: Learning HUB (practice exercise schema in `packages/core/src/practice`)
Priority: P2 Effort: M Depends on: BLK-080
Existing code: `packages/core/src/practice/schema.ts`, `apps/web/src/ui/exercises`.
Summary: Multiple choice, short answer or ordering questions embedded in a page, graded locally.
Acceptance: uses the existing exercise schema so content can move between pages and practice sessions.
Sub-features:

- [ ] BLK-082.1 Block bound to the practice schema.
- [ ] BLK-082.2 Immediate feedback and later retry spacing.

### BLK-083 [ ] Source and citation block

Source: Learning HUB, Obsidian (citations via plugins)
Priority: P2 Effort: M Depends on: BLK-040
Existing code: supertag BIBLIDEF and BOOK templates in `notes.ts`.
Summary: A structured source (title, authors, year, URL or DOI, page range) that inline citations point to.
Acceptance: inline citation chips render from the block; a bibliography block lists all used sources; export to BibTeX.
Sub-features:

- [ ] BLK-083.1 Source block from the existing supertag fields.
- [ ] BLK-083.2 Inline citation ref.
- [ ] BLK-083.3 Bibliography block and BibTeX export.
