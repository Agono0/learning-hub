# 27.82 Splitting a secret into shares

**Baseline recheck, 2026-12-05, main 02520e002e:** 9 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/groups/invites.ts` exists and the import graph reaches it; `packages/core/tests/groups-invites.test.ts` imports it; not driven in a browser.

Some secrets are too important for one person to hold. These entries say how the vault splits one and what it will not do with the pieces.

### ENC-810 A secret split so that three of five can rebuild it

- **Parent / sub-features:** children ENC-811 (threshold), ENC-814 (storage), ENC-819 (limits)
- **What it does:** A person can split a secret into shares where a stated number of them rebuild it and fewer reveal nothing.
- **Rules and edge cases:**
  - 1. The split takes a threshold and a share count, with the threshold at most the share count and both between 2 and 9.
  - 2. The shares are computed on the person's device and the whole secret is never sent anywhere.
  - 3. Fewer shares than the threshold reveal nothing about the secret, which is the property the split is for.
  - 4. A test asserts that any two of a three of five split produce no secret.
  - 5. The rebuild takes exactly the threshold shares and refuses to try with fewer.
  - 6. The split is recorded with the threshold, the count, and the labels the person gave the shares, and not the shares.
  - 7. The limits say that the shares are the secret in pieces, and anyone who gathers enough of them has it.
- **Data:** the split record with threshold and labels.
- **API and events:** the secret split event.
- **UI:** The split screen with threshold and count.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-556, ENC-811.
- **Acceptance:**
  - [ ] Bounds are 2 to 9 and threshold at most count.
  - [ ] Shares are computed locally.
  - [ ] Fewer than the threshold reveal nothing.
  - [ ] The two of five test exists.
  - [ ] Rebuild needs the threshold.
  - [ ] The record holds labels and not shares.
  - [ ] The pieces limit is stated.
- **Test plan:** a split test, a below threshold test, a record test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-shares.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no secret sharing. `shamir|thresholdShare|splitSecret|secretSharing` returns 0 files across `packages/core/src` and `apps/web/src`. The nearest pieces are the derivation (`deriveAesKey`, `packages/core/src/sync-crypto.ts:92`) and the key ring wrap (`packages/core/src/private-vault/key-ring.ts:27`), both single-party.
- **Arabic and RTL:** The split screen is Arabic.

### ENC-811 Choosing the threshold

- **Parent / sub-features:** parent ENC-810
- **What it does:** The screen explains what a threshold means in one sentence and shows the consequence of losing shares.
- **Rules and edge cases:**
  - 1. The sentence states that losing more than the count minus the threshold shares loses the secret.
  - 2. The screen shows the number of shares that can be lost, computed from the two values.
  - 3. A threshold of one is not offered, since one share would be the secret.
  - 4. A test asserts that a threshold of one is refused.
  - 5. A count equal to the threshold is allowed and means every share is needed.
  - 6. The default is three of five, and the person can change both values before the split.
  - 7. The limits say that a split cannot be changed later without rebuilding the secret and splitting it again.
- **Data:** none.
- **API and events:** none.
- **UI:** The one sentence and the loss count.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-810, ENC-556, ENC-812.
- **Acceptance:**
  - [ ] The sentence states the loss rule.
  - [ ] The loss count is computed.
  - [ ] A threshold of one is refused.
  - [ ] The refusal test exists.
  - [ ] Count equal to threshold is allowed.
  - [ ] The default is three of five.
  - [ ] The no change limit is stated.
- **Test plan:** a threshold test, a loss count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-shares.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no threshold to choose, because nothing is split.
- **Arabic and RTL:** The sentence is Arabic with Arabic digits.

### ENC-812 Where the shares are kept

- **Parent / sub-features:** parent ENC-810
- **What it does:** A share can be saved to a file or held in another person's vault, and the product never keeps all of them.
- **Rules and edge cases:**
  - 1. Each share is offered as a download and as a vault item for a person who is not the splitter.
  - 2. The product refuses to keep more than one share of a split in one vault, since one vault with enough shares is one place to lose.
  - 3. A share held in a vault is encrypted like any item, under that vault's key.
  - 4. A test asserts that a second share cannot be added to the same vault.
  - 5. The splitter can name each holder in the record, so a later rebuild knows who to ask.
  - 6. The record names holders and not which share is which, since that mapping would help an attacker.
  - 7. The limits say that a holder can lose their share, and the split's loss count is the only margin.
- **Data:** the holder labels on the record.
- **API and events:** the share stored event.
- **UI:** The share delivery screen.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-810, ENC-811, ENC-020.
- **Acceptance:**
  - [ ] Two delivery paths exist.
  - [ ] One share per vault is enforced.
  - [ ] A stored share is encrypted.
  - [ ] The one per vault test exists.
  - [ ] Holders are named.
  - [ ] No share to holder mapping is stored.
  - [ ] The loss margin limit is stated.
- **Test plan:** a delivery test, a one per vault test, a record test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-shares.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no shares to keep. The nearest piece is the key ring's own storage (`packages/core/src/private-vault/key-ring.ts:27`), which keeps one wrapped key rather than parts of one.
- **Arabic and RTL:** The delivery screen is Arabic.

### ENC-813 Rebuilding a split secret

- **Parent / sub-features:** parent ENC-810
- **What it does:** The rebuild takes the threshold shares, rebuilds on one device, and shows the secret once.
- **Rules and edge cases:**
  - 1. The rebuild screen takes shares one at a time and shows how many more are needed.
  - 2. The rebuilt secret is shown once and is not stored in the vault unless the person saves it.
  - 3. A wrong or mismatched share is refused with a stated error and does not count toward the threshold.
  - 4. A test asserts that a wrong share is refused and the needed count stays the same.
  - 5. The rebuild is recorded with the time, the actor, and the labels used, and not the secret.
  - 6. The person is offered the save action with one line about where it will be stored.
  - 7. The limits say that a rebuild on a compromised device exposes the secret, and the product cannot tell.
- **Data:** the rebuild record.
- **API and events:** the secret rebuilt event.
- **UI:** The needed count.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-810, ENC-812, ENC-556.
- **Acceptance:**
  - [ ] The needed count is shown.
  - [ ] The secret shows once.
  - [ ] A wrong share is refused.
  - [ ] The wrong share test exists.
  - [ ] The record has no secret.
  - [ ] The save action is offered.
  - [ ] The compromised device limit is stated.
- **Test plan:** a rebuild test, a wrong share test, a record test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-shares.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing rebuilds a secret from parts. `deriveAesKey` (`packages/core/src/sync-crypto.ts:92`) derives from one passphrase and one salt.
- **Arabic and RTL:** The screen is Arabic.

### ENC-814 A share that a holder cannot find

- **Parent / sub-features:** parent ENC-810
- **What it does:** A holder who loses their share is recorded as lost, and the split shows whether the remaining shares still reach the threshold.
- **Rules and edge cases:**
  - 1. The split record tracks each holder as available or lost, and only the splitter can mark one lost.
  - 2. The screen shows the remaining count against the threshold in one line.
  - 3. When the remaining count falls below the threshold, the split shows as unrecoverable and the secret is still not readable.
  - 4. A test asserts that marking a share lost updates the remaining count.
  - 5. A splitter cannot mark a share lost to skip asking a holder, and the mark needs a reason line.
  - 6. The secret itself is not deleted when a split becomes unrecoverable, since the splitter may still hold it elsewhere.
  - 7. The limits say that a lost share can turn up later, and the mark can be reversed by the splitter.
- **Data:** the holder states.
- **API and events:** the share marked lost event.
- **UI:** The remaining count line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-810, ENC-812, ENC-813.
- **Acceptance:**
  - [ ] Holders are tracked as available or lost.
  - [ ] The remaining count is shown.
  - [ ] Below the threshold shows unrecoverable.
  - [ ] The count test exists.
  - [ ] A reason line is required.
  - [ ] The secret is not deleted.
  - [ ] The reversal limit is stated.
- **Test plan:** a lost share test, a count test, a reversal test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-shares.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no share exists to be lost.
- **Arabic and RTL:** The line is Arabic.

### ENC-815 A split secret that is a vault key

- **Parent / sub-features:** parent ENC-810
- **What it does:** A vault recovery key can be split, and the product treats that split as the workspace's custody arrangement rather than a personal one.
- **Rules and edge cases:**
  - 1. A workspace recovery key can be split only by the custody screen, which sets the threshold and the holders (ENC-791).
  - 2. A personal vault key can be split by its owner, and the split is recorded on the vault.
  - 3. The split of a vault key cannot be undone without rebuilding the key and re-wrapping every item, which the screen states.
  - 4. A test asserts that a workspace recovery split needs the custody screen.
  - 5. The personal split does not make the vault readable by anyone else until they also have an item wrap.
  - 6. The record names the vault and the threshold, and the holders see only their own share.
  - 7. The limits say that a split vault key plus a wrap is full access, and the product does not separate the two.
- **Data:** the split on the vault record.
- **API and events:** the vault key split event.
- **UI:** The custody screen and the vault screen.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-810, ENC-791, ENC-020.
- **Acceptance:**
  - [ ] Workspace splits use the custody screen.
  - [ ] A personal split is recorded.
  - [ ] The re-wrap cost is stated.
  - [ ] The custody test exists.
  - [ ] No access without a wrap.
  - [ ] Holders see their own share only.
  - [ ] The combined access limit is stated.
- **Test plan:** a custody test, a personal split test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-shares.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no split of a vault key. The key ring wraps one key per vault (`packages/core/src/private-vault/key-ring.ts:27`) and never divides it.
- **Arabic and RTL:** The screens are Arabic.

### ENC-816 A split made on a device that is lost

- **Parent / sub-features:** parent ENC-810
- **What it does:** Losing the device that made the split loses the record but not the shares, and the rebuild still works from the shares alone.
- **Rules and edge cases:**
  - 1. The split record is stored in the vault, so it survives the device.
  - 2. The shares are held outside the splitter's vault by design, so a lost device does not lose them.
  - 3. A rebuild needs the shares and not the record, and the record only names the holders.
  - 4. A test asserts that a rebuild works with a record that names no available holders.
  - 5. A splitter who loses the device can still mark holders lost from another device after signing in.
  - 6. The secret itself is not in the vault after a split unless the person saved it, and the screen says so before the split.
  - 7. The limits say that a person who splits a secret and keeps no copy relies entirely on the holders, and the product says that plainly.
- **Data:** none new.
- **API and events:** none.
- **UI:** The pre split line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-810, ENC-812, ENC-813.
- **Acceptance:**
  - [ ] The record survives the device.
  - [ ] Shares are held outside the splitter's vault.
  - [ ] A rebuild needs shares only.
  - [ ] The rebuild test exists.
  - [ ] Lost marks work from another device.
  - [ ] The pre split line appears.
  - [ ] The holder reliance limit is stated.
- **Test plan:** a device loss test, a rebuild test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-shares.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no split is made on a device, so a lost device loses no share.
- **Arabic and RTL:** The line is Arabic.

### ENC-817 A share delivered to someone who is not a member

- **Parent / sub-features:** parent ENC-810
- **What it does:** A share can go to a person outside the workspace, and that person does not need an account to hold it.
- **Rules and edge cases:**
  - 1. The share is a file, so a holder outside the workspace needs no account.
  - 2. The record names the holder by a label the splitter writes, and no address is required.
  - 3. The product does not send the share by email, since the splitter delivers it and the product does not hold the address.
  - 4. A test asserts that a share can be downloaded with no recipient address.
  - 5. The delivery screen warns once that the file is a piece of a secret and to hand it over in person or over a channel the person trusts.
  - 6. The holder's identity is not verified, and the label is the only record.
  - 7. The limits say that a misdelivered share cannot be recalled, and the splitter must rebuild and split again.
- **Data:** the holder label.
- **API and events:** none.
- **UI:** The delivery warning.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-812, ENC-810, ENC-742.
- **Acceptance:**
  - [ ] No account is needed.
  - [ ] No address is required.
  - [ ] The product sends nothing.
  - [ ] The download test exists.
  - [ ] The warning appears once.
  - [ ] No identity verification.
  - [ ] The misdelivery limit is stated.
- **Test plan:** a download test, a warning test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-shares.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no share is delivered to anyone. The nearest piece is the invite path (`packages/core/src/groups/invites.ts:7`), which delivers membership rather than key material.
- **Arabic and RTL:** The warning is Arabic.

### ENC-818 A split that someone asks to inspect

- **Parent / sub-features:** parent ENC-810
- **What it does:** An auditor can see that a split exists with its threshold and holder labels, and cannot see a share or the secret.
- **Rules and edge cases:**
  - 1. The split record is readable by the splitter and by a workspace admin for a workspace secret.
  - 2. An admin sees the threshold, the count, and the labels, and no share.
  - 3. An admin cannot rebuild the secret, since they hold no share.
  - 4. A test asserts that an admin view has no share content.
  - 5. The view is recorded, since inspecting a custody arrangement is a sensitive act (ENC-808 has the history case).
  - 6. A personal split is not visible to an admin at all, since it is not the workspace's.
  - 7. The limits say that the record proves a split happened and not that the holders still have their pieces.
- **Data:** the view record.
- **API and events:** the split viewed event.
- **UI:** The admin split view.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-810, ENC-815, PRM-020.
- **Acceptance:**
  - [ ] Admins see a workspace split.
  - [ ] No share is shown.
  - [ ] No rebuild is possible.
  - [ ] The no share test exists.
  - [ ] Viewing is recorded.
  - [ ] Personal splits are hidden.
  - [ ] The proof limit is stated.
- **Test plan:** an admin view test, a scan test, a record test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/secret-shares.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing to inspect, because no share is created.
- **Arabic and RTL:** The view is Arabic.

### ENC-819 What splitting cannot promise

- **Parent / sub-features:** parent ENC-810
- **What it does:** The limits are stated, because splitting sounds like the secret is now safe from any one person.
- **Rules and edge cases:**
  - 1. It cannot stop enough holders from gathering and rebuilding the secret together.
  - 2. It cannot verify that a holder still has their share, since a share is outside the product.
  - 3. It cannot recall a share that was delivered to the wrong person.
  - 4. It cannot protect a rebuild on a compromised device.
  - 5. It cannot change a threshold without a rebuild and a new split.
  - 6. It cannot make a lost share reappear, and the loss margin is the only slack.
  - 7. Nothing here weakens a permission check, and a conflict between easier recovery and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the splitting help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-810, ENC-814, ENC-817.
- **Acceptance:**
  - [ ] The gathering limit is stated.
  - [ ] The holder verification limit is stated.
  - [ ] The recall limit is stated.
  - [ ] The device limit is stated.
  - [ ] The threshold change limit is stated.
  - [ ] The lost share limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for splitting. The nearest bounds are the invite lifetimes (`packages/core/src/groups/invites.ts:7`, 8), which bound membership.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
