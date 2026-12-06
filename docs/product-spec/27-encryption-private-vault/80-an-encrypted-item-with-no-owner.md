# 27.80 An encrypted item with no owner

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/private-vault/recovery-key.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

When an owner is gone, an encrypted item can be left without anyone who can open it. These entries say what the vault can and cannot do about that.

### ENC-790 An ownerless item keeps its key wrapped for admins

- **Parent / sub-features:** children ENC-791 (custody), ENC-795 (adoption), ENC-799 (limits)
- **What it does:** When a workspace owns an item, the vault keeps a copy of the item key wrapped to the workspace's recovery key, so an ownerless item stays readable to an admin who holds it.
- **Rules and edge cases:**
  - 1. A workspace owned item has two wraps: one for its readers and one for the workspace recovery key.
  - 2. The recovery wrap is created at item creation by the creating client, which has the recovery public key.
  - 3. The recovery private key is held by the workspace's recovery custodians and is never in the vault.
  - 4. A test asserts that a workspace item has two wraps.
  - 5. A personal item has one wrap, since there is no workspace recovery key.
  - 6. The recovery wrap is not usable by a member, since the private key is not on their device.
  - 7. The limits say that a workspace without recovery custodians has no second wrap, and the item then depends on its readers.
- **Data:** the second wrap on the item.
- **API and events:** none.
- **UI:** The item's security line naming workspace custody.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-020, ENC-791.
- **Acceptance:**
  - [ ] Two wraps exist for workspace items.
  - [ ] The recovery wrap is made at creation.
  - [ ] The private key stays with custodians.
  - [ ] The two wrap test exists.
  - [ ] Personal items have one wrap.
  - [ ] A member cannot use the recovery wrap.
  - [ ] The no custodian limit is stated.
- **Test plan:** a wrap count test, a custody test, a personal item test.
- **Sources:** our design.
- **Baseline:** `[~]` the ownerless case exists as workspace policy and no custody wrap does: `decideOwnershipTransfer` (`packages/core/src/workspace/ownership.ts:47`), `refuseOwnerLeave` (93), `OwnerlessHold` (105) and `planOwnerlessHold` (111), which puts a workspace that lost its last owner into `state: 'held-for-support'` and read-only. `custody|escrow|adminWrap` appears in no file under `packages/core/src/private-vault/`, so no key is wrapped for a custodian.
- **Arabic and RTL:** The security line is Arabic.

### ENC-791 Who holds the recovery key

- **Parent / sub-features:** parent ENC-790
- **What it does:** Two custodians hold shares of the workspace recovery key, and opening an ownerless item needs both.
- **Rules and edge cases:**
  - 1. The recovery key is split into two shares, one per custodian, and one share alone opens nothing.
  - 2. A custodian is a person chosen by an admin, and the role is recorded with the time.
  - 3. Opening an ownerless item needs both shares on one device at the same time, which is a deliberate inconvenience.
  - 4. A test asserts that one share cannot open the recovery wrap.
  - 5. The shares are held by the custodians' own vaults, so a custodian needs their vault unlocked to help.
  - 6. A custodian cannot use the key for anything but opening a workspace owned item, and the use is recorded with the item id.
  - 7. The limits say that two custodians can collude to read every workspace item, and the help says so plainly.
- **Data:** the custodian rows.
- **API and events:** the custody opened event.
- **UI:** The custodian list for admins.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-790, ENC-556, PRM-020.
- **Acceptance:**
  - [ ] Two shares exist.
  - [ ] Custodians are chosen and recorded.
  - [ ] Both shares are needed at once.
  - [ ] The one share test exists.
  - [ ] Shares live in the custodians' vaults.
  - [ ] Use is limited and recorded.
  - [ ] The collusion limit is stated.
- **Test plan:** a share test, a two custodian test, a use record test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/custody.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nobody holds a recovery key for someone else. The nearest piece is `packages/core/src/private-vault/recovery-key.ts`, which is per person.
- **Arabic and RTL:** The list is Arabic.

