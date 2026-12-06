# 02.07 Block settings and states reference (full template entries)

**Status:** reachable - `packages/core/src/blocks/flashcard.ts` exists and the import graph reaches it; `packages/core/tests/cards.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-02-blocks.md` (block type catalog, verified), `../research/appflowy-inventory-01-editor-blocks.md` (block types, idea only).

One entry per block type that has settings, states or error cases worth pinning. Each entry lists the type's settings with defaults, its render states (empty, loading, error, offline, denied where they apply) and its validations. Type basics stay in `04-block-types.md`; these entries add the operational detail. Settings live in block props (BLK-005 versioned).

### BLK-140 Image block settings and states

- **Parent / sub-features:** BLK-050 (image block), BLK-056 (asset storage). Children: BLK-149 gallery.
- **What it does:** shows one image with sizing, alignment, caption and alt text, sourced from an upload or a URL.
- **Rules and edge cases:**
  1. Settings: `widthPercent` (25, 50, 75, 100; default 100), `align` (start, center, end; default start), `caption` (rich text, empty default), `alt` (plain text, empty default). Alt text is required for the accessibility score but never blocks saving; a missing alt shows a small "add alt text" prompt to editors only (proposal).
  2. States: empty (picker: upload, paste, URL), loading (progress bar with cancel), ready, error (failed load with retry), offline (cached image shown, uncached shows a placeholder with "needs connection").
  3. URL-sourced images re-fetch on open and fall back to the last cached copy when the URL is gone, with a stale marker for editors (proposal).
  4. Validation: `widthPercent` outside the enum falls back to 100 on load (props migration, BLK-005); a URL that is not http(s) is refused at set time.
  5. Drag-resize snaps to the widthPercent steps; freeform pixel widths are not stored (proposal).
  6. Large images downscale for display; the original stays in asset storage (BLK-056) and opens on click.
- **Data:** props `{ assetId? , url?, widthPercent, align, caption, alt }`, props version 1.
- **API and events:** asset upload through the asset API (BLK-056); emits block.media.state changes.
- **UI:** picker, progress, caption field below the image, alt prompt badge, lightbox on click.
- **Repo placement:** web `apps/web/src/components/editor/blocks/ImageBlock.tsx` (new), core props schema in `packages/core/src/blocks/types/image.ts` (new), tests `apps/web/tests/image-block.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-005, BLK-050, BLK-056, BLK-106, BLK-107.
- **Acceptance:**
  - [ ] Every state has a rendered-state test.
  - [ ] Invalid widthPercent migrates to 100 (test).
  - [ ] URL validation test.
- **Test plan:** UI state tests; visual test for each widthPercent and align; manual offline check.
- **Sources:** Notion image block fields in `notion-inventory-02-blocks.md` sections 2.3 and 6.3 (verified); sizing steps proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** `align: start` is right in RTL; caption and alt use `dir="auto"`.

### BLK-141 Code block settings and states

- **Parent / sub-features:** BLK-045. Children: none.
- **What it does:** shows code with syntax highlighting, optional line numbers, wrapping and a copy action; Mermaid source renders as a diagram.
- **Rules and edge cases:**
  1. Settings: `language` (string, default empty = plain text), `lineNumbers` (bool, default off), `wrap` (bool, default off), `theme` (inherit, light, dark; default inherit follows the app theme).
  2. Unknown languages highlight as plain text and keep the typed label (BLK-124 rule 2).
  3. Mermaid: when `language` is `mermaid`, the block offers Source and Diagram views; a diagram render error shows the source with the parser message, never a blank block (proposal).
  4. States: ready, error (only for Mermaid render), offline (fully usable; highlighting is local).
  5. Copy copies the raw source, never the highlighted HTML.
  6. Very long code (over 5,000 lines, proposal) highlights the visible window only; scrolling highlights ahead (performance tie to BLK-112).
  7. Tab inside the block inserts two spaces; it never moves focus out (arrow keys and Escape do, BLK-103).
- **Data:** props `{ language, lineNumbers, wrap, theme }`, version 1; source in the block text.
- **API and events:** none.
- **UI:** language picker with search, toggles in the block menu, copy button, Mermaid view switch.
- **Repo placement:** web `apps/web/src/components/editor/blocks/CodeBlock.tsx` (new), core schema `packages/core/src/blocks/types/code.ts` (new), tests `apps/web/tests/code-block.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-045, BLK-103, BLK-112.
- **Acceptance:**
  - [ ] Settings round-trip and defaults tested.
  - [ ] Mermaid error path tested.
  - [ ] Tab and copy behaviors tested.
