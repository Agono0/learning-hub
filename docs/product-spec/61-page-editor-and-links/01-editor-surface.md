# 61.1 The page editor surface (AS BUILT)

**Status:** reachable - `apps/web/src/components/pages/PageWorkspace.tsx` exists and the import graph reaches it; `packages/core/tests/live-preview.test.ts` imports it; not driven in a browser.

Header: read at `origin/main` `16a06ea13e61649d8dfd4b29c2e7480225160483`. Files: `packages/core/src/blocks/live-preview.ts` (315 lines), `apps/web/src/components/pages/editor/LivePreviewEditor.tsx` (384), `editor/SegmentView.tsx` (241), `editor/caret.ts` (61), `apps/web/src/components/pages/PageWorkspace.tsx` (810). Product target: `02-editor-blocks/17-editor-core-details.md`. Nothing was run.

### OBX-101 The editing surface: segments, the active textarea and read-only mode

- **Status:** AS BUILT.
- **Parent / sub-features:** OBX (page editor and link surfaces). Children: OBX-102, OBX-103. Siblings: OBX-104, OBX-105.
- **What it does:** The page body is edited as one Markdown string that is cut into segments. The segment holding the caret is a real textarea showing Markdown; every other segment is drawn. The page saves the whole string, exactly as before, through one button.
- **Rules and edge cases:**
  1. One document string is the source of truth. `value` is the Markdown; segments are derived on every change (`LivePreviewEditor.tsx` line 70, `splitSegments(value)` in a memo) and never stored. There is no second body, no per-block write and no client block cache.
  2. The split round trips. `joinSegments(splitSegments(md))` equals `md` for any input, because segments are joined with exactly one newline and each segment's text excludes that separator (`live-preview.ts` lines 64 to 146). A trailing newline survives as a final blank segment.
  3. Twelve segment kinds are recognised by line shape: `blank`, `heading`, `hr`, `list`, `task`, `quote`, `callout`, `code`, `mermaid`, `math`, `footnote`, `paragraph` (`live-preview.ts` lines 14 to 27, 64 to 142). A fence runs to its closing fence or to the end of the document, so an unclosed fence swallows the rest of the page as code. A run of `>` lines is one segment, and it is a callout only when the first line matches `> [!kind]`.
  4. The active segment is a native `textarea` with `rows={1}`, auto height (`el.style.height = el.scrollHeight`, line 111), `spellCheck` and the segment's own `dir` (`LivePreviewEditor.tsx` lines 314 to 340). A native field is what keeps IME, selection and RTL correct.
  5. Every other segment is a `div` with `role="button"`, `tabIndex={-1}` and an aria-label from `editor.core.block.edit`. Pressing on it prevents the default and puts the caret at the segment end (`LivePreviewEditor.tsx` lines 352 to 366).
  6. A change writes the whole document: `commitSegment` replaces `active.start` to `active.end` with the textarea value and calls `onChange` (line 174). Typing therefore produces one document edit per keystroke, not a block transaction.
  7. Read-only is a separate render: `readOnly` draws every segment through `SegmentView` inside a `role="document"` container (lines 284 to 300). Locked pages, deleted pages and imported legacy notes pass `readOnly` from `PageWorkspace.tsx` line 630, computed at line 293 of that file.
  8. The editor is wired on the page at `PageWorkspace.tsx` lines 619 to 635: `id="page-body"`, label "Markdown body", `dir="auto"`, the block renderers, the ref handlers and the menu handlers. Its `onChange` sets the Markdown state and marks the page dirty.
  9. Saving is explicit. The Save button at lines 637 to 656 is the only writer and stays disabled while the page is clean (`disabled={busy || readOnly || !dirty}`, line 640). There is no autosave in this surface; BLK-284 owns that entry.
  10. A legacy note page shows `detail.legacyContent` when `legacyNoteId` is set and is read-only (line 629).
  11. An empty page shows the translated placeholder `editor.core.placeholder` in the active textarea (line 325).
  12. The container is a labelled `role="group"` and the active textarea carries the same accessible name plus `aria-activedescendant` while a menu is open (lines 304 to 322).
- **Data:** none new. The body is still saved as the Markdown string in `PATCH /api/pages/[id]` and turned into blocks in `packages/db/src/repos/pages.ts` `updateStoredPage` (line 162).
- **API and events:** none new.
- **UI:** `/p`, page editor section. `apps/web/src/components/pages/editor/LivePreviewEditor.tsx`.
- **Repo placement:** core split and edit helpers `packages/core/src/blocks/live-preview.ts`; component `apps/web/src/components/pages/editor/LivePreviewEditor.tsx`; host `apps/web/src/components/pages/PageWorkspace.tsx`.
- **Dependencies:** OBX-102, OBX-103, OBX-104, OBX-105; BLK-278 (document model), BLK-284 (dirty tracking).
- **Acceptance:**
  - [ ] Typing in the active segment leaves the rest of the document byte-identical apart from that segment.
  - [ ] Splitting and joining a document returns the same string, including a trailing newline.
  - [ ] An unclosed fence takes the rest of the page into one code segment.
  - [ ] A locked page, a deleted page and a legacy note render read-only with no active textarea.
  - [ ] The Save button is disabled until a change is made.
