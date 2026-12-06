# 27.76 Two people edit one encrypted item offline

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/sync-crypto.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

Offline edits on encrypted items meet later. These entries say how the vault decides, what a person sees, and what it refuses to merge.

### ENC-750 Each edit carries a version it was based on

- **Parent / sub-features:** children ENC-751 (conflict), ENC-754 (copies), ENC-759 (limits)
- **What it does:** Every edit records the version it started from, so the vault can tell a later edit from a divergent one.
- **Rules and edge cases:**
  - 1. The edit payload carries the item id, the base version, the new version, and the sequence number.
  - 2. A change whose base is the current version applies directly and becomes the new version.
  - 3. A change whose base is older than the current version is divergent and takes the conflict path (ENC-751).
  - 4. A test asserts that a change based on an old version is not applied directly.
  - 5. The base version is inside the signed payload, so it cannot be edited after the fact (ENC-686).
  - 6. The item keeps a chain of versions, and a divergent change points at the version it branched from.
  - 7. The limits say that a chain grows with every edit, and the vault compacts it after 90 days into a summary version.
- **Data:** the base version on each change.
- **API and events:** none.
- **UI:** The version note on a divergent item.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-640, ENC-751.
- **Acceptance:**
  - [ ] The payload carries the base version.
  - [ ] A current base applies directly.
  - [ ] An old base takes the conflict path.
  - [ ] The old base test exists.
  - [ ] The base is signed.
  - [ ] Divergence points at its branch.
  - [ ] The compaction limit is stated.
