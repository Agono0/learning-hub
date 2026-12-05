# 09.95 Personal highlights in shared pages

Repo facts checked at commit 37105ab against COL-460 (annotations on a shared attachment) and COL-010 (real-time co-editing). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A member marks text in a shared page for themselves. Marks follow the text even when others edit around it.

### COL-980 A highlight

- **Parent / sub-features:** parent COL-010, children COL-980.1 to COL-980.2
- **What it does:** A colored mark on a range of text, visible only to its author.
- **Rules and edge cases:**
  1. A highlight stores the block id, a start and end offset and a color index.
  2. The palette is 6 colors that keep contrast in light and dark themes.
  3. A member has at most 2,000 highlights per workspace (proposal).
  4. A highlight never changes the page for others.
  5. Highlights work on read-only pages.
  6. A test asserts that read-only pages accept highlights.
- **Data:** highlight rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/blocks/:id/highlights`.
- **UI:** a highlight toolbar.
- **Repo placement:** `packages/core/src/highlights/model.ts` (new).
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Local to author.
  - [ ] Works read-only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No highlight exists; COL-460 covers attachments.
- **Arabic and RTL:** Offsets are in logical order, so marks work in mixed direction text.

### COL-981 Highlights when text changes

- **Parent / sub-features:** parent COL-980, children COL-981.1 to COL-981.2
- **What it does:** States how ranges move.
- **Rules and edge cases:**
  1. Offsets are adjusted by the same operations that shift the text.
  2. A highlight whose text is fully deleted is removed and counted for the author.
  3. Edits inside a highlight extend it.
  4. Edits at its edges do not extend it.
  5. A block split puts the highlight on the part with the larger overlap.
  6. A test asserts the edge rule.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/highlights/rebase.ts` (new).
- **Dependencies:** COL-980, COL-010
- **Acceptance:**
  - [ ] Offsets shift.
  - [ ] Edge edits do not extend.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No highlight rebase rule exists.
- **Arabic and RTL:** None.

### COL-982 Highlights and notes

- **Parent / sub-features:** parent COL-980, children COL-982.1 to COL-982.2
- **What it does:** States the link to private notes.
- **Rules and edge cases:**
  1. A highlight can carry a private note (COL-970).
  2. Deleting the highlight asks whether to keep the note on the block.
  3. Highlights can be listed with their notes in one view.
  4. The list is searchable by the author.
  5. The list never shows others' highlights.
  6. A test asserts that other members' highlights are not listed.
- **Data:** none.
- **API and events:** none.
- **UI:** a highlights list.
- **Repo placement:** `packages/core/src/highlights/list.ts` (new).
- **Dependencies:** COL-980, COL-970
- **Acceptance:**
  - [ ] Own list only.
  - [ ] Note link works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No highlight list exists.
- **Arabic and RTL:** The list keeps text direction.

### COL-983 Highlights across devices

- **Parent / sub-features:** parent COL-980, children COL-983.1 to COL-983.2
- **What it does:** States sync and offline.
- **Rules and edge cases:**
  1. Highlights sync to all of the member's devices.
  2. Offline highlights merge by id on sync.
  3. A highlight on a page deleted meanwhile is kept for 30 days in trash with the page.
  4. A conflict never arises between members because highlights are personal.
  5. Two devices of one member highlighting the same range keep both until the member merges.
  6. A test asserts that two devices keep both.
- **Data:** none.
- **API and events:** sync path.
- **UI:** a merge action.
- **Repo placement:** `packages/core/src/highlights/sync.ts` (new).
- **Dependencies:** COL-980, HIS-034
- **Acceptance:**
  - [ ] Per member sync.
  - [ ] Both kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No highlight sync exists.
- **Arabic and RTL:** None.

### COL-984 Sharing a highlight

- **Parent / sub-features:** parent COL-980, children COL-984.1 to COL-984.2
- **What it does:** States an explicit share action.
- **Rules and edge cases:**
  1. A member can share one highlight as a comment (COL-020 style), which creates a normal comment with the quoted text.
  2. Sharing does not remove the personal highlight.
  3. The comment follows the comment rules, not the highlight rules.
  4. Sharing needs a tap and shows a preview.
  5. Nothing is shared automatically.
  6. A test asserts that sharing needs an explicit action.
- **Data:** none.
- **API and events:** none.
- **UI:** a share as comment action.
- **Repo placement:** `packages/core/src/highlights/share.ts` (new).
- **Dependencies:** COL-980, COL-025
- **Acceptance:**
  - [ ] Explicit only.
  - [ ] Preview shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No share rule exists.
- **Arabic and RTL:** The quoted text keeps its direction.

### COL-985 Accessibility and limits

- **Parent / sub-features:** parent COL-980, children COL-985.1 to COL-985.2
- **What it does:** States reader support and caps.
- **Rules and edge cases:**
  1. Highlights are announced as marked text with the color name.
  2. Color is never the only signal; a pattern or label is available.
  3. High contrast mode keeps highlights visible.
  4. Print can include or exclude highlights; default excludes.
  5. Caps appear in the declared limits (COL-240).
  6. A test asserts that color has a non-color signal.
- **Data:** none.
- **API and events:** none.
- **UI:** a pattern option.
- **Repo placement:** `packages/core/src/highlights/a11y.ts` (new).
- **Dependencies:** COL-980, COL-240
- **Acceptance:**
  - [ ] Non-color signal.
  - [ ] Print default excludes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No highlight accessibility exists.
- **Arabic and RTL:** Color names are Arabic-ready.
