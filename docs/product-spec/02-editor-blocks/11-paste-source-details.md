# 02.11 Paste source handling details (full template entries)

**Status:** reachable - `packages/core/src/blocks/paste.ts` exists and the import graph reaches it; `packages/core/tests/paste.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-02-blocks.md` (paste behaviors verified where cited), `../research/obsidian-inventory-11-editing-syntax.md` (Markdown forms).

These entries deepen BLK-034 and BLK-100 (the paste pipeline) with per-source rules. The format negotiation order and size refusal live in BLK-100; this file owns what each source becomes. Paste into database grids is DBS-228/DBS-229 (03 lane), not here.

### BLK-212 Paste from spreadsheets

- **Parent / sub-features:** BLK-100. Children: BLK-049 (table block), DBS-228 (grid paste).
- **What it does:** pasting a cell range copied from a spreadsheet app creates a table block (or fills a database grid when the target is one).
- **Rules and edge cases:**
  1. Spreadsheet clipboards offer TSV text and HTML with a table; the HTML table form wins when both exist (richer, BLK-100 rule 1 order).
  2. A pasted range of one cell pastes as inline text, not a 1x1 table (proposal).
  3. The header row turns on when the first row is all-bold in the HTML form or matches the spreadsheet's frozen-row hint; otherwise it stays off (BLK-034 acceptance pins the bold heuristic; frozen-row hint proposal).
  4. Formulas paste as their computed values; the formula text is not imported (proposal; table cells hold text and numbers, not formulas, BLK-049).
  5. Merged cells unmerge: the value lands in the top-left cell, the rest of the span is empty (proposal; the table block has no merged cells, BLK-049).
  6. A range wider than 20 columns or longer than 500 rows pastes as a CSV attachment block instead of a table, with a notice (proposal; the table block is not a spreadsheet).
- **Data:** table block cells per BLK-049; attachment per BLK-053 family.
- **API and events:** none.
- **UI:** paste progress per BLK-100; the CSV-fallback notice.
- **Repo placement:** core `packages/core/src/blocks/paste-spreadsheet.ts` (new), tests `packages/core/tests/paste-spreadsheet.test.ts` (new) with Excel and Sheets TSV fixtures.
- **Dependencies:** BLK-034, BLK-049, BLK-053, BLK-100, DBS-228.
- **Acceptance:**
  - [ ] Header heuristics tested per fixture.
  - [ ] Merge unmerge and formula-values rules tested.
  - [ ] Size fallback to CSV attachment tested.
- **Test plan:** unit fixtures.
- **Sources:** table paste per BLK-034 acceptance (short entry, authority LANES and parent); details proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic spreadsheet content keeps direction per BLK-108; column order follows the source's visual order converted to logical (proposal).

### BLK-213 Paste from web pages

- **Parent / sub-features:** BLK-100. Children: BLK-220 (sanitizer).
- **What it does:** pasting rich text copied from a web page keeps structure the editor supports and drops everything else.
- **Rules and edge cases:**
  1. Headings, paragraphs, lists, tables, quotes, code, links, bold/italic/underline/strike and images map to editor blocks and marks; everything else unwraps to text (sanitizer per BLK-100 rule 3, allowlist per BLK-220).
  2. Images paste as image blocks with the remote URL (proposal; no automatic download in v1, so no silent bandwidth or licensing cost; offline viewing of pasted remote images is a known gap, recorded).
  3. Web page "cards" and embedded widgets paste as bookmark blocks with the source URL when they have no mappable structure (proposal).
  4. Tracking and script content is removed by the sanitizer before any mapping runs (BLK-034 acceptance: scripts, styles, event attributes, javascript: URLs stripped).
  5. Pasted content keeps its text direction per block (BLK-108); a pasted RTL section stays RTL.
  6. A pasted page title plus URL (the common copy-from-address-bar case) creates a bookmark block, not a heading (proposal).
- **Data:** block payloads per target types.
- **API and events:** none.
- **UI:** paste progress per BLK-100.
- **Repo placement:** core `packages/core/src/blocks/paste-html.ts` (new), tests with a web-page corpus (new).
- **Dependencies:** BLK-034, BLK-051, BLK-053, BLK-100, BLK-108, BLK-220.
- **Acceptance:**
  - [ ] Mapping coverage test over the corpus.
  - [ ] Remote-URL image rule tested.
  - [ ] RTL preservation tested.
