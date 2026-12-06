# 27.69 When the clock is wrong

**Baseline recheck, 2026-12-05, main 02520e002e:** 5 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/identity-crypto.ts` exists and the import graph reaches it; `packages/core/tests/identity-crypto.test.ts` imports it; not driven in a browser.

Keys have lifetimes, and lifetimes need a clock. These entries say what the vault does when a device's clock disagrees with the rest.

### ENC-680 A key window that a wrong clock breaks

- **Parent / sub-features:** children ENC-681 (skew), ENC-683 (offline), ENC-689 (limits)
- **What it does:** The vault checks a key's validity window against the local clock and against a known reference, and it reports a disagreement instead of failing silently.
- **Rules and edge cases:**
  - 1. The check compares the local clock with the reference time from the last successful sync and keeps the offset.
  - 2. An offset under five minutes is applied silently, which matches the window the identity keys already use.
  - 3. An offset over five minutes shows a banner naming the offset and asking the person to fix the device clock.
  - 4. A test asserts that a key inside its window verifies with an offset of four minutes.
  - 5. A key outside its window fails with a distinct message that names the clock rather than the key.
  - 6. The offset is stored per device and is not synced, since each device has its own clock.
  - 7. The limits say that the reference time comes from the server the device talked to and is only as good as that link.
- **Data:** the offset per device.
- **API and events:** none.
- **UI:** The banner.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-340, ENC-681.
- **Acceptance:**
  - [ ] The offset is computed against the reference.
  - [ ] Under five minutes is silent.
  - [ ] Over five minutes shows a banner.
  - [ ] The four minute test exists.
  - [ ] A clock failure has its own message.
  - [ ] The offset is per device.
  - [ ] The reference limit is stated.
- **Test plan:** an offset test, a window test, a banner test.
- **Sources:** our design.
- **Baseline:** `[~]` a signed window exists and nothing compares clocks: `SIGNED_REQUEST_WINDOW_MS = 5 * 60_000` (`packages/core/src/identity-crypto.ts:114`) and `JOIN_ASSERTION_MAX_TTL_MS` (117) over the payload builders at 130 and 148. A local-versus-reference comparison does not exist.
- **Arabic and RTL:** The banner is Arabic and the offset uses Arabic digits.

### ENC-681 A clock that is far ahead

- **Parent / sub-features:** parent ENC-680
- **What it does:** A device whose clock runs far ahead is refused for signing and allowed for reading, so a wrong clock does not lock a person out of their own vault.
- **Rules and edge cases:**
  - 1. Reading and decrypting need no valid window, so a far ahead clock still opens local items.
  - 2. Signing and syncing are refused with the clock message until the offset is under five minutes.
  - 3. The refusal names the direction of the error, since ahead and behind need different fixes.
  - 4. A test asserts that decryption succeeds with a clock one day ahead while signing is refused.
  - 5. The vault offers a one tap check that opens the device's own time settings.
  - 6. A device that is far ahead does not push anything, so it cannot stamp items with a future time.
  - 7. The limits say that a person who cannot change the device clock cannot sync from it, and the export path still works (ENC-650).
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal and the time settings link.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-680, ENC-650, ENC-560.
- **Acceptance:**
  - [ ] Reading works with a wrong clock.
  - [ ] Signing and syncing are refused.
  - [ ] The direction is named.
  - [ ] The one day test exists.
  - [ ] The settings link exists.
  - [ ] No push from a far ahead device.
  - [ ] The export path is stated.
- **Test plan:** a read test, a sign refusal test, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/clock-window.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing refuses signing on a clock that runs ahead.
- **Arabic and RTL:** The refusal is Arabic and the direction is stated in words.

### ENC-682 A clock that is far behind

- **Parent / sub-features:** parent ENC-680
- **What it does:** A device whose clock runs behind is treated the same way, with its own message, because the fix is different.
- **Rules and edge cases:**
  - 1. The message says the clock is behind and names the offset.
  - 2. A behind clock can make a valid key look expired, so the vault checks the offset before it reports expiry.
  - 3. A test asserts that a key two hours from expiry verifies with a clock one hour behind, after the offset is applied.
  - 4. A behind clock does not reorder sync, since sync order uses the sequence number and not the clock (ENC-360).
  - 5. The vault does not silently correct a behind clock beyond the five minute window, since a large correction could hide a real expiry.
  - 6. The person can still read, and the export path works.
  - 7. The limits say that the offset cannot be known on a device that has never synced, so the first check waits for a sync.
- **Data:** none new.
- **API and events:** none.
- **UI:** The behind message.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-680, ENC-360, ENC-681
- **Acceptance:**
  - [ ] The behind message names the offset.
  - [ ] Offset is applied before an expiry report.
  - [ ] The one hour test exists.
  - [ ] Sync order uses the sequence number.
  - [ ] No silent correction past five minutes.
  - [ ] Reading and export still work.
  - [ ] The never synced limit is stated.
- **Test plan:** an expiry test, an order test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/clock-window.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing handles a clock that runs behind, and no separate message exists.
- **Arabic and RTL:** The message is Arabic with the offset in Arabic digits.

### ENC-683 A key window that expires while the device is offline

- **Parent / sub-features:** parent ENC-680
- **What it does:** An offline device keeps reading with an expired window, and it cannot extend the window itself.
- **Rules and edge cases:**
  - 1. An expired key window on an offline device still decrypts local items, since the item key is already unwrapped.
  - 2. It cannot unwrap a new item key, and the item shows as waiting for a connection rather than as an error.
  - 3. The device cannot extend its own window, and extension needs a signed request to the reference.
  - 4. A test asserts that a new item is not unwrapped while offline and is unwrapped after a sync.
  - 5. A window that expired more than 30 days ago needs a full unlock rather than an extension (ENC-556).
  - 6. The waiting state is visible on the item and in one line at the top of the list.
  - 7. The limits say that a device kept offline for months may need the recovery key, and that is by design.
- **Data:** none new.
- **API and events:** none.
- **UI:** The waiting state.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-680, ENC-556, ENC-360.
- **Acceptance:**
  - [ ] Local decryption works offline.
  - [ ] A new item key waits.
  - [ ] Extension needs a signed request.
  - [ ] The offline test exists.
  - [ ] Past 30 days needs a full unlock.
  - [ ] The waiting line is shown.
  - [ ] The months offline limit is stated.
- **Test plan:** an offline test, an extension test, a long offline test.
- **Sources:** our design.
- **Baseline:** `[~]` the window exists (`packages/core/src/identity-crypto.ts:114`); reading with an expired window offline and the ban on extending it are not written anywhere.
- **Arabic and RTL:** The waiting line is Arabic.

### ENC-684 A clock changed backwards on purpose

- **Parent / sub-features:** parent ENC-680
- **What it does:** Setting a device clock back does not revive an expired window or a destroyed key, and the vault checks a monotonic counter for its own timers.
- **Rules and edge cases:**
  - 1. The vault keeps a monotonic counter that only moves forward, and it uses that counter for lock and delay timers (ENC-556).
  - 2. A backwards clock does not shorten a lock and does not lengthen one beyond its own limit.
  - 3. A window that expired before the clock change stays expired, since the reference time is kept.
  - 4. A test asserts that moving the clock back by a day does not extend a destroyed key (ENC-580).
  - 5. A monotonic counter that goes backwards, which happens after a restart, is detected and the device is treated as having no counter.
  - 6. The device then needs a sync before it can sign, which restores the reference time.
  - 7. The limits say that a person with full control of the device can reset the counter, and the counter is a guard against mistakes and not against an owner.
- **Data:** the monotonic counter per device.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-680, ENC-556, ENC-580.
- **Acceptance:**
  - [ ] Timers use a monotonic counter.
  - [ ] A backwards clock changes no lock length.
  - [ ] An expired window stays expired.
  - [ ] The destroyed key test exists.
  - [ ] A reset counter is detected.
  - [ ] A sync restores the reference.
  - [ ] The owner control limit is stated.
- **Test plan:** a clock back test, a counter reset test, a lock test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/clock-window.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no monotonic counter for vault timers (a grep for performance.now and monotonic returns no helper).
- **Arabic and RTL:** No user facing text beyond the help, which is Arabic.

### ENC-685 Two devices with clocks that disagree

- **Parent / sub-features:** parent ENC-680
- **What it does:** Ordering between devices uses the sequence number, so a clock difference never reorders edits.
- **Rules and edge cases:**
  - 1. Each change carries a sequence number from the reference, and the local clock is kept as a display value only.
  - 2. A conflict is decided by the sequence number and then by the device id, which is stable and never reused.
  - 3. The item's shown time is the reference time of the accepted change, not the device clock.
  - 4. A test asserts that two changes with a four hour clock difference order by sequence.
  - 5. The item history shows the accepted change and the losing change, with the device name.
  - 6. A device whose clock is far off still contributes changes, and its changes carry the reference time when they sync.
  - 7. The limits say that the shown time for an unsynced local change is the local clock and may be wrong until it syncs.
- **Data:** the sequence number and device id on each change.
- **API and events:** none.
- **UI:** The item history with device names.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-680, ENC-360, ENC-640.
- **Acceptance:**
  - [ ] Order uses the sequence number.
  - [ ] Ties break on the device id.
  - [ ] The shown time is the reference time.
  - [ ] The four hour test exists.
  - [ ] History names the devices.
  - [ ] Off clock devices still contribute.
  - [ ] The local time limit is stated.
- **Test plan:** an ordering test, a tie test, a history test.
- **Sources:** our design.
- **Baseline:** `[~]` ordering uses sequence numbers in the sync envelope (`EncryptedSyncEnvelope`, `packages/core/src/sync-crypto.ts:22`); a per-device clock disagreement path does not exist.
- **Arabic and RTL:** The history is Arabic and device names keep their direction.

### ENC-686 A time stamp that a person cannot edit

- **Parent / sub-features:** parent ENC-680
- **What it does:** A change's time is inside the signed payload, so an edit to the time breaks the signature.
- **Rules and edge cases:**
  - 1. The signed payload includes the change time, the sequence number, and the item id.
  - 2. A changed time fails verification with the integrity message and no clock message, since the clock is not the problem.
  - 3. The verification runs before any merge, so a tampered time cannot win a conflict.
  - 4. A test asserts that a one second edit to the time fails verification.
  - 5. The vault keeps the original signed time and shows it in history, even after a merge.
  - 6. A re-signed change, which is a new change, gets a new time and is recorded as new.
  - 7. The limits say that the signed time proves what the device claimed, not when the change actually happened.
- **Data:** the signed payload.
- **API and events:** none.
- **UI:** The history time.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-680, ENC-640, ENC-560.
- **Acceptance:**
  - [ ] Time, sequence and item id are signed.
  - [ ] An edited time gives the integrity message.
  - [ ] Verification precedes merge.
  - [ ] The one second test exists.
  - [ ] The signed time survives a merge.
  - [ ] A re-signed change is new.
  - [ ] The claim versus fact limit is stated.
- **Test plan:** a tamper test, a merge test, a re-sign test.
- **Sources:** our design.
- **Baseline:** `[~]` the time is inside the signed payload: `identityChallenge(userId, timestamp)` (`packages/core/src/identity-crypto.ts:98`) and `identitySigningPayload` (107), so an edited time breaks the signature.
- **Arabic and RTL:** The integrity message is Arabic.

### ENC-687 A person who travels and changes their clock

- **Parent / sub-features:** parent ENC-680
- **What it does:** A time zone change is not a clock error, and the vault tells the two apart before it shows a banner.
- **Rules and edge cases:**
  - 1. The check compares absolute time and not the displayed local time, so a zone change alone never trips it.
  - 2. A zone change updates the display and the offset record, and no banner appears.
  - 3. A zone change that also moves the clock, which is a manual change, trips the check like any offset.
  - 4. A test asserts that a four hour zone change with a correct clock shows no banner.
  - 5. The offset record keeps the zone name so the banner can say what changed.
  - 6. Item times are stored in absolute time and rendered in the current zone, so history stays ordered.
  - 7. The limits say that a device that sets its clock from a wrong network time server shows a banner the person did not cause.
- **Data:** the offset record with the zone name.
- **API and events:** none.
- **UI:** The banner, only for a real offset.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-680, ENC-685, ENC-650.
- **Acceptance:**
  - [ ] The check uses absolute time.
  - [ ] A zone change shows no banner.
  - [ ] A manual change trips the check.
  - [ ] The zone test exists.
  - [ ] The zone name is recorded.
  - [ ] Item times render in the current zone.
  - [ ] The time server limit is stated.
- **Test plan:** a zone test, a manual change test, a render test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/clock-window.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing tells a time zone change from a clock error.
- **Arabic and RTL:** The banner is Arabic and the zone name stays Latin.

### ENC-688 A key window on a device with no clock

- **Parent / sub-features:** parent ENC-680
- **What it does:** A device with no usable clock, such as a fresh install before any sync, gets a bounded grace window and no signing.
- **Rules and edge cases:**
  - 1. The vault grants a 24 hour grace window from the first launch, measured by the monotonic counter.
  - 2. Within the grace window the device can decrypt with a pasted key and read, and it cannot sign or push.
  - 3. A sync inside the grace window sets the reference time and ends the grace.
  - 4. A test asserts that a device with no reference time cannot sign.
  - 5. After 24 hours without a sync the device shows the clock message and asks for a connection.
  - 6. The grace window is per install and is not extended by reinstall, since the install id is kept where the platform allows it (ENC-556).
  - 7. The limits say that a device that never connects cannot sync, and the export path is the way out (ENC-650).
- **Data:** the install id and the grace start.
- **API and events:** none.
- **UI:** The clock message after the grace.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-680, ENC-556, ENC-650.
- **Acceptance:**
  - [ ] A 24 hour grace applies.
  - [ ] Read works and signing does not.
  - [ ] A sync ends the grace.
  - [ ] The no reference test exists.
  - [ ] After 24 hours the message appears.
  - [ ] Reinstall does not extend it.
  - [ ] The export path is stated.
- **Test plan:** a grace test, a signing test, a reinstall test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/clock-window.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no grace window for a device with no clock.
- **Arabic and RTL:** The message is Arabic.

### ENC-689 What a correct clock cannot promise

- **Parent / sub-features:** parent ENC-680
- **What it does:** The limits are stated, because a clock check sounds like a proof of freshness.
- **Rules and edge cases:**
  - 1. It cannot prove when a change was made, only what the device claimed when it signed.
  - 2. It cannot detect a device whose clock is wrong by less than five minutes, which is inside the applied window.
  - 3. It cannot stop a person with control of their device from setting any clock they like.
  - 4. It cannot keep an offline device in step, and a long offline period ends in a full unlock.
  - 5. It cannot verify a key window for a device that has never reached the reference, which is why the grace window exists.
  - 6. It cannot protect against a reference that is itself wrong, and the reference is only as good as the link to it.
  - 7. Nothing here weakens a permission check, and a conflict between a looser window and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the clock help.
- **Repo placement:** `packages/core/src/identity-crypto.ts` (extend).
- **Dependencies:** ENC-680, ENC-686, ENC-688.
- **Acceptance:**
  - [ ] The claim only limit is stated.
  - [ ] The five minute limit is stated.
  - [ ] The device owner limit is stated.
  - [ ] The offline limit is stated.
  - [ ] The grace reason is stated.
  - [ ] The reference limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits text for this area.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
