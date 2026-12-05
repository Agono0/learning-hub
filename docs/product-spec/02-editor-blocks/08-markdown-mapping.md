# 02.08 Markdown import and export mapping per block type (full template entries)

**Status:** reachable - `packages/core/src/databases/markdown-export.ts` exists and the import graph reaches it; `packages/core/tests/database-markdown-export-empty.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/obsidian-inventory-11-editing-syntax.md` (Markdown flavor, verified docs), `../research/logseq-inventory-01-outliner-block-references.md` (outliner Markdown/Org storage, idea only), `../research/notion-inventory-02-blocks.md` (block type catalog for the mapping targets, verified).

These entries implement BLK-009 (Markdown as interchange contract): for each block type, how it exports to Markdown and how Markdown parses back to it. The contract goals: byte-stable round trips for Markdown-native types, and honest lossy forms with zero data loss in the stored block for the rest. Strictness levels are BLK-178.

### BLK-160 Markdown mapping contract and registry hooks

- **Parent / sub-features:** BLK-009, BLK-003. Children: BLK-161 through BLK-178.
- **What it does:** every block type registers `exportMarkdown` and optionally `importMarkdown`; the exporter and parser iterate the registry, so one file per type holds both directions.
- **Rules and edge cases:**
  1. Round-trip rule: for Markdown-native types, `parse(export(tree))` is deep-equal to `tree` (ids excluded); a conformance test runs every registered type's fixtures.
  2. A type without `importMarkdown` never comes back from Markdown as that type; its exported form parses to the nearest native type, and the export must say so in its entry.
  3. A type without a faithful Markdown form exports a standard fallback plus an HTML comment carrying its machine-readable payload (`<!-- lh:{"type":"quiz","v":1,...} -->`, proposal); import restores the type from the comment when present.
  4. The comment payload survives common Markdown renderers (it is a comment), is stripped on copy-as-Markdown-table (DBS-173 does not apply here) and is documented as our extension, not standard Markdown.
  5. Export never writes direction or bidi control characters (BLK-108 rule 6); import re-derives direction.
  6. Export is lazy about blank lines: exactly one blank line between blocks at the top level; nested lists indent by two spaces per level (proposal).
- **Data:** registry hooks on `BlockSpec` (BLK-003); the `lh:` comment envelope `{ type, v, props }`.
- **API and events:** export and import entry points `exportPageMarkdown(pageId)`, `parseMarkdownToBlocks(text)` in core.
- **UI:** export action (page menu), import action (new page from Markdown), copy as Markdown (BLK-101).
- **Repo placement:** core `packages/core/src/blocks/markdown/` (new: exporter, parser, envelope), per-type hooks beside each type's spec, tests `packages/core/tests/markdown/` (new, one fixture file per type).
- **Dependencies:** BLK-001, BLK-003, BLK-005, BLK-009, BLK-101, BLK-108.
- **Acceptance:**
  - [ ] Round-trip conformance over all registered types with fixtures.
  - [ ] Envelope survive-and-restore test.
  - [ ] No-bidi-marks lint on export output.
- **Test plan:** conformance suite; fuzz parser test (random Markdown never throws).
- **Sources:** flavor decision from `obsidian-inventory-11-editing-syntax.md` section 2 (verified their flavor; ours is CommonMark plus the documented envelope, proposal).
- **Baseline:** [ ] new.
- **Arabic and RTL:** export keeps Arabic text in logical order; the envelope never splits an Arabic string.

### BLK-161 Paragraph and headings mapping

- **Parent / sub-features:** BLK-160. Children: BLK-040, BLK-121.
- **What it does:** paragraphs export as text lines; headings as ATX `#` lines.
- **Rules and edge cases:**
  1. Paragraph: one block per line, blank line between blocks; hard line breaks inside a paragraph export as a trailing two spaces (CommonMark), and import restores them.
  2. Headings export `#` times level plus one space; level is clamped to 1 to 6 (BLK-121 rule 2).
  3. Import: ATX headings with 1 to 6 `#` become headings; 7 or more become paragraph text (mirrors BLK-121).
  4. Setext headings on import become H1 and H2 (parsed), but export never writes Setext (one canonical form, proposal).
  5. A paragraph that is empty exports as an empty line and imports back as an empty paragraph (round-trip rule holds).
