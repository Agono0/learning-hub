# 27.124 A vault two people use together

**Status:** reachable - `apps/web/src/server/handlers/admin/members/remove/route.ts` exists and the import graph reaches it; `packages/core/tests/tasks-time-tracking.test.ts` imports it; not driven in a browser.

Two people may share one vault, such as a couple. These entries say how keys and rights work for two.

### ENC-1188 A shared vault has its own key

- **Parent / sub-features:** children ENC-1189, ENC-1190, ENC-1191, ENC-1195
- **What it does:** A shared vault has a key apart from either person's personal vault, wrapped to each member.
- **Rules and edge cases:**
  - 1. The vault key is made on the device of the person who creates it.
  - 2. The key is wrapped to each member's device key.
  - 3. A test asserts that a personal vault key does not open the shared vault.
  - 4. Each member sees the member list.
  - 5. A new member needs a wrap made by an existing member with the add right.
  - 6. Adding is shown on every member's devices.
  - 7. The limits say that any member can copy what they read.
- **Data:** a wrap per member.
- **API and events:** shared vault created event.
- **UI:** The vault header.
- **Repo placement:** `packages/core/src/vault/shared-vault.ts` (new).
- **Dependencies:** ENC-560, ENC-1189, ENC-1190, ENC-1191, ENC-1195
- **Acceptance:**
  - [ ] The key is separate.
  - [ ] Wraps are per member.
  - [ ] The separation test exists.
  - [ ] Members are listed.
  - [ ] Adding needs the right.
  - [ ] Adds are shown.
  - [ ] The copy limit is stated.
- **Test plan:** a key test, a wrap test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no shared vault and no second holder for a key. The only wrapped-key type is per method on one key ring (`WrappedSlot`, `packages/core/src/private-vault/key-ring.ts:24`).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1189 Rights of each member

- **Parent / sub-features:** parent ENC-1188
- **What it does:** A member can be a reader or an editor, and an owner can change roles.
- **Rules and edge cases:**
  - 1. A reader holds the key and the app does not let them edit.
  - 2. A reader's key can still decrypt, so the role is enforced by the app and the server.
  - 3. A test asserts that a reader's write is refused by the server.
  - 4. The screen says plainly that a reader holds the key.
  - 5. An owner can change roles at any time.
  - 6. The limits say that a reader can copy and that the role is not a cryptographic wall.
- **Data:** a role per member.
- **API and events:** role changed event.
- **UI:** The member row.
- **Repo placement:** `packages/core/src/vault/shared-vault.ts` (new).
- **Dependencies:** ENC-1188, PRM-410
- **Acceptance:**
  - [ ] Roles are reader and editor.
  - [ ] The server enforces writes.
  - [ ] The write test exists.
  - [ ] The screen is plain.
  - [ ] Owners change roles.
  - [ ] The wall limit is stated.
- **Test plan:** a role test, a write test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` membership with roles exists for a workspace, not for a vault: `removeMember` (`packages/db/src/repos/workspace-admin.ts:417`) behind the admin members route (`apps/web/src/server/handlers/admin/members/remove/route.ts:24`). Reader and editor as vault roles do not exist.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1190 When one person leaves

- **Parent / sub-features:** parent ENC-1188
- **What it does:** Removing a member rotates the vault key and wraps the new key to the rest.
- **Rules and edge cases:**
  - 1. A removal starts a rotation.
  - 2. The old wrap is removed.
  - 3. A test asserts that the removed member's device cannot open items after rotation.
  - 4. Items are re encrypted in the background.
  - 5. Until the rotation ends, items still hold the old key and the screen says so.
  - 6. The limits say that the removed person keeps what they read.
- **Data:** a rotation state.
- **API and events:** member removed event.
- **UI:** The status.
- **Repo placement:** `packages/core/src/vault/shared-vault.ts` (new).
- **Dependencies:** ENC-1188, ENC-1189
- **Acceptance:**
  - [ ] Removal starts a rotation.
  - [ ] The old wrap goes.
  - [ ] The test exists.
  - [ ] Items are re encrypted.
  - [ ] The screen notes the wait.
  - [ ] The read limit is stated.
- **Test plan:** a rotation test, a status test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` member removal exists and touches no key: `removeMember` (`packages/db/src/repos/workspace-admin.ts:417`) with `applyMembershipChangeToSessions` in the route (`apps/web/src/server/handlers/admin/members/remove/route.ts:8`). Rotation on removal is owed product work on the same list as the vault epoch and the erasure dialog, and it is written nowhere in the tree.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1191 Private items inside a shared vault

