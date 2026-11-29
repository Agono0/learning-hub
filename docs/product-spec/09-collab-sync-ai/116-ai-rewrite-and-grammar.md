# 09.116 AI rewrite and grammar

Repo facts checked at commit 37105ab against COL-040, COL-047 and COL-100. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Nothing applies without the member's accept.

### COL-1190 Rewrite suggestion

- **Parent / sub-features:** parent COL-040, children COL-1190.1 to COL-1190.2
- **What it does:** The assistant offers a reworded version of selected text.
- **Rules and edge cases:**
  1. A suggestion is shown as a preview next to the original, never applied by itself.
  2. The member picks accept, reject or try again.
  3. Accept is one normal edit and merges like typing.
  4. Try again is limited to 3 times per selection (proposal).
  5. The selection is limited to 2,000 characters (proposal).
  6. A test asserts that nothing applies without accept.
- **Data:** none; the suggestion is not stored after the choice.
- **API and events:** `POST /api/ai/rewrite`.
- **UI:** a preview card.
- **Repo placement:** `packages/core/src/ai/rewrite.ts` (new)
- **Dependencies:** COL-040, COL-047
- **Acceptance:**
  - [ ] Preview only.
  - [ ] Limits hold.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No rewrite action exists; COL-047 covers edits with preview.
- **Arabic and RTL:** The preview keeps the selection language and direction.

### COL-1191 Rewrite styles

- **Parent / sub-features:** parent COL-1190, children COL-1191.1 to COL-1191.2
- **What it does:** Names the styles a member can ask for.
- **Rules and edge cases:**
  1. Styles are shorter, simpler, clearer and more formal.
  2. The style list is fixed in version one.
  3. A style never adds facts that are not in the selection.
  4. Code and math inside the selection are left as is.
  5. The language of the output equals the input language.
  6. A test asserts that code spans are untouched.
- **Data:** none.
- **API and events:** field `style` on the request.
- **UI:** a style menu.
- **Repo placement:** `packages/core/src/ai/rewrite-styles.ts` (new)
- **Dependencies:** COL-1190
- **Acceptance:**
  - [ ] Four styles.
  - [ ] Code untouched.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No styles exist.
- **Arabic and RTL:** Arabic input gets Arabic output.

### COL-1192 Grammar check suggestions

- **Parent / sub-features:** parent COL-1190, children COL-1192.1 to COL-1192.2
- **What it does:** Offers fixes for grammar and wording on request.
- **Rules and edge cases:**
  1. Check runs only when the member asks.
  2. Each fix is a small edit with a short reason.
  3. At most 50 fixes per run (proposal).
  4. Fixes are accepted one by one or all.
  5. Accept all is one undo step.
  6. A test asserts the one undo step.
- **Data:** none.
- **API and events:** `POST /api/ai/grammar`.
- **UI:** a fix list.
- **Repo placement:** `packages/core/src/ai/grammar.ts` (new)
- **Dependencies:** COL-1190
- **Acceptance:**
  - [ ] Fixes listed.
  - [ ] One undo.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No grammar check exists; COL-1000 is local spell check.
- **Arabic and RTL:** Fixes keep logical order and diacritics.

### COL-1193 Rewrite in shared editing

- **Parent / sub-features:** parent COL-1190, children COL-1193.1 to COL-1193.2
- **What it does:** States how a suggestion meets live edits.
- **Rules and edge cases:**
  1. If another member edits the selection while the preview is open, the preview is marked stale.
  2. Accepting a stale preview asks to rebase or cancel.
  3. Rebase reruns the request once.
  4. Other members see nothing until accept.
  5. An accepted rewrite shows the member as author.
  6. A test asserts that stale previews cannot be accepted silently.
- **Data:** none.
- **API and events:** none.
- **UI:** a stale mark.
- **Repo placement:** `packages/core/src/ai/rewrite-live.ts` (new)
- **Dependencies:** COL-1190, COL-010
- **Acceptance:**
  - [ ] Stale caught.
  - [ ] Author shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No live rule exists.
- **Arabic and RTL:** None.

### COL-1194 Rewrite privacy and consent

- **Parent / sub-features:** parent COL-1190, children COL-1194.1 to COL-1194.2
- **What it does:** Limits what leaves the device.
- **Rules and edge cases:**
  1. Only the selection and 200 characters of context either side are sent (proposal).
  2. Private notes and highlights are never sent.
  3. A workspace owner can turn rewrite off.
  4. A member can turn it off for themselves.
  5. The first use shows what is sent.
  6. A test asserts that private notes are never sent.
- **Data:** setting rows; new migration, number assigned at implementation.
- **API and events:** none.
- **UI:** a first use note.
- **Repo placement:** `packages/core/src/ai/rewrite-privacy.ts` (new)
- **Dependencies:** COL-1190, COL-100
- **Acceptance:**
  - [ ] Scope limited.
  - [ ] Off works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] COL-100 states AI request contents; no rewrite scope exists.
- **Arabic and RTL:** Note text is translated.

### COL-1195 Rewrite and young mode

- **Parent / sub-features:** parent COL-1190, children COL-1195.1 to COL-1195.2
- **What it does:** Sets safeguards.
- **Rules and edge cases:**
  1. Young members get simpler and clearer styles only.
  2. Outputs pass the content safety filter in packages/core/src/online/index.ts.
  3. A blocked output is dropped with a plain note.
  4. A teacher can turn rewrite off for a class.
  5. Rewrite is off on pages marked as graded work.
  6. A test asserts that graded pages block rewrite.
- **Data:** none.
- **API and events:** error code `rewrite_blocked`.
- **UI:** a plain note.
- **Repo placement:** `packages/core/src/ai/rewrite-young.ts` (new)
- **Dependencies:** COL-1190
- **Acceptance:**
  - [ ] Filter applies.
  - [ ] Graded blocked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] filterContentSafety exists; not used here.
- **Arabic and RTL:** Filter covers Arabic.