- **Data:** none new.
- **API and events:** through BLK-160 entry points.
- **UI:** none.
- **Repo placement:** hooks in `packages/core/src/blocks/types/paragraph.ts` and `.../heading.ts` (new), fixtures in `packages/core/tests/markdown/paragraph-heading.md` (new).
- **Dependencies:** BLK-003, BLK-040, BLK-121, BLK-160.
- **Acceptance:**
  - [ ] Round-trip fixtures for paragraphs with hard breaks and all six heading levels.
  - [ ] Setext import-only test.
  - [ ] Empty paragraph round-trip.
- **Test plan:** conformance fixtures.
- **Sources:** syntax per `obsidian-inventory-11-editing-syntax.md` sections 3 (verified); export-canonicalization proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic headings export identically; no marker changes.

### BLK-162 Lists mapping

- **Parent / sub-features:** BLK-160. Children: BLK-041, BLK-122, BLK-131.
- **What it does:** bulleted, numbered and to-do lists export as Markdown lists with two-space nesting.
- **Rules and edge cases:**
  1. Bulleted exports with `-`; numbered with the computed number plus `.`; the start value exports as the first number (BLK-131 rule 1: numbers are computed, so the text shows the real numbers).
  2. To-do items export `- [ ]` and `- [x]`; a three-state item's in-progress state exports as `[/]` (proposal extension) and imports back to in-progress.
  3. Nesting indents two spaces per level; import accepts two, four or tab indentation and normalizes (proposal).
  4. Import marker variants `*` and `+` become bulleted items; `1)` becomes numbered (BLK-122 rule 2).
  5. A list item's children that are not list items (a paragraph under an item) export indented under the item and import back as its children (round-trip).
- **Data:** none new.
- **API and events:** through BLK-160.
- **UI:** none.
- **Repo placement:** hooks in `packages/core/src/blocks/types/list.ts` (new), fixtures in `packages/core/tests/markdown/lists.md` (new).
- **Dependencies:** BLK-003, BLK-041, BLK-122, BLK-131, BLK-160.
- **Acceptance:**
  - [ ] Round-trip for nesting depth 4 with mixed child types.
  - [ ] Start-value export and import test.
  - [ ] `[/]` extension round-trip; documented as an extension.
- **Test plan:** conformance fixtures.
- **Sources:** list syntax per `obsidian-inventory-11-editing-syntax.md` section 3 (verified); `[/]` extension proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** markers are ASCII; Arabic-Indic digits on import are accepted in numbered markers (BLK-132 rule 1 applies at the input rule; the Markdown parser accepts only ASCII digits, pinned difference, proposal).

### BLK-163 Quote and callout mapping

