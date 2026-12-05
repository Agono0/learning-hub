# 09.93 Code in shared cards and pages

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing) and COL-051 (export formats). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Members share short code. The app never runs it.

### COL-960 A code block

- **Parent / sub-features:** parent COL-010, children COL-960.1 to COL-960.2
- **What it does:** A block of monospaced text with an optional language label.
- **Rules and edge cases:**
  1. A block holds plain text up to 20,000 characters (proposal).
  2. The language label is free text from a short list, used only for highlighting.
  3. Highlighting runs on the device with a free open source library with the license recorded.
  4. Code is never executed by the app.
  5. Tabs and spaces are kept exactly.
  6. A test asserts that no execution path exists.
- **Data:** a code node type.
- **API and events:** none.
- **UI:** a code block editor.
- **Repo placement:** `packages/core/src/code/block.ts` (new).
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Plain text stored.
  - [ ] Never run.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No code block exists.
- **Arabic and RTL:** Code always reads left to right inside right to left text.

### COL-961 Editing code together

- **Parent / sub-features:** parent COL-960, children COL-961.1 to COL-961.2
- **What it does:** States merge inside a block.
- **Rules and edge cases:**
  1. Code edits merge at character level like page text.
  2. Two members editing one line both keep their edits in order of server time.
  3. Indentation changes by one member apply to the line, not a selection of another member.
  4. A paste is one edit.
  5. Cursors show per member inside the block (COL-003).
  6. A test asserts that pastes are one edit.
- **Data:** none.
- **API and events:** none.
- **UI:** cursors.
- **Repo placement:** `packages/core/src/code/merge.ts` (new).
- **Dependencies:** COL-960, COL-003
- **Acceptance:**
  - [ ] Character merge.
  - [ ] Cursors shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No code merge exists.
- **Arabic and RTL:** None.

### COL-962 Reading code

- **Parent / sub-features:** parent COL-960, children COL-962.1 to COL-962.2
- **What it does:** States display and a11y.
- **Rules and edge cases:**
  1. Lines can wrap or scroll, by member choice.
  2. Line numbers are optional and not copied.
  3. Screen readers read code as text with the language label.
  4. Contrast meets the same level as body text.
  5. Font size follows the member's text size.
  6. A test asserts that line numbers are not copied.
- **Data:** device preference.
- **API and events:** none.
- **UI:** wrap and number toggles.
- **Repo placement:** `packages/core/src/code/display.ts` (new).
- **Dependencies:** COL-960
- **Acceptance:**
  - [ ] Numbers not copied.
  - [ ] Contrast holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No code display rule exists.
- **Arabic and RTL:** The block stays left to right, aligned to the start side.

### COL-963 Code in cards and study

- **Parent / sub-features:** parent COL-960, children COL-963.1 to COL-963.2
- **What it does:** States use in cards.
- **Rules and edge cases:**
  1. A card can hide a line or token as a cloze part (COL-950).
  2. Whitespace inside a hidden part is kept.
  3. Answers are compared by the member's own rating, not by the app.
  4. Search covers code text.
  5. Long code in a card collapses after 30 lines with an expand control (proposal).
  6. A test asserts that whitespace is kept.
- **Data:** none.
- **API and events:** none.
- **UI:** an expand control.
- **Repo placement:** `packages/core/src/code/cards.ts` (new).
- **Dependencies:** COL-960, COL-950
- **Acceptance:**
  - [ ] Cloze on code works.
  - [ ] Search covers code.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No code card rule exists.
- **Arabic and RTL:** None.

### COL-964 Safety

- **Parent / sub-features:** parent COL-960, children COL-964.1 to COL-964.2
- **What it does:** States what code can never do.
- **Rules and edge cases:**
  1. Pasted HTML or scripts become text in a code block.
  2. Links inside code are not clickable.
  3. The block never loads remote resources.
  4. Secrets in code are the author's concern; a gentle note appears when text looks like a key (proposal).
  5. The note is local and nothing is sent.
  6. A test asserts that no remote resource is loaded.
- **Data:** none.
- **API and events:** none.
- **UI:** a note.
- **Repo placement:** `packages/core/src/code/safety.ts` (new).
- **Dependencies:** COL-960
- **Acceptance:**
  - [ ] No remote loads.
  - [ ] Local note only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No code safety rule exists.
- **Arabic and RTL:** The note is Arabic-ready.

### COL-965 Export and limits

- **Parent / sub-features:** parent COL-960, children COL-965.1 to COL-965.2
- **What it does:** States portability and caps.
- **Rules and edge cases:**
  1. Markdown export writes fenced blocks with the label.
  2. HTML export escapes the text.
  3. PDF export keeps monospace and wraps lines.
  4. A page holds at most 200 code blocks (proposal).
  5. Blocks over the character cap are refused at write.
  6. A test asserts that HTML export escapes.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/code/export.ts` (new).
- **Dependencies:** COL-960, COL-051
- **Acceptance:**
  - [ ] Escaped in HTML.
  - [ ] Caps hold.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Export formats exist (COL-051); code is not covered.
- **Arabic and RTL:** Fences stay left to right.
