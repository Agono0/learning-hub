# 27.99 A secret that burns after one reading

**Baseline recheck, 2026-12-05, main 02520e002e:** 9 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

Some secrets are meant to be read once. These entries say what the product can and cannot enforce.

### ENC-980 A one time secret is deleted by the read

- **Parent / sub-features:** children ENC-981 (item), ENC-985 (read), ENC-989 (limits)
- **What it does:** A person marks an item as one time, and the first successful open deletes the value on the server and on every synced device.
- **Rules and edge cases:**
  - 1. The item carries a one time flag, and the flag is part of the item's encrypted header.
  - 2. The first open that returns the value writes a delete tombstone in the same request, per the delete rule (ENC-920).
  - 3. A test asserts that the second open returns nothing.
  - 4. The delete happens before the value is shown, so a crash between the two does not leave a readable item.
  - 5. The person who created it sees that it was opened and when, and no value.
  - 6. A one time item cannot be edited after creation, since an edit would be a second value.
  - 7. The limits say that a one time item is deleted by the read and not by the reading, and a copy taken during the read survives.
- **Data:** the one time flag.
- **API and events:** the one time item opened event.
- **UI:** The creator's view.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-920, ENC-560, ENC-981.
- **Acceptance:**
  - [ ] The flag is in the header.
  - [ ] The tombstone is written with the read.
  - [ ] The second open test exists.
  - [ ] The delete comes first.
  - [ ] The creator sees the open.
  - [ ] No edit after creation.
  - [ ] The read not reading limit is stated.
- **Test plan:** an open test, a second open test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; the nearest is a link with an expiry (`access/share-link.ts:16`), which does not burn on read.
- **Arabic and RTL:** The view is Arabic.

### ENC-981 A one time secret that a person shares

- **Parent / sub-features:** parent ENC-980
- **What it does:** A one time secret is shared as a link with a token, and the token works once for the first person who opens it.
- **Rules and edge cases:**
  - 1. The link carries a token that names the item and expires in twenty four hours, which is our number.
  - 2. The token is checked and consumed in the same request that deletes the value.
  - 3. A test asserts that a second use of the token returns nothing.
  - 4. The link does not name the item, so a person who sees the link learns nothing from it.
  - 5. The recipient needs no account, since a one time secret is often for someone outside the workspace.
  - 6. The creator sees one line naming the open time and no recipient identity beyond the token's first use.
  - 7. The limits say that the first opener is not necessarily the intended person, and a forwarded link hands the secret on.
- **Data:** the token record.
- **API and events:** the one time link created event.
- **UI:** The link and the creator's line.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-980, ENC-675, ENC-937.
- **Acceptance:**
  - [ ] The token expires in a day.
  - [ ] The token is consumed once.
  - [ ] The second use test exists.
  - [ ] The link names nothing.
  - [ ] No account is needed.
  - [ ] The creator sees the open time.
  - [ ] The forwarded link limit is stated.
- **Test plan:** a token test, a second use test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; `share-link.ts:75` resolves a link and records no read.
- **Arabic and RTL:** The line is Arabic.

### ENC-982 A one time secret that is never opened

- **Parent / sub-features:** parent ENC-980
- **What it does:** An unopened one time secret is deleted when its expiry passes, and the creator is told once.
- **Rules and edge cases:**
  - 1. The expiry is seven days by default, which is our number, and the creator can choose a shorter one.
  - 2. At expiry the value is deleted with a tombstone, whether or not the link was used.
  - 3. A test asserts that an unopened secret is deleted at expiry.
  - 4. The creator gets one line saying it expired unopened.
  - 5. A creator can delete an unopened one time secret early, per the delete rule (ENC-920).
  - 6. The expiry is shown to the creator and not to the recipient, since the recipient's link already carries its own expiry.
  - 7. The limits say that an unopened secret is a secret that never arrived, and the creator's line is how they know.
- **Data:** the expiry time.
- **API and events:** the one time item expired event.
- **UI:** The expiry field and the line.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-980, ENC-920, ENC-981.
- **Acceptance:**
  - [ ] Seven days is the default.
  - [ ] Expiry deletes the value.
  - [ ] The expiry test exists.
  - [ ] One line goes to the creator.
  - [ ] An early delete works.
  - [ ] The expiry is creator only.
  - [ ] The never arrived limit is stated.
- **Test plan:** an expiry test, an early delete test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; no expiry timer exists on a secret.
- **Arabic and RTL:** The field is Arabic.

### ENC-983 A one time secret read on a device that then goes offline