- **Test plan:** a base test, a divergence test, a chain test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/sync-crypto.ts` encrypts a whole payload, and its `v: 1` is the envelope format version (`EncryptedSyncEnvelope` at `:22`), not an item version. There is no version chain and no based-on field.
- **Arabic and RTL:** The version note is Arabic.

### ENC-751 A divergent edit is not merged automatically

- **Parent / sub-features:** parent ENC-750
- **What it does:** Two divergent edits keep both versions and the person chooses, since the vault cannot read the content to merge it.
- **Rules and edge cases:**
  - 1. The item shows both versions with their authors and times, and the item is marked as needing a choice.
  - 2. The vault does not attempt a text merge, since merging needs the plaintext and the vault does not decrypt to merge.
  - 3. The person picks one version, and the other stays in the history as a branch.
  - 4. A test asserts that two divergent edits produce two versions and no merged one.
  - 5. Picking a version is recorded with the actor and the time.
  - 6. A branch stays readable after the pick, so nothing is lost by choosing.
  - 7. The limits say that a person who picks quickly may lose work, and the product keeps the branch rather than trusting the pick.
- **Data:** the branch rows.
- **API and events:** the conflict resolved event.
- **UI:** The two version view with the pick action.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-750, ENC-640, ENC-520.
- **Acceptance:**
  - [ ] Both versions are shown with authors and times.
  - [ ] No text merge is attempted.
  - [ ] A pick keeps the other as a branch.
  - [ ] The two versions test exists.
  - [ ] The pick is recorded.
  - [ ] Branches stay readable.
  - [ ] The quick pick limit is stated.
- **Test plan:** a divergence test, a pick test, a branch test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-conflict.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: there is no conflict module: a grep of `packages/core/src/vault` and `packages/core/src/private-vault` for `conflict` returns nothing.
- **Arabic and RTL:** The version view is Arabic and names keep their direction.

### ENC-752 A conflict on a file rather than a note

- **Parent / sub-features:** parent ENC-750
- **What it does:** A file that was replaced twice offline keeps both files, and the person chooses one to be current.
- **Rules and edge cases:**
  - 1. Each replacement is a whole file, so a merge is not possible and the vault does not try.
  - 2. Both files are downloadable while the conflict stands, and the item shows both sizes and times.
  - 3. Choosing one makes it current and the other stays as a branch with its own name suffix in the download.
  - 4. A test asserts that both files can be downloaded before a choice.
  - 5. The chunk manifests of both files are kept, so neither is re-encrypted for the choice.
  - 6. A file conflict does not block reading the older version, since both are readable.
  - 7. The limits say that a person may upload the same file twice by mistake and the vault cannot tell that from a real conflict.
- **Data:** the two manifests.
- **API and events:** none.
- **UI:** The two file view.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-750, ENC-690, ENC-751.
- **Acceptance:**
  - [ ] No merge is attempted.
  - [ ] Both files are downloadable.
  - [ ] Choosing keeps the other as a branch.
  - [ ] The download test exists.
  - [ ] Manifests are kept.
  - [ ] The older version stays readable.
  - [ ] The mistake limit is stated.
- **Test plan:** a file conflict test, a download test, a manifest test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-conflict.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no file conflict state exists.
- **Arabic and RTL:** The file view is Arabic and names keep their direction.

### ENC-753 A conflict the person never sees

- **Parent / sub-features:** parent ENC-750
- **What it does:** A conflict in an item the person does not open stays visible in the item list, so it cannot be forgotten.
- **Rules and edge cases:**
  - 1. The list marks an item with an open conflict, and the mark appears for every reader with the update permission.
  - 2. The workspace's list of open conflicts is available to admins with a count.
  - 3. A conflict older than 30 days gets one notice to the item's owner and then no more.
  - 4. A test asserts that a conflict appears in the admin list without opening the item.
  - 5. The mark clears only when a version is chosen, and not by dismissing it.
  - 6. A conflict on an item in a deleted folder is resolved by the delete, and the branch is removed with the item.
  - 7. The limits say that a person can ignore a conflict forever, and the product keeps both versions rather than picking one.
- **Data:** the open conflict list.
- **API and events:** the conflict opened event.
- **UI:** The list mark and the admin list.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-750, ENC-751, PRM-040.
- **Acceptance:**
  - [ ] The list mark exists.
  - [ ] Admins get a list with a count.
  - [ ] One notice at 30 days.
  - [ ] The admin list test exists.
  - [ ] Only a pick clears the mark.
  - [ ] A deleted folder resolves it.
  - [ ] The ignore limit is stated.
- **Test plan:** a mark test, a list test, a notice test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-conflict.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no item list marks a conflict, because there is no conflict.
- **Arabic and RTL:** The mark is Arabic.

### ENC-754 A conflict copy instead of a conflict

- **Parent / sub-features:** parent ENC-750
- **What it does:** A person can ask the vault to keep a divergent version as a separate copy, which ends the conflict without choosing.
- **Rules and edge cases:**
  - 1. The action copies the divergent version into a new item with a new id and a name the person confirms.
  - 2. The new item has its own key and its own shares, and it does not inherit the original's shares.
  - 3. The conflict ends, since each item now has one version.
  - 4. A test asserts that the new item has no shares after the copy.
  - 5. The copy is recorded with a link between the two items, kept in the copy's history.
  - 6. The new item's name gets a suffix the person can edit, and the index value follows the name (ENC-713).
  - 7. The limits say that a copy doubles the storage and that the copy can drift from the original, which the help states.
- **Data:** the copy link.
- **API and events:** the copy created event.
- **UI:** The name confirmation.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-751, ENC-713, ENC-690.
- **Acceptance:**
  - [ ] A new id and a confirmed name.
  - [ ] A new key and no inherited shares.
  - [ ] The conflict ends.
  - [ ] The no shares test exists.
  - [ ] The link is recorded.
  - [ ] The index follows the name.
  - [ ] The storage limit is stated.
- **Test plan:** a copy test, a share test, a name test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-conflict.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no conflict copy path exists.
- **Arabic and RTL:** The name field is Arabic and the name keeps its direction.

### ENC-755 A conflict on an item that is under a hold

- **Parent / sub-features:** parent ENC-750; children PRM-790
- **What it does:** A held item can still conflict, and the hold stops the resolution from deleting a branch.
- **Rules and edge cases:**
  - 1. Editing a held item is allowed, so a conflict can appear on it (PRM-790).
  - 2. Choosing a version does not remove the branch while the hold stands, since removal would be a delete.
  - 3. The branch is marked as held and stays readable until the hold is released.
  - 4. A test asserts that a held item keeps its branch after a pick.
  - 5. The conflict copy action is allowed on a held item, since it creates and does not delete.
  - 6. A release lets the branch be removed by the next compaction.
  - 7. The limits say that a held item can accumulate branches, and the storage cost is accepted for the hold's duration.
- **Data:** the held mark on a branch.
- **API and events:** none.
- **UI:** The held mark on the branch.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-751, PRM-790, ENC-750.
- **Acceptance:**
  - [ ] A held item can conflict.
  - [ ] A pick keeps the branch.
  - [ ] The branch is marked held.
  - [ ] The branch kept test exists.
  - [ ] A copy is allowed.
  - [ ] A release allows removal.
  - [ ] The storage limit is stated.
- **Test plan:** a hold test, a pick test, a release test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-conflict.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no hold exists in these modules, so there is no interaction to rule on.
- **Arabic and RTL:** The mark is Arabic.

### ENC-756 A conflict between a person and a bot

- **Parent / sub-features:** parent ENC-750; children PRM-750
- **What it does:** An edit by a bot conflicts like any other, and the person sees the bot named as the other author.
- **Rules and edge cases:**
  - 1. A bot's edit carries the bot id as the author, and the version view shows the bot name and its creator.
  - 2. The bot cannot resolve a conflict, since resolving is a person's act (PRM-753).
  - 3. The person can pick the bot's version, which is the same as picking any other.
  - 4. A test asserts that a bot's request to resolve is refused.
  - 5. The bot's next write after a conflict is refused until a person resolves it, so a bot cannot pile on versions.
  - 6. The refusal tells the bot's creator once, so the creator knows the bot is blocked.
  - 7. The limits say that a bot writing to a conflicted item is blocked by design, and a workflow that needs it must resolve first.
- **Data:** the bot author on the version.
- **API and events:** the bot write refused event.
- **UI:** The version view with the bot label.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-750, PRM-753, PRM-750.
- **Acceptance:**
  - [ ] A bot edit is attributed to the bot and creator.
  - [ ] A bot cannot resolve.
  - [ ] A person can pick the bot's version.
  - [ ] The resolve refusal test exists.
  - [ ] A bot write is refused while unresolved.
  - [ ] The creator is told once.
  - [ ] The workflow limit is stated.
- **Test plan:** a bot author test, a resolve test, a refusal test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-conflict.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no author is recorded on an edit in these modules, so a bot cannot be named as the other author.
- **Arabic and RTL:** The bot label is Arabic and the bot name keeps its direction.

### ENC-757 A conflict after a long time offline

- **Parent / sub-features:** parent ENC-750
- **What it does:** A device that returns after a long absence can produce a conflict with a version from months ago, and the vault shows the age plainly.
- **Rules and edge cases:**
  - 1. The version view shows each version's time and its age in days.
  - 2. A version older than 30 days shows one line saying the branch is old and may be stale.
  - 3. The pick is the same act, and the old branch stays readable after it.
  - 4. A test asserts that an old branch shows the age line.
  - 5. A device that was offline for more than 90 days is told to review its items before syncing, in one line at the top of the list.
  - 6. The compaction of the version chain does not remove a branch, since a branch is a conflict record.
  - 7. The limits say that the vault cannot tell which version is correct, and the age line is the only help it gives.
- **Data:** none.
- **API and events:** none.
- **UI:** The age line and the review line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-750, ENC-753, ENC-683.
- **Acceptance:**
  - [ ] Times and ages are shown.
  - [ ] The 30 day line appears.
  - [ ] The pick is unchanged.
  - [ ] The age line test exists.
  - [ ] A 90 day offline device sees the review line.
  - [ ] Compaction keeps branches.
  - [ ] The correctness limit is stated.
- **Test plan:** an age test, a review line test, a compaction test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-conflict.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no version age exists to show.
- **Arabic and RTL:** The age line uses Arabic digits.

### ENC-758 A conflict on an item with a name that changed

- **Parent / sub-features:** parent ENC-750
- **What it does:** Two renames and an edit produce one conflict about the name and one about the body, and the vault reports them separately.
- **Rules and edge cases:**
  - 1. A rename is a change like any other, so two renames conflict and the item shows two names.
  - 2. The name conflict and the body conflict are reported as two lines, since a person may want one name and the other body.
  - 3. Choosing a name updates the index value (ENC-713), and the unchosen name stays in the branch.
  - 4. A test asserts that choosing a body version does not choose a name.
  - 5. The index value for the branch name is kept so the branch is findable by its old name.
  - 6. A branch with a name keeps that name in the download suffix when it is exported (ENC-718).
  - 7. The limits say that two conflicts on one item take two acts, and the product does not bundle them.
- **Data:** the name on each branch.
- **API and events:** none.
- **UI:** Two conflict lines on one item.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-750, ENC-713, ENC-718.
- **Acceptance:**
  - [ ] Two renames conflict.
  - [ ] Two lines are reported.
  - [ ] A name pick updates the index.
  - [ ] The separate pick test exists.
  - [ ] The branch index is kept.
  - [ ] The export suffix uses the branch name.
  - [ ] The two acts limit is stated.
- **Test plan:** a name conflict test, a separate pick test, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-conflict.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no rename path and no separate name conflict exist.
- **Arabic and RTL:** Names keep their direction and the lines are Arabic.

### ENC-759 What an offline conflict cannot promise

- **Parent / sub-features:** parent ENC-750
- **What it does:** The limits are stated, because keeping both versions sounds like nothing is lost.
- **Rules and edge cases:**
  - 1. It cannot merge two versions of a note or a file, since merging needs plaintext the vault does not use for the merge.
  - 2. It cannot tell which version is correct, and a person can pick the wrong one.
  - 3. It cannot stop a conflict from being ignored for months, and the versions stay until someone acts.
  - 4. It cannot keep a conflict off an item under a hold, and the branch then stays until the hold is released.
  - 5. It cannot hide the two authors from each other, since each version names its author.
  - 6. It cannot prevent storage growth from branches and copies, and the product does not cap them.
  - 7. Nothing here weakens a permission check, and a conflict between a smoother merge and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the conflicts help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-750, ENC-754, ENC-757.
- **Acceptance:**
  - [ ] The no merge limit is stated.
  - [ ] The correctness limit is stated.
  - [ ] The ignored conflict limit is stated.
  - [ ] The hold limit is stated.
  - [ ] The author visibility limit is stated.
  - [ ] The storage limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: the lane catalog has no limits sentence about an offline conflict.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