- **Test plan:** `packages/core/tests/live-preview.test.ts` covers the split and join; `apps/web/tests/live-preview-view.test.ts` covers the view. Add a case for the unclosed fence and for a document that ends with two newlines.
- **Sources:** files above (read); test files (listed, not run).
- **Baseline:** [x] shipped on main at `16a06ea1`. The textarea it replaced is gone: `rg 'textarea' PageWorkspace.tsx` returns no match.
- **Arabic and RTL:** direction is computed per segment from the first strong letter (`textDirection`, `live-preview.ts` lines 164 to 176) and set as `dir` on the textarea and on each drawn block, so an Arabic block is right-aligned inside an English page. `dir="auto"` is the page's fallback. The caret mirror copies `direction` (`caret.ts` lines 5 to 33) and flips the x maths for RTL (line 57). All offsets are UTF-16 code units, the unit Arabic and emoji text need.

### OBX-102 What is drawn and what stays source

- **Status:** AS BUILT, with one gap: tables are not a segment kind.
- **Parent / sub-features:** OBX. Parent OBX-101.
- **What it does:** Says exactly what a reader sees for each segment kind when the caret is elsewhere, and what the active segment shows instead.
- **Rules and edge cases:**
  1. The caret's segment shows Markdown. Everything else is drawn (`LivePreviewEditor.tsx` line 314 picks the textarea for `s.index === activeIndex`).
  2. `blank` draws a zero-width space with `aria-hidden` so an empty line keeps its height (SegmentView lines 119 to 124).
  3. `heading` draws `role="heading"` with `aria-level` 1 to 6 taken from the `#` count, and one of six text sizes; the leading `#` and space are removed before drawing (lines 125 to 135).
  4. `list` draws the typed marker (a number keeps its number, anything else draws a bullet) and indents by half a rem per two spaces; `task` draws a checkbox whose aria-label is `editor.core.task.toggle`, disabled when read-only, and toggling rewrites only `[ ]` or `[x]` in that segment (lines 138 to 163).
  5. `quote` draws a blockquote with a logical start border; `callout` draws an uppercase title (the callout title, else the kind) over the drawn body; `footnote` draws a superscript label then the body; `math` and `code` draw as preformatted text with `dir="ltr"`; `mermaid` draws its code as preformatted text until a renderer is plugged in (lines 164 to 240).
  6. A callout or footnote segment whose parse returns null draws its raw text instead of failing (lines 172 to 188, 199 to 208).
  7. Inline marks are mapped from `markdownToRuns`: code, bold, italic, strike, underline and a link mark each become their own element, and a page ref draws its alias, else its title (PlainRuns, lines 68 to 95).
  8. Links are drawn as anchors when the host passes ref handlers: `findRefSpans` finds each span, the anchor carries `data-ref-status` of `resolved`, `ambiguous` or `unresolved`, unresolved ones use a dotted underline, and click or Enter calls the host's `open` (InlineRuns, lines 24 to 66).
  9. No HTML is rendered. Text becomes React nodes only, so `<script>`, `<iframe>` or an imported `<style>` shows as characters.
  10. Code, math and mermaid segments never open a menu: `detectTrigger` returns null inside those kinds (`live-preview.ts` lines 247 to 268).
  11. Gap: a Markdown table has no segment kind. It stays a paragraph and draws as text with its pipes, because the splitter has no table rule and the registry has no table renderer.
- **Data:** none.
- **API and events:** none.
- **UI:** `SegmentView.tsx` for every kind; `editor/renderers/` for the four pluggable kinds (OBX-104).
- **Repo placement:** `apps/web/src/components/pages/editor/SegmentView.tsx`; core parsers `packages/core/src/blocks/live-preview.ts` (`parseCallout` 187, `parseMath` 204, `parseFootnote` 211, `parseFence` 220).
- **Dependencies:** OBX-101, OBX-104; BLK-009 (inline runs).
- **Acceptance:**
  - [ ] With the caret in a paragraph, a heading above it draws without its `#` characters.
  - [ ] A task checkbox toggles `[ ]` to `[x]` in its own segment and changes nothing else.
  - [ ] A code segment draws its body without the fence lines and never opens the slash menu.
  - [ ] A `[[Page|alias]]` in a drawn segment shows the alias and opens the page on click.
  - [ ] A table draws as text with pipes (documents the gap).