- **Test plan:** UI tests; visual tests for themes and line numbers.
- **Sources:** code and Mermaid blocks in `appflowy-inventory-01-editor-blocks.md` section 2.8 and `notion-inventory-02-blocks.md` section 6.2 (verified); windowed highlighting proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** code is always LTR with left line numbers; the block menu and labels localize.

### BLK-142 Callout settings and states

- **Parent / sub-features:** BLK-043. Children: BLK-123 input rule.
- **What it does:** a tinted box with an icon and rich content; type presets set the default icon and tint.
- **Rules and edge cases:**
  1. Settings: `type` (the ten types from BLK-123 rule 2 plus `custom`), `icon` (emoji or named icon), `color` (from the callout palette of 10 tints, default from type), `collapsed` (bool, default off) when the callout has children.
  2. Changing type resets icon and color to the type defaults unless the user customized them (customization flags tracked in props, proposal).
  3. `custom` type keeps whatever icon and color are set.
  4. States: ready only; a callout has no loading or error states.
  5. Validation: an unknown `type` loads as `custom` with its stored icon and color (never dropped, BLK-001 unsupported rule analogue).
  6. Contrast: every palette tint passes 4.5:1 against its text color in both themes, checked in a unit test against design tokens (`packages/core/src/design-tokens.ts`).
- **Data:** props `{ type, icon, color, collapsed, iconCustomized, colorCustomized }`, version 1.
- **API and events:** none.
- **UI:** icon picker, tint swatches, collapse toggle.
- **Repo placement:** web `apps/web/src/components/editor/blocks/CalloutBlock.tsx` (new), core schema `packages/core/src/blocks/types/callout.ts` (new), tests `apps/web/tests/callout-block.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-005, BLK-043, BLK-123.
- **Acceptance:**
  - [ ] Type-change reset versus customized-keep tested.
  - [ ] Unknown type fallback tested.
  - [ ] Contrast test over the palette in both themes.
- **Test plan:** UI and visual tests.
- **Sources:** callout concept in `obsidian-inventory-11-editing-syntax.md` section 5 (verified); customization flags proposal.
- **Baseline:** [~] Partly built. `packages/core/src/blocks/callouts.ts` has the kind metadata, a first-line marker parser with unknown-kind fallback and Arabic titles (`packages/core/tests/blocks-callouts.test.ts`). Not built: a callout block component and the palette contrast test. Checked at commit 02520e00.
- **Arabic and RTL:** icon sits on the right in RTL; type labels localize while the stored type stays English (BLK-132 rule 3).

### BLK-143 Simple table settings and states

- **Parent / sub-features:** BLK-048 (simple in-page table). Children: DBS-090 (convert to database).
- **What it does:** a grid of text cells inside the page, with header options, column widths and row operations.
- **Rules and edge cases:**
  1. Settings: `headerRow` (bool, default on), `headerCol` (bool, default off), `columnWidths` (array of fractions, default equal).
  2. Cells hold inline rich text only; blocks inside cells are out of scope and the paste pipeline flattens them to text (BLK-100 rule for table targets, proposal).
  3. Row and column operations: insert, delete, move; deleting the last row or column deletes the table after confirm (proposal).
  4. Column widths normalize to sum 1 on load; a saved array of the wrong length resets to equal (props migration).
  5. States: ready only; an empty table (0 rows) renders the empty placeholder block instead (BLK-049).
  6. The table scrolls horizontally when it exceeds the page width; it never squishes columns below 80 px (proposal).
- **Data:** props `{ headerRow, headerCol, columnWidths }`, cells in child row blocks (BLK-048 owns the structure).
- **API and events:** none.
- **UI:** row and column handles, width drag on column borders, convert-to-database action (DBS-090).
- **Repo placement:** web `apps/web/src/components/editor/blocks/TableBlock.tsx` (new), core helpers `packages/core/src/blocks/table.ts` (new), tests `apps/web/tests/table-block.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-048, BLK-049, BLK-100, DBS-090.
- **Acceptance:**
  - [ ] Width normalization and wrong-length migration tested.
  - [ ] Last-row delete confirm tested.
  - [ ] Paste flattening tested.