### ENC-792 A custodian who is unavailable

- **Parent / sub-features:** parent ENC-790
- **What it does:** A workspace with one available custodian cannot open an ownerless item, and the product says so instead of offering a partial path.
- **Rules and edge cases:**
  - 1. The item shows a custody state naming how many custodians are available.
  - 2. A request to open with one custodian is refused with a stated error.
  - 3. An admin can replace an unavailable custodian, which re-splits the key with the new pair.
  - 4. A test asserts that a one custodian request is refused.
  - 5. The re-split needs the remaining custodian's share and produces two new shares, and the old shares stop working.
  - 6. A re-split is recorded with both custodian names and the time.
  - 7. The limits say that losing both custodians loses the recovery wrap for every workspace item, and the items stay readable only to their existing readers.
- **Data:** the custody state.
- **API and events:** the custodian replaced event.
- **UI:** The custody state line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-791, PRM-781, ENC-530.
- **Acceptance:**
  - [ ] The available count is shown.
  - [ ] A one custodian request is refused.
  - [ ] Replacement re-splits the key.
  - [ ] The refusal test exists.
  - [ ] Old shares stop working.
  - [ ] The re-split is recorded.
  - [ ] The both lost limit is stated.
- **Test plan:** a refusal test, a re-split test, a record test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/custody.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: there is no custodian role, so no unavailability case. `TransferDecision` (`packages/core/src/workspace/ownership.ts:23`) decides a transfer between owners.
- **Arabic and RTL:** The state line is Arabic.

### ENC-793 An item whose readers are all gone

- **Parent / sub-features:** parent ENC-790
- **What it does:** An item with no readers left is opened through the custody path, and the product does not delete it on its own.
- **Rules and edge cases:**
  - 1. The item shows as having no readers and names the custody path as the way in.
  - 2. Opening it needs both custodian shares, per ENC-791.
  - 3. The opener becomes a reader of the item, which is recorded, so the item has a reader again.
  - 4. A test asserts that an item with no readers stays in the workspace until someone acts.
  - 5. The vault does not delete an item for having no readers, since it may be the record of something that matters.
  - 6. The workspace's report counts items with no readers, so an admin can see the pile.
  - 7. The limits say that a readerless item is not the same as an abandoned one, and the product does not judge.
- **Data:** the reader count on the item.
- **API and events:** none.
- **UI:** The no readers line and the report count.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-790, ENC-791, PRM-420.
- **Acceptance:**
  - [ ] The no readers state is shown.
  - [ ] The custody path is named.
  - [ ] The opener becomes a reader.
  - [ ] The no auto delete test exists.
  - [ ] No deletion for readerless items.
  - [ ] The report counts them.
  - [ ] The abandoned limit is stated.
- **Test plan:** a state test, a custody open test, a report test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/custody.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no reader set is tracked per item, so "all readers are gone" is not a state the product can be in.
- **Arabic and RTL:** The line is Arabic.

### ENC-794 A personal item whose owner is gone

- **Parent / sub-features:** parent ENC-790
- **What it does:** A personal item has no custody wrap, so an owner who is gone leaves it unreadable, and the product states that rather than offering a path.
- **Rules and edge cases:**
  - 1. The item shows as unreadable and names the reason as a missing key holder.
  - 2. The workspace cannot open it, and no admin action exists for it.
  - 3. The item's existence and its metadata stay, so the record of what existed survives.
  - 4. A test asserts that no admin path opens a personal item.
  - 5. The item can be deleted by an admin, which removes its bytes and its row, and the deletion is recorded.
  - 6. The owner could have moved it into workspace custody before leaving, and the help says so before a departure.
  - 7. The limits say that a personal item's privacy is the reason no path exists, and the product does not add a back door.
- **Data:** none new.
- **API and events:** none.
- **UI:** The unreadable line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-790, ENC-640, PRM-781.
- **Acceptance:**
  - [ ] The unreadable state is shown.
  - [ ] No admin path exists.
  - [ ] Metadata survives.
  - [ ] The no path test exists.
  - [ ] Deletion is allowed and recorded.
  - [ ] The move advice appears before a departure.
  - [ ] The privacy limit is stated.