- **Test plan:** unit fixtures with a hostile section per BLK-220.
- **Sources:** web paste behaviors per `notion-inventory-02-blocks.md` section on paste (verified as concepts); mapping choices proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** direction preservation is the core rule here; tested with Arabic and Hebrew sources.

### BLK-214 Paste from document editors (Docs, Word)

- **Parent / sub-features:** BLK-100. Children: BLK-213.
- **What it does:** document editors put heavily flavored HTML on the clipboard; this entry normalizes their quirks.
- **Rules and edge cases:**
  1. Google Docs and Word wrap content in proprietary markup and metadata comments; the normalizer strips the wrappers before the sanitizer (proposal; per-app flavor detections as data).
  2. Suggested edits and comments in the source paste as accepted text without the comment anchors (proposal; comments do not travel across apps).
  3. Word's list HTML uses paragraph styles, not list tags; the normalizer reconstructs real lists from the style markers (proposal; fixture-driven).
  4. Heading levels above 3 clamp per BLK-162 rule 6.
  5. Page breaks paste as divider blocks (BLK-041, proposal).
- **Data:** per-app flavor rules as data in core.
- **API and events:** none.
- **UI:** none beyond BLK-100.
- **Repo placement:** core `packages/core/src/blocks/paste-flavors.ts` (new), tests with per-app fixtures (new).
- **Dependencies:** BLK-041, BLK-100, BLK-162, BLK-213.
- **Acceptance:**
  - [ ] Docs and Word fixtures round-trip to the expected blocks.
  - [ ] Suggestions-as-accepted rule tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal; flavor handling grounded on the BLK-100 pipeline.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Word RTL documents preserve direction and list side (BLK-108).

### BLK-215 Paste Markdown

- **Parent / sub-features:** BLK-100. Children: BLK-160 mapping.
- **What it does:** Markdown text on the clipboard converts to blocks on paste.
- **Rules and edge cases:**
  1. Detection: text qualifies as Markdown when it parses with at least one block-level construct (heading, list, fence, quote, table) and the plain-text heuristic passes (proposal; a single `*` is not Markdown).
  2. Conversion uses the BLK-160 import mapping exactly (one mapping for paste and file import, one fixture set).
  3. `Ctrl+Shift+V` pastes as plain text without conversion (BLK-034 UX, pinned).
  4. A "paste as Markdown" command exists for text that did not auto-detect (proposal; command palette and context menu).
  5. Ambiguous constructs follow BLK-161 (ATX only, `-` bullets, pipe tables); a pasted `+` or `*` bullet normalizes to `-` in the document (normalization per BLK-160 export).
- **Data:** none new.
- **API and events:** none.
- **UI:** the paste-as-Markdown command.
- **Repo placement:** core in `packages/core/src/blocks/paste.ts` (new) calling the BLK-160 importer; tests share the import fixtures.
- **Dependencies:** BLK-034, BLK-100, BLK-160, BLK-161.
- **Acceptance:**
  - [ ] Detection heuristic tested with Markdown and Markdown-like plain text fixtures.
  - [ ] Shared fixture set with file import passes.
- **Test plan:** unit fixtures.
- **Sources:** Markdown forms per `obsidian-inventory-11-editing-syntax.md` (verified); detection heuristic proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** detection is direction-neutral; Arabic Markdown fixtures included.

### BLK-216 Paste images and files

