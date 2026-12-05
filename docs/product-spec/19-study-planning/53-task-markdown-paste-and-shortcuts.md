# 19.53 Task markdown paste and shortcuts

**Status:** reachable - `packages/core/src/tasks/markdown.ts` exists and the import graph reaches it; `packages/core/tests/markdown-paste.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/tasks/markdown.ts` (170 lines, fully read) and `packages/core/src/tasks/shortcuts.ts` (149 lines, fully read). Tests were not run. The paste UI wiring (S3-87) and the settings persistence were not read. Findings: a bare `- [x]` line with no text is dropped; the paste cap breaks the loop rather than reporting truncation; the flatten branch can promote a line to a top-level draft when the subtask cap is hit; `comboFromEvent` has a redundant ternary; `detectConflicts` lists each conflicting id once per combo.

### PLN-494 Markdown paste contract

- **Parent / sub-features:** PLN-463
- **What it does:** Pasted markdown becomes task drafts with a fixed, boring contract.
- **Rules and edge cases:**
  - 1. Every non-empty, non-heading line becomes a draft, checkbox or bare.
  - 2. Bullet markers `-`, `*`, `+` and ordered `1.` or `1)` are all accepted.
  - 3. Headings of level 1 to 6 are skipped as structure.
  - 4. Fenced blocks opened by three backticks or three tildes are skipped whole.
  - 5. A closing fence must match the opening marker, so a tilde line inside a backtick block stays content.
  - 6. Only a checked box (`[x]` or `[X]`) sets done; a bare line is open work.
  - 7. Tabs count as two spaces and CRLF is normalized.
  - 8. A test asserts a mixed paste gives the expected drafts and that junk input gives an empty list and never throws.
- **Data:** none.
- **API and events:** none, the parser is pure.
- **UI:** A paste box that previews the drafts.
- **Repo placement:** `packages/core/src/tasks/markdown.ts`:`:1` to `:57`
- **Dependencies:** PLN-463
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/markdown.ts`:`:1` to `:57`
- **Baseline:** `[x]` exists. An unclosed fence skips the rest of the paste, a finding to test.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-495 Markdown paste nesting and flattening

- **Parent / sub-features:** PLN-463
- **What it does:** Indentation nests a line under the nearest shallower task, with one level only.
- **Rules and edge cases:**
  - 1. Nesting uses a stack of frames keyed by indent width.
  - 2. A line at the same or lower indent pops frames until a shallower parent is found.
  - 3. A line under a top-level draft becomes its subtask.
  - 4. A line deeper than a subtask becomes a sibling subtask, flattened to level 2 and keeping its own done state.
  - 5. A subtask list is capped at 200 items.
  - 6. When the cap is hit the line attaches to the nearest level-1 draft, and if that is full it becomes a new top-level draft, a finding because order meaning shifts.
  - 7. A line that starts with less indent than the first draft becomes a new top-level draft.
  - 8. A test asserts three indent levels give one draft with two flattened subtasks.
- **Data:** none.
- **API and events:** none.
- **UI:** A preview that shows the flattened tree.
- **Repo placement:** `packages/core/src/tasks/markdown.ts`:`:63` to `:127`
- **Dependencies:** PLN-463
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/markdown.ts`:`:63` to `:127`
- **Baseline:** `[x]` exists, the overflow promotion `[~]` as a finding.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-496 Markdown paste caps

- **Parent / sub-features:** PLN-463
- **What it does:** Caps keep a hostile paste bounded.
- **Rules and edge cases:**
  - 1. At most 200 drafts come from one paste.
  - 2. Titles are trimmed and cut to 500 characters, the same cap as task creation.
  - 3. A line whose title is empty after trimming is skipped.
  - 4. Reaching 200 drafts stops the loop and the rest is dropped without a message, a finding.
  - 5. The subtask cap of 200 is a literal in the loop and the schema, so the two must change together.
  - 6. The schema `markdownTaskDraftSchema` allows 1 to 500 characters per title.
  - 7. The UI shows how many lines were dropped, a proposal.
  - 8. A test asserts 250 lines give 200 drafts and a 600 character line is cut to 500.
- **Data:** none.
- **API and events:** none.
- **UI:** A notice that lines were dropped, a proposal.
- **Repo placement:** `packages/core/src/tasks/markdown.ts`:`:25` to `:45`
- **Dependencies:** PLN-463
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/markdown.ts`:`:25` to `:45`
- **Baseline:** `[x]` caps exist, the dropped count notice `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-497 Tasks to markdown render and round trip

- **Parent / sub-features:** PLN-463
- **What it does:** A task list renders back to a checklist that parses to the same tasks.
- **Rules and edge cases:**
  - 1. A task renders as `- [ ] title` or `- [x] title`.
  - 2. Subtasks render with two spaces of indent and the same box form.
  - 3. A task or subtask with an empty title after trimming is skipped.
  - 4. Titles are trimmed and cut to 500 characters.
  - 5. Rendering reads only title, done state and subtasks.
  - 6. Parsing the rendered text keeps titles, done state and the one level of nesting.
  - 7. A task title that starts with a marker or `#` can change shape on the round trip, a finding to test.
  - 8. A test asserts the round trip on a mixed list and on a title that begins with a hash.
