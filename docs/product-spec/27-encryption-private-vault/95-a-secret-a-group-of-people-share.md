# 27.95 A secret a group of people share

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/groups/invites.ts` exists and the import graph reaches it; `packages/core/tests/groups-invites.test.ts` imports it; not driven in a browser.

A team credential is one secret several people use. These entries say how it is held, rotated, and taken back.

### ENC-940 A group secret is one item with a member list

- **Parent / sub-features:** children ENC-941 (item), ENC-945 (rotation), ENC-949 (limits)
- **What it does:** A group secret is an item whose value is wrapped once per member, so each member opens it with their own key and no shared passphrase exists.
- **Rules and edge cases:**
  - 1. The item's value is encrypted under a per item key, and that key is wrapped for each member's public key (ENC-675).
  - 2. The member list is the audience, and it is a set of members of one workspace.
  - 3. A test asserts that each member can open the item with their own key.
  - 4. Removing a member removes their wrapped key, and the item's value is re-encrypted under a new per item key, so the removed member's copy no longer matches.
  - 5. A member's own wrapped copy is the only one their device holds, so a member cannot open another member's copy.
  - 6. The item shows who is in the audience, since a shared credential's holders must be known.
  - 7. The limits say that a removed member may have copied the value while they had it, and rotation is the remedy (ENC-945).
- **Data:** the wrapped key per member.
- **API and events:** the group secret created event.
- **UI:** The member list.
- **Repo placement:** `packages/core/src/vault/group-secret.ts` (new).
- **Dependencies:** ENC-675, ENC-560, ENC-941.
- **Acceptance:**
  - [ ] The value is under a per item key.
  - [ ] Each member has a wrapped copy.
  - [ ] The open test exists.
  - [ ] Removal re-encrypts.
  - [ ] A member cannot open another's copy.
  - [ ] The audience is visible.
  - [ ] The copied value limit is stated.
- **Test plan:** an open test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the member list exists and the per-item wrap does not: `Member` (`packages/core/src/groups/membership.ts:7`), `currentMembers` (16), `hasGroupAccess` (59), `GROUP_ROLES = ['leader', 'officer', 'member']` (`packages/core/src/groups/roles.ts:7`) with `can` (35). The key ring wraps one key per vault with two methods (`KeyMethod`, `packages/core/src/private-vault/key-ring.ts:19`) and nothing wraps per item.
- **Arabic and RTL:** The member list is Arabic.

### ENC-941 Who can add a member to a group secret

- **Parent / sub-features:** parent ENC-940
- **What it does:** Adding a member needs the item's manage grant and a fresh wrap of the per item key for the new member.
- **Rules and edge cases:**
  - 1. The manage grant is required, per the item grant rule (PRM-030).
  - 2. The add action wraps the per item key for the new member and writes one new row.
  - 3. The new member can open the item at their next sync, and their own key never leaves their device.
  - 4. A test asserts that an added member can open the item and that the value was not re-encrypted for a plain add.
  - 5. An add is recorded on the item with the person and the time.
  - 6. A member added by mistake can be removed, and the removal triggers a rotation (ENC-943).
  - 7. The limits say that an add is a real grant of the value to a person, and the manage grant is the gate.
- **Data:** the wrap row.
- **API and events:** the group member added event.
- **UI:** The add action.
- **Repo placement:** `packages/core/src/vault/group-secret.ts` (new).
- **Dependencies:** ENC-940, PRM-030, ENC-943.
- **Acceptance:**
  - [ ] Manage is required.
  - [ ] One wrap row is written.
  - [ ] The new member can open it.
  - [ ] The add test exists.
  - [ ] The add is recorded.
  - [ ] Removal triggers a rotation.
  - [ ] The real grant limit is stated.
- **Test plan:** an add test, a wrap test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` who may change the membership is decided: `can(role, action)` (`packages/core/src/groups/roles.ts:35`) over `GROUP_ACTIONS` (10), with `allowedActions` (39). Nothing ties that decision to a key.
- **Arabic and RTL:** The action is Arabic.

### ENC-942 A member whose key changes

