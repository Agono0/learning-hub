# 61.1 Live-preview editing surface (PLANNED, PR-A)

Header: written against `origin/main` `ada9df660bd5523b1b1ab20bf23e788acc38651b`. PR-A has no branch, no PR and no commit on main at the time of writing, so no rule below is quoted from PR-A code. Rules that come from code on main name the file and line. Every other rule is a `proposal` and must be confirmed by the implementer before it is treated as agreed.

The product target for the editor is in `02-editor-blocks` (BLK-278 to BLK-287). This file covers only the surface PR-A adds: the page body can be read as formatted content while it is being written, without a second stored format and without a second editor.

### OBX-101 The editing surface: source mode and live preview

- **Status:** PLANNED, not shipped. No branch and no PR found on 30 Nov 2026.
- **Parent / sub-features:** OBX (planned Obsidian-core surfaces). Children: OBX-102, OBX-103. Sibling: OBX-201 for link chips inside the surface.
- **What it does:** The page body area on `/p` gets two modes over the same Markdown string. Source mode is the textarea that exists today. Live preview renders each line as formatted content while the caret stays in the text. The page saves exactly as it does now, through one button and one `PATCH`.
- **Rules and edge cases:**
  1. One stored format. The body is still one Markdown string sent in `PATCH /api/pages/[id]` (`apps/web/src/components/pages/PageWorkspace.tsx` lines 491 to 506); the repo turns it into blocks in the same transaction (`packages/db/src/repos/pages.ts` lines 185 to 205). Live preview must not introduce a second stored body, a per-line record or a client-side block store.
  2. Mode is a device preference, not page data: one `localStorage` key, the same pattern as `pages-active-workspace` (`PageWorkspace.tsx` line 78). Opening another page keeps the mode (proposal).
  3. Switching mode never changes the body and never sets the dirty flag (`setDirty` at lines 473 and 487). The caret returns to the same character offset in the stored string, or to the start of that line when the offset is inside syntax that mode hides (proposal).
  4. Read-only pages stay read-only in both modes. A locked page, a deleted page or a page imported from a legacy note is read-only today (`PageWorkspace.tsx` line 192), and live preview adds no edit path around that flag (proposal).
  5. Saving stays explicit. Live preview adds no autosave; autosave and dirty tracking are BLK-284's entry. The Save button stays disabled while the page is clean (`disabled={busy || readOnly || !dirty}`, line 493).
  6. A body that fails to parse as blocks still opens. Today the detail carries `bodyError` and `legacyContent` (`apps/web/src/lib/pages-api.ts` lines 7 to 14); live preview falls back to source mode for that page and shows the stored error text (proposal).
  7. The mode control is a labelled two-option switch with `aria-pressed`, reachable by keyboard, and it is not a menu (proposal).
  8. The page never loses the browser's native text selection model. The surface is one editable element, so copy, cut, drag and spellcheck keep working (proposal; today they are the browser's own behaviour on the textarea).
- **Data:** no new column and no new table. `workspace_page_bodies.blocks` stays the stored form; the Markdown string is still the input (`packages/db/src/schema.ts` and `pages.ts` above).
- **API and events:** none new. `GET /api/pages/[id]` returns `markdown` today (`PageWorkspace.tsx` line 127); `PATCH` writes it back.
- **UI:** `/p` body area (`PageWorkspace.tsx` lines 476 to 489). New component `apps/web/src/components/pages/LivePreviewEditor.tsx` (`new`). It wraps the existing body field and does not replace the title field, the history button or the backlinks panel.
- **Repo placement:** page component `apps/web/src/components/pages/PageWorkspace.tsx`; renderer `apps/web/src/ui/Markdown.tsx` (read only, not edited by PR-A); inline tokenizer `packages/core/src/blocks/markdown-inline.ts`; block mapping `packages/core/src/blocks/markdown.ts` (`importMarkdown` line 311, `exportMarkdown` line 81).
- **Dependencies:** PR-A; BLK-278 (document model), BLK-283 (IME), BLK-284 (autosave and dirty), BLK-287 (windowing and large pages); OBX-102 and OBX-103 in this folder.
- **Acceptance:**
  - [ ] Switching mode twice returns the same Markdown string, byte for byte, and leaves the Save button disabled.
  - [ ] A page edited in live preview saves through the same `PATCH` and reappears with the same body after a reload.
  - [ ] A locked page, a deleted page and an imported legacy page open read-only in both modes.
  - [ ] The mode choice survives a reload and applies to the next page opened on that device.
  - [ ] A page whose stored body fails to parse opens in source mode with the error text shown.