- **Parent / sub-features:** BLK-160. Children: BLK-042, BLK-043, BLK-123.
- **What it does:** quotes export as `>` lines; callouts export in the `> [!type]` form.
- **Rules and edge cases:**
  1. Multi-line quotes prefix every line with `> `; a blank line inside exports as `>`.
  2. Callouts export `> [!type]` as the first line, then the content lines; the type is the canonical lowercase keyword (BLK-123 rule 3).
  3. Import: `> [!unknown]` becomes a callout of type `custom` with the label kept as its title line (differs from BLK-123's input-rule fallback because import has full text; proposal, pinned difference).
  4. Custom callout icons and colors ride in the `lh:` envelope (BLK-160 rule 3); without the envelope they fall back to type defaults.
  5. Nested quotes export with stacked `>>` and import back nested (even though the input rule BLK-123 rule 4 does not create them).
- **Data:** none new.
- **API and events:** through BLK-160.
- **UI:** none.
- **Repo placement:** hooks in `packages/core/src/blocks/types/quote.ts` and `.../callout.ts` (new), fixtures in `packages/core/tests/markdown/quote-callout.md` (new).
- **Dependencies:** BLK-003, BLK-042, BLK-043, BLK-123, BLK-160.
- **Acceptance:**
  - [ ] Round-trip for multi-line, blank-line and nested quotes.
  - [ ] Unknown-type import rule tested.
  - [ ] Envelope custom style round-trip.
- **Test plan:** conformance fixtures.
- **Sources:** callout syntax per `obsidian-inventory-11-editing-syntax.md` section 5 (verified); custom-style envelope proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the `> [!type]` keyword stays English; a localized display label never enters the export.

### BLK-164 Code block mapping

- **Parent / sub-features:** BLK-160. Children: BLK-045, BLK-124, BLK-141.
- **What it does:** code blocks export as fenced blocks with the language tag.
- **Rules and edge cases:**
  1. Export uses a fence of backticks longer than the longest backtick run inside the code (CommonMark rule), so code containing ``` exports safely; a fixture proves it.
  2. The language tag exports as-is; import keeps unknown tags (BLK-124 rule 2).
  3. Mermaid blocks export with language `mermaid`; import restores the Mermaid capability (BLK-141 rule 3).
  4. Tilde fences on import parse to code blocks; export always writes backticks (canonical form, proposal).
  5. Code block content is never auto-formatted, linkified or direction-processed; bytes in equal bytes out (round-trip).
- **Data:** none new.
- **API and events:** through BLK-160.
- **UI:** none.
- **Repo placement:** hooks in `packages/core/src/blocks/types/code.ts` (new), fixtures in `packages/core/tests/markdown/code.md` (new).
- **Dependencies:** BLK-003, BLK-045, BLK-124, BLK-141, BLK-160.
- **Acceptance:**
  - [ ] Longer-fence fixture test.
  - [ ] Byte-equal content round-trip including Arabic comments and emoji in code.
  - [ ] Tilde import, backtick export test.
- **Test plan:** conformance fixtures.
- **Sources:** fence syntax per `obsidian-inventory-11-editing-syntax.md` section 3 (verified); canonicalization proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** code stays LTR in storage and export; Arabic in strings and comments round-trips byte-equal.

### BLK-165 Equation mapping

- **Parent / sub-features:** BLK-160. Children: BLK-027, BLK-046, BLK-150.
- **What it does:** equation blocks export as `$$` blocks; inline equations as `$...$`.
- **Rules and edge cases:**
  1. Block equations export `$$` on their own lines around the source; import on an empty-paragraph `$$` pair restores an equation block (BLK-127 rule 1).
  2. Inline equations export `$source$`; the source never contains an unescaped `$` (export escapes as `\$`, import unescapes, round-trip tested).
  3. Equation numbers (BLK-150 rule 4) do not export; they are computed per page (proposal).
  4. The `lh:` envelope carries `numbered` and `align` when set; defaults export without the envelope.
- **Data:** none new.
- **API and events:** through BLK-160.
- **UI:** none.
- **Repo placement:** hooks in `packages/core/src/blocks/types/equation.ts` (new), fixtures in `packages/core/tests/markdown/equation.md` (new).
- **Dependencies:** BLK-003, BLK-027, BLK-046, BLK-150, BLK-160.
- **Acceptance:**
  - [ ] Escaped-dollar round-trip.
  - [ ] Envelope settings round-trip.
- **Test plan:** conformance fixtures.
- **Sources:** math syntax per `obsidian-inventory-11-editing-syntax.md` section 4 (verified); escaping proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** equation source is LTR and never mixed with Arabic text runs on export.

### BLK-166 Divider and spacer mapping

- **Parent / sub-features:** BLK-160. Children: BLK-047, BLK-049, BLK-125.
- **What it does:** dividers export as `---`; spacers and placeholders have no Markdown form and use the envelope.
- **Rules and edge cases:**
  1. Divider exports as exactly `---` (canonical; BLK-125 accepts `***` and `___` on input but export normalizes).
  2. Import of any of the three marker sequences at block level creates a divider (mirrors BLK-125 rule 1).
  3. A divider directly under a non-empty paragraph line in raw Markdown is a Setext heading by spec; the importer resolves this as a divider only when it follows a blank line, else as an H2 (Setext), matching BLK-161 rule 4 (pinned ambiguity resolution).
  4. Spacer and placeholder blocks export the `lh:` envelope with no visible output; strict-mode export (BLK-178) drops them with a notice count.
- **Data:** none new.
- **API and events:** through BLK-160.
- **UI:** export notice count for dropped blocks in strict mode.
- **Repo placement:** hooks in `packages/core/src/blocks/types/divider.ts` and `.../spacer.ts` (new), fixtures in `packages/core/tests/markdown/divider.md` (new).
- **Dependencies:** BLK-003, BLK-047, BLK-049, BLK-125, BLK-160, BLK-178.
- **Acceptance:**
  - [ ] Setext ambiguity resolution fixtures (both directions).
  - [ ] Strict-mode drop notice test.
- **Test plan:** conformance fixtures.
- **Sources:** thematic break versus Setext per CommonMark, general knowledge, pinned by fixtures; Obsidian syntax per `obsidian-inventory-11-editing-syntax.md` (verified).
- **Baseline:** [ ] new.
- **Arabic and RTL:** no direction-specific behavior.

### BLK-167 Simple table mapping

- **Parent / sub-features:** BLK-160. Children: BLK-048, BLK-143.
- **What it does:** simple tables export as pipe tables; header settings map to the separator row.
- **Rules and edge cases:**
  1. With `headerRow` on, the first row is the header and the separator row follows; with it off, export writes an empty header row and marks the table in the envelope so import restores `headerRow: false` (proposal; plain Markdown cannot say "no header").
  2. Cell rich text flattens to inline Markdown (marks preserved as `**` etc.); blocks never appear (BLK-143 rule 2).
  3. Pipes in cell text escape as `\|`; newlines become `<br>` (same convention as DBS-173 rule 2).
  4. Column widths and `headerCol` ride in the envelope; without it import assumes equal widths and `headerCol: false`.
  5. Alignment markers (`:---:`, `---:`) parse on import but export never writes them (alignment is a column setting the simple table does not have, proposal).
- **Data:** none new.
- **API and events:** through BLK-160.
- **UI:** none.
- **Repo placement:** hooks in `packages/core/src/blocks/types/table.ts` (new), fixtures in `packages/core/tests/markdown/table.md` (new).
- **Dependencies:** BLK-003, BLK-048, BLK-143, BLK-160.
- **Acceptance:**
  - [ ] HeaderRow on and off round-trips.
  - [ ] Escaping fixtures.
  - [ ] Alignment-marker import-only test.
- **Test plan:** conformance fixtures.
- **Sources:** pipe table syntax, general knowledge (GFM); envelope rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** cell text keeps logical order; `---:` markers never affect Arabic content direction.

### BLK-168 Image mapping

- **Parent / sub-features:** BLK-160. Children: BLK-050, BLK-140.
- **What it does:** images export as `![alt](src)`; the source depends on where the asset lives.
- **Rules and edge cases:**
  1. URL-sourced images export the URL; asset-sourced images export a relative path into the export bundle's assets folder (`assets/<assetId>-<safeName>`, proposal), and the bundle includes the original bytes (BLK-056).
  2. Alt text exports as typed; caption exports as an italic line after the image (proposal convention) and imports back as the caption when the envelope is present, else as a plain italic paragraph (honest degradation).
  3. Width and alignment ride in the envelope; strict mode drops them (BLK-178).
  4. Import of `![alt](url)` creates a URL-sourced image block; local paths import only when the file exists in an import bundle, else the block is an image with a broken-source state that keeps the path (proposal).
- **Data:** export bundle layout documented here (page file plus assets folder).
- **API and events:** through BLK-160; the bundle writer is part of the export flow (15-plans-admin-export area).
- **UI:** export includes a bundle zip when assets exist.
- **Repo placement:** hooks in `packages/core/src/blocks/types/image.ts` (new), fixtures in `packages/core/tests/markdown/image.md` (new).
- **Dependencies:** BLK-003, BLK-050, BLK-056, BLK-140, BLK-160.
- **Acceptance:**
  - [ ] Bundle path and bytes test.
  - [ ] Caption both-ways test (with and without envelope).
  - [ ] Broken-source import state test.
- **Test plan:** conformance fixtures; bundle round-trip.
- **Sources:** image syntax per `obsidian-inventory-11-editing-syntax.md` section 3 (verified); bundle layout proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** alt and caption keep Arabic text logical order; file names in the bundle are NFC-normalized (proposal).

### BLK-169 Bookmark and link mapping

- **Parent / sub-features:** BLK-160. Children: BLK-023, BLK-051, BLK-144.
- **What it does:** bookmark cards export as a bare URL line; inline links export as `[text](url)`.
- **Rules and edge cases:**
  1. A bookmark block exports its URL alone on a line with the envelope carrying the card display settings; strict mode exports just the URL line (BLK-178).
  2. Import of a bare-URL line creates a bookmark block only when the import setting "detect bookmark lines" is on; off means it becomes a paragraph with an auto-link (proposal setting, default on).
  3. Inline links export `[text](url)` with `]` and `)` in text escaped; link titles (`[t](u "title")`) parse on import but export never writes them (proposal).
  4. The metadata cache (BLK-144 rule 3) never exports.
- **Data:** none new.
- **API and events:** through BLK-160.
- **UI:** import setting in the import dialog.
- **Repo placement:** hooks in `packages/core/src/blocks/types/bookmark.ts` and inline link handling in the rich text mapper `packages/core/src/blocks/markdown/rich-text.ts` (new), fixtures in `packages/core/tests/markdown/links.md` (new).
- **Dependencies:** BLK-003, BLK-023, BLK-051, BLK-144, BLK-160.
- **Acceptance:**
  - [ ] Bare-URL both-modes import test.
  - [ ] Escaping fixtures.
  - [ ] Cache absence in export (test).
- **Test plan:** conformance fixtures.
- **Sources:** link syntax per `obsidian-inventory-11-editing-syntax.md` section 3 (verified); detect setting proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** link text `dir="auto"`; URLs stay LTR.

### BLK-170 Media and file mapping (video, audio, PDF, attachment)

- **Parent / sub-features:** BLK-160. Children: BLK-052, BLK-054, BLK-145, BLK-146, BLK-148.
- **What it does:** media and file blocks export as links to the asset in the bundle, with the envelope carrying type and settings.
- **Rules and edge cases:**
  1. Export form: `[<icon hint> <label or file name>](assets/<assetId>-<safeName>)` plus envelope `{ type: 'video' | 'audio' | 'pdf' | 'file', props }`; strict mode exports the link only.
  2. URL-sourced media exports the URL directly with the envelope.
  3. Import restores the typed block from the envelope; without it, a link to a media-looking extension (`.mp4`, `.mp3`, `.pdf`, proposal list in code) creates the matching block, and any other link stays a paragraph link (honest degradation).
  4. Playback and viewer settings (autoplay, loop, startAt, zoom) never export outside the envelope (proposal).
- **Data:** bundle layout as BLK-168.
- **API and events:** through BLK-160.
- **UI:** none.
- **Repo placement:** hooks in `packages/core/src/blocks/types/media.ts` and `.../file.ts` (new), fixtures in `packages/core/tests/markdown/media.md` (new).
- **Dependencies:** BLK-003, BLK-052, BLK-054, BLK-056, BLK-160.
- **Acceptance:**
  - [ ] Envelope round-trip per type.
  - [ ] Extension-sniff import rules tested, including a non-media link staying a link.
- **Test plan:** conformance fixtures.
- **Sources:** media block existence per `appflowy-inventory-01-editor-blocks.md` section 3 (verified); mapping proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** labels `dir="auto"`; bundle names NFC (BLK-168 rule).

### BLK-171 Embed mapping

- **Parent / sub-features:** BLK-160. Children: BLK-053, BLK-147.
- **What it does:** embed blocks export as their URL with an envelope; strict mode exports the URL as a bookmark-style line.
- **Rules and edge cases:**
  1. The envelope carries provider, height and allowFullscreen; import restores them after allowlist validation (BLK-147 rule 2), and an URL no longer allowed imports as a bookmark block (degradation, not refusal).
  2. Strict mode export writes the URL line only (BLK-178).
  3. No iframe HTML ever enters the export (proposal security rule).
- **Data:** none new.
- **API and events:** through BLK-160.
- **UI:** none.
- **Repo placement:** hooks in `packages/core/src/blocks/types/embed.ts` (new), fixtures in `packages/core/tests/markdown/embed.md` (new).
- **Dependencies:** BLK-003, BLK-053, BLK-147, BLK-160.
- **Acceptance:**
  - [ ] Allowlist re-validation on import tested (allowed and no-longer-allowed URLs).
  - [ ] No-iframe rule lint test on export output.
- **Test plan:** conformance fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** no direction-specific behavior.

### BLK-172 Toggle mapping

- **Parent / sub-features:** BLK-160. Children: BLK-044.
- **What it does:** toggles export as a heading-like line with children indented, using the envelope to mark collapsibility; strict mode flattens to a bold line plus content.
- **Rules and edge cases:**
  1. Default export: `> [!toggle] Title` callout form with children as the callout content (proposal, because Obsidian renders callouts everywhere); the envelope marks it as a toggle with its collapsed state.
  2. Import of `> [!toggle]` restores a toggle; a plain callout never upgrades to a toggle.
  3. Strict mode: the title exports as a bold paragraph and children as normal blocks, so nothing hides behind a collapsed UI in plain Markdown readers (proposal).
  4. Collapsed state exports in the envelope; strict mode always expands content (no hidden content in export, proposal).
- **Data:** none new.
- **API and events:** through BLK-160.
- **UI:** none.
- **Repo placement:** hooks in `packages/core/src/blocks/types/toggle.ts` (new), fixtures in `packages/core/tests/markdown/toggle.md` (new).
- **Dependencies:** BLK-003, BLK-044, BLK-160, BLK-163, BLK-178.
- **Acceptance:**
  - [ ] Toggle round-trip with collapsed state.
  - [ ] Strict-mode flatten test.
  - [ ] Callout-never-upgrades test.
- **Test plan:** conformance fixtures.
- **Sources:** callout reuse is our proposal; Obsidian toggle syntax is not standard, `obsidian-inventory-11-editing-syntax.md` section 5 covers callouts only (verified).
- **Baseline:** [ ] new.
- **Arabic and RTL:** the `[!toggle]` keyword stays English; the title exports as typed.

### BLK-173 Layout blocks mapping (columns, tabs, gallery)

- **Parent / sub-features:** BLK-160. Children: BLK-060, BLK-062, BLK-055, BLK-149, BLK-153, BLK-154.
- **What it does:** layout blocks have no native Markdown form; they export their children in order with envelopes marking structure, and strict mode flattens.
- **Rules and edge cases:**
  1. Columns export each column's blocks in order, separated by the envelope comment marking column boundaries and widths; import restores the structure.
  2. Tabs export each tab's blocks preceded by an envelope with the tab label; strict mode writes the tab label as a bold line (mirrors BLK-153 rule 6 print behavior).
  3. Gallery exports its images as consecutive image lines (BLK-168 rules) inside a gallery envelope; strict mode exports the images only.
  4. Import without envelopes produces the flattened sequence; no half-structures ever appear (proposal invariant: structure is whole or absent).
- **Data:** envelope shapes `{ type: 'columns', widths }`, `{ type: 'tab', label, id }`, `{ type: 'gallery', columns, aspect, gap }`.
- **API and events:** through BLK-160.
- **UI:** none.
- **Repo placement:** hooks in the three type modules, fixtures in `packages/core/tests/markdown/layout.md` (new).
- **Dependencies:** BLK-003, BLK-055, BLK-060, BLK-062, BLK-160, BLK-178.
- **Acceptance:**
  - [ ] Whole-or-absent invariant tested with truncated input.
  - [ ] Round-trip per layout type.
  - [ ] Strict flatten per type.
- **Test plan:** conformance fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** tab and column content keeps per-block direction.

### BLK-174 Synced block mapping

- **Parent / sub-features:** BLK-160. Children: BLK-061, BLK-152.
- **What it does:** synced block instances export as their content with an envelope naming the sync id; the source exports once with the full envelope.
- **Rules and edge cases:**
  1. In a single-page export every instance exports its content (no cross-page references leak); the envelope marks `syncId` and `role: source | instance`.
  2. Import of a file with two instances of one syncId creates one source and one instance (first occurrence with `role: source` wins; a file with only instances makes the first the source, proposal).
  3. Strict mode exports content without envelopes, so instances become independent copies (documented divergence).
  4. A source-missing instance (BLK-152 rule 2) exports its last content with `role: orphan` in the envelope (proposal).
- **Data:** envelope `{ type: 'synced', syncId, role }`.
- **API and events:** through BLK-160.
- **UI:** export notice when a page contains instances ("N synced instances included").
- **Repo placement:** hooks in `packages/core/src/blocks/types/synced.ts` (new), fixtures in `packages/core/tests/markdown/synced.md` (new).
- **Dependencies:** BLK-003, BLK-061, BLK-152, BLK-160, BLK-178.
- **Acceptance:**
  - [ ] Source and instance reconstruction test.
  - [ ] Orphan export role test.
  - [ ] Strict divergence documented and tested.
- **Test plan:** conformance fixtures.
- **Sources:** synced blocks per `notion-inventory-02-blocks.md` section 4 (verified); mapping proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** no direction-specific behavior.

### BLK-175 Navigation blocks mapping (TOC, breadcrumb, sub-page, page link)

- **Parent / sub-features:** BLK-160. Children: BLK-070, BLK-071, BLK-073, BLK-151.
- **What it does:** navigation blocks are computed or structural; export writes their current rendering or a link, with envelopes to rebuild them.
- **Rules and edge cases:**
  1. TOC exports its current entries as a nested list of plain text (not links, proposal) with the envelope carrying `maxDepth` and `numbered`; strict mode writes the list only. The exported list is a snapshot, marked by the envelope comment date.
  2. Breadcrumb exports nothing visible in default mode (the envelope only); strict mode drops it entirely and counts it in the drop notice (BLK-178).
  3. Sub-page blocks export as `[title](pages/<pageId>-<slug>.md)` when the export includes sub-pages (bundle option), else as a title line with the envelope (proposal).
  4. Link-to-page blocks export as `[title](lh://page/<pageId>)` with the envelope; the `lh://` scheme is ours and documented (proposal).
  5. Import restores blocks from envelopes; bare `lh://` links without envelopes import as bookmark blocks with the scheme intact (honest degradation).
- **Data:** bundle page-file naming `pages/<pageId>-<slug>.md` (proposal); slug from the title, NFC, spaces to dashes.
- **API and events:** through BLK-160; bundle options in the export flow.
- **UI:** export option "include sub-pages".
- **Repo placement:** hooks in the four type modules, fixtures in `packages/core/tests/markdown/navigation.md` (new).
- **Dependencies:** BLK-003, BLK-070, BLK-071, BLK-073, BLK-151, BLK-160.
- **Acceptance:**
  - [ ] TOC snapshot and envelope test.
  - [ ] Sub-page bundle and no-bundle paths tested.
  - [ ] `lh://` degradation test.
- **Test plan:** conformance fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** slugs keep Arabic letters (no transliteration, proposal); TOC snapshot text keeps logical order.

### BLK-176 Learning blocks mapping (flashcard, recall, quiz, citation)

- **Parent / sub-features:** BLK-160. Children: BLK-080, BLK-081, BLK-082, BLK-083, BLK-155, BLK-156.
- **What it does:** learning blocks export in study-friendly plain forms with envelopes for full fidelity.
- **Rules and edge cases:**
  1. Flashcard exports `**Q:** front` and `**A:** back` lines plus the envelope (card type, deck, tags); strict mode writes the Q/A lines only (proposal).
  2. Recall prompt exports its prompt as a callout of type `question` with the envelope; hidden answer content rides in the envelope only, so strict exports do not leak answers into shared Markdown (proposal; deliberate choice for sharing).
  3. Quiz exports the question as a list with the correct options marked in the envelope only; strict mode lists options unmarked (same no-leak rule).
  4. Citation blocks export in the configured citation style (BLK-083 owns styles) as text plus the envelope with the structured source.
  5. Import restores full blocks from envelopes; Q/A lines without envelopes import as paragraphs (no guessing, proposal).
- **Data:** envelope shapes per type.
- **API and events:** through BLK-160.
- **UI:** none.
- **Repo placement:** hooks in the four type modules, fixtures in `packages/core/tests/markdown/learning.md` (new).
- **Dependencies:** BLK-003, BLK-080, BLK-081, BLK-082, BLK-083, BLK-155, BLK-156, BLK-160.
- **Acceptance:**
  - [ ] No-leak rule tested for recall and quiz strict exports.
  - [ ] Envelope round-trips per type.
  - [ ] No-guessing import rule tested.
- **Test plan:** conformance fixtures.
- **Sources:** proposal; card concepts per `../research/quarantine/readwise-inventory-03.md` (QUARANTINED, no credit) (comparison).
- **Baseline:** [ ] new.
- **Arabic and RTL:** Q and A labels localize in strict export (proposal; the labels are "س:" and "ج:" in Arabic UI exports).

### BLK-177 Inline database view block mapping

- **Parent / sub-features:** BLK-160. Children: BLK-074, DBS-070.
- **What it does:** an inline database view exports as a Markdown table snapshot (DBS-173 rules) with an envelope to rebuild the live view.
- **Rules and edge cases:**
  1. Default export: the current view's rows as a Markdown table (view-respecting, DBS-171 rule 1) plus an envelope `{ type: 'db-view', databaseId, viewId }`.
  2. The snapshot is marked with the export date in the envelope comment; it never updates (it is an export).
  3. Import with the envelope recreates a linked view block pointing at the same database if it exists (id match), else creates an inert simple table from the snapshot rows (honest degradation, proposal).
  4. Strict mode exports the table only.
  5. Databases with over 200 visible rows export the first 200 rows into the table with a truncation marker line (proposal; full data export is DBS-171's job).
- **Data:** envelope as above.
- **API and events:** through BLK-160; table generation reuses DBS-173's serializer.
- **UI:** truncation marker visible in the export.
- **Repo placement:** hook in `packages/core/src/blocks/types/db-view.ts` (new), reusing `packages/core/src/databases/markdown-export.ts` (new, DBS-173), fixtures in `packages/core/tests/markdown/db-view.md` (new).
- **Dependencies:** BLK-003, BLK-074, BLK-160, DBS-070, DBS-171, DBS-173.
- **Acceptance:**
  - [ ] Snapshot content equals the view (filter applied) test.
  - [ ] Degradation path (missing database) tested.
  - [ ] Truncation marker tested.
- **Test plan:** conformance fixtures; integration with the serializer.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** table content keeps logical order per DBS-173's Arabic rule.

### BLK-178 Import strictness and flavor levels

- **Parent / sub-features:** BLK-160. Children: none.
- **What it does:** two documented modes: default (our flavor, envelopes honored) and strict (CommonMark plus GFM tables only, no envelopes), applied to both import and export.
- **Rules and edge cases:**
  1. Export strict mode: no `lh:` envelopes, blocks without a native form flatten or drop per their entries, and a summary line counts dropped and flattened blocks (BLK-166 rule 4, BLK-173).
  2. Import strict mode: envelopes are ignored (treated as comments), so a re-import of our own strict export never resurrects structure (pinned, because surprises here corrupt data).
  3. The mode is chosen per operation in the export or import dialog; the default is the default mode (proposal).
  4. The parser never throws on any input: unknown constructs become paragraph text containing the raw line (fuzz-tested).
  5. The strict export summary is written both to the dialog and as the last comment of the file (proposal).
- **Data:** mode is an operation option, never stored on pages.
- **API and events:** options on the BLK-160 entry points.
- **UI:** mode picker, summary notice.
- **Repo placement:** core `packages/core/src/blocks/markdown/strictness.ts` (new), tests `packages/core/tests/markdown/strictness.test.ts` (new).
- **Dependencies:** BLK-003, BLK-160 and every mapping entry.
- **Acceptance:**
  - [ ] Strict export contains zero `lh:` comments (lint test over fixtures of every type).
  - [ ] Import-strict no-resurrection test.
  - [ ] Parser fuzz: 10,000 random inputs, no throw (seeded).
- **Test plan:** conformance and fuzz.
- **Sources:** CommonMark and GFM, general knowledge; modes proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the summary comment localizes in the UI dialog but stays English inside the file (docs-inside-files convention, proposal).