- **Parent / sub-features:** parent ENC-940; children ENC-600
- **What it does:** When a member's own key changes, their wrapped copies are rewrapped at the next unlock, and a member who never unlocks again keeps an old wrap that no longer opens.
- **Rules and edge cases:**
  - 1. The account records a key version per person, and a wrap names the version it was made for.
  - 2. On unlock with a new key, the device rewraps every group secret the person holds, and the old wrap is removed.
  - 3. A test asserts that a rewrapped item opens with the new key.
  - 4. A wrap for an old key version is refused, and the item asks for a rewrap by a member with the manage grant.
  - 5. The rewrap needs the per item key, so the person must be able to open the item, which they can with their new key only after a rewrap. This is a stated dead end, and the manage grant holder resolves it.
  - 6. The rewrap is recorded on the item.
  - 7. The limits say that a key change can lock a person out of a group secret until someone with the manage grant acts, and the help says so.
- **Data:** the key version per wrap.
- **API and events:** the wrap refreshed event.
- **UI:** The item's state.
- **Repo placement:** `packages/core/src/vault/group-secret.ts` (new).
- **Dependencies:** ENC-940, ENC-600, PRM-030.
- **Acceptance:**
  - [ ] A wrap names a key version.
  - [ ] Rewrapping happens on unlock.
  - [ ] The rewrap test exists.
  - [ ] An old version is refused.
  - [ ] The dead end is stated.
  - [ ] The rewrap is recorded.
  - [ ] The lockout limit is stated.
- **Test plan:** a rewrap test, a version test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/group-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no member key changes, because no per-member wrap exists. The nearest piece is the key ring's AAD binding of the method (`packages/core/src/private-vault/key-ring.ts:80`).
- **Arabic and RTL:** The state is Arabic.

### ENC-943 Removing a member rotates the value

- **Parent / sub-features:** parent ENC-940
- **What it does:** Removing a member makes the item unreadable to them, and the product says plainly that the value they saw cannot be recalled.
- **Rules and edge cases:**
  - 1. The removal deletes the member's wrap and re-encrypts the value under a new per item key wrapped for the remaining members.
  - 2. The item shows one line saying that a rotation happened and the time.
  - 3. A test asserts that a removed member cannot open the item after a rotation.
  - 4. The rotation is one action and does not need every member online, since the remover wraps for the remaining members' public keys.
  - 5. A member whose key version is stale cannot be wrapped for, and the rotation names them as needing a rewrap (ENC-942).
  - 6. The old value is not kept, since a kept old value would defeat the rotation.
  - 7. The limits say that a removed member who copied the value still has it, and the credential must be changed at its own service.
- **Data:** none new.
- **API and events:** the group secret rotated event.
- **UI:** The rotation line.
- **Repo placement:** `packages/core/src/vault/group-secret.ts` (new).
- **Dependencies:** ENC-940, ENC-941, ENC-942.
- **Acceptance:**
  - [ ] Removal rotates the value.
  - [ ] The line appears.
  - [ ] The removed member test exists.
  - [ ] No member needs to be online.
  - [ ] A stale key is named.
  - [ ] The old value is not kept.
  - [ ] The copy at the service limit is stated.
- **Test plan:** a rotation test, a stale key test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/group-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no rotation on removal. `leaveGroup` (`packages/core/src/groups/membership.ts:32`) changes membership and no key path follows it.
- **Arabic and RTL:** The line is Arabic.

### ENC-944 A group secret that nobody rotates

- **Parent / sub-features:** parent ENC-940
- **What it does:** The item carries a rotation age, and past a stated age it shows a reminder and a risk line, without changing anything by itself.
- **Rules and edge cases:**
  - 1. The age is counted from the last rotation and shown on the item.
  - 2. At ninety days the item shows a reminder, which is our number.
  - 3. The reminder names who can rotate, which is anyone with the manage grant.
  - 4. A test asserts that the reminder appears at ninety days.
  - 5. The product does not rotate on a schedule, since a rotation needs a person to change the credential at its own service.
  - 6. The reminder is shown on open and not as a notice, so it does not become noise (PRM-520).
  - 7. The limits say that a rotation in the vault is only useful when the credential itself changes, and the item cannot do that.