- **Test plan:** UI tests; visual test for narrow columns and RTL.
- **Sources:** simple tables in `notion-inventory-02-blocks.md` section 3.4 (verified structure); width rules proposal.
- **Baseline:** [~] Partly built. `packages/core/src/blocks/table.ts` has row and column insert, delete and move, headers, limits, grid paste and Markdown output, and the table kind is in the registry (`packages/core/tests/blocks-editor-ui.test.ts`, `blocks-table-segments.test.ts`). Not built: a table block component and the last-row delete confirm. Checked at commit 02520e00.
- **Arabic and RTL:** column order mirrors in RTL (first column rightmost); horizontal scroll starts from the right.

### BLK-144 Bookmark card settings and states

- **Parent / sub-features:** BLK-051. Children: BLK-100 rule 4 (URL paste choice).
- **What it does:** a link shown as a card with title, description and thumbnail fetched from the target.
- **Rules and edge cases:**
  1. Settings: `display` (card, compact; default card), `showThumbnail` (bool, default on).
  2. States: loading (skeleton while metadata fetches), ready, error (fetch failed: card falls back to the URL text with a retry action), offline (last fetched metadata shown, or URL-only when never fetched).
  3. Metadata is fetched once and cached with the fetched time; a manual refresh action re-fetches; there is no automatic re-fetch schedule (proposal, no background traffic).
  4. Private-network URLs (per `packages/core/src` private-address request blocking, see lane security history) are never fetched; the card shows the URL only with a note (verified anchor: private-address blocking exists from the security work; exact module `unknown`, verify before implementation).
  5. Metadata fields missing from the target (no description, no image) degrade gracefully per field.
- **Data:** props `{ url, display, showThumbnail, metadataCache: { title?, description?, image?, fetchedAt } }`, version 1. Cache lives in props so it syncs and exports (proposal).
- **API and events:** metadata fetch through a server handler (no client-side cross-origin fetch), route `unknown` (new, verify handler layout); no paid service involved.
- **UI:** card and compact layouts, retry action, refresh in the block menu.
- **Repo placement:** web `apps/web/src/components/editor/blocks/BookmarkBlock.tsx` (new), server handler (new), tests `apps/web/tests/bookmark-block.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-051, BLK-106, security fetch rules.
- **Acceptance:**
  - [ ] Each state tested.
  - [ ] Private-address refusal tested.
  - [ ] Cache and manual refresh tested.
- **Test plan:** UI tests with a mocked fetch handler; manual with a dead URL.
- **Sources:** bookmark block in `notion-inventory-02-blocks.md` sections 2.3 and 6.3 (verified); cache policy proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** card layout mirrors in RTL; fetched titles render with `dir="auto"`.

### BLK-145 Video and audio block settings and states

- **Parent / sub-features:** BLK-052. Children: none.
- **What it does:** plays one uploaded or linked media file inline, with player controls and a caption.
- **Rules and edge cases:**
  1. Settings: `autoplay` (bool, default off, and never honored on page open regardless; proposal), `loop` (bool, default off), `caption` (rich text), `startAt` (seconds, default 0).
  2. States: empty (picker), loading (buffering indicator from the platform player), ready, error (unsupported codec or failed load with retry), offline (cached file plays; uncached shows "needs connection").
  3. Unsupported codec error names the container and codec when the platform reports it, and offers "download the file" (proposal).
  4. Only one media block plays at a time per page; starting one pauses the other (proposal).
  5. Playback position is not stored; closing the page resets position (proposal; position memory is a later entry if wanted).
  6. URL-sourced media follows the same private-address and caching rules as BLK-144 rules 3 and 4.
- **Data:** props `{ assetId?, url?, autoplay, loop, caption, startAt }`, version 1.
- **API and events:** asset API (BLK-056); metadata fetch as BLK-144 for remote URLs.
- **UI:** platform player controls, caption field, block menu settings.
- **Repo placement:** web `apps/web/src/components/editor/blocks/MediaBlock.tsx` (new), core schema `packages/core/src/blocks/types/media.ts` (new), tests `apps/web/tests/media-block.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-052, BLK-056, BLK-144.
- **Acceptance:**
  - [ ] Autoplay-never-on-open tested.
  - [ ] Single-playback rule tested.
  - [ ] Codec error message and download offer tested with a mocked player failure.