- **Test plan:** a state test, a deletion test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/custody.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: a personal item has no custody path. `planOwnerlessHold` (`packages/core/src/workspace/ownership.ts:111`) applies to a workspace, not to an item.
- **Arabic and RTL:** The line is Arabic.

### ENC-795 Adopting an ownerless item

- **Parent / sub-features:** parent ENC-790
- **What it does:** An admin can adopt an ownerless item, which re-wraps its key to the adopter and to the workspace custody key.
- **Rules and edge cases:**
  - 1. Adoption needs the item opened through custody first, so the key is in memory.
  - 2. The adoption re-wraps for the adopter and for the custody key, and it keeps the existing reader wraps.
  - 3. The adoption is recorded with the adopter, the time, and the custody pair.
  - 4. A test asserts that an adopted item has a reader wrap for the adopter.
  - 5. The item's history gets one line saying it was adopted, so a reader knows the owner changed.
  - 6. An adopted item's shares stay, since adoption changes the owner and not the audience.
  - 7. The limits say that adoption needs both custodians, so an adoption cannot happen when they are unavailable.
- **Data:** the adoption record.
- **API and events:** the item adopted event.
- **UI:** The adopt action.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-790, ENC-791, ENC-793.
- **Acceptance:**
  - [ ] Custody opens it first.
  - [ ] Re-wrapping covers adopter and custody.
  - [ ] The adoption is recorded.
  - [ ] The reader wrap test exists.
  - [ ] History gets one line.
  - [ ] Shares stay.
  - [ ] The custodian need limit is stated.
- **Test plan:** an adoption test, a wrap test, a share test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/custody.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no adoption of an item. The nearest piece is `decideOwnershipTransfer` (`packages/core/src/workspace/ownership.ts:47`), which decides a workspace transfer.
- **Arabic and RTL:** The action label is Arabic.

### ENC-796 An ownerless item under a hold

- **Parent / sub-features:** parent ENC-790; children PRM-790
- **What it does:** A held ownerless item can be opened through custody and cannot be deleted, so a hold and a custody path work together.
- **Rules and edge cases:**
  - 1. The hold does not block the custody open, since opening is a read.
  - 2. The hold blocks the deletion that would otherwise clear an unreadable personal item.
  - 3. The item shows both the hold mark and the custody state, in two lines.
  - 4. A test asserts that a held personal item with no owner cannot be deleted.
  - 5. Adoption is allowed on a held item, since it does not delete.
  - 6. The release of the hold allows the deletion, and the deletion is a separate act.
  - 7. The limits say that a held ownerless item can keep an unreadable item in the workspace indefinitely, and that is the hold's purpose.
- **Data:** none new.
- **API and events:** none.
- **UI:** Two lines on the item.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-790, PRM-790, ENC-795.
- **Acceptance:**
  - [ ] The hold does not block reading.
  - [ ] It blocks the deletion.
  - [ ] Both marks are shown.
  - [ ] The deletion refusal test exists.
  - [ ] Adoption is allowed.
  - [ ] Release then delete is two acts.
  - [ ] The indefinite limit is stated.
- **Test plan:** a hold test, a deletion test, an adoption test.
- **Sources:** our design.
- **Baseline:** `[~]` the hold exists as a workspace state: `planOwnerlessHold` (`packages/core/src/workspace/ownership.ts:111`) returns `'held-for-support'`, read-only, with a reason. Nothing connects that state to an item key.
- **Arabic and RTL:** Both lines are Arabic.

### ENC-797 A custody open that is refused