- **Data:** the last rotation time.
- **API and events:** none.
- **UI:** The reminder.
- **Repo placement:** `packages/core/src/vault/group-secret.ts` (new).
- **Dependencies:** ENC-940, ENC-943, PRM-520.
- **Acceptance:**
  - [ ] The age is shown.
  - [ ] Ninety days is stated.
  - [ ] Who can rotate is named.
  - [ ] The reminder test exists.
  - [ ] No scheduled rotation.
  - [ ] It appears on open.
  - [ ] The useless alone limit is stated.
- **Test plan:** a reminder test, a copy review, an open test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/group-secret.ts`, `packages/core/src/private-vault/script-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no group secret under a hold.
- **Arabic and RTL:** The reminder is Arabic.

### ENC-945 A group secret with one member

- **Parent / sub-features:** parent ENC-940
- **What it does:** An item with one member is a personal secret, and the product says so and suggests a plain item instead.
- **Rules and edge cases:**
  - 1. The item works with one member, since a group of one is a valid state.
  - 2. The item shows one line suggesting a plain item, since a group secret carries the extra wrapping for no benefit.
  - 3. A test asserts that a one member item opens.
  - 4. Removing the last member is refused, since an item with no wrapped key cannot be opened by anyone.
  - 5. The remedy is to delete the item, per the delete rule (ENC-920).
  - 6. The suggestion is shown once and not again, so it does not nag.
  - 7. The limits say that a one member group secret is a personal secret with more steps, and the suggestion is the only advice.
- **Data:** none new.
- **API and events:** none.
- **UI:** The suggestion line.
- **Repo placement:** `packages/core/src/vault/group-secret.ts` (new).
- **Dependencies:** ENC-940, ENC-920, ENC-943.
- **Acceptance:**
  - [ ] One member works.
  - [ ] The suggestion appears.
  - [ ] The open test exists.
  - [ ] Removing the last member is refused.
  - [ ] The delete path is named.
  - [ ] The suggestion does not nag.
  - [ ] The extra steps limit is stated.
- **Test plan:** an open test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/group-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no bound on a group secret for a large group. `MAX_ACTIVE_INVITES = 5` (`packages/core/src/groups/invites.ts:11`) bounds invites.
- **Arabic and RTL:** The suggestion is Arabic.

### ENC-946 A group secret in a folder

- **Parent / sub-features:** parent ENC-940; children PRM-050
- **What it does:** A group secret in a shared folder keeps its own member list and does not inherit the folder's audience.
- **Rules and edge cases:**
  - 1. The item's audience is its member list and not the folder's, so a folder share does not add members to a group secret.
  - 2. A person who can read the folder but is not a member sees the item's name and not its value.
  - 3. A test asserts that a folder share does not make a group secret readable.
  - 4. The item's name is visible per the folder rule, and the value needs a wrap (PRM-050).
  - 5. The member list is managed on the item, and the folder's admins cannot add a member without the item's manage grant.
  - 6. Moving the item between folders does not change its members (PRM-980).
  - 7. The limits say that a group secret is narrower than its folder by design, and the item shows the two audiences side by side.
- **Data:** none new.
- **API and events:** none.
- **UI:** The two audiences on the item.
- **Repo placement:** `packages/core/src/vault/group-secret.ts` (new).
- **Dependencies:** ENC-940, PRM-050, PRM-980.
- **Acceptance:**
  - [ ] The item audience is the member list.
  - [ ] A folder reader sees the name only.
  - [ ] The folder test exists.
  - [ ] The name follows the folder rule.
  - [ ] Folder admins cannot add members.
  - [ ] A move changes no members.
  - [ ] The narrower by design limit is stated.
- **Test plan:** a folder test, a name test, a move test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/group-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no group key to hand over.
- **Arabic and RTL:** The audiences are Arabic.

### ENC-947 A group secret whose value a person reveals