- **Data:** none.
- **API and events:** none.
- **UI:** A copy as markdown action.
- **Repo placement:** `packages/core/src/tasks/markdown.ts`:`:129` to `:158`
- **Dependencies:** PLN-463
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/markdown.ts`:`:129` to `:158`
- **Baseline:** `[x]` exists, hash titles `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-498 Paste gate for the task input

- **Parent / sub-features:** PLN-463
- **What it does:** A gate decides whether pasted text becomes many tasks or stays in the short input.
- **Rules and edge cases:**
  - 1. Text with a newline is a markdown paste.
  - 2. A single line that starts with a bullet or an ordered marker and a space is a markdown paste.
  - 3. A one line plain sentence stays in the normal short syntax input.
  - 4. A null or missing value counts as empty text and is not a paste.
  - 5. A single line `-x` without a space is not a paste.
  - 6. The gate is a pure function with no clock.
  - 7. The UI wires the gate to the paste event, which was not read here.
  - 8. A test asserts the five shapes.
- **Data:** none.
- **API and events:** none.
- **UI:** The paste handler on the task input.
- **Repo placement:** `packages/core/src/tasks/markdown.ts`:`:160` to `:170`
- **Dependencies:** PLN-463
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/markdown.ts`:`:160` to `:170`
- **Baseline:** `[x]` gate exists, UI wiring unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-499 Default shortcut map

- **Parent / sub-features:** PLN-463
- **What it does:** The task page ships seven default bindings.
- **Rules and edge cases:**
  - 1. The defaults are j and k for the cursor, x to select, enter to open, shift+enter to complete, question mark for the cheat sheet and escape to cancel.
  - 2. Each binding has a stable id, a default combo, a label and a surface of task list or global.
  - 3. Five bindings are on the task list and two are global.
  - 4. Ids are stable and used as override keys.
  - 5. Labels are the English text for the cheat sheet, and translation is a proposal.
  - 6. The map is a readonly list.
  - 7. The page gates a binding on its surface.
  - 8. A test asserts the seven ids and combos.
- **Data:** none.
- **API and events:** none.
- **UI:** A cheat sheet that lists the bindings.
- **Repo placement:** `packages/core/src/tasks/shortcuts.ts`:`:17` to `:57`
- **Dependencies:** PLN-463
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/shortcuts.ts`:`:17` to `:57`
- **Baseline:** `[x]` exists, labels in Arabic `[ ]`.
- **Arabic and RTL:** Labels need Arabic text; key names stay in Latin script.

### PLN-500 Combo grammar and overrides

- **Parent / sub-features:** PLN-463
- **What it does:** A combo is lowercase with ordered modifiers and one final key.
- **Rules and edge cases:**
  - 1. Modifiers are ctrl, alt and shift, always written in that order.
  - 2. A combo is split on plus, trimmed, lowercased, with empty parts dropped.
  - 3. An unknown modifier makes the combo unparseable and the result is null.
  - 4. A multi part combo needs a final key from letters, digits and listed symbols.
  - 5. A single part combo such as `enter` or `escape` is accepted without the final key check.
  - 6. Overrides are a map of id to combo, with id up to 80 and combo up to 40 characters.
  - 7. An invalid override keeps the default.
  - 8. A test asserts `shift+ctrl+j` normalizes to `ctrl+shift+j` and `foo+j` gives null.
- **Data:** none.
- **API and events:** none.
- **UI:** A settings row to rebind each id.
- **Repo placement:** `packages/core/src/tasks/shortcuts.ts`:`:59` to `:103`
- **Dependencies:** PLN-463
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/shortcuts.ts`:`:59` to `:103`
- **Baseline:** `[x]` exists. A single part combo is not checked against the key set, a finding.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-501 Shortcut conflicts and event resolution

- **Parent / sub-features:** PLN-463
- **What it does:** The resolver maps a key event to a binding and flags two bindings sharing a combo.
- **Rules and edge cases:**
  - 1. The combo from an event is the lowercase key with the modifiers that are held.
  - 2. A single character key outside the allowed set gives null.
  - 3. Resolution looks up the effective map and returns the first binding with that combo.
  - 4. Question mark also matches shift+slash and shift+question mark for the cheat sheet only.
  - 5. A conflict lists every id that shares a combo with another.
  - 6. Conflicts ignore the surface, so a global and a task list binding on one combo is flagged, a finding on strictness.
  - 7. Bindings that conflict are not blocked from saving here, which the settings section was not read to confirm.
  - 8. A test asserts a conflict list for two bindings on `j`.
- **Data:** none.
- **API and events:** none.
- **UI:** A conflict warning on the settings row.
- **Repo placement:** `packages/core/src/tasks/shortcuts.ts`:`:105` to `:149`
- **Dependencies:** PLN-463
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/shortcuts.ts`:`:105` to `:149`
- **Baseline:** `[x]` exists, conflict blocking unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
