# 09.86 A member's request for their data in a workspace

Repo facts checked at commit 37105ab against COL-213 to COL-215 (ownership), HIS-430 to HIS-435 (account deletion) and HIS-432 (ownership of a deleted member's pages). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A member asks what the workspace holds about them. This is product behavior only; no legal claim is made here and any legal wording is `[unverified]` until reviewed by the owner of the product.

### COL-890 Asking for a copy

- **Parent / sub-features:** parent COL-213, children COL-890.1 to COL-890.2
- **What it does:** A member requests a file of their own data in one workspace.
- **Rules and edge cases:**
  1. The file covers content the member authored, their comments, their study records and their settings in that workspace.
  2. It does not cover other members' content, even when quoted in the member's comments.
  3. One open request per member and workspace.
  4. The file is prepared on the server and the member is told when it is ready.
  5. The link to the file works for 7 days and for the member only (proposal).
  6. A test asserts that other members' content is excluded.
- **Data:** request rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/:id/my-data`; event `mydata.requested`.
- **UI:** a request action in the member's profile.
- **Repo placement:** `packages/core/src/mydata/request.ts` (new).
- **Dependencies:** COL-213
- **Acceptance:**
  - [ ] Scope is own data.
  - [ ] One open request.
  - [ ] Link is member only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No member data request exists.
- **Arabic and RTL:** File names keep both scripts.

### COL-891 What owners see

- **Parent / sub-features:** parent COL-890, children COL-891.1 to COL-891.2
- **What it does:** States owner visibility.
- **Rules and edge cases:**
  1. Owners see that a request exists as a count, not who asked.
  2. Owners cannot block a request.
  3. Owners cannot read the prepared file.
  4. Owners can see the total count per month.
  5. The request is not logged as a mention.
  6. A test asserts that owners cannot read the file.
- **Data:** none.
- **API and events:** none.
- **UI:** a monthly count for owners.
- **Repo placement:** `packages/core/src/mydata/owner-view.ts` (new).
- **Dependencies:** COL-890
- **Acceptance:**
  - [ ] Counts only.
  - [ ] No owner access to file.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No owner view exists.
- **Arabic and RTL:** Numbers use Western digits.

### COL-892 Format

- **Parent / sub-features:** parent COL-890, children COL-892.1 to COL-892.2
- **What it does:** States the file format.
- **Rules and edge cases:**
  1. The file is a zip of JSON and plain text files with a readme.
  2. Comments are JSON with time and page title as text.
  3. Study records are CSV with card id and time.
  4. Attachments the member uploaded are included up to 500 MB total (proposal), otherwise listed with links.
  5. The readme states what was left out and why in plain words.
  6. A test asserts the readme exists.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/mydata/format.ts` (new).
- **Dependencies:** COL-890, COL-441
- **Acceptance:**
  - [ ] Zip with readme.
  - [ ] Size cap applies.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No data file format exists.
- **Arabic and RTL:** The readme is in the member's interface language.

### COL-893 Asking for removal

- **Parent / sub-features:** parent COL-890, children COL-893.1 to COL-893.2
- **What it does:** A member asks to leave and remove their data.
- **Rules and edge cases:**
  1. Removal follows the account deletion rules for what stays (HIS-431, HIS-432).
  2. Pages the member wrote stay with the workspace and show the name as text unless the workspace policy says anonymize.
  3. Comments follow the same rule.
  4. Private study records are deleted.
  5. The member sees a list of what stays before confirming.
  6. A test asserts that the list is shown before confirm.
- **Data:** none.
- **API and events:** none.
- **UI:** a confirm with a list.
- **Repo placement:** `packages/core/src/mydata/removal.ts` (new).
- **Dependencies:** COL-890, HIS-431, HIS-432
- **Acceptance:**
  - [ ] List before confirm.
  - [ ] Private data deleted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Deletion rules are in HIS-430 to HIS-435; the member-facing list is not.
- **Arabic and RTL:** The list is Arabic-ready.

### COL-894 Workspace policy on names

- **Parent / sub-features:** parent COL-890, children COL-894.1 to COL-894.2
- **What it does:** States the anonymize setting.
- **Rules and edge cases:**
  1. Owners choose keep name or anonymize when a member leaves, default keep name.
  2. The choice applies to future leavers; it does not rewrite past ones.
  3. Anonymize replaces the name with a neutral label in content and history.
  4. The choice is recorded (HIS-220).
  5. Members are told the policy when they join (COL-880).
  6. A test asserts that past leavers are unchanged.
- **Data:** a workspace setting.
- **API and events:** none.
- **UI:** a setting.
- **Repo placement:** `packages/core/src/mydata/name-policy.ts` (new).
- **Dependencies:** COL-890, HIS-220
- **Acceptance:**
  - [ ] Default keeps names.
  - [ ] Future only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No name policy exists.
- **Arabic and RTL:** The neutral label is Arabic-ready.

### COL-895 Limits and abuse

- **Parent / sub-features:** parent COL-890, children COL-895.1 to COL-895.2
- **What it does:** States rate limits.
- **Rules and edge cases:**
  1. A member can request at most 1 file per 24 hours per workspace (proposal).
  2. The prepared file is deleted after 7 days.
  3. A request from a member who is no longer in the workspace is refused with a pointer to the account level request.
  4. Large requests may take up to 24 hours (proposal) and show a progress state.
  5. No request ever blocks other features.
  6. A test asserts the 24-hour limit.
- **Data:** none.
- **API and events:** none.
- **UI:** a progress state.
- **Repo placement:** `packages/core/src/mydata/limits.ts` (new).
- **Dependencies:** COL-890
- **Acceptance:**
  - [ ] 24 hour limit.
  - [ ] File expires.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No limits exist.
- **Arabic and RTL:** Times use Western digits.