- **Test plan:** UI tests with mocked media element; manual with real files per platform.
- **Sources:** video and audio blocks in `appflowy-inventory-01-editor-blocks.md` sections 3.2 and 3.3 (verified); playback policies proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** player controls are platform UI; caption uses `dir="auto"`.

### BLK-146 PDF block settings and states

- **Parent / sub-features:** BLK-052. Children: none.
- **What it does:** shows a PDF inline with paging, zoom and a download action.
- **Rules and edge cases:**
  1. Settings: `initialPage` (default 1), `zoom` (fit-width, fit-page, 50 to 200 percent; default fit-width), `showThumbnails` (bool, default off).
  2. States: empty (picker), loading (first-page preview then full load, proposal), ready, error (corrupt or encrypted PDF with a clear message), offline (cached file opens; uncached shows "needs connection").
  3. Encrypted PDFs that need a password are not opened inline; the block offers download only (proposal; no password handling in v1).
  4. Rendering caps at 200 pages inline; longer PDFs offer "open in reader" (18-reading-annotation-ink area) and download (proposal).
  5. Text selection inside the PDF works and copies plain text.
- **Data:** props `{ assetId?, url?, initialPage, zoom, showThumbnails }`, version 1.
- **API and events:** asset API (BLK-056).
- **UI:** pager, zoom control, thumbnail strip toggle, download action.
- **Repo placement:** web `apps/web/src/components/editor/blocks/PdfBlock.tsx` (new), tests `apps/web/tests/pdf-block.test.tsx` (new); rendering library must be open source (proposal: pdfjs, license check at implementation).
- **Dependencies:** BLK-003, BLK-052, BLK-056.
- **Acceptance:**
  - [ ] Each state tested including encrypted and over-cap files.
  - [ ] Zoom and initial page persistence tested.
- **Test plan:** UI tests with fixture PDFs; manual large-file pass.
- **Sources:** PDF block in `appflowy-inventory-01-editor-blocks.md` section 3.4 (verified); caps and encrypted policy proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic PDFs page correctly; the pager direction stays LTR (document order) while chrome labels localize.

### BLK-147 Embed block settings and states

- **Parent / sub-features:** BLK-053. Children: none.
- **What it does:** embeds an external page in an iframe from an allowlisted provider, with a fallback card when embedding is refused.
- **Rules and edge cases:**
  1. Settings: `url`, `height` (small 200, medium 400, large 600 px; default medium), `allowFullscreen` (bool, default off).
  2. The provider allowlist lives in one core module with per-provider URL patterns; an URL matching no provider refuses at set time with "provider not supported" and the list of providers (proposal; no open embeds of arbitrary sites in v1).
  3. States: loading (iframe load), ready, refused (provider sent frame-blocking headers: fallback card with title, URL and "open in new tab"), offline (fallback card with "needs connection"), denied (allowlist refusal at set time).
  4. Sandbox attributes on the iframe: allow-scripts only where the provider needs it (per-provider entry in the allowlist module), no allow-same-origin by default (proposal security rule).
  5. The embed never runs in exports or print; those render the fallback card (BLK-114).