- **Test plan:** unit (mode preference read and write, offset mapping on switch); component test (switch twice, compare strings, assert Save disabled); handler test reused from the existing page update suite; Playwright (edit, save, reload, compare body); visual check of both modes in light and dark.
- **Sources:** `PageWorkspace.tsx` lines 55 to 63, 127, 192, 476 to 506, 612 to 635 (read); `pages-api.ts` lines 7 to 14 (read); `packages/db/src/repos/pages.ts` lines 154 to 215 (read); `packages/core/src/blocks/markdown.ts` (read, exports only). No PR-A source exists to read.
- **Baseline:** [ ] no preview mode anywhere on main at `ada9df66`. The only editor is the textarea at lines 479 to 489. `apps/web/src/ui/Markdown.tsx` renders Markdown for studios and lessons and is not imported by the page editor.
- **Arabic and RTL:** the body field already carries `dir="auto"` (line 481) and the renderer sets `dir="auto"` per block (`AUTO_DIR_BLOCKS` in `ui/Markdown.tsx`), so an Arabic paragraph is right-aligned inside an English page. Live preview must keep that per-line direction, must not reorder a line that mixes Arabic and Latin, and must not change numerals. Proposal: each rendered line is wrapped in `dir="auto"` and gets `unicode-bidi: plaintext`.

### OBX-102 What renders and what stays source

- **Status:** PLANNED, not shipped. Rules 3 and 6 quote code on main; the rest are proposals.
- **Parent / sub-features:** OBX. Parent OBX-101.
- **What it does:** Says which part of the body shows as formatted content and which part shows as the characters the user typed, so the two modes never disagree about the same text.
- **Rules and edge cases:**
  1. The line holding the caret shows its Markdown source; every other line renders (proposal, Obsidian parity). A selection that spans several lines shows all of them as source (proposal).
  2. A fenced code block renders as code except while the caret is inside it, when its fence lines and content show as source. The fence language comes from the info string and is never executed.
  3. Inline emphasis hides its delimiters only when the pair is complete on that line. The tokenizer is deliberately strict about nesting and degrades bad nesting to literal text (`packages/core/src/blocks/markdown-inline.ts` header comment, lines 24 to 28), and the preview must show the same literal text rather than a guess.
  4. A `[[Page]]` or `[[Page|alias]]` renders as a chip only when the target resolves. Resolution is `resolvePageTarget` in `packages/core/src/pages/links.ts` lines 30 to 57, which returns `resolved`, `ambiguous` or `unresolved` and never picks an arbitrary page. An ambiguous or unresolved link shows its raw brackets plus a short state (proposal).
  5. `![[Page]]` stays literal text until OBX-202 lands, then renders as the embed card defined there. The surface must not render an embed before the index can say it is one.
  6. Raw HTML is never rendered. `ui/Markdown.tsx` uses react-markdown's default, which the file's comment states, so `<script>` or an imported `<iframe>` shows as text (read).
  7. Headings, lists, blockquotes, task items and links use the same component tree as `ui/Markdown.tsx`, so a page and its rendered form do not drift. One renderer, no second implementation (proposal).
  8. A table renders only when a header row and a delimiter row agree on column count; otherwise the block stays source (proposal).
  9. A line longer than the render budget (proposal: 2,000 characters, and any single table over 50 rows) stays source, so typing latency holds the repo's 16 ms budget (`00-README.md`, Performance budget).
- **Data:** none.
- **API and events:** none.
- **UI:** the same surface as OBX-101. No separate preview pane and no split view (proposal: a split view doubles the scroll position problem and the phone layout has one column).
- **Repo placement:** `apps/web/src/components/pages/LivePreviewEditor.tsx` (`new`); `apps/web/src/ui/Markdown.tsx` for the shared node mapping; `packages/core/src/blocks/markdown-inline.ts` for the inline runs.
- **Dependencies:** OBX-101; OBX-201 and OBX-202 for link and embed rendering; BLK-283 for composition.
- **Acceptance:**
  - [ ] With the caret on a bold line, that line shows `**` and the other lines do not.
  - [ ] An unmatched `**` shows literally on every line, including the caret line.
  - [ ] A link to an ambiguous title shows its raw brackets and a state, and never links to one of the candidates.
  - [ ] A fenced block with `<script>` in its body renders as text and executes nothing.
  - [ ] A 3,000-character line stays source in both modes.
