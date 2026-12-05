# 09.97 Spell check in shared pages

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Checking is local and never changes the shared page.

### COL-1000 Spell check in a shared page

- **Parent / sub-features:** parent COL-010, children COL-1000.1 to COL-1000.2
- **What it does:** Marks misspelled words in the editor for the person typing.
- **Rules and edge cases:**
  1. Check runs locally in the browser; no text leaves the device.
  2. Marks are shown only to the typer, never stored in the page.
  3. The language is taken from the block language, then the page, then the app.
  4. Words in code blocks and links are skipped.
  5. The check can be turned off per member.
  6. A test asserts that code blocks are skipped.
- **Data:** none.
- **API and events:** none.
- **UI:** wavy underline and a context menu.
- **Repo placement:** `packages/core/src/spell/check.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Local only.
  - [ ] Code skipped.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No spell check layer exists.
- **Arabic and RTL:** Arabic words are checked with an Arabic word list when one is installed.

### COL-1001 Personal dictionary

- **Parent / sub-features:** parent COL-1000, children COL-1001.1 to COL-1001.2
- **What it does:** A member adds words to ignore.
- **Rules and edge cases:**
  1. Add to dictionary stores the word lowercased with its language.
  2. At most 5,000 words per member (proposal).
  3. The dictionary syncs across the member's devices.
  4. It never syncs to other members.
  5. A member can remove words in a list.
  6. A test asserts that words are not shared.
- **Data:** dictionary rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/me/dictionary`.
- **UI:** an add action and a list.
- **Repo placement:** `packages/core/src/spell/dictionary.ts` (new)
- **Dependencies:** COL-1000
- **Acceptance:**
  - [ ] Add and remove work.
  - [ ] Not visible to others.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No dictionary exists.
- **Arabic and RTL:** Arabic words ignore diacritics when matching.

### COL-1002 Workspace shared dictionary

- **Parent / sub-features:** parent COL-1000, children COL-1002.1 to COL-1002.2
- **What it does:** An owner adds terms the whole workspace should accept.
- **Rules and edge cases:**
  1. Only owners and editors with the manage role can add terms.
  2. At most 2,000 terms per workspace (proposal).
  3. Terms apply to every member's check.
  4. Removing a term takes effect on next load.
  5. Each add and remove is logged in history.
  6. A test asserts that viewers cannot add terms.
- **Data:** term rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/:id/terms`.
- **UI:** a terms settings page.
- **Repo placement:** `packages/core/src/spell/terms.ts` (new)
- **Dependencies:** COL-1000
- **Acceptance:**
  - [ ] Role gate holds.
  - [ ] Log entry written.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No shared terms exist.
- **Arabic and RTL:** Terms keep their stored form.

### COL-1003 Suggestions and replace

- **Parent / sub-features:** parent COL-1000, children COL-1003.1 to COL-1003.2
- **What it does:** Offers replacements for a mark.
- **Rules and edge cases:**
  1. Up to 5 suggestions are shown.
  2. Choosing one replaces the word as one normal edit.
  3. The edit merges like any other typed text.
  4. Undo restores the original word in one step.
  5. Replace all is offered only inside the current block.
  6. A test asserts the one step undo.
- **Data:** none.
- **API and events:** none.
- **UI:** a suggestions menu.
- **Repo placement:** `packages/core/src/spell/suggest.ts` (new)
- **Dependencies:** COL-1000, COL-010
- **Acceptance:**
  - [ ] One step undo.
  - [ ] Edit merges.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No suggestion layer exists.
- **Arabic and RTL:** Suggestions keep the word direction.

### COL-1004 Spell check performance

- **Parent / sub-features:** parent COL-1000, children COL-1004.1 to COL-1004.2
- **What it does:** Keeps checking cheap on large pages.
- **Rules and edge cases:**
  1. Only blocks in view plus 5 blocks either side are checked.
  2. A block is rechecked 300 ms after typing stops (proposal).
  3. Pages over 50,000 words check the cursor block only.
  4. Check work runs in a worker, never the main thread.
  5. A check stops when the block leaves view.
  6. A test asserts the cursor-only mode.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/spell/schedule.ts` (new)
- **Dependencies:** COL-1000
- **Acceptance:**
  - [ ] Window rule holds.
  - [ ] Large page mode works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No scheduler exists.
- **Arabic and RTL:** None.

### COL-1005 Spell check and young mode

- **Parent / sub-features:** parent COL-1000, children COL-1005.1 to COL-1005.2
- **What it does:** States how checking helps young writers.
- **Rules and edge cases:**
  1. Young mode shows marks but hides the suggestion list unless a teacher enables it.
  2. A teacher can enable suggestions per page.
  3. Personal dictionary stays available.
  4. The shared dictionary is read only for young members.
  5. No words are sent anywhere for checking.
  6. A test asserts that the list is hidden by default.
- **Data:** page setting flag; new migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/:id` field `spell_suggestions`.
- **UI:** a teacher toggle.
- **Repo placement:** `packages/core/src/spell/young.ts` (new)
- **Dependencies:** COL-1000
- **Acceptance:**
  - [ ] Default hidden.
  - [ ] Toggle works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No young spell rule exists.
- **Arabic and RTL:** Toggle label is translated.