- **Data:** props `{ url, height, allowFullscreen }`, version 1; provider allowlist in code.
- **API and events:** none server-side for v1 (no oEmbed proxy); provider metadata comes from the page itself `[unverified]` per provider.
- **UI:** iframe with aspect box, fallback card, block menu settings.
- **Repo placement:** core allowlist `packages/core/src/blocks/embed-providers.ts` (new), web `apps/web/src/components/editor/blocks/EmbedBlock.tsx` (new), tests `packages/core/tests/embed-providers.test.ts`, `apps/web/tests/embed-block.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-053, BLK-114, BLK-144.
- **Acceptance:**
  - [ ] Allowlist pattern tests per provider; refusal path tested.
  - [ ] Sandbox attribute test per provider.
  - [ ] Print and export fallback tested.
- **Test plan:** unit pattern tests; UI state tests with a mocked frame refusal.
- **Sources:** embed block in `notion-inventory-02-blocks.md` section 6.3 (verified); allowlist and sandbox policy proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** fallback card mirrors in RTL; iframe content direction belongs to the provider.

### BLK-148 File attachment block settings and states

- **Parent / sub-features:** BLK-054. Children: none.
- **What it does:** attaches any file to a page with name, size and a download action.
- **Rules and edge cases:**
  1. Settings: `showPreview` (bool, default on) for image and PDF attachments, which then render like BLK-140 or BLK-146 inline.
  2. States: uploading (progress with cancel, resumable after failure, proposal), ready, error (upload failed with retry; download failed with retry), offline (cached file opens; uncached shows "needs connection").
  3. Validation: file size limit from the asset layer (BLK-056; limit value decided there, not here); a rejected file shows the limit in the error.
  4. The displayed name is the original file name; renaming the block's label does not rename the stored asset (proposal).
  5. Download uses the asset API and keeps the original bytes; no re-encoding ever (BLK-056 rule).
- **Data:** props `{ assetId, label?, showPreview }`, version 1.
- **API and events:** asset API (BLK-056); upload events for progress.
- **UI:** file row with icon by type, size, progress, actions.
- **Repo placement:** web `apps/web/src/components/editor/blocks/FileBlock.tsx` (new), tests `apps/web/tests/file-block.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-054, BLK-056.
- **Acceptance:**
  - [ ] Upload cancel and resume tested.
  - [ ] Label-versus-asset-name rule tested.
  - [ ] Preview toggle for image and PDF tested.
- **Test plan:** UI tests with mocked asset API; manual large file.
- **Sources:** file block in `appflowy-inventory-01-editor-blocks.md` section 3.5 (verified); resume behavior proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** file names render with `dir="auto"`; sizes localize units.

### BLK-149 Gallery settings and states

- **Parent / sub-features:** BLK-055, BLK-140. Children: none.
- **What it does:** a grid of image blocks managed as one block, with layout options and per-image captions.
- **Rules and edge cases:**
  1. Settings: `columns` (2, 3, 4; default 3), `aspect` (square, 4:3, 16:9, original; default square), `gap` (small, medium; default small).
  2. Each image carries its own alt and caption (BLK-140 rules 1); the gallery adds no second caption layer.
  3. Reordering is drag or keyboard move actions; order is the child order of the gallery block (BLK-001).
  4. Removing the last image converts the gallery to an empty gallery placeholder offering the picker; it never deletes the block silently (proposal).
  5. States follow BLK-140 per image; the gallery itself has only ready and empty.
  6. On narrow screens columns degrade 4 to 2, 3 to 2, 2 to 1 (proposal).
- **Data:** props `{ columns, aspect, gap }`, images as child image blocks.
- **API and events:** none new.
- **UI:** grid, per-image overlays, add-image button.
- **Repo placement:** web `apps/web/src/components/editor/blocks/GalleryBlock.tsx` (new), tests `apps/web/tests/gallery-block.test.tsx` (new).
- **Dependencies:** BLK-001, BLK-003, BLK-055, BLK-140.
- **Acceptance:**
  - [ ] Column degradation matrix tested (visual).
  - [ ] Last-image behavior tested.
  - [ ] Keyboard reorder tested.
- **Test plan:** UI and visual tests.
- **Sources:** gallery block in `notion-inventory-02-blocks.md` section 2.3 (verified to exist); layout options proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** grid order mirrors in RTL (first image top-right).

### BLK-150 Equation block settings and states

- **Parent / sub-features:** BLK-046. Children: BLK-127 input rule.
- **What it does:** renders a TeX display equation with an editing source view and numbered reference support.
- **Rules and edge cases:**
  1. Settings: `numbered` (bool, default off) adds an equation number for referencing; `align` (center, start; default center).
  2. States: ready, editing (source view), error (TeX parse error: the message and the offending position shown inline, source preserved, never blanked).
  3. Rendering is local (KaTeX-style library, open source, license check at implementation); there is no render service dependency (lane rule 8).
  4. Equation numbers compute per page in block order; deleting an equation renumbers immediately (proposal).
  5. Unknown commands keep source and show the error state (BLK-127 rule 3).
