# 60.2 Rich text runs and the Markdown round trip as built (AS-BUILT)

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `packages/core/src/blocks/text.ts`, `markdown-inline.ts` and `markdown.ts`. The planned side of this surface is BLK-009, BLK-020 and BLK-021 in `02-editor-blocks/`; those boxes stay with that lane. In-flight warning: PR-A is editing this area (it changes `markdown.ts` and adds sibling files, per the coordination channel, not yet on main); these entries describe main at the commit above and need a re-check when PR-A lands. Nothing here was run: rules were read in code; the tests named were read, not executed (local reading of `packages/core/tests/blocks-core.test.ts` and `blocks-markdown.test.ts`).

### CBA-201 The rich text run model: marks, inline objects, canonical form

- **Parent / sub-features:** CBA. Siblings: CBA-202, CBA-203.
- **What it does:** `packages/core/src/blocks/text.ts` is the block text model (BLK-020, BLK-021). A block's text is an array of runs `{ t, m?, ref? }`: text plus the marks that apply to all of it. Inline objects (page mentions, dates, equations, emoji and more) are single placeholder runs.
- **Rules and edge cases:**
  1. Mark keys are fixed: boolean `b`, `i`, `u`, `s`, `code`, `sup`, `sub` and string `color`, `bg`, `href`, `lang`. The zod schema is strict: unknown mark keys fail validation. String marks are capped (color and bg at 64, href at 4096, lang at 35).
  2. Canonical form (`normalizeRuns`): marks are cleaned to truthy known keys in the fixed `MARK_KEYS` order, empty runs are dropped, adjacent runs with equal marks merge. The function is idempotent, so two arrays that read the same compare equal after normalization.
  3. Inline code clears `color` and `bg` on the same run: code spans keep their own look (BLK-021.3).
  4. An inline object is a run whose text is the single character U+FFFC carrying a `ref`. Ref kinds: `page` (pageId, title, alias optional), `block` (blockId required), `date` (iso, optional end), `person` (userId), `equation` (tex), `reminder` (iso), `emoji` (char, optional shortcode), `footnote` (id). Object runs are never merged or split, so cursor movement and selection treat them as one character and Backspace removes one in a single press.
  5. All offsets are UTF-16 code unit offsets, the unit the DOM uses for selections; `utf16ToCodePoint` and `codePointToUtf16` convert for storage code that needs code points.
  6. `toPlainText` reads inline objects as their visible label for indexing and aria labels: page alias or title, person name, date or reminder iso, equation tex, emoji char (BLK-020.4). Footnote and block refs contribute nothing.
  7. Editing helpers are pure: `sliceRuns`, `splitAt` and `joinRuns` (split then join returns the original), `insertText` (inherits the marks of the character before the cursor unless marks are passed; typing next to an inline object never inherits the object's marks), `deleteRange`, `applyMark`, `removeMark`, `rangeHasMark` (true only when every character in a nonempty range carries the mark).
  8. `toggleMark` follows the mixed selection rule (BLK-021.1): a partly marked selection becomes fully marked on the first press and plain on the second.
  9. `insertObject` replaces a range with one object run at the offset.
  10. Grapheme handling: `graphemeBoundaries` uses `Intl.Segmenter` with grapheme granularity, so a family emoji or a letter with Arabic combining marks is one cursor step (BLK-020.3.1); without a segmenter it falls back to code points. `snapToGrapheme` finds the nearest boundary in a direction and `backspaceRange` returns the range one Backspace deletes.
  11. `marksAt(offset)` reports the marks typing would inherit: the marks of the character before the offset, or of the first character at offset 0; an object run or an unmarked character gives undefined.
- **Data:** runs stored as the block row's `text` JSON (`runsSchema` validates it).
- **API and events:** the functions named above plus `textToRuns`, `runsLength`, `MARK_KEYS`, `OBJECT_CHAR`, `runSchema`, `runsSchema`; types `Run`, `Runs`, `Marks`, `MarkKey`, `InlineRef`. No events.
- **UI:** none in this package; the editor's caret and selection logic consumes the offset helpers.
- **Repo placement:** `packages/core/src/blocks/text.ts` (verified, 456 lines); tests under "rich text runs" in `packages/core/tests/blocks-core.test.ts` (read).
- **Dependencies:** zod; `Intl.Segmenter` when present.
- **Acceptance:**
  - [x] `normalizeRuns` is idempotent (test read).
  - [x] An inline object counts as exactly one character (test read).
  - [x] The mixed selection toggle behaves as rule 8 says (test read).
- **Test plan:** the named blocks-core describes cover normalization, split-join, object length, and toggling (read).
- **Sources:** the file named in the header (read).
- **Baseline:** [x] implemented as described.
- **Arabic and RTL:** the `lang` mark carries a language hint for mixed Arabic and English runs; grapheme segmentation keeps Arabic combining marks attached to their base letter, so cursor steps never split a shaped cluster.

### CBA-202 Inline Markdown: writer, carriers and the strict reader

- **Parent / sub-features:** CBA. Depends on: CBA-201.
- **What it does:** `packages/core/src/blocks/markdown-inline.ts` writes runs as inline Markdown and reads them back, with the guarantee that `markdownToRuns(runsToMarkdown(runs))` equals `normalizeRuns(runs)` for every run list the model can hold (BLK-009, BLK-021).
- **Rules and edge cases:**
  1. Plain Markdown carries bold (`**`), italic (`*`), strikethrough (`~~`), code spans and links. Underline, superscript and subscript write as `<u>`, `<sup>`, `<sub>`. Color, highlight and language hints write as `<span data-lh='{"color":"red"}'>`. Page mentions write as `[[Title]]` or `[[Title|alias]]`. Inline equations write as `$tex$`. Every other inline object writes as an HTML comment carrier `<!--lh:ref {...}-->`.
  2. The writer opens layers in one fixed outer-to-inner order (href, span, b, i, s, u, sup, sub, code) and closes in reverse, so output is always well nested; between runs it keeps the longest shared layer prefix open.
  3. A code span cannot hold other layers: it always closes with its run, and its fence is one backtick longer than the longest backtick run inside, padded with a space when the content starts or ends with a backtick or space.
  4. `escapeInline` backslash escapes every character that could be read as syntax (`\` `` ` `` `* ~ [ ] $ < >`), so any text round trips. A page mention falls back to the comment carrier when the title contains `|`, `[`, `]` or a newline, and an equation falls back when its tex contains `$`, a newline, or surrounding whitespace.
  5. A line break inside a block writes as a backslash at end of line (the CommonMark hard break); an empty line inside a block is a line holding just a backslash, so a block never contains a blank line. `escapeLineStart` escapes leading spaces, list markers, heading hashes, rule dashes and table pipes at line start so structure is not invented on import.
  6. Carrier JSON is sanitized before writing: `-`, `'` and `>` become unicode escapes so the payload cannot close the comment or the span attribute early (`jsonForComment`). `urlForLink` wraps a URL with whitespace, parens or angle brackets in `<...>` with backslash escapes.
  7. The reader never throws. It is deliberately strict about nesting because the writer is strict: foreign Markdown with badly nested delimiters degrades to literal text instead of failing. Unclosed layers just end at the string end.
  8. The reader handles: escapes and hard breaks, code spans (a run of N backticks closed by exactly N), comment carriers (a malformed one falls through to literal text), wikilinks with optional alias (no newline allowed inside), links `[text](dest)` whose text is parsed recursively so marks inside survive and get `href` on top, inline `$tex$` equations, emphasis runs split between bold and italic by the open stack, `~~`, the three HTML tags, and `data-lh` spans whose JSON payload is parsed forgivingly.
  9. Link destinations parse either as `<...>` with escapes or as a bare run without spaces or unescaped parens (`parseDestination`); a destination that does not close makes the whole bracket literal text.
  10. `textToMarkdownLines` returns the block's lines ready for a structural prefix: hard breaks and empty lines are encoded and block markers escaped.
- **Data:** none stored; this is the serialization layer for the runs of CBA-201.
- **API and events:** `runsToMarkdown`, `markdownToRuns`, `textToMarkdownLines`, `escapeInline`, `escapeLineStart`, `parseDestination`, `urlForLink`. No events.
- **UI:** none.
- **Repo placement:** `packages/core/src/blocks/markdown-inline.ts` (verified, 495 lines); tests under "inline markdown round trip" in blocks-core (read).
- **Dependencies:** CBA-201 run model; used by the block-level mapper CBA-203.
- **Acceptance:**
  - [x] Any text survives escaping (property test read).
  - [x] Marked runs round trip (test read).
  - [x] Hostile input never throws (test read).
- **Test plan:** the named blocks-core describes cover escaping, mark round trips and hostile input (read).
- **Sources:** the file named in the header (read).
- **Baseline:** [x] implemented as described.
- **Arabic and RTL:** the `lang` span attribute round trips Arabic runs with their language hint; Arabic text itself needs no escaping and round trips as plain UTF-8 (the blocks-markdown test "Arabic text with marks and mixed direction round trips" was read).

### CBA-203 Block tree to Markdown and back: syntax map, carriers, forgiving import

- **Parent / sub-features:** CBA. Depends on: CBA-201, CBA-202, CBA-102, CBA-105.
- **What it does:** `packages/core/src/blocks/markdown.ts` exports a block tree (or one subtree) as ordinary Markdown and imports Markdown back into blocks, losslessly for everything the model can hold (BLK-009). Import never throws and reports what it had to change in `warnings`.
- **Rules and edge cases:**
  1. Nesting is two spaces of indent per level for every block type. The syntax map: headings `#` to `###`, bullets `-`, numbers `1.`, tasks `- [ ]` / `- [x]`, quotes `> `, callouts `> [!kind] `, fenced code with the language in the info string, `$$` equation blocks, `---` dividers, `![alt](src)` images.
  2. What Markdown cannot say travels in a carrier comment `<!--lh:block {...}-->` holding the full props and, when the visible form cannot hold it, the text runs. Carrier cases: toggles (carrierOnly), plugin and unsupported types, any non-default prop the syntax does not carry, and image captions. For fences, equations and dividers the carrier sits on its own line just above. A tool that ignores comments still sees the visible text.
  3. A prop counts as carried only when it differs from the type's default (compared with key-sorted JSON), so default-valued props never produce a carrier.
  4. Numbered list items count within an unbroken run of numbered siblings, like Markdown readers do; any other sibling type resets the count.
  5. Blocks that are not list items are followed by a blank line so two paragraphs never merge on import. A paragraph with no text exports as a bare carrier.
  6. Unsupported blocks export their original type, original props and original text in the carrier, so a page written by a newer app survives an export-import cycle through this one.
  7. Code fences are one backtick longer than the longest backtick run in the body; the language is written stripped of whitespace and backticks. An equation whose tex is exactly `$$` on some line travels fully in the carrier so it cannot close its own block early.
  8. Deleted blocks are skipped with their subtrees on export. `rootId` exports one subtree; `pageId` selects one page out of a multi-page map.
  9. Import reads CRLF and LF, indents by pairs of spaces, and accepts foreign Markdown: `-`, `+`, `*` bullets, `1.` or `1)` numbers, `***` rules, task boxes with space, x or X.
  10. A carrier alone on a line applies to the next line when that line opens a fence, an equation or a divider; otherwise it is a block by itself (an empty paragraph or an unsupported block whose data lives entirely in the carrier). A broken carrier is ignored and the visible text is kept, with no error.
  11. Lines ending in an odd run of backslashes continue on the next line (the hard break encoding); a plain line right after a paragraph line at the same depth is a soft break and joins that paragraph with a space.
  12. Nesting past the depth cap (6 to 12, default 12) is flattened to the cap and counted in one warning: "<n> block(s) nested deeper than <cap> levels were moved up to level <cap>". A parent that cannot hold the child type makes the child take the parent's level instead, via the registry nesting check.
  13. Imported blocks get fresh ids from the caller's `newId` factory and evenly spread position keys per parent in reading order (`positionsBetween(null, null, n)`).
  14. The quote reader groups consecutive `>` lines; a `[!kind]` marker with a known callout kind makes a callout, anything else stays a quote.
- **Data:** none stored; carriers embed props and runs inline in the Markdown.
- **API and events:** `exportMarkdown(registry, blocks, opts)` and `importMarkdown(registry, md, opts)` returning `{ blocks, warnings }`; options `rootId`, `pageId`, `newId`, `now`, `maxDepth`. No events.
- **UI:** none; exporters and importers in the apps call these.
- **Repo placement:** `packages/core/src/blocks/markdown.ts` (verified, 594 lines); tests `packages/core/tests/blocks-markdown.test.ts` (read). The compatibility describe "a plain bullet note imports to one bullet block per line the old parser reads" ties the importer to the current notes format (BLK-009), read.
- **Dependencies:** `markdown-inline.ts` (CBA-202), `order.ts` (CBA-102), `tree.ts` parsing (CBA-105), `CALLOUT_KINDS` from `specs.ts` (CBA-104).
- **Acceptance:**
  - [x] Structure, props and text round trip for each built-in type (property test read).
  - [x] Toggle and extra props survive through carriers (test read).
  - [x] Text that looks like syntax stays text (test read).
  - [x] Nesting past the cap flattens with a warning, never an error (test read).
- **Test plan:** the blocks-markdown describes cover the syntax map, carrier round trips, hostile input, depth flattening and positions (read).
- **Sources:** the file named in the header (read).
- **Baseline:** [x] implemented as described.
- **Arabic and RTL:** Arabic content round trips as plain text including mixed direction runs (test read); the two-space nesting indent is logical structure, not visual indentation, so RTL rendering does not affect it.