- **Test plan:** unit on the line classifier (caret line, fence state, table agreement, length budget); component test with a fixture body that holds every case above; Playwright check that a `[[Page]]` chip navigates and an ambiguous one does not.
- **Sources:** `packages/core/src/pages/links.ts` lines 30 to 57 (read); `packages/core/src/blocks/markdown-inline.ts` lines 1 to 40 (read); `apps/web/src/ui/Markdown.tsx` (read, whole file).
- **Baseline:** [ ] nothing renders inside the editor. The whole body is one textarea (lines 479 to 489) and the only renderer is the read-only `ui/Markdown.tsx`.
- **Arabic and RTL:** a mixed Arabic and Latin line keeps logical order and renders each line with `dir="auto"` (proposal). Emphasis delimiters and link brackets are Latin punctuation inside Arabic text; the preview hides them on rendered lines and must not add direction marks around them. Arabic-Indic digits in a line are left as typed; no numeral folding in the preview.

### OBX-103 Caret, selection, composition and undo in a rendering surface

- **Status:** PLANNED, not shipped. Rule 1 quotes the composition risk stated in BLK-283; the rest are proposals.
- **Parent / sub-features:** OBX. Parent OBX-101.
- **What it does:** Keeps typing, selecting, composing and undoing correct when the text is drawn as formatted content, which is where a rendering editor usually breaks.
- **Rules and edge cases:**
  1. No re-render while a composition is active. Between `compositionstart` and `compositionend` the surface keeps the raw text and the browser's composition buffer; re-rendering mid-composition loses the buffer for Arabic and for any IME (BLK-283 owns the composition rules; this entry only states the constraint on the surface).
  2. A selection is stored as one range over the Markdown string, not as DOM ranges. Copying a selection that spans a rendered heading and a source line yields the Markdown characters of both (proposal).
  3. Arrow up and down move by visual line inside a rendered paragraph and by stored line between paragraphs (proposal). Home and End go to the visual line ends.
  4. Paste inserts plain text at the caret, as the textarea does today (`02-editor-blocks/05-editing-operations.md` states today's paste is a plain textarea insert). Rich paste and paste-as-Markdown stay out of this bundle.
  5. One undo stack over the Markdown string for the whole editing session, with the browser's own undo in source mode. Switching mode does not clear it (proposal).
  6. The editable layer exposes the Markdown text to assistive technology and the rendered layer is `aria-hidden`, so a screen reader reads one text, not two (proposal).
  7. A rendered link does not navigate on a plain click while the caret is in the body; it opens the page on Ctrl or Cmd click, or from a keyboard command, so a click does not move the user off an unsaved page. The page already asks before leaving with unsaved changes (`PageWorkspace.tsx` lines 21 to 41), and this rule avoids relying on that prompt (proposal).
  8. Every change still sets the dirty flag and nothing but the Save button writes (`setDirty(true)` at line 487, `disabled` at line 493).
- **Data:** none.
- **API and events:** none.
- **UI:** the editing surface from OBX-101.
- **Repo placement:** `apps/web/src/components/pages/LivePreviewEditor.tsx` (`new`); the page leave guard it must cooperate with is `PageWorkspace.tsx` lines 21 to 41 and 486 to 506.
- **Dependencies:** OBX-101; BLK-283; BLK-284.
- **Acceptance:**
  - [ ] Typing an Arabic word through an IME commits the whole word and never drops a character.
  - [ ] Copying across a rendered heading and a source line copies the Markdown of both.
  - [ ] Undo after switching modes still steps back through the edits made in both modes.
  - [ ] A screen reader announces the Markdown text once, not the rendered DOM as well.
  - [ ] A plain click on a rendered link does not leave the page while it is dirty.
- **Test plan:** component tests for composition (simulated `compositionstart`, input, `compositionend`), selection mapping and undo across a mode switch; Playwright with an Arabic IME path where the runner supports it, otherwise a manual script recorded in the PR; accessibility check with the keyboard only.
- **Sources:** `PageWorkspace.tsx` lines 21 to 41, 486 to 506 (read); `02-editor-blocks/17-editor-core-details.md` BLK-283 and BLK-284 (read); `02-editor-blocks/05-editing-operations.md` baseline line (read).
- **Baseline:** [ ] the textarea gets composition, selection and undo from the browser. Nothing in the repo maps a caret onto rendered text.
- **Arabic and RTL:** composition rule 1 exists because of Arabic input. Proposal: a bidi line keeps `unicode-bidi: plaintext`, and the caret position is stored as a character offset in logical order, never as a visual x position.