- **Data:** props `{ numbered, align }`, source in block text.
- **API and events:** none.
- **UI:** rendered view, click to edit source, error banner, number at the block's end side.
- **Repo placement:** web `apps/web/src/components/editor/blocks/EquationBlock.tsx` (new), core numbering `packages/core/src/blocks/equation-numbering.ts` (new), tests `packages/core/tests/equation-numbering.test.ts`, `apps/web/tests/equation-block.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-046, BLK-127.
- **Acceptance:**
  - [ ] Parse error state tested with message and position.
  - [ ] Renumbering on delete tested.
  - [ ] No-network render asserted (test environment blocks network).
- **Test plan:** unit numbering tests; UI state tests.
- **Sources:** math blocks in `appflowy-inventory-01-editor-blocks.md` section 2.9 (verified); numbering proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** equations render LTR; the number sits at the left end in LTR pages and the right end in RTL pages (mirrored).

### BLK-151 Table of contents block settings and states

- **Parent / sub-features:** BLK-070. Children: none.
- **What it does:** a live outline of the page's headings with jump links.
- **Rules and edge cases:**
  1. Settings: `maxDepth` (1 to 6, default 3), `numbered` (bool, default off).
  2. Updates on save, not per keystroke, on large pages (BLK-112 step 1); on small pages it updates live.
  3. Empty state: a page with no headings shows "Add headings to build an outline", not a blank block.
  4. Clicking an entry scrolls and highlights the heading (BLK-002.3 highlight rules apply).
  5. Headings inside toggles are included; clicking expands the toggle first (proposal).
  6. The block never appears in its own outline.
- **Data:** props `{ maxDepth, numbered }`, version 1.
- **API and events:** none.
- **UI:** indented list, active-entry highlight on scroll (proposal).
- **Repo placement:** web `apps/web/src/components/editor/blocks/TocBlock.tsx` (new), core outline builder `packages/core/src/blocks/outline.ts` (new), tests `packages/core/tests/outline.test.ts` (new).
- **Dependencies:** BLK-002, BLK-003, BLK-044, BLK-070, BLK-112.
- **Acceptance:**
  - [ ] Depth and numbering tested.
  - [ ] Toggle-expanding jump tested.
  - [ ] Self-exclusion tested.
- **Test plan:** unit outline tests; UI jump tests.
- **Sources:** TOC block in `appflowy-inventory-01-editor-blocks.md` section 5.2 and `notion-inventory-02-blocks.md` section 3.3 (verified); toggle-jump proposal.
- **Baseline:** [~] Partly built. `packages/core/src/blocks/outline.ts` builds the heading outline for levels 1 to 3 with offsets and an active index (`packages/core/tests/blocks-outline.test.ts`). Not built: a table of contents block, numbering and self-exclusion. Checked at commit 02520e00.
- **Arabic and RTL:** indentation flips to the right in RTL; numbers follow the numbered setting and LAN-006.

### BLK-152 Synced block settings and states

- **Parent / sub-features:** BLK-061. Children: BLK-101 rule 4 (copy as reference).
- **What it does:** one source block tree shown in many places; editing any instance edits all.
- **Rules and edge cases:**
  1. Settings per instance: none beyond membership; the source holds the content. Detaching an instance turns it into a deep copy with new ids (proposal).
  2. States: ready, source-missing (source deleted: instance shows the last synced content with a "source deleted" banner and actions to detach or restore from trash, proposal).
  3. Editing two instances offline merges with the block merge rules (BLK-105); there is no instance-level locking (proposal).
  4. A synced block cannot contain another synced block (nesting refused at insert time, validated).
  5. Every instance shows a badge with the count of instances and a list to jump to them.
  6. Deleting the source moves it to trash; instances keep showing content until the trash is emptied (BLK-007), then the source-missing state applies.
- **Data:** `sync_sources(id, created_at)` and instance blocks carry `props.syncId`; content lives on the source's subtree (structure per BLK-061, migration covered there).
- **API and events:** sync of content follows the normal block sync (BLK-105); emits block.synced.detach.
- **UI:** instance badge, source-missing banner, detach action.
- **Repo placement:** core `packages/core/src/blocks/synced.ts` (new), tests `packages/core/tests/synced.test.ts` (new).
- **Dependencies:** BLK-001, BLK-007, BLK-061, BLK-101, BLK-105.
- **Acceptance:**
  - [ ] Edit-any-instance-updates-all tested.
  - [ ] Source-missing lifecycle tested (trash then empty).
  - [ ] Nesting refusal tested.
  - [ ] Offline two-instance merge tested.
- **Test plan:** unit; two-device simulation.
- **Sources:** synced blocks in `notion-inventory-02-blocks.md` section 4 (verified); Logseq embeds in `logseq-inventory-01-outliner-block-references.md` section 2.4 (idea only).
- **Baseline:** [ ] new.
- **Arabic and RTL:** instances render in the direction of their own page context per BLK-108.

### BLK-153 Tabs block settings and states

- **Parent / sub-features:** BLK-062. Children: none.
- **What it does:** a set of named tabs, each holding child blocks; one tab visible at a time.
- **Rules and edge cases:**
  1. Settings: `tabs` (ordered list of `{ id, label }`), `activeTab` (last active per user, local state, not synced, proposal).
  2. Renaming and reordering tabs never touches content; deleting a tab moves its blocks to trash (BLK-007) after a confirm naming the block count.
  3. At least one tab always exists; deleting the last tab is refused and the block offers conversion to plain blocks instead (proposal).
  4. States: ready only; tab content follows normal block states.
  5. Keyboard: arrow keys move across the tab strip when focused; Home and End jump to the ends (BLK-103 table entry).
  6. Export and print expand all tabs with their labels as headings (BLK-114).
- **Data:** props `{ tabs: [{ id, label }] }`, version 1; per-user active tab in local view state.
- **API and events:** none.
- **UI:** tab strip, add-tab button, tab context menu.
- **Repo placement:** web `apps/web/src/components/editor/blocks/TabsBlock.tsx` (new), core helpers `packages/core/src/blocks/tabs.ts` (new), tests `apps/web/tests/tabs-block.test.tsx` (new).
- **Dependencies:** BLK-001, BLK-003, BLK-007, BLK-062, BLK-103, BLK-114.
- **Acceptance:**
  - [ ] Delete confirm with count; last-tab refusal tested.
  - [ ] Keyboard strip navigation tested.
  - [ ] Print expansion tested.
- **Test plan:** UI tests; visual print test.
- **Sources:** tab content blocks in `notion-inventory-02-blocks.md` section 6.4 (verified to exist); behaviors proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** tab strip order mirrors in RTL; labels use `dir="auto"`.

### BLK-154 Columns settings and states

- **Parent / sub-features:** BLK-060. Children: none.
- **What it does:** two to five side-by-side columns, each a column block holding children, with draggable width ratios.
- **Rules and edge cases:**
  1. Settings: `widths` (fractions summing to 1, default equal), column count fixed at creation (2 to 5); changing count adds or removes the last columns (removal moves their blocks into the remaining last column, never drops them, proposal).
  2. Width drags snap to 5 percent steps with a minimum of 15 percent per column (proposal).
  3. On screens under 720 px columns stack vertically in order (proposal).
  4. A column cannot contain another columns block (nesting refused, validated, proposal).
  5. Empty columns show a subtle drop target; a columns block with all columns empty renders the empty placeholder (BLK-049).
  6. Print stacks columns under 480 px equivalent width (BLK-114 rule 4).
- **Data:** props `{ widths: number[] }`, version 1; columns as child column blocks (BLK-060 structure).
- **API and events:** none.
- **UI:** width drag handles, drop targets, stacking behavior.
- **Repo placement:** web `apps/web/src/components/editor/blocks/ColumnsBlock.tsx` (new), core validation `packages/core/src/blocks/columns.ts` (new), tests `apps/web/tests/columns-block.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-049, BLK-060, BLK-102, BLK-114.
- **Acceptance:**
  - [ ] Count-change block preservation tested.
  - [ ] Width snap and minimum tested.
  - [ ] Nesting refusal and stacking tested (visual).