- **Parent / sub-features:** parent ENC-980
- **What it does:** A read that completes deletes the value everywhere, and a device that misses the tombstone drops the value at its next sync.
- **Rules and edge cases:**
  - 1. The delete tombstone is written by the server before the value is returned, so the server copy is gone first.
  - 2. A device that was offline during the read keeps its local copy until its next sync, and then drops it.
  - 3. A test asserts that an offline device drops the value at its next sync.
  - 4. The device's copy is under the vault key, so a person who can read it locally has already unlocked the vault.
  - 5. The creator's view says that a device may still hold a copy until it syncs, in one line.
  - 6. The product does not attempt a remote wipe of a device's local copy, since a wipe path on a vault is a risk (ENC-886).
  - 7. The limits say that a one time secret can live on an unsynced device, and the line is the honest statement.
- **Data:** none new.
- **API and events:** none.
- **UI:** The creator's line.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-980, ENC-920, ENC-886.
- **Acceptance:**
  - [ ] The tombstone comes before the value.
  - [ ] A device drops it on sync.
  - [ ] The offline test exists.
  - [ ] The local copy needs an unlock.
  - [ ] The line appears.
  - [ ] No remote wipe exists.
  - [ ] The unsynced device limit is stated.
- **Test plan:** an offline test, a line test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; `vault/sync.ts:34` carries no read receipt.
- **Arabic and RTL:** The line is Arabic.

### ENC-984 A one time secret that a person copies

- **Parent / sub-features:** parent ENC-980
- **What it does:** Copying a one time secret is allowed, and the item says that a copy is a second copy the delete cannot reach.
- **Rules and edge cases:**
  - 1. The reveal screen carries one line saying that a copy outlives the one time item.
  - 2. The copy action is available, since a person often needs to paste the value somewhere (ENC-890).
  - 3. A test asserts that the copy line appears before the value.
  - 4. The copy event is recorded, per the clipboard rule (ENC-890).
  - 5. A person can turn copying off for their own one time items, and the recipient then reads only.
  - 6. The product does not block a screenshot, per the capture rule (ENC-913).
  - 7. The limits say that a one time secret protects against a stored copy in the vault and not against a copy a person makes.
- **Data:** none new.
- **API and events:** none.
- **UI:** The line and the copy action.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-980, ENC-890, ENC-913.
- **Acceptance:**
  - [ ] The line appears first.
  - [ ] Copy is allowed.
  - [ ] The line test exists.
  - [ ] The copy event is recorded.
  - [ ] A creator can turn copy off.
  - [ ] No screenshot block is claimed.
  - [ ] The copy limit is stated.
- **Test plan:** a line test, a copy test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; `private-vault/clipboard.ts:17` clears after thirty seconds and cannot burn an item.
- **Arabic and RTL:** The line is Arabic.

### ENC-985 A one time secret with two recipients

- **Parent / sub-features:** parent ENC-980
- **What it does:** A one time secret has one recipient path, and two people need two items, since a shared one time secret is a race.
- **Rules and edge cases:**
  - 1. The item's recipient field takes one address, and a second address is refused with a stated line.
  - 2. The refusal offers to create two items with the same value in one action.
  - 3. A test asserts that a second address is refused.
  - 4. Two items are independent, so the first read deletes one and not the other.
  - 5. The two items' tokens differ, so a forwarded link opens only one.
  - 6. The creator's view lists both items and their opens.
  - 7. The limits say that a one time secret for a group is a queue, and the product refuses to build one.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal and the two item action.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-980, ENC-981, ENC-984.
- **Acceptance:**
  - [ ] One address is accepted.
  - [ ] The refusal offers two items.
  - [ ] The refusal test exists.
  - [ ] The items are independent.
  - [ ] The tokens differ.
  - [ ] Both are listed.
  - [ ] The queue limit is stated.
- **Test plan:** a refusal test, a two item test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; `access/ceiling.ts` caps a share and knows nothing of recipients.
- **Arabic and RTL:** The refusal is Arabic.

### ENC-986 A one time secret whose read fails partway

- **Parent / sub-features:** parent ENC-980
- **What it does:** A read that fails after the delete has happened leaves the secret deleted, and the creator is told that it was consumed.
- **Rules and edge cases:**
  - 1. The delete and the value's return are one request, and a failure after the delete loses the value.
  - 2. The product accepts the loss, since the alternative is a value that survives a failed read, per the delete first rule (ENC-980).
  - 3. A test asserts that a failed read leaves no value.
  - 4. The creator sees one line saying the secret was consumed by a read that failed.
  - 5. The creator can create a new item with a new value, which is the only remedy.
  - 6. The failure is recorded on the item with the time.
  - 7. The limits say that a network failure can burn a one time secret, and the help says so before creation.