- **Parent / sub-features:** parent ENC-790
- **What it does:** A custody open can be refused by a custodian, and the refusal is recorded with a reason the admins see.
- **Rules and edge cases:**
  - 1. A custodian can refuse a request, and the refusal needs one line of reason.
  - 2. The refusal is recorded with the custodian, the item id, and the reason.
  - 3. The requester is told that a custodian refused and not which one.
  - 4. A test asserts that a refusal produces one record and no open.
  - 5. A custodian who refuses three requests in a month shows a count in the workspace report, which helps an admin notice a pattern.
  - 6. A refusal does not prevent a later request, since a custodian may change their mind.
  - 7. The limits say that a refusing custodian can block access indefinitely, and the replacement path is the remedy (ENC-792).
- **Data:** the refusal record.
- **API and events:** the custody refused event.
- **UI:** The refusal reason field.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-791, ENC-792, PRM-420.
- **Acceptance:**
  - [ ] A refusal needs a reason.
  - [ ] The record has three fields.
  - [ ] The requester is not told who refused.
  - [ ] The refusal test exists.
  - [ ] Three refusals show a count.
  - [ ] A later request is allowed.
  - [ ] The blocking limit is stated.
- **Test plan:** a refusal test, a record test, a count test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/custody.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no custody open to refuse. `refuseOwnerLeave` (`packages/core/src/workspace/ownership.ts:93`) refuses a leave, which is a different act.
- **Arabic and RTL:** The reason field is Arabic.

### ENC-798 A workspace with no custodians at all

- **Parent / sub-features:** parent ENC-790
- **What it does:** A workspace can exist with no custodians, and the product warns at the point where an item is created that no custody wrap will be made.
- **Rules and edge cases:**
  - 1. The item creation screen carries one line when no custodian exists, and the item is created with one wrap.
  - 2. The warning appears once per session and not per item, so a person is not nagged.
  - 3. The workspace settings offer to set up custody, with two custodian slots.
  - 4. A test asserts that an item created without custodians has one wrap.
  - 5. Setting up custody later does not add wraps to existing items, and the help says a rewrite is needed (ENC-782).
  - 6. The workspace report counts items without a custody wrap, so an admin can see the gap.
  - 7. The limits say that items made before custody existed depend on their readers, and the product does not silently rewrite them.
- **Data:** the custodian slot state.
- **API and events:** the custody set up event.
- **UI:** The one line and the settings slots.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-790, ENC-791, ENC-782.
- **Acceptance:**
  - [ ] The line appears when no custodian exists.
  - [ ] Once per session.
  - [ ] Two slots exist in settings.
  - [ ] The one wrap test exists.
  - [ ] Later setup adds no wraps.
  - [ ] The report counts items without one.
  - [ ] The no silent rewrite limit is stated.
- **Test plan:** a warning test, a wrap count test, a report test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/custody.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: a workspace with no custodians is not a state. `planOwnerlessHold` (`packages/core/src/workspace/ownership.ts:111`) covers losing the last owner, not the absence of a custodian role.
- **Arabic and RTL:** The line is Arabic.

### ENC-799 What custody cannot promise

- **Parent / sub-features:** parent ENC-790
- **What it does:** The limits are stated, because custody sounds like the workspace can always open its own data.
- **Rules and edge cases:**
  - 1. It cannot open a personal item, which has no custody wrap by design.
  - 2. It cannot open anything when both custodians are unavailable, and the items stay readable only to existing readers.
  - 3. It cannot prevent two custodians from reading every workspace item together, and that is the trade the design makes.
  - 4. It cannot add a custody wrap to an item made before custody existed without a rewrite.
  - 5. It cannot open an item whose algorithm a build dropped, per the algorithm rule (ENC-784).
  - 6. It cannot make an ownerless item owned again without an admin adopting it.
  - 7. Nothing here weakens a permission check, and a conflict between easier recovery and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the custody help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-790, ENC-792, ENC-794.
- **Acceptance:**
  - [ ] The personal item limit is stated.
  - [ ] The both unavailable limit is stated.
  - [ ] The collusion trade is stated.
  - [ ] The rewrite limit is stated.
  - [ ] The algorithm limit is stated.
  - [ ] The adoption limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for custody. The nearest piece is the ownerless hold above, which is about reads rather than keys.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