- **Parent / sub-features:** parent ENC-940; children ENC-700
- **What it does:** Revealing a group secret is recorded per person, so the audience can see who opened the value and when.
- **Rules and edge cases:**
  - 1. A reveal writes one event with the person and the time and no value (ENC-700).
  - 2. The item's own view shows the last reveal per member, to the members only.
  - 3. A test asserts that a reveal by one member is visible to the others.
  - 4. A copy from the item is recorded as a copy event, per the clipboard rule (ENC-890).
  - 5. The record is removed with the item, and it survives a member's removal (ENC-943).
  - 6. A member can see their own reveals, per the own activity rule (PRM-973).
  - 7. The limits say that the record shows who looked and not what they did with the value, and the group's trust is what covers the rest.
- **Data:** the reveal events.
- **API and events:** the group secret revealed event.
- **UI:** The reveal list on the item.
- **Repo placement:** `packages/core/src/vault/group-secret.ts` (new).
- **Dependencies:** ENC-940, ENC-700, PRM-973.
- **Acceptance:**
  - [ ] Reveals are recorded per person.
  - [ ] Members see the last reveal each.
  - [ ] The visibility test exists.
  - [ ] Copies are recorded separately.
  - [ ] The record outlives a removal.
  - [ ] Own activity works.
  - [ ] The looked not used limit is stated.
- **Test plan:** a reveal test, a visibility test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/group-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no case of a member with no device. The nearest piece is `canRejoinWithoutInvite` (`packages/core/src/groups/membership.ts:76`).
- **Arabic and RTL:** The list is Arabic.

### ENC-948 A group secret that a member leaves the workspace

- **Parent / sub-features:** parent ENC-940; children PRM-990
- **What it does:** A member who leaves the workspace loses their wrap at once, and the item's rotation runs without the leaver.
- **Rules and edge cases:**
  - 1. The workspace removal deletes the person's wrap, per the membership rule (PRM-993).
  - 2. The rotation runs with the remaining members' public keys, and the leaver is not needed.
  - 3. A test asserts that a leaver cannot open the item after their removal.
  - 4. A leaver who was the only manage holder leaves the item without a rotator, and the workspace admin gets the manage grant on the item, per the workspace rule (PRM-410).
  - 5. The item's line names the removal and the rotation time.
  - 6. A guest who was a member is removed the same way, per the guest rule (PRM-805).
  - 7. The limits say that a leaver may have copied the value, and the credential at its own service must change.
- **Data:** none new.
- **API and events:** the group member removed event.
- **UI:** The line.
- **Repo placement:** `packages/core/src/vault/group-secret.ts` (new).
- **Dependencies:** ENC-940, PRM-993, PRM-410.
- **Acceptance:**
  - [ ] The wrap goes at once.
  - [ ] The rotation runs.
  - [ ] The leaver test exists.
  - [ ] An admin takes the manage grant.
  - [ ] The line appears.
  - [ ] Guests follow the same rule.
  - [ ] The copied value limit is stated.
- **Test plan:** a leaver test, a rotation test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/group-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no partial wrap failure to report.
- **Arabic and RTL:** The line is Arabic.

### ENC-949 What a group secret cannot promise

- **Parent / sub-features:** parent ENC-940
- **What it does:** The limits are stated, because one item for a team feels like control over a shared credential.
- **Rules and edge cases:**
  - 1. It cannot recall a value a member saw or copied.
  - 2. It cannot change the credential at its own service, and a rotation here is only half the work.
  - 3. It cannot keep a member from using the value outside the vault.
  - 4. It cannot open for a member whose key version is stale until a rewrap happens.
  - 5. It cannot rotate on a schedule without a person.
  - 6. It cannot keep the item name from the folder's readers, since the folder rule governs the name.
  - 7. Nothing here weakens a permission check, and a conflict between a convenient shared item and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the group secret help.
- **Repo placement:** `packages/core/src/vault/group-secret.ts` (new).
- **Dependencies:** ENC-940, ENC-943, ENC-944.
- **Acceptance:**
  - [ ] The recall limit is stated.
  - [ ] The service limit is stated.
  - [ ] The outside use limit is stated.
  - [ ] The stale key limit is stated.
  - [ ] The schedule limit is stated.
  - [ ] The name limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/group-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no limits statement for a group secret. The nearest bounds are the invite caps in `packages/core/src/groups/invites.ts`.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