- **Data:** none new.
- **API and events:** the one time read failed event.
- **UI:** The creator's line.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-980, ENC-983, ENC-920.
- **Acceptance:**
  - [ ] The loss is accepted by design.
  - [ ] The delete first rule holds.
  - [ ] The failed read test exists.
  - [ ] The creator sees one line.
  - [ ] A new item is the remedy.
  - [ ] The failure is recorded.
  - [ ] The network burn limit is stated.
- **Test plan:** a failed read test, a line test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; no partial-read state exists.
- **Arabic and RTL:** The line is Arabic.

### ENC-987 A one time secret in a workspace

- **Parent / sub-features:** parent ENC-980; children PRM-050
- **What it does:** A one time secret can be created inside a workspace folder, and its grants decide who may open it, with the one time flag on top.
- **Rules and edge cases:**
  - 1. The item's grants govern who can open it, per the folder rule (PRM-050).
  - 2. The first person with access who opens it consumes it, and the others find it gone.
  - 3. A test asserts that a second person with access finds it gone.
  - 4. The item's activity shows one line naming the open, so a person who found it gone can see why.
  - 5. The creator can name one person as the intended reader, which narrows the grants to that person (PRM-950).
  - 6. The item's name stays in the folder after the read, since the tombstone removes the value and not the name.
  - 7. The limits say that a one time item in a shared folder is a first come first served secret, and the intended reader field is how a creator narrows it.
- **Data:** none new.
- **API and events:** none.
- **UI:** The activity line.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-980, PRM-050, PRM-950.
- **Acceptance:**
  - [ ] Grants govern the open.
  - [ ] The first opener consumes it.
  - [ ] The second person test exists.
  - [ ] The activity line appears.
  - [ ] An intended reader narrows it.
  - [ ] The name stays.
  - [ ] The first come limit is stated.
- **Test plan:** a grants test, a second person test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; a workspace role (`access/effective-role.ts`) is not a one-time grant.
- **Arabic and RTL:** The line is Arabic.

### ENC-988 A one time secret that a person wants to see twice

- **Parent / sub-features:** parent ENC-980
- **What it does:** The product offers no second read, and the reveal screen says that the value cannot be shown again.
- **Rules and edge cases:**
  - 1. The reveal screen carries one line saying the value will not be shown again, and the person confirms before the read.
  - 2. The confirm is one press, so a person cannot open the item by accident.
  - 3. A test asserts that the read needs the confirm.
  - 4. The value is shown once, and a refresh shows the deleted state.
  - 5. The product does not offer a peek or a partial read, since a partial read would be a read.
  - 6. A person who needs two reads creates a normal item instead, and the help says so.
  - 7. The limits say that one read is the point, and the confirm is the guard against a mistake.
- **Data:** none new.
- **API and events:** none.
- **UI:** The confirm.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-980, ENC-984, ENC-986.
- **Acceptance:**
  - [ ] The line appears before the read.
  - [ ] One press confirms.
  - [ ] The confirm test exists.
  - [ ] A refresh shows the deleted state.
  - [ ] No peek exists.
  - [ ] The normal item path is named.
  - [ ] The guard limit is stated.
- **Test plan:** a confirm test, a refresh test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; no second-read refusal exists.
- **Arabic and RTL:** The confirm is Arabic.

### ENC-989 What a one time secret cannot promise

- **Parent / sub-features:** parent ENC-980
- **What it does:** The limits are stated, because burning after reading sounds absolute.
- **Rules and edge cases:**
  - 1. It cannot stop a copy, a screenshot, or a photograph of the value during the one read.
  - 2. It cannot reach a copy on an unsynced device before that device syncs.
  - 3. It cannot guarantee that the first opener is the intended person.
  - 4. It cannot survive a failed read, and a network failure can burn the value.
  - 5. It cannot serve two recipients, and two people need two items.
  - 6. It cannot be shown twice, and there is no peek.
  - 7. Nothing here weakens a permission check, and a conflict between a one time convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the one time help.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-980, ENC-983, ENC-985.
- **Acceptance:**
  - [ ] The copy limit is stated.
  - [ ] The unsynced device limit is stated.
  - [ ] The first opener limit is stated.
  - [ ] The failed read limit is stated.
  - [ ] The two recipient limit is stated.
  - [ ] The no second read limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` no limits copy for a one time secret.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