- **Test plan:** UI and visual tests at several widths.
- **Sources:** columns in `notion-inventory-02-blocks.md` section 3.3 and `appflowy-inventory-01-editor-blocks.md` section 2.11 (verified); width rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** column order mirrors in RTL (first column rightmost); stacking order follows logical order.

### BLK-155 Flashcard block settings and states

- **Parent / sub-features:** BLK-080. Children: none.
- **What it does:** an inline card with a front and back that feeds the review engine; study without leaving the note.
- **Rules and edge cases:**
  1. Settings: `cardType` (basic, reversed, cloze; default basic), `deckId` (target deck, default the page's default deck, LRN area owns decks), `tags` (string list).
  2. Reversed type creates two cards (front-back and back-front) from one block; deleting the block retires both (proposal; LRN area owns the card lifecycle, this entry pins the block side).
  3. Cloze type validates that the front text contains at least one `{{c1::...}}` marker; without one the block shows a validation hint and no card is created.
  4. States: ready, validation-hint, sync-pending (card not yet created, badge), error (deck missing: card creation paused with a "choose deck" action, proposal).
  5. Editing the block updates its cards on the next sync pass; reviews in flight keep the old content for that session (proposal).
  6. Empty front or back shows the validation hint and creates nothing.
- **Data:** props `{ cardType, deckId, tags }`, version 1; card linkage stored by the LRN area (`unknown` table, coordinate with that lane).
- **API and events:** card create and update events to the LRN engine (`unknown` event names, coordinate).
- **UI:** front and back fields with a flip preview, deck picker, validation hints, sync badge.
- **Repo placement:** web `apps/web/src/components/editor/blocks/FlashcardBlock.tsx` (new), core validation `packages/core/src/blocks/flashcard.ts` (new), tests `packages/core/tests/flashcard-block.test.ts` (new).
- **Dependencies:** BLK-003, BLK-080, LRN entries (decks, card lifecycle).
- **Acceptance:**
  - [ ] Cloze validation tested (missing marker, valid marker).
  - [ ] Reversed two-card lifecycle tested with the LRN side mocked.
  - [ ] Deck-missing state tested.
- **Test plan:** unit validation tests; integration test with the cards module (`packages/core/src/cards.ts` existing, verify linkage).
- **Sources:** card creation from notes as a concept in `../research/quarantine/readwise-inventory-03.md` (QUARANTINED, no credit) and Anki research `anki-*` (ideas only for Anki, AGPL); block design ours.
- **Baseline:** [~] flashcard-like surfaces exist in the app (decks and cards modules exist: `packages/core/src/cards.ts`); the inline block does not.
- **Arabic and RTL:** front and back fields use per-field direction (BLK-108); cloze markers are ASCII and direction-neutral.

### BLK-156 Quiz block settings and states

- **Parent / sub-features:** BLK-082. Children: none.
- **What it does:** an inline self-check question (single choice, multiple choice, or short answer) that records attempts for the learning engine.
- **Rules and edge cases:**
  1. Settings: `kind` (single, multiple, short; default single), `options` (2 to 6 for choice kinds), `correct` (option ids or an answer pattern for short), `explanation` (rich text, optional), `shuffleOptions` (bool, default off).
  2. Short-answer matching trims, folds case and normalizes NFC; a per-block `arabicLoose` option applies DBS-125 folding to the answer check (proposal).
  3. States: unanswered, answered-correct, answered-wrong (shows explanation and retry), editing (author view).
  4. Validation: choice kinds need at least one correct option and 2 options; short needs a non-empty answer pattern; invalid configs show the validation hint and accept no attempts.
  5. Attempts record per user (choice, correct, time) for the learning engine; retry resets the visible state, not the attempt history (proposal).
  6. Shuffle uses a per-user seed so one user's shuffle is stable across reloads but differs from another's (proposal).
- **Data:** props `{ kind, options, correct, explanation, shuffleOptions, arabicLoose }`, version 1; attempts in the learning tables (`unknown`, coordinate with LRN lane).
- **API and events:** attempt events to the LRN engine (`unknown` names, coordinate).
- **UI:** option list with radio or checkbox inputs, check action, explanation reveal, author edit view.
- **Repo placement:** web `apps/web/src/components/editor/blocks/QuizBlock.tsx` (new), core validation and matching `packages/core/src/blocks/quiz.ts` (new), tests `packages/core/tests/quiz-block.test.ts` (new).
- **Dependencies:** BLK-003, BLK-082, DBS-125 (matching reuse), LRN entries.
- **Acceptance:**
  - [ ] Each kind's validation tested.
  - [ ] Short-answer matching matrix tested (case, NFC, Arabic loose).
  - [ ] Shuffle seed stability test.
  - [ ] Attempt history kept across retry (test).
- **Test plan:** unit matching and validation tests; UI attempt flow test.
- **Sources:** quiz and assessment concepts in `brilliant-inventory-01-assessment.md` (comparison); design ours.
- **Baseline:** [~] exam and assessment surfaces exist in the repo (exam-prep modules); the inline quiz block does not.
- **Arabic and RTL:** options render per content direction; the arabicLoose answer check is the Arabic contract here.
