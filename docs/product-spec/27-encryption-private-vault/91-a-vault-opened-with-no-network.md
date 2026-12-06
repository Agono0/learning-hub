# 27.91 A vault opened with no network

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/local-sync/chunks.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-chunks.test.ts` imports it; not driven in a browser.

A person opens the vault on a plane. These entries say what works offline and what waits.

### ENC-900 An offline unlock opens the local copy

- **Parent / sub-features:** children ENC-901 (unlock), ENC-905 (queue), ENC-909 (limits)
- **What it does:** With no network, the vault unlocks against the local encrypted copy and the key it holds, and it shows which copy it opened.
- **Rules and edge cases:**
  - 1. The unlock needs the key, and the local copy holds what the last sync wrote (ENC-560).
  - 2. The screen says offline and the time of the last sync, to the minute.
  - 3. The key check runs locally against the copy's own tag, so a wrong key is refused without a server (ENC-565).
  - 4. A test asserts that an unlock works with the network blocked.
  - 5. A device with no local copy shows a stated line and offers nothing, since there is nothing to open.
  - 6. The unlock records a local event that syncs later, so the device list is still right.
  - 7. The limits say that an offline copy is as old as its last sync, and the time on screen is the only freshness signal.
- **Data:** the last sync time on the local copy.
- **API and events:** none.
- **UI:** The offline banner.
- **Repo placement:** `packages/core/src/vault/offline.ts` (new).
- **Dependencies:** ENC-560, ENC-565, ENC-901.
- **Acceptance:**
  - [ ] Offline unlock works.
  - [ ] The banner shows the last sync time.
  - [ ] The key check is local.
  - [ ] The blocked network test exists.
  - [ ] No copy shows a line.
  - [ ] The unlock is recorded locally.
  - [ ] The freshness limit is stated.
- **Test plan:** an offline test, a wrong key test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a local sync stack exists: `packages/core/src/local-sync/` carries `packages/core/src/local-sync/session.ts`, `packages/core/src/local-sync/protocol.ts`, `packages/core/src/local-sync/protocol-version.ts`, `packages/core/src/local-sync/manifest-adapter.ts`, `packages/core/src/local-sync/merge-adapter.ts`, `packages/core/src/local-sync/chunks.ts`, `packages/core/src/local-sync/lan-transport.ts`, `packages/core/src/local-sync/pairing.ts`, `packages/core/src/local-sync/trust.ts` and `packages/core/src/local-sync/errors.ts`. What it does not carry is an offline unlock: nothing in it reads a vault key, and the sync key path stays in `packages/core/src/sync-crypto.ts`.
- **Arabic and RTL:** The banner is Arabic.

### ENC-901 An offline device that never synced

- **Parent / sub-features:** parent ENC-900
- **What it does:** A device that has never completed a sync cannot open offline, and the screen says so plainly.
- **Rules and edge cases:**
  - 1. The sign in screen checks for a local copy before offering an unlock.
  - 2. With no copy, the screen says the device needs one online sign in first.
  - 3. A test asserts that a fresh device cannot unlock offline.
  - 4. The product does not keep a copy from a partial sync, since a partial copy could miss items silently.
  - 5. A sync that failed halfway leaves no copy and the same line appears.
  - 6. A person can read the account's other devices from memory of the sign in screen, so the line names them.
  - 7. The limits say that a first use needs a network, and the help says so before a trip.
- **Data:** the copy presence flag.
- **API and events:** none.
- **UI:** The sign in line.
- **Repo placement:** `packages/core/src/vault/offline.ts` (new).
- **Dependencies:** ENC-900, ENC-560, ENC-520.
- **Acceptance:**
  - [ ] The copy is checked first.
  - [ ] The line names the need for one online sign in.
  - [ ] The fresh device test exists.
  - [ ] No partial copy is kept.
  - [ ] A failed sync behaves the same.
  - [ ] Other devices are named.
  - [ ] The first use limit is stated.
- **Test plan:** a fresh device test, a partial sync test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-vault.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no state for a device that never synced. The nearest piece is `packages/core/src/local-sync/session.ts` in `packages/core/src/local-sync/`, which opens a session between devices that have met.
- **Arabic and RTL:** The line is Arabic.

### ENC-902 An edit made offline

- **Parent / sub-features:** parent ENC-900
- **What it does:** An edit made offline is stored in a local queue with its item version, and it applies on the next sync if the version still matches.
- **Rules and edge cases:**
  - 1. The queue entry holds the item id, the field changes, the base version, and the time.
  - 2. The entry is encrypted under the vault key before it is written, so the queue is not a plain text cache.
  - 3. On sync, an entry applies when the item's version equals the base version.
  - 4. A test asserts that an offline edit applies on sync.
  - 5. A queue entry that fails its version check becomes a conflict and is not applied (ENC-873).
  - 6. The queue is capped at a stated number of entries, and the oldest is dropped with a report rather than silently.
  - 7. The limits say that an offline edit is not visible to anyone else until the sync, and the item shows a local marker until then.
- **Data:** the local queue.
- **API and events:** none.
- **UI:** The local marker on an item.
- **Repo placement:** `packages/core/src/vault/offline.ts` (new).
- **Dependencies:** ENC-900, ENC-873, ENC-560.
- **Acceptance:**
  - [ ] Four fields are queued.
  - [ ] The queue is encrypted.
  - [ ] The version check applies.
  - [ ] The apply test exists.
  - [ ] A version miss becomes a conflict.
  - [ ] The cap reports drops.
  - [ ] The local marker limit is stated.
- **Test plan:** an apply test, an encryption scan test, a conflict test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-vault.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no offline edit is recorded as such. The nearest piece is `packages/core/src/local-sync/merge-adapter.ts` in `packages/core/src/local-sync/`, which merges what two devices hold rather than what one did offline.
- **Arabic and RTL:** The marker is Arabic.

### ENC-903 Two offline edits of one item

- **Parent / sub-features:** parent ENC-900
- **What it does:** Two queued edits of one item apply in order, and the second fails its version check once the first lands.
- **Rules and edge cases:**
  - 1. The queue is applied in time order, and each entry checks the version it recorded.
  - 2. The second entry therefore fails and becomes a conflict, which is the honest outcome.
  - 3. The conflict view shows both texts, per the conflict rule (ENC-873).
  - 4. A test asserts that the second edit becomes a conflict.
  - 5. The product does not merge two edits of one field, since a merge of secrets is a guess.
  - 6. An edit of a different field of the same item still fails the version check, since the version is per item.
  - 7. The limits say that offline editing of one item on two devices is a conflict by design, and the help says to edit one device at a time.
- **Data:** none new.
- **API and events:** none.
- **UI:** The conflict view.
- **Repo placement:** `packages/core/src/vault/offline.ts` (new).
- **Dependencies:** ENC-902, ENC-873, ENC-900.
- **Acceptance:**
  - [ ] Time order applies.
  - [ ] The second becomes a conflict.
  - [ ] Both texts are shown.
  - [ ] The conflict test exists.
  - [ ] No field merge.
  - [ ] The per item version applies.
  - [ ] The one device limit is stated.
- **Test plan:** an order test, a conflict test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-vault.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no conflict between an offline edit and a later sync, because no vault item carries a version.
- **Arabic and RTL:** The view is Arabic.

### ENC-904 An item created offline

- **Parent / sub-features:** parent ENC-900
- **What it does:** A new item made offline gets a local id, appears in the list, and receives its real id on the first sync.
- **Rules and edge cases:**
  - 1. The local id is a random value with a stated prefix, so it cannot collide with a server id.
  - 2. The item appears in the list with a local marker (ENC-902).
  - 3. On sync the item is created and the local id maps to the real one for the rest of the session.
  - 4. A test asserts that an offline created item gets a real id after a sync.
  - 5. A reference to a local id in another queued edit resolves through the map, so an edit does not point at a dead id.
  - 6. An item created offline cannot be shared until it syncs, since a share needs a real id.
  - 7. The limits say that a local id is not durable, and a copy of it taken before the sync is meaningless.
- **Data:** the local id map.
- **API and events:** none.
- **UI:** The item with the marker.
- **Repo placement:** `packages/core/src/vault/offline.ts` (new).
- **Dependencies:** ENC-902, ENC-900, ENC-902.
- **Acceptance:**
  - [ ] The local id is random with a prefix.
  - [ ] The marker appears.
  - [ ] The map is kept.
  - [ ] The real id test exists.
  - [ ] References resolve.
  - [ ] Sharing waits for the sync.
  - [ ] The not durable limit is stated.
- **Test plan:** an id test, a map test, a share test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-vault.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no staleness warning. The nearest piece is `packages/core/src/local-sync/protocol-version.ts` in `packages/core/src/local-sync/`, which compares protocol versions rather than data age.
- **Arabic and RTL:** The marker is Arabic.

### ENC-905 A queue that grows while offline

- **Parent / sub-features:** parent ENC-900
- **What it does:** The queue shows its size, warns at a stated threshold, and stops accepting new edits at the cap instead of dropping them silently.
- **Rules and edge cases:**
  - 1. The queue's size is shown in the offline banner once it is above zero.
  - 2. At eighty percent of the cap the banner turns to a warning, which is our number.
  - 3. At the cap new edits are refused with a stated line, and the person can discard a queued edit to make room.
  - 4. A test asserts that an edit is refused at the cap.
  - 5. The cap is five hundred entries, which is our number.
  - 6. Discarding a queued edit needs a confirmation, since the edit is the person's work.
  - 7. The limits say that a long offline period can fill the queue, and the cap protects the device's storage.
- **Data:** none new.
- **API and events:** none.
- **UI:** The banner and the warning.
- **Repo placement:** `packages/core/src/vault/offline.ts` (new).
- **Dependencies:** ENC-902, ENC-900, ENC-901.
- **Acceptance:**
  - [ ] The size is shown.
  - [ ] A warning starts at eighty percent.
  - [ ] The cap refuses new edits.
  - [ ] The refusal test exists.
  - [ ] The cap is five hundred.
  - [ ] Discarding needs a confirmation.
  - [ ] The storage limit is stated.
- **Test plan:** a cap test, a warning test, a discard test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-vault.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no queue of offline actions. `packages/core/src/local-sync/chunks.ts` splits transfer sizes and holds no queue of intents.
- **Arabic and RTL:** The banner is Arabic.

### ENC-906 A sync that starts while the queue drains

- **Parent / sub-features:** parent ENC-900
- **What it does:** The queue drains in one pass with a stated order, and a new edit made during the drain waits for the next pass.
- **Rules and edge cases:**
  - 1. The drain applies entries in time order, one at a time, and reports its progress.
  - 2. An edit made during the drain is appended and waits, so the drain's order is stable.
  - 3. A failed entry stops the drain and the rest stay queued, so a failure is not skipped.
  - 4. A test asserts that a failed entry stops the drain.
  - 5. The drain's result names how many applied, how many conflicted, and how many remain.
  - 6. A drain interrupted by a lost network resumes from the first unapplied entry.
  - 7. The limits say that a drain is not atomic across entries, and a partial drain is a normal state with a stated result.
- **Data:** none new.
- **API and events:** the queue drained event.
- **UI:** The drain progress.
- **Repo placement:** `packages/core/src/vault/offline.ts` (new).
- **Dependencies:** ENC-902, ENC-900, ENC-903.
- **Acceptance:**
  - [ ] The drain is in time order.
  - [ ] New edits wait.
  - [ ] A failure stops the drain.
  - [ ] The stop test exists.
  - [ ] The result has three counts.
  - [ ] A resume works.
  - [ ] The not atomic limit is stated.
- **Test plan:** a drain test, a failure test, a resume test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-vault.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no offline read of an item that was never downloaded. Nothing in `packages/core/src/local-sync/` stores an item.
- **Arabic and RTL:** The progress text is Arabic.

### ENC-907 A share made offline

- **Parent / sub-features:** parent ENC-900
- **What it does:** Sharing is refused offline, since a grant needs the server's check and a queued grant would be a check that has not happened.
- **Rules and edge cases:**
  - 1. The share action is not offered offline, and the item says why in one line.
  - 2. A queued share is not a thing the product stores, per the rule that a check happens before a grant (PRM-020).
  - 3. The person can still read and edit, since those need no server for a grant.
  - 4. A test asserts that no share action appears offline.
  - 5. A share attempted through a direct call is refused with a stated line.
  - 6. The line names the network as the reason and not a permission, so a person does not think they lost access.
  - 7. The limits say that offline means no new grants, and the product does not pretend otherwise.
- **Data:** none new.
- **API and events:** none.
- **UI:** The one line.
- **Repo placement:** `packages/core/src/vault/offline.ts` (new).
- **Dependencies:** ENC-900, PRM-020, ENC-902.
- **Acceptance:**
  - [ ] No share action offline.
  - [ ] No queued share exists.
  - [ ] Reading and editing still work.
  - [ ] The absent action test exists.
  - [ ] A direct call is refused.
  - [ ] The line blames the network.
  - [ ] The no grant limit is stated.
- **Test plan:** an absent action test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-vault.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no expiry on an offline session. The nearest piece is the session module above, which has no lifetime constant.
- **Arabic and RTL:** The line is Arabic.

### ENC-908 An offline vault that is locked by policy

- **Parent / sub-features:** parent ENC-900; children ENC-880
- **What it does:** A lock that the product enforces on a shared device still works offline, and a lock that needs the server waits until the network returns.
- **Rules and edge cases:**
  - 1. The idle lock and the hidden tab lock are local and work offline (ENC-882).
  - 2. A lock triggered by a device removal from the account needs the server, so it applies at the next sync.
  - 3. The offline banner says that a remote lock has not been checked since the last sync.
  - 4. A test asserts that the idle lock works offline.
  - 5. The device keeps working until the next sync, and the help says so plainly.
  - 6. A removal queued by another device is applied on the next sync and locks the vault at once.
  - 7. The limits say that a lost device that is offline cannot be locked remotely, and key rotation is the remedy (ENC-600).
- **Data:** none new.
- **API and events:** none.
- **UI:** The banner line.
- **Repo placement:** `packages/core/src/vault/offline.ts` (new).
- **Dependencies:** ENC-900, ENC-882, ENC-886.
- **Acceptance:**
  - [ ] Local locks work offline.
  - [ ] A remote lock waits.
  - [ ] The banner says so.
  - [ ] The local lock test exists.
  - [ ] The wait is explained.
  - [ ] A queued removal locks on sync.
  - [ ] The rotation limit is stated.
- **Test plan:** a lock test, a remote lock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/offline-vault.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no device that stays offline for long enough to matter, as a modelled case.
- **Arabic and RTL:** The line is Arabic.

### ENC-909 What an offline vault cannot promise

- **Parent / sub-features:** parent ENC-900
- **What it does:** The limits are stated, because offline feels like the vault working normally.
- **Rules and edge cases:**
  - 1. It cannot show anything newer than the last sync, and the banner's time is the limit.
  - 2. It cannot grant access, share, or accept an invitation.
  - 3. It cannot apply a remote lock or a device removal until the next sync.
  - 4. It cannot merge two offline edits, and a conflict is the outcome.
  - 5. It cannot keep an unbounded queue, and the cap refuses edits rather than losing them.
  - 6. It cannot open on a device that never synced.
  - 7. Nothing here weakens a permission check, and a conflict between offline convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the offline help.
- **Repo placement:** `packages/core/src/vault/offline.ts` (new).
- **Dependencies:** ENC-900, ENC-907, ENC-908.
- **Acceptance:**
  - [ ] The freshness limit is stated.
  - [ ] The no grant limit is stated.
  - [ ] The remote lock limit is stated.
  - [ ] The merge limit is stated.
  - [ ] The queue limit is stated.
  - [ ] The first use limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for offline use. The nearest bounds are the protocol and chunk modules in `packages/core/src/local-sync/`.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