- **Parent / sub-features:** BLK-100. Children: BLK-053 family, DBS-225 (file upload rules shared with database files property).
- **What it does:** pasting an image or file from the clipboard creates the matching attachment block.
- **Rules and edge cases:**
  1. Clipboard image data (screenshots, copied images) creates an image block with an immediate upload; the block shows an uploading state and resolves or fails per DBS-225's state machine (shared component, proposal).
  2. Clipboard files create file blocks; multiple files create multiple blocks in order (proposal).
  3. An image copied from a file manager versus from a browser differs (file reference versus URL); file references upload, URLs follow BLK-213 rule 2 (remote reference, no download).
  4. Size limits per BLK-053 (`unknown` until settings entries land; the check is shared with DBS-225 rule 2).
  5. SVG pasted as a file follows the SVG rules (rendered, scripts stripped, BLK-220's sanitizer family, proposal).
- **Data:** attachment records per the upload pipeline (03 lane storage coordinate).
- **API and events:** upload events shared with DBS-225.
- **UI:** uploading state, failure state with retry.
- **Repo placement:** web hook `apps/web/src/components/editor/usePasteFiles.ts` (new), upload core shared with the 03 lane (`unknown` owner, coordinate), tests (new).
- **Dependencies:** BLK-053, BLK-100, BLK-213, BLK-220, DBS-225.
- **Acceptance:**
  - [ ] Screenshot paste to uploaded image block tested.
  - [ ] File versus URL image distinction tested.
  - [ ] Oversize refusal tested.
- **Test plan:** UI tests with synthetic clipboards.
- **Sources:** image URL paste per BLK-034 short entry (authority LANES and parent); details proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** state labels localize.

### BLK-217 Paste URLs by target type

- **Parent / sub-features:** BLK-100. Children: BLK-128, BLK-201.
- **What it does:** a pasted URL resolves by what it points at, not one rule for all URLs.
- **Rules and edge cases:**
  1. Internal page URL on an empty block: becomes a page mention chip (proposal; the mention is more useful than a raw link, and undo restores the URL text).
  2. Internal block permalink (BLK-002.3): offers reference chip, embed, or link (BLK-203 rules), choice remembered per session.
  3. External URL on an empty block: the three-way choice of BLK-100 rule 4 (bookmark, inline link, plain text).
  4. External URL pasted onto selected text: becomes a link on the selection (BLK-128 rule 1), no dialog.
  5. Media URLs (video, audio, map, design tools) offer the matching embed block first when an embed type exists (BLK-055 family), else the three-way choice (proposal).
  6. URL detection runs on the trimmed text only; trailing punctuation is excluded from the link (proposal; the common "paste before a period" case).
- **Data:** none new.
- **API and events:** none.
- **UI:** choice popovers per BLK-100.
- **Repo placement:** core `packages/core/src/blocks/paste-url.ts` (new), tests `packages/core/tests/paste-url.test.ts` (new).
- **Dependencies:** BLK-002, BLK-051, BLK-055, BLK-100, BLK-128, BLK-201, BLK-203.
- **Acceptance:**
  - [ ] Each URL class routes to its rule in tests.
  - [ ] Trailing punctuation exclusion tested.
  - [ ] Undo restores the pre-conversion text.
- **Test plan:** unit.
- **Sources:** URL paste choice per BLK-034 UX (short entry, authority LANES and parent); per-type routing proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** URLs render LTR inside RTL text (BLK-117).

### BLK-218 Paste plain text

- **Parent / sub-features:** BLK-100. Children: none.
- **What it does:** the last-resort format and the forced format; rules for splitting and cleanup.
- **Rules and edge cases:**
  1. Splitting follows BLK-100 rule 8: block-structured sources split on paragraph breaks; soft line breaks inside a paragraph stay in one block (proposal; the heuristic uses double newlines as paragraph breaks, single newlines as soft).
  2. Leading and trailing whitespace per line is trimmed; internal whitespace is preserved (proposal; pasted code should go to a code block, BLK-215 detection or manual).
  3. Tabs at line starts convert to indent levels for list blocks only when the text also detected as a list; otherwise tabs become two spaces (proposal).
  4. Zero-width characters and bidi control characters are stripped on paste with a notice when stripping changed anything (security, proposal; invisible characters are a spoofing vector).
  5. RTL text pastes unchanged; the block direction follows BLK-108 auto-detection.
- **Data:** none.
- **API and events:** none.
- **UI:** the strip notice.
- **Repo placement:** core in `packages/core/src/blocks/paste.ts` (new), tests there.
- **Dependencies:** BLK-100, BLK-108, BLK-215.
- **Acceptance:**
  - [ ] Split heuristic fixture set.
  - [ ] Bidi-control strip with notice tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [~] Partly built. `packages/core/src/blocks/paste.ts` splits plain text on a blank line and keeps single newlines in one block (`packages/core/tests/paste.test.ts`). Not built: the bidi-control strip with a notice. Checked at commit 02520e00.
- **Arabic and RTL:** bidi-control stripping must not break legitimate Arabic shaping; fixtures assert Arabic text pastes byte-identical.

### BLK-219 Paste into special targets

- **Parent / sub-features:** BLK-100. Children: BLK-045 (code block), DBS-180 (title).
- **What it does:** the target block can override how paste behaves; the per-target matrix.
- **Rules and edge cases:**
  1. Code block: plain text only, no new blocks (BLK-100 rule 5, pinned).
  2. Page title and row title property: single-line plain text only; newlines are flattened to spaces (DBS-180 rule 4, pinned).
  3. Equation block: raw TeX text only (proposal).
  4. Table cell (BLK-049): first paragraph of the paste lands in the cell; additional paragraphs offer "insert as rows below" or discard (proposal).
  5. Callout and quote: paste inserts inside the block, keeping the block type (proposal).
  6. Synced block instance: pasting edits the shared content (BLK-061 consequence; the paste confirm for shared content appears when pasting more than one paragraph, proposal).
  7. Locked or read-only targets refuse with the BLK-113 pattern (reason plus who locked it, DBS-256).
- **Data:** the target matrix as data with a conformance test.
- **API and events:** none.
- **UI:** the multi-paragraph cell choice; the synced-block confirm.
- **Repo placement:** core matrix in `packages/core/src/blocks/paste.ts` (new), tests there.
- **Dependencies:** BLK-045, BLK-049, BLK-061, BLK-100, BLK-113, DBS-180, DBS-256.
- **Acceptance:**
  - [ ] Matrix conformance test over target types.
  - [ ] Title flatten and code plain-text rules tested.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [~] Partly built. `packages/core/src/blocks/paste.ts` always inserts plain text into a code block (`packages/core/tests/paste.test.ts`). Not built: the full per-target matrix and its conformance test. Checked at commit 02520e00.
- **Arabic and RTL:** notices localize.

### BLK-220 Sanitizer allowlist details

- **Parent / sub-features:** BLK-034.3, BLK-100. Children: none.
- **What it does:** the HTML allowlist every external paste goes through, with its hostile-input test corpus.
- **Rules and edge cases:**
  1. Allowed tags: the exact set mappable to editor blocks and marks (p, h1-h3, ul/ol/li, blockquote, pre/code, table family, a, strong/em/u/s, span for colors, img). Everything else unwraps (BLK-100 rule 3) except script, style, iframe, object, embed, form and input, which drop with their contents (proposal; wrapper content is text, control content is not).
  2. Allowed attributes per tag are listed (href on a, src and alt on img, colspan/rowspan on cells); event handlers, style and id/class drop everywhere (BLK-034 acceptance).
  3. URL attributes pass the scheme check (BLK-201 rule 2: http(s), mailto, tel, lh://; javascript: and data: refused, except data: for pasted inline images under 1 MB which become uploads, proposal).
  4. The sanitizer runs in core with no DOM dependency (testable in isolation, BLK-034.3 pins core placement).
  5. The hostile corpus: known XSS vectors (mutation XSS, nested contexts, entity tricks) as fixtures, refreshed from public security references at implementation (proposal; corpus entries are data, each with its assertion).
- **Data:** allowlist as data in core.
- **API and events:** none.
- **UI:** none (silent protection).
- **Repo placement:** core `packages/core/src/blocks/sanitize.ts` (new; replaces or wraps `packages/core/src/html-scan.ts` per BLK-100 rule 3, verified anchor), tests `packages/core/tests/sanitize.test.ts` plus the corpus fixtures (new).
- **Dependencies:** BLK-034, BLK-100, BLK-201, `packages/core/src/html-scan.ts`.
- **Acceptance:**
  - [ ] Every corpus vector neutralized (test per vector).
  - [ ] Allowlist completeness test against the block mapping (every mappable tag allowed, no more).
- **Test plan:** security fixtures.
- **Sources:** sanitize requirement per BLK-034 acceptance (short entry, authority LANES and parent); allowlist contents proposal.
- **Baseline:** [~] Partly built. The allowlist and `sanitizeNode` live in `packages/core/src/blocks/paste.ts` (unwrap a disallowed tag, keep its text, drop attributes outside the short list; `packages/core/tests/paste.test.ts`). Not built: `sanitize.ts`, the hostile-input corpus and the mapping completeness test. Checked at commit 02520e00.
- **Arabic and RTL:** none.

### BLK-221 Paste performance and progress

- **Parent / sub-features:** BLK-100. Children: BLK-008 (page limits).
- **What it does:** large pastes stay responsive and cancellable.
- **Rules and edge cases:**
  1. Budget: 1,000 blocks in under 500 ms on the reference laptop (BLK-100 acceptance, pinned); the pipeline is streaming so the UI never blocks longer than 50 ms per chunk (proposal).
  2. Pastes over 500 blocks show a progress bar with a cancel action (BLK-100 UI, pinned); cancel keeps what was already inserted and offers undo for it as one step (proposal).
  3. The 5 MB HTML ceiling finishes under 1 second or refuses with a message (BLK-034 acceptance, pinned).
  4. Sanitization is part of the budget, not extra (proposal).
  5. The telemetry event (BLK-100) records duration so regressions are visible (local only, no content).
- **Data:** none.
- **API and events:** telemetry per BLK-100.
- **UI:** progress bar, cancel, refusal message.
- **Repo placement:** as BLK-100.
- **Dependencies:** BLK-008, BLK-034, BLK-100.
- **Acceptance:**
  - [ ] Performance budget test in CI on the reference fixture set.
  - [ ] Cancel-and-undo-one-step tested.
- **Test plan:** performance tests; UI.
- **Sources:** budgets per BLK-034 and BLK-100 (short and full entries); chunking proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** progress UI localizes.

### BLK-222 Internal copy-paste fidelity

- **Parent / sub-features:** BLK-034. Children: BLK-061 (synced blocks), BLK-002 (ids).
- **What it does:** copying blocks inside the app and pasting them keeps everything that makes them ours.
- **Rules and edge cases:**
  1. The internal payload (BLK-100 Data) carries full block structure with marks, children and block-specific data; paste reconstructs it exactly with new ids (BLK-034 acceptance, pinned).
  2. Links between copied blocks rewrite to the copies; links to blocks outside the selection keep pointing at the originals (BLK-034 acceptance, pinned).
  3. Synced blocks pasted as copies become independent copies by default with a "paste as synced instance" alternative in the paste choices (proposal; accidental coupling is worse than accidental independence).
  4. Cross-page paste of blocks containing mentions keeps the mentions (they point at pages and people, not positions).
  5. Pasting blocks the user could copy but whose links point to pages the paste-location audience cannot read keeps the links; access control happens at the target page, not at paste time (proposal, coordinate PRM).
  6. Version skew between app copies follows BLK-100 rule 2 (older app keeps unknown fields as plain text).
- **Data:** internal payload per BLK-100.
- **API and events:** none.
- **UI:** the synced-instance paste choice.
- **Repo placement:** core in `packages/core/src/blocks/paste.ts` (new), tests `packages/core/tests/paste-internal.test.ts` (new).
- **Dependencies:** BLK-002, BLK-034, BLK-061, BLK-100, PRM entries.
- **Acceptance:**
  - [ ] Id rewrite and reference rewrite fixtures (BLK-034 acceptance cases).
  - [ ] Synced-copy default tested.
  - [ ] Version skew tested.
- **Test plan:** unit fixtures.
- **Sources:** acceptance cases per BLK-034 (short entry, authority LANES and parent); synced default proposal.
- **Baseline:** [~] Partly built. `packages/core/src/blocks/paste.ts` reads an internal payload with a schema version, counts fields it does not understand and refuses another app payload (`packages/core/tests/paste.test.ts`). Not shown: id and reference rewrite fixtures and the synced-copy default on paste. Checked at commit 02520e00.
- **Arabic and RTL:** pasted Arabic blocks keep direction and marks exactly (fixture).
