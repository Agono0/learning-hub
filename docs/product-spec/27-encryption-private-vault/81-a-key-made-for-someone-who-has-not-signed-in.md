# 27.81 A key made for someone who has not signed in

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/server/handlers/invites/accept/route.ts` exists and the import graph reaches it; `packages/core/tests/groups-invites.test.ts` imports it; not driven in a browser.

An invite has to hand over something before the person arrives. These entries say how a key reaches an invitee and what it cannot do before they sign in.

### ENC-800 An invite carries a wrapped key, not a key

- **Parent / sub-features:** children ENC-801 (first sign in), ENC-805 (revoke), ENC-809 (limits)
- **What it does:** An invite carries a key wrapped to a public key the invitee creates at first sign in, and the vault holds nothing usable until then.
- **Rules and edge cases:**
  - 1. The invite stores a pending wrap record with the item set and no key material.
  - 2. At first sign in the invitee's client creates a key pair and publishes the public key.
  - 3. The wrapping happens then, by a client that holds the item keys and sees the new public key.
  - 4. A test asserts that an unused invite holds no wrapped key.
  - 5. The wrap runs on the device of whoever holds the item key, which may be the inviter's device or a member's.
  - 6. Until the wrap exists, the item shows as waiting for the new member, in one line.
  - 7. The limits say that an invite with no member device online can wait indefinitely, and the product does not create a key on the server.
- **Data:** the pending wrap record.
- **API and events:** the wrap completed event.
- **UI:** The waiting line for the new member.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-020, ENC-801.
- **Acceptance:**
  - [ ] An unused invite holds no key.
  - [ ] The invitee creates a key pair at first sign in.
  - [ ] A key holder wraps then.
  - [ ] The no key test exists.
  - [ ] Any key holder can wrap.
  - [ ] The waiting line appears.
  - [ ] The server key limit is stated.
- **Test plan:** a pending record test, a wrap test, a waiting test.
- **Sources:** our design.
- **Baseline:** `[~]` invites exist as membership policy: `INVITE_MIN_LIFETIME_MS` and `INVITE_MAX_LIFETIME_MS` (`packages/core/src/groups/invites.ts:7`, 8), `INVITE_DEFAULT_USES` and `INVITE_MAX_USES` (9, 10), `INVITE_CODE_LENGTH` (15), with acceptance at `apps/web/src/server/handlers/invites/accept/route.ts`. No invite carries a wrapped key: `inviteWrap|wrappedKey|pendingWrap` appears in no file under `packages/core/src/private-vault/`.
- **Arabic and RTL:** The waiting line is Arabic.

### ENC-801 The first sign in of an invited person

- **Parent / sub-features:** parent ENC-800
- **What it does:** The first sign in creates the key pair, publishes the public key, and waits for the wrap before showing any encrypted item.
- **Rules and edge cases:**
  - 1. The client creates the key pair locally and keeps the private key in the vault store on the device.
  - 2. The public key is published with a proof of possession, so a wrong key cannot be registered for a person.
  - 3. The encrypted item list shows a waiting state until at least one wrap exists.
  - 4. A test asserts that no item opens before the first wrap.
  - 5. The person can read the plain part of the workspace at once, since it needs no key.
  - 6. The waiting state refreshes on each sync and clears on the first wrap.
  - 7. The limits say that a person whose inviter is never online sees plain items only, and the help says to ask a member to open the app.
- **Data:** the published public key.
- **API and events:** the key published event.
- **UI:** The waiting state on the list.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-800, ENC-010, ENC-556.
- **Acceptance:**
  - [ ] The key pair is local.
  - [ ] A proof of possession is published.
  - [ ] The list waits until a wrap exists.
  - [ ] The no open test exists.
  - [ ] Plain items are readable at once.
  - [ ] The state refreshes on sync.
  - [ ] The offline inviter limit is stated.
- **Test plan:** a key test, a waiting test, a proof test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/invite-wrap.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no first sign-in path unwraps anything. The nearest piece is `apps/web/src/server/handlers/invites/accept/route.ts`, which records membership.
- **Arabic and RTL:** The waiting state is Arabic.

### ENC-802 An invite that is accepted on a device that already has a key

- **Parent / sub-features:** parent ENC-800
- **What it does:** A person who already has a device key uses it for a new workspace, so one person does not accumulate keys per workspace.
- **Rules and edge cases:**
  - 1. The client reuses its device key pair and publishes the same public key to the new workspace.
  - 2. The wrap record names the workspace, so a wrap from one workspace cannot be replayed into another.
  - 3. A device with several accounts keeps one key pair per account and not per workspace.
  - 4. A test asserts that two workspaces for one account use one public key.
  - 5. Reusing a key does not share item keys across workspaces, since each wrap is separate.
  - 6. A person who removes their device key must republish in every workspace, and the product does that on the next sign in.
  - 7. The limits say that one key for many workspaces means a compromised key affects all of them, and the help says so.
- **Data:** the key per account.
- **API and events:** none.
- **UI:** The key line in account settings.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-800, ENC-801, ENC-020.
- **Acceptance:**
  - [ ] One key pair per account.
  - [ ] The wrap names its workspace.
  - [ ] Accounts keep separate keys.
  - [ ] The one key test exists.
  - [ ] No item key sharing across workspaces.
  - [ ] Removal triggers republication.
  - [ ] The blast radius limit is stated.
- **Test plan:** a key reuse test, a replay test, a republication test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/invite-wrap.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no case of an invite accepted on a device that already holds a key, because no invite carries one.
- **Arabic and RTL:** The settings line is Arabic.

### ENC-803 A wrap that goes to the wrong key

- **Parent / sub-features:** parent ENC-800
- **What it does:** A wrap is bound to the person and the workspace, so a wrap made for a wrong public key fails at the person's device rather than opening for someone else.
- **Rules and edge cases:**
  - 1. The wrap record carries the person id, the workspace id, and the public key fingerprint.
  - 2. The client refuses a wrap whose person or workspace does not match its own.
  - 3. A wrap for a fingerprint that is not the device's key fails to unwrap and is reported as a wrong key, per ENC-776.
  - 4. A test asserts that a wrap for another person is refused by the client.
  - 5. The refusal is recorded on the device and does not remove the wrap, since an admin may need to see it.
  - 6. An admin can list wraps whose fingerprint does not match the published key, which points at a registration mistake.
  - 7. The limits say that the product cannot tell a mistaken wrap from a malicious one, and the list is a review aid.
- **Data:** the fingerprint on the wrap.
- **API and events:** none.
- **UI:** The admin list of mismatched wraps.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-800, ENC-776, PRM-020.
- **Acceptance:**
  - [ ] The wrap names person, workspace and fingerprint.
  - [ ] A mismatch is refused.
  - [ ] A wrong fingerprint reports a wrong key.
  - [ ] The refusal test exists.
  - [ ] The refusal is recorded and the wrap kept.
  - [ ] The admin list exists.
  - [ ] The intent limit is stated.
- **Test plan:** a binding test, a refusal test, a list test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/invite-wrap.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no wrap to misdirect. `INVITE_CODE_LENGTH` (`packages/core/src/groups/invites.ts:15`) bounds a code, not a key.
- **Arabic and RTL:** The list is Arabic.

### ENC-804 An invitee who never signs in

- **Parent / sub-features:** parent ENC-800
- **What it does:** An invite that is never accepted leaves no key and no wrap, and it expires on its own date.
- **Rules and edge cases:**
  - 1. The invite expires at its own time, and the pending wrap record is removed with it.
  - 2. No key material is created for an unaccepted invite, so nothing is left to protect.
  - 3. The inviter sees the invite as expired in the invite list.
  - 4. A test asserts that an expired invite leaves no wrap record.
  - 5. A person who accepts an expired invite gets a stated message and the inviter must send a new one.
  - 6. The new invite is a new record with a new expiry, and the old one stays in the list as expired.
  - 7. The limits say that an unaccepted invite is not a security risk beyond the address being known, and the help says so.
- **Data:** the invite expiry.
- **API and events:** the invite expired event.
- **UI:** The expired state in the invite list.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-800, ENC-801, PRM-806.
- **Acceptance:**
  - [ ] Expiry removes the pending record.
  - [ ] No key is created.
  - [ ] The inviter sees the state.
  - [ ] The no record test exists.
  - [ ] An expired accept gets a message.
  - [ ] A new invite is a new record.
  - [ ] The risk limit is stated.
- **Test plan:** an expiry test, a message test, a list test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/invite-wrap.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: an invitee who never signs in leaves no wrap behind, because none is made. `MAX_ACTIVE_INVITES` (`packages/core/src/groups/invites.ts:11`) bounds how many invites exist at once.
- **Arabic and RTL:** The state is Arabic.

### ENC-805 Withdrawing an invite after the wrap

- **Parent / sub-features:** parent ENC-800
- **What it does:** Withdrawing an invite after the wrap removes the wrap, and the person keeps any item they already opened.
- **Rules and edge cases:**
  - 1. Withdrawal removes the wrap rows and the membership, and the next request is denied.
  - 2. The item keys already unwrapped on their device stay in memory until the session ends, per ENC-772.
  - 3. The withdrawal screen states both facts in two lines.
  - 4. A test asserts that a withdrawn member cannot open a new item.
  - 5. Rotating the item keys is offered in the same screen and is the only way to make the withdrawal complete.
  - 6. The person is not notified of the withdrawal, per PRM-614.
  - 7. The limits say that a person who synced before the withdrawal keeps their local copy, and rotation does not reach it.
- **Data:** the withdrawn wrap record.
- **API and events:** the wrap withdrawn event.
- **UI:** The two line screen.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-800, ENC-772, PRM-614.
- **Acceptance:**
  - [ ] Wraps and membership are removed.
  - [ ] In memory keys last the session.
  - [ ] Both facts are stated.
  - [ ] The new item test exists.
  - [ ] Rotation is offered.
  - [ ] No notice is sent.
  - [ ] The local copy limit is stated.
- **Test plan:** a withdrawal test, a rotation test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/invite-wrap.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no wrap to withdraw. Withdrawing an invite is bounded by `MAX_ACTIVE_INVITES` (`packages/core/src/groups/invites.ts:11`) and `INVITE_MAX_USES` (10).
- **Arabic and RTL:** The two lines are Arabic.

### ENC-806 A wrap made by a person who then leaves

- **Parent / sub-features:** parent ENC-800
- **What it does:** A wrap stays valid after the person who made it leaves, since the wrap is data and not a live grant.
- **Rules and edge cases:**
  - 1. The wrap record keeps the maker's id, so the origin is known.
  - 2. A departing maker does not invalidate the wrap, and the new member keeps reading.
  - 3. The wrap's maker field is shown in the item's details as history.
  - 4. A test asserts that a wrap survives its maker's removal.
  - 5. An admin can remove a wrap, which is a withdrawal of that person's access to the item (ENC-805).
  - 6. Removing a wrap does not rotate the item key, and the screen says so.
  - 7. The limits say that a wrap is a permanent copy of the item key for that person, and only rotation ends it.
- **Data:** the maker on the wrap.
- **API and events:** none.
- **UI:** The maker line in item details.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-800, ENC-805, PRM-781.
- **Acceptance:**
  - [ ] The maker is recorded.
  - [ ] The wrap survives a departure.
  - [ ] The maker line is shown.
  - [ ] The survival test exists.
  - [ ] An admin can remove a wrap.
  - [ ] No rotation follows.
  - [ ] The permanent copy limit is stated.
- **Test plan:** a survival test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/invite-wrap.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no wrap is made by a person who later leaves, so nothing is orphaned.
- **Arabic and RTL:** The maker line is Arabic.

### ENC-807 A new member added to many items at once

- **Parent / sub-features:** parent ENC-800
- **What it does:** Adding a member to a workspace with many encrypted items queues one wrap per item, and the work is visible and bounded.
- **Rules and edge cases:**
  - 1. The wrap queue is one entry per item and is processed in batches by any online key holder.
  - 2. The person sees a count of items still waiting, so a partial wrap is visible.
  - 3. The queue stops after 1000 items in one pass, and the rest waits for the next pass.
  - 4. A test asserts that a queue over 1000 items continues in a second pass.
  - 5. The queue entry is removed when its wrap exists, so a repeated pass does not duplicate.
  - 6. A person whose queue is unfinished can read the wrapped items and not the others.
  - 7. The limits say that a large workspace can take a while to become fully readable for a new member, and the count is the only progress the product shows.
- **Data:** the wrap queue rows.
- **API and events:** the wrap queued event.
- **UI:** The waiting count.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-800, ENC-801, ENC-691.
- **Acceptance:**
  - [ ] One queue entry per item.
  - [ ] A waiting count is shown.
  - [ ] A pass stops at 1000.
  - [ ] The second pass test exists.
  - [ ] Entries are removed on wrap.
  - [ ] Wrapped items are readable.
  - [ ] The progress limit is stated.
- **Test plan:** a queue test, a batch test, a count test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/invite-wrap.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no bulk add of a member to many items. The nearest bounds are `MAX_ACTIVE_INVITES` (`packages/core/src/groups/invites.ts:11`) and `INVITE_MAX_USES` (10).
- **Arabic and RTL:** The count uses Arabic digits.

### ENC-808 A key registration that fails

- **Parent / sub-features:** parent ENC-800
- **What it does:** A failed key registration leaves the person with no published key and a plain state, and the retry is one action.
- **Rules and edge cases:**
  - 1. A failed registration shows one line and a retry, and no key is published.
  - 2. The client keeps its key pair locally across the failure, so a retry publishes the same key.
  - 3. The failure does not block reading plain items, per ENC-801.
  - 4. A test asserts that a failed registration publishes nothing and keeps the local key.
  - 5. Three failures in a row show the sign out and sign in path, since a session problem is the likely cause.
  - 6. The registration is recorded on the device with its result, so a support question can see it.
  - 7. The limits say that a person who cannot register cannot read encrypted items, and no other route exists for them.
- **Data:** the local registration record.
- **API and events:** none.
- **UI:** The one line and the retry.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-801, ENC-560, ENC-556.
- **Acceptance:**
  - [ ] A failure shows a line and a retry.
  - [ ] The key pair survives the failure.
  - [ ] Plain items stay readable.
  - [ ] The no publish test exists.
  - [ ] Three failures show the sign in path.
  - [ ] The result is recorded locally.
  - [ ] The no route limit is stated.
- **Test plan:** a failure test, a retry test, a record test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/invite-wrap.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no key registration to fail. The nearest piece is `KeyRefusal` (`packages/core/src/publicapi/keys.ts:26`), which is about API keys rather than a person's key.
- **Arabic and RTL:** The line is Arabic.

### ENC-809 What an invite wrap cannot promise

- **Parent / sub-features:** parent ENC-800
- **What it does:** The limits are stated, because a wrapped invite sounds like the key is already delivered.
- **Rules and edge cases:**
  - 1. It cannot deliver a key before the person signs in, since the wrap needs their public key.
  - 2. It cannot complete while no key holder is online, and the invite then waits.
  - 3. It cannot be recalled from a device that already unwrapped the key, and rotation is the remedy.
  - 4. It cannot tell a mistaken wrap from a malicious one.
  - 5. It cannot keep one compromised device key from affecting every workspace that account joined.
  - 6. It cannot make a large workspace readable at once, since the queue is bounded per pass.
  - 7. Nothing here weakens a permission check, and a conflict between a faster invite and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the invite help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-800, ENC-805, ENC-807.
- **Acceptance:**
  - [ ] The before sign in limit is stated.
  - [ ] The offline holder limit is stated.
  - [ ] The recall limit is stated.
  - [ ] The intent limit is stated.
  - [ ] The one key limit is stated.
  - [ ] The queue limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for an invite wrap. The nearest bounds are the invite lifetimes (`packages/core/src/groups/invites.ts:7`, 8).
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
