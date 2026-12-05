# 09.90 Math in shared content

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing) and COL-051 (export formats). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Members write formulas inside cards and pages. A formula is one unit for merging and one unit for reading.

### COL-930 A formula block

- **Parent / sub-features:** parent COL-010, children COL-930.1 to COL-930.2
- **What it does:** A formula is stored as source text with a rendered view.
- **Rules and edge cases:**
  1. The source is at most 2,000 characters (proposal).
  2. The source is stored as text, the render is derived and never stored.
  3. A formula can be inline or on its own line.
  4. A source that does not render shows the source with an error mark, never a blank.
  5. Rendering uses a free open source library, with the license recorded.
  6. A test asserts that bad source shows the source.
- **Data:** a formula node type in content; new migration, number assigned at implementation if a table is used.
- **API and events:** none.
- **UI:** an inline editor with preview.
- **Repo placement:** `packages/core/src/math/node.ts` (new).
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Source stored.
  - [ ] Errors show source.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No formula node exists.
- **Arabic and RTL:** Formulas always render left to right inside right to left text.

### COL-931 Editing a formula together

- **Parent / sub-features:** parent COL-930, children COL-931.1 to COL-931.2
- **What it does:** States concurrent edits.
- **Rules and edge cases:**
  1. A formula is edited as a whole by one member at a time, as with a card (COL-321).
  2. Others see a lock mark and the render only.
  3. The lock ends after 30 seconds of no typing (proposal).
  4. If two members commit different sources at once, the later server time wins and the earlier source is kept in history.
  5. The member who lost is told once with a restore action.
  6. A test asserts that the earlier source is kept.
- **Data:** none.
- **API and events:** none.
- **UI:** a lock mark.
- **Repo placement:** `packages/core/src/math/concurrent.ts` (new).
- **Dependencies:** COL-930, COL-321
- **Acceptance:**
  - [ ] One editor.
  - [ ] Loser can restore.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No formula merge rule exists.
- **Arabic and RTL:** The mark is direction neutral.

### COL-932 Reading a formula

- **Parent / sub-features:** parent COL-930, children COL-932.1 to COL-932.2
- **What it does:** States accessibility.
- **Rules and edge cases:**
  1. Every formula has a text description for screen readers, generated from the source or written by the author.
  2. The author can override the description.
  3. A formula never relies on color alone.
  4. Zoom up to 400 percent keeps the formula readable without horizontal scroll for the page (proposal).
  5. Copying a formula copies its source.
  6. A test asserts that the description exists.
- **Data:** a description field.
- **API and events:** none.
- **UI:** a description field.
- **Repo placement:** `packages/core/src/math/a11y.ts` (new).
- **Dependencies:** COL-930, COL-060
- **Acceptance:**
  - [ ] Description exists.
  - [ ] Copy gives source.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No formula accessibility rule exists.
- **Arabic and RTL:** Descriptions keep their language.

### COL-933 Formulas in cards and study

- **Parent / sub-features:** parent COL-930, children COL-933.1 to COL-933.2
- **What it does:** States use in cards.
- **Rules and edge cases:**
  1. A card with a formula can be reviewed offline when the renderer is cached.
  2. If the renderer is missing, the source is shown with an offline note.
  3. Cloze deletion inside a formula is not supported in this version.
  4. A formula inside a hidden answer stays hidden until shown.
  5. Card search covers formula source text.
  6. A test asserts that cloze in formula is refused with a message.
- **Data:** none.
- **API and events:** none.
- **UI:** an offline note.
- **Repo placement:** `packages/core/src/math/cards.ts` (new).
- **Dependencies:** COL-930, COL-430
- **Acceptance:**
  - [ ] Offline fallback.
  - [ ] Search covers source.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No formula card rule exists.
- **Arabic and RTL:** The note is Arabic-ready.

### COL-934 Export of formulas

- **Parent / sub-features:** parent COL-930, children COL-934.1 to COL-934.2
- **What it does:** States what exports carry.
- **Rules and edge cases:**
  1. Markdown export writes the source between math markers.
  2. HTML export includes rendered markup and the source as an attribute.
  3. PDF export renders the formula as vector.
  4. JSON export carries the source.
  5. Plain text export carries the source in brackets.
  6. A test asserts that the source is in every format.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/math/export.ts` (new).
- **Dependencies:** COL-930, COL-051
- **Acceptance:**
  - [ ] Source in every format.
  - [ ] PDF vector.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Export formats exist (COL-051); formulas are not covered.
- **Arabic and RTL:** Formulas keep left to right in all formats.

### COL-935 Limits

- **Parent / sub-features:** parent COL-930, children COL-935.1 to COL-935.2
- **What it does:** States caps.
- **Rules and edge cases:**
  1. A page holds at most 500 formulas (proposal).
  2. A card holds at most 20.
  3. Rendering a formula takes at most 200 ms on the reference device or it falls back to source (proposal).
  4. Fallback shows once per formula, not per scroll.
  5. Limits appear in the declared limits list (COL-240).
  6. A test asserts the caps.
- **Data:** none.
- **API and events:** none.
- **UI:** a limit message.
- **Repo placement:** `packages/core/src/math/limits.ts` (new).
- **Dependencies:** COL-930, COL-240
- **Acceptance:**
  - [ ] Caps hold.
  - [ ] Timeout falls back.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No formula limits exist.
- **Arabic and RTL:** Numbers use Western digits.
