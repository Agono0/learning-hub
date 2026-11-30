# 09.69 Saved assistant answers in a workspace

Repo facts checked at commit 37105ab against `packages/core/src/online/index.ts` (`filterContentSafety`), COL-060 (AI output accessibility) and COL-480 to COL-485 (assistant in a deck). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A member keeps an assistant answer for the workspace. Answers come from free or local models only.

### COL-720 Saving an answer

- **Parent / sub-features:** parent COL-480, children COL-720.1 to COL-720.2
- **What it does:** A member saves one assistant answer with its question.
- **Rules and edge cases:**
  1. A saved answer holds the question, the answer text, the saver and the time.
  2. The answer is stored as text, at most 8,000 characters (proposal).
  3. The saver can add a note of at most 300 characters (proposal).
  4. A workspace holds at most 500 saved answers (proposal).
  5. Saving never shares the member's other chat.
  6. A test asserts the length caps and the single-answer scope.
- **Data:** answer rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/:id/answers`; event `answer.saved`.
- **UI:** a save action on an answer.
- **Repo placement:** `packages/core/src/ai/saved-answer.ts` (new).
- **Dependencies:** COL-480
- **Acceptance:**
  - [ ] Caps hold.
  - [ ] Only one answer is saved.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No saved answers exist.
- **Arabic and RTL:** Question and answer keep their own direction.

### COL-721 Labeling machine text

- **Parent / sub-features:** parent COL-720, children COL-721.1 to COL-721.2
- **What it does:** States that answers are marked as machine written.
- **Rules and edge cases:**
  1. Every saved answer carries a visible machine-written label.
  2. Editing the text removes the label only when the editor confirms they reviewed it.
  3. The label stays in copies and exports.
  4. The model and settings used are stored in plain words, not secrets.
  5. A member can add a source link note.
  6. A test asserts the label in export.
- **Data:** a `reviewed_by` field.
- **API and events:** none.
- **UI:** a label chip.
- **Repo placement:** `packages/core/src/ai/label.ts` (new).
- **Dependencies:** COL-720, COL-060
- **Acceptance:**
  - [ ] Label always shows.
  - [ ] Review needs confirm.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No label exists; COL-060 covers accessibility of AI output.
- **Arabic and RTL:** The label is Arabic-ready.

### COL-722 Who can read and use them

- **Parent / sub-features:** parent COL-720, children COL-722.1 to COL-722.2
- **What it does:** States visibility.
- **Rules and edge cases:**
  1. Saved answers are visible to workspace members.
  2. Editors can remove any answer; savers can remove their own.
  3. An answer made from private content shows a warning before saving.
  4. Private source text is not stored with the answer.
  5. Guests cannot see them.
  6. A test asserts the warning and no source text.
- **Data:** none.
- **API and events:** none.
- **UI:** a warning dialog.
- **Repo placement:** `packages/core/src/ai/answer-access.ts` (new).
- **Dependencies:** COL-720
- **Acceptance:**
  - [ ] Members read.
  - [ ] Private text is not stored.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No access rule exists.
- **Arabic and RTL:** The warning is Arabic-ready.

### COL-723 Using an answer on a card

- **Parent / sub-features:** parent COL-720, children COL-723.1 to COL-723.2
- **What it does:** States how an answer becomes content.
- **Rules and edge cases:**
  1. Inserting copies the text; it does not link.
  2. The inserted text keeps the machine-written label until reviewed.
  3. Insert is blocked on read-only cards.
  4. Each insert records the answer id in the card edit row (HIS-500).
  5. Safety filtering runs on insert (`filterContentSafety`).
  6. A test asserts the copy and the edit row.
- **Data:** none.
- **API and events:** none.
- **UI:** an insert action.
- **Repo placement:** `packages/core/src/ai/answer-insert.ts` (new).
- **Dependencies:** COL-720, HIS-500
- **Acceptance:**
  - [ ] Insert copies.
  - [ ] Edit row records source.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `filterContentSafety` exists in `packages/core/src/online/index.ts`; insert does not use it.
- **Arabic and RTL:** Inserted text keeps its direction.

### COL-724 Searching saved answers

- **Parent / sub-features:** parent COL-720, children COL-724.1 to COL-724.2
- **What it does:** States search over them.
- **Rules and edge cases:**
  1. Search covers questions, answers and notes.
  2. Results respect membership.
  3. Matches show a snippet of at most 120 characters (proposal).
  4. A removed answer disappears from results at once.
  5. Search is local first, then server (COL-430).
  6. A test asserts removal from results.
- **Data:** none.
- **API and events:** none.
- **UI:** an answers group in results.
- **Repo placement:** `packages/core/src/ai/answer-search.ts` (new).
- **Dependencies:** COL-720, COL-430
- **Acceptance:**
  - [ ] Fields searched.
  - [ ] Removal is immediate.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No answer search exists.
- **Arabic and RTL:** Matching ignores Arabic diacritics.

### COL-725 Cost and limits

- **Parent / sub-features:** parent COL-720, children COL-725.1 to COL-725.2
- **What it does:** States limits tied to free use.
- **Rules and edge cases:**
  1. Saving never calls a model; it stores text already shown.
  2. No paid model is needed to read answers.
  3. A member can save at most 50 answers per day (proposal).
  4. Owners can switch saving off.
  5. Turning it off keeps existing answers read-only.
  6. A test asserts that no model call happens on save.
- **Data:** none.
- **API and events:** none.
- **UI:** a switch in settings.
- **Repo placement:** `packages/core/src/ai/answer-limits.ts` (new).
- **Dependencies:** COL-720
- **Acceptance:**
  - [ ] No model call on save.
  - [ ] Switch works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No limits exist.
- **Arabic and RTL:** None.