- **Parent / sub-features:** parent ENC-1188
- **What it does:** A member can keep an item private within the shared vault, and the item then lives in their personal vault with a link.
- **Rules and edge cases:**
  - 1. A private item is in the personal vault.
  - 2. The shared vault shows a link chip with no title.
  - 3. A test asserts that the other member sees no title.
  - 4. A link to a private item is not shared automatically.
  - 5. Moving an item into the shared vault is a copy that needs both open.
  - 6. The limits say that a chip shows that an item exists.
- **Data:** a link chip.
- **API and events:** private link event.
- **UI:** The chip.
- **Repo placement:** `packages/core/src/vault/shared-vault.ts` (new).
- **Dependencies:** ENC-1188, ENC-1036
- **Acceptance:**
  - [ ] Private items stay personal.
  - [ ] The chip has no title.
  - [ ] The test exists.
  - [ ] Links are not shared.
  - [ ] Moves are copies.
  - [ ] The existence limit is stated.
- **Test plan:** a chip test, a move test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no private item inside a shared vault, so no function, caller or screen for one.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1192 A disagreement

- **Parent / sub-features:** parent ENC-1188
- **What it does:** If two members edit the same item offline, the merge keeps both versions and asks them.
- **Rules and edge cases:**
  - 1. The merge keeps both and marks a conflict.
  - 2. Neither version is dropped silently.
  - 3. A test asserts that no edit is lost.
  - 4. The conflict view shows both with authors.
  - 5. Either member can resolve it.
  - 6. The limits say that a late resolve can delay others.
- **Data:** a conflict marker.
- **API and events:** conflict found event.
- **UI:** The conflict view.
- **Repo placement:** `packages/core/src/vault/shared-vault.ts` (new).
- **Dependencies:** ENC-1188
- **Acceptance:**
  - [ ] Both versions are kept.
  - [ ] No silent drop.
  - [ ] The test exists.
  - [ ] The view shows authors.
  - [ ] Either member can resolve.
  - [ ] The delay limit is stated.
- **Test plan:** a merge test, a view test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no conflict merge for vault content. `packages/core/src/tasks/time-tracking.ts:10` merges task spans, not items.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1193 A pair who separate

- **Parent / sub-features:** parent ENC-1188
- **What it does:** Either member can leave, and the leaver can take a copy of items they chose when they leave.
- **Rules and edge cases:**
  - 1. A leaver chooses items to copy before leaving.
  - 2. The copy goes to their personal vault.
  - 3. A test asserts that a copy keeps no link to the shared key.
  - 4. The other member is told that a member left and not what was copied.
  - 5. The leaver cannot copy after the rotation.
  - 6. The limits say that the other member cannot stop the copy.
- **Data:** none.
- **API and events:** member left event.
- **UI:** The leave dialog.
- **Repo placement:** `packages/core/src/vault/shared-vault.ts` (new).
- **Dependencies:** ENC-1188, ENC-1190
- **Acceptance:**
  - [ ] The leaver chooses items.
  - [ ] Copies go to the personal vault.
  - [ ] The test exists.
  - [ ] The other is told of leaving only.
  - [ ] Copies stop after rotation.
  - [ ] The stop limit is stated.
- **Test plan:** a copy test, a notice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no leave path and no take-a-copy path.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1194 Recovery for a shared vault

- **Parent / sub-features:** parent ENC-1188
- **What it does:** Either member can recover the shared vault with their own recovery key, and one lost key does not lose the vault.
- **Rules and edge cases:**
  - 1. Each member has a recovery wrap.
  - 2. A recovery by one member does not need the other.
  - 3. A test asserts that one member's recovery opens the vault.
  - 4. A recovery is shown to the other member.
  - 5. If both lose all keys, the vault is lost.
  - 6. The limits say that two sets of keys double the places a key can leak.
- **Data:** a recovery wrap per member.
- **API and events:** shared recovery event.
- **UI:** The recovery screen.
- **Repo placement:** `packages/core/src/vault/shared-vault.ts` (new).
- **Dependencies:** ENC-1188
- **Acceptance:**
  - [ ] Each member has a wrap.
  - [ ] One member can recover.
  - [ ] The test exists.
  - [ ] The other is told.
  - [ ] Total loss is stated.
  - [ ] The leak limit is stated.
- **Test plan:** a recovery test, a notice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` recovery exists for a personal vault only (`packages/core/src/private-vault/recovery-key.ts:12`); nothing wraps a shared vault's key to two people.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1195 What this cannot promise

- **Parent / sub-features:** parent ENC-1188
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A shared vault cannot stop a member copying.
  - 2. A shared vault cannot make a reader role a cryptographic wall.
  - 3. A shared vault cannot take back what a leaver read.
  - 4. A shared vault cannot hide that a private item exists.
  - 5. A shared vault cannot recover when every key is lost.
  - 6. A shared vault cannot make two key sets as safe as one.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/shared-vault.ts` (new).
- **Dependencies:** ENC-1188
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits text for this area.
- **Arabic and RTL:** The limits text is Arabic.