- **Test plan:** `apps/web/tests/live-preview-view.test.ts` and `editor-renderers.test.ts` cover the drawn kinds; add a table case and a task toggle case.
- **Sources:** `SegmentView.tsx` (read, whole file); `live-preview.ts` parsers (read).
- **Baseline:** [x] shipped, minus tables.
- **Arabic and RTL:** each drawn block carries its own `dir`, so a right-to-left block aligns right; list indentation uses `paddingInlineStart`, the quote border uses `border-s-4`, and the outline uses `paddingInlineStart` too, so all three mirror in an RTL page. Code and math are forced `dir="ltr"` because their content is code, not prose. No direction marks are inserted, so a mixed line keeps the user's order.

### OBX-103 Caret, selection, composition, keys and undo

- **Status:** AS BUILT, with one gap: undo does not span segments.
- **Parent / sub-features:** OBX. Parent OBX-101.
- **What it does:** Holds the caret, selection, IME composition, structural keys and link menus together across a document that is partly drawn.
- **Rules and edge cases:**
  1. One caret offset in document units. Selection in the active textarea maps to `active.start + selectionStart` (syncSelection, `LivePreviewEditor.tsx` lines 270 to 276), and a reported change calls `onCaretChange` once per new offset (lines 93 to 97).
  2. After a structural change the caret is restored by `pendingCaret` in a layout effect that focuses the new textarea and sets the selection, and the textarea is resized to its content (lines 100 to 115).
  3. Composition is respected: `composing` is set on `compositionstart` and cleared on `compositionend`, and the key handler returns early while composing or when `keyCode` is 229 (line 186). Segment commits do not open a menu while composing (line 181).
  4. While a menu is open the editor forwards only ArrowUp, ArrowDown, Enter, Tab and Escape (`FORWARDED_KEYS`, line 41). A handler that consumes the key prevents the default; an Escape nobody consumes dismisses the trigger (lines 192 to 205).
  5. Ctrl or Cmd with `b` or `i` wraps or unwraps the selection with `toggleWrap` (lines 205 to 214; `live-preview.ts` lines 294 to 315). The unwrap branch also handles a selection that already contains its own markers.
  6. Enter at the end of a list or task line continues the list, numbers counting up and tasks resetting to unchecked; Enter on an empty item removes the marker (listEnter, `live-preview.ts` lines 277 to 292; editor lines 216 to 243).
  7. Backspace at the start of a segment merges it into the previous segment by deleting the separator (lines 245 to 254).
  8. ArrowUp on the first line of a segment moves the caret to the previous segment end, and ArrowDown on the last line moves it to the next segment start (lines 258 to 280).
  9. Pressing on a drawn segment moves the caret to that segment's end, which is also how a click opens a block for editing (lines 356 to 364).
  10. Gap: undo is the browser's own stack for the active textarea. When the caret moves to another segment the active textarea is a different element, so Ctrl+Z does not step back across segments, and a structural edit (a merge or a split) cannot be undone from the new segment. A document-level undo stack is not implemented.
  11. IME and caret geometry: because the field is native, composition and selection are the browser's. Menu placement uses a hidden mirror element that copies 23 text styles including `direction`, so a popup lands at the caret in an RTL line too (`caret.ts` lines 34 to 61).
- **Data:** none.
- **API and events:** none.
- **UI:** the editor surface; the popup placement is `editor/menus/EditorMenuPopup.tsx` with `placeMenu` from `packages/core/src/blocks/slash.ts` (line 383).
- **Repo placement:** `apps/web/src/components/pages/editor/LivePreviewEditor.tsx`, `editor/caret.ts`, `packages/core/src/blocks/live-preview.ts`.
- **Dependencies:** OBX-101, OBX-105; BLK-283 (IME).
- **Acceptance:**
  - [ ] Typing an Arabic word through an IME commits the whole word and no menu opens mid-composition.
  - [ ] Enter at the end of a numbered item writes the next number, and Enter on an empty item removes the marker.
  - [ ] Backspace at a block start joins it to the block above with one newline.
  - [ ] Ctrl+Z after a change in the same segment undoes it (documents the limit: it does not cross segments).
  - [ ] A popup opens at the caret in an RTL line and does not overflow the viewport.
- **Test plan:** `packages/core/tests/live-preview.test.ts` covers `listEnter` and `toggleWrap`; `apps/web/tests/live-preview-view.test.ts` covers the view. Add a composition test with simulated composition events and a test that records the caret across a segment merge.
- **Sources:** files above (read).
- **Baseline:** [x] shipped, with the undo gap stated in rule 10.
- **Arabic and RTL:** composition rule 3 exists for Arabic input. Caret offsets are logical (UTF-16 into the string), never visual x positions, and the mirror in `caret.ts` flips its x maths when the computed `direction` is `rtl`. Menu placement ends at the caret in an RTL line (`placeMenu`, `slash.ts` line 383).
