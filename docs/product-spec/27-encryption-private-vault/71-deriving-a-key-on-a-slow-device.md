# 27.71 Deriving a key on a slow device

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/identity-crypto.ts` exists and the import graph reaches it; `packages/core/tests/identity-crypto.test.ts` imports it; not driven in a browser.

Key derivation is deliberately expensive, and some devices are slow. These entries say what the vault does with the wait, and where it refuses to trade cost for speed.

### ENC-700 The cost is fixed and the wait is shown

- **Parent / sub-features:** children ENC-701 (progress), ENC-704 (cancel), ENC-709 (limits)
- **What it does:** The vault runs the full derivation cost on every device and shows an honest estimate of the wait instead of reducing the work.
- **Rules and edge cases:**
  - 1. The cost is the same everywhere: 210,000 PBKDF2 iterations for the sync key today.
  - 2. The unlock screen shows a spinner with the expected range, measured from this device's last unlock.
  - 3. A device that has never unlocked shows a range taken from a fixed table by platform, marked as an estimate.
  - 4. A test asserts that no code path reduces the iteration count for a slow device.
  - 5. The derivation runs off the main thread, so the interface stays responsive while it works.
  - 6. The estimate updates after each unlock and is stored per device.
  - 7. The limits say that the cost protects a stolen file, so a device that cannot pay it will be slow, and the product accepts that.
- **Data:** the measured duration per device.
- **API and events:** none.
- **UI:** The spinner with a range.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-556, ENC-701.
- **Acceptance:**
  - [ ] The cost is the same on every device.
  - [ ] The range comes from the last unlock.
  - [ ] A first unlock shows a table estimate.
  - [ ] The no reduction test exists.
  - [ ] The work runs off the main thread.
  - [ ] The estimate is stored per device.
  - [ ] The slow device limit is stated.
- **Test plan:** a cost test, an estimate test, a thread test.
- **Sources:** our design.
- **Baseline:** `[~]` the cost is fixed and nothing shows it: `DEFAULT_PBKDF2_ITERATIONS` 210,000 at `packages/core/src/sync-crypto.ts:19`, used for both key-ring slots, with `MAX_ITERATIONS` 2,000,000 at `packages/core/src/private-vault/key-ring.ts:22` and `MIN_ITERATIONS` 10,000 at `packages/core/src/private-vault/vault-key.ts:23`. No estimate, no progress line and no measurement exists.
- **Arabic and RTL:** The estimate text uses Arabic digits.

### ENC-701 What the wait is made of

- **Parent / sub-features:** parent ENC-700
- **What it does:** The progress line says which stage the unlock is in, so a long wait is legible rather than a frozen screen.
- **Rules and edge cases:**
  - 1. There are three named stages: reading the wrapped key, deriving, and unwrapping.
  - 2. Deriving is the long one and shows a spinner without a percentage, since a percentage would be a guess.
  - 3. A stage that takes over 20 seconds shows one line saying it is still working.
  - 4. A test asserts that the three stages are shown in order.
  - 5. The stage names are short and are the same in every place the unlock appears.
  - 6. A failure names the stage that failed, which is what a support question needs.
  - 7. The limits say that a percentage would be wrong on a device whose load changes, so the product does not show one.
- **Data:** none.
- **API and events:** none.
- **UI:** The stage line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-700, ENC-556, ENC-560.
- **Acceptance:**
  - [ ] Three stages are named.
  - [ ] Deriving has no percentage.
  - [ ] Over 20 seconds shows a line.
  - [ ] The order test exists.
  - [ ] Names are identical everywhere.
  - [ ] A failure names the stage.
  - [ ] The percentage limit is stated.
- **Test plan:** a stage test, a slow stage test, a failure test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-derivation-wait.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: `deriveAesKey` in `packages/core/src/sync-crypto.ts` is one `subtle.deriveKey` call with no stage reporting, so a long wait has nothing to show.
- **Arabic and RTL:** Stage names are Arabic words.

### ENC-702 A device that gives up partway

- **Parent / sub-features:** parent ENC-700
- **What it does:** A derivation that runs out of memory or is killed leaves nothing behind and reports a plain failure.
- **Rules and edge cases:**
  - 1. The derivation holds one key sized buffer and no plaintext, so memory use is small and a kill is about the device's state, not the vault.
  - 2. A killed derivation leaves no partial key, and the next attempt starts clean.
  - 3. The failure message names the device as the likely cause and offers a retry.
  - 4. A test asserts that an interrupted derivation writes nothing to storage.
  - 5. A device that fails three times in a row shows the recovery key path (ENC-670).
  - 6. The failure count resets after a successful unlock.
  - 7. The limits say that a device which cannot finish the derivation at all needs another device, and the product cannot help it unlock.
- **Data:** the failure count.
- **API and events:** none.
- **UI:** The failure message with a retry.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-700, ENC-670, ENC-556.
- **Acceptance:**
  - [ ] Memory use is one buffer.
  - [ ] A kill leaves no partial key.
  - [ ] The message names the device and offers a retry.
  - [ ] The no write test exists.
  - [ ] Three failures offer the recovery path.
  - [ ] The count resets on success.
  - [ ] The cannot unlock limit is stated.
- **Test plan:** a kill test, a retry test, a recovery offer test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-derivation-wait.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: a derivation that cannot run throws (`deriveAesKey` throws when `crypto.subtle` is missing, `packages/core/src/sync-crypto.ts`), and nothing clears state or reports a plain failure.
- **Arabic and RTL:** The message is Arabic.

### ENC-703 A device that is slow because it is busy

- **Parent / sub-features:** parent ENC-700
- **What it does:** The vault does not lower its cost when the device is under load, and it says the wait may be longer.
- **Rules and edge cases:**
  - 1. A derivation that exceeds three times the device's stored estimate shows one line about the device being busy.
  - 2. The line does not suggest lowering the cost, since there is no setting for it.
  - 3. A slow derivation does not lower the stored estimate, which is taken from the fastest recent run.
  - 4. A test asserts that a slow run does not change the iteration count or the stored estimate downward.
  - 5. The unlock completes at the same cost regardless of load, so a busy device is slower and not weaker.
  - 6. The line is shown once per unlock and not per stage.
  - 7. The limits say that a device with a low battery may take much longer, and the vault does not change its behaviour on battery.
- **Data:** the stored estimate from the fastest recent run.
- **API and events:** none.
- **UI:** The busy line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-700, ENC-701, ENC-556.
- **Acceptance:**
  - [ ] Over three times the estimate shows the line.
  - [ ] No setting lowers the cost.
  - [ ] The estimate is not lowered by a slow run.
  - [ ] The unchanged cost test exists.
  - [ ] Load changes the wait only.
  - [ ] One line per unlock.
  - [ ] The battery limit is stated.
- **Test plan:** a slow run test, an estimate test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-derivation-wait.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: nothing reads device load, and no copy exists for a longer wait.
- **Arabic and RTL:** The busy line is Arabic.

### ENC-704 Cancelling an unlock

- **Parent / sub-features:** parent ENC-700
- **What it does:** A person can cancel a long unlock, and cancelling throws away the work rather than resuming it.
- **Rules and edge cases:**
  - 1. A cancel action appears after 5 seconds, and cancelling stops the derivation at the next iteration check.
  - 2. The work is discarded, and a later attempt starts from the beginning, since a half derived key is worthless.
  - 3. Cancelling does not count as a failure and does not change the failure count (ENC-702).
  - 4. A test asserts that a cancelled unlock leaves no key in memory.
  - 5. Cancelling is available on every unlock screen, including a first unlock.
  - 6. A cancel during the unwrap stage is not offered, since that stage is short and a partial unwrap is not useful.
  - 7. The limits say that a cancel cannot save a device's battery if the person cancels and retries in a loop, and the product does not stop them.
- **Data:** none.
- **API and events:** none.
- **UI:** The cancel action.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-700, ENC-702, ENC-556.
- **Acceptance:**
  - [ ] Cancel appears after 5 seconds.
  - [ ] Work is discarded.
  - [ ] Cancel is not a failure.
  - [ ] The no key test exists.
  - [ ] Every unlock screen offers it.
  - [ ] The unwrap stage has no cancel.
  - [ ] The retry loop limit is stated.
- **Test plan:** a cancel test, a memory test, a count test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-derivation-wait.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: `encryptSyncPayload` and `decryptSyncPayload` (`packages/core/src/sync-crypto.ts`) are single awaits with no cancel token, so there is nothing to cancel and nothing to discard.
- **Arabic and RTL:** The cancel label is Arabic.

### ENC-705 A slow device that is the only device

- **Parent / sub-features:** parent ENC-700
- **What it does:** A person whose only device is slow can still export and read, and the product says what the slow device cannot do.
- **Rules and edge cases:**
  - 1. Reading an already unlocked vault needs no derivation, so a slow device reads at normal speed after unlock.
  - 2. The unlock happens once per session, and the session length is a setting with a default of 12 hours.
  - 3. The export path works from the slow device and produces the same file as any other (ENC-650).
  - 4. A test asserts that a second unlock in the same session does not run the derivation again.
  - 5. A device that takes over 60 seconds shows the recovery key path as an alternative way in, which is a different route and not a faster one.
  - 6. The help names the wait a person should expect on a low end device, as a range.
  - 7. The limits say that a very slow device makes a long session more attractive, and the product keeps the default rather than pushing it longer.
- **Data:** the session length setting.
- **API and events:** none.
- **UI:** The help range and the recovery alternative.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-700, ENC-650, ENC-670.
- **Acceptance:**
  - [ ] Reading after unlock is fast.
  - [ ] One unlock per session, default 12 hours.
  - [ ] Export works from a slow device.
  - [ ] The single derivation test exists.
  - [ ] Over 60 seconds offers the recovery path.
  - [ ] The help gives a range.
  - [ ] The session default limit is stated.
- **Test plan:** a session test, an export test, a help review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-derivation-wait.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: the lane catalog has no sentence about what a slow device cannot do, and nothing in `packages/core/src/sync-crypto.ts` distinguishes a slow device.
- **Arabic and RTL:** The help range uses Arabic digits.

### ENC-706 A derivation that runs on a shared machine

- **Parent / sub-features:** parent ENC-700
- **What it does:** On a shared device the vault keeps the wait the same and shortens the session, since the wait is the protection and the session is the exposure.
- **Rules and edge cases:**
  - 1. The shared device setting shortens the session to 1 hour and keeps the cost.
  - 2. The unlock screen on a shared device says the session is short, so the wait is not a surprise twice.
  - 3. A test asserts that a shared device uses the same iteration count as a personal one.
  - 4. The setting can be changed, and the change applies at the next unlock.
  - 5. A shared device does not offer to remember the key (ENC-674).
  - 6. The session end clears the key from memory and does not keep a wrapped copy.
  - 7. The limits say that a shorter session means more unlocks and more waits, and the product prefers that to a long open session.
- **Data:** the session length per device.
- **API and events:** none.
- **UI:** The short session note.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-700, ENC-674, ENC-520.
- **Acceptance:**
  - [ ] Shared means a 1 hour session and the same cost.
  - [ ] The note appears before the wait.
  - [ ] The same cost test exists.
  - [ ] A change applies at the next unlock.
  - [ ] No remember option.
  - [ ] Session end clears the key.
  - [ ] The more waits limit is stated.
- **Test plan:** a session test, a cost test, a clear test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-derivation-wait.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: relock timers exist (`packages/core/src/private-vault/relock.ts:7` to `:12`, `IDLE_DEFAULT_MS` 2 minutes, `BACKGROUND_DEFAULT_MS` 15 seconds), but there is no shared-device setting and nothing shortens a session for one.
- **Arabic and RTL:** The note is Arabic.

### ENC-707 A second factor that costs more than the key

- **Parent / sub-features:** parent ENC-700
- **What it does:** When a second factor is also required, the stages are shown as one wait with two named parts, so a person does not think the screen is stuck.
- **Rules and edge cases:**
  - 1. The unlock shows the factor step and the derivation step as two named parts of one wait.
  - 2. The order is fixed: factor first, then derivation, so a wrong factor does not cost a full derivation.
  - 3. A wrong factor is reported before the derivation starts, which keeps the expensive step for a plausible attempt.
  - 4. A test asserts that a wrong factor never starts the derivation.
  - 5. The total estimate adds both parts, and each part's estimate is stored separately.
  - 6. A factor that needs a network call shows its own line, since a network wait is different from a compute wait.
  - 7. The limits say that the estimate is a range and a network factor can be far outside it.
- **Data:** the per part estimates.
- **API and events:** none.
- **UI:** The two part wait.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-700, ENC-701, ENC-340.
- **Acceptance:**
  - [ ] Two named parts are shown.
  - [ ] The factor runs first.
  - [ ] A wrong factor stops before derivation.
  - [ ] The no derivation test exists.
  - [ ] Estimates are stored per part.
  - [ ] A network factor has its own line.
  - [ ] The range limit is stated.
- **Test plan:** an order test, a wrong factor test, an estimate test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-derivation-wait.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no second-factor staging exists. `packages/core/src/platform-passkeys/index.ts` handles ceremony outcomes, not a two-part wait.
- **Arabic and RTL:** Both part names are Arabic.

### ENC-708 A device whose clock and speed both mislead

- **Parent / sub-features:** parent ENC-700; children ENC-680
- **What it does:** The wait estimate uses the monotonic counter and not the wall clock, so a clock change does not produce a wrong range.
- **Rules and edge cases:**
  - 1. The measured duration comes from the monotonic counter, which the clock check also relies on (ENC-684).
  - 2. A clock change during the derivation does not change the measurement.
  - 3. A device whose counter resets drops its stored estimate and falls back to the table.
  - 4. A test asserts that a clock jump during a derivation produces the same stored estimate.
  - 5. The estimate is stored with the device id and the counter reading, so a mismatch is detected at read time.
  - 6. A mismatched estimate is discarded and not corrected, since a correction would be a guess.
  - 7. The limits say that a device throttled by heat shows a longer wait than the estimate, and the product does not model heat.
- **Data:** the estimate with the counter reading.
- **API and events:** none.
- **UI:** The range.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-700, ENC-684, ENC-703.
- **Acceptance:**
  - [ ] Durations use the monotonic counter.
  - [ ] A clock change does not alter the measurement.
  - [ ] A counter reset drops the estimate.
  - [ ] The clock jump test exists.
  - [ ] The estimate records the counter reading.
  - [ ] A mismatch discards the estimate.
  - [ ] The heat limit is stated.
- **Test plan:** a clock jump test, a counter reset test, a mismatch test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/key-derivation-wait.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: neither `packages/core/src/sync-crypto.ts` nor `packages/core/src/identity-crypto.ts` has a monotonic counter, so an estimate would have to use the wall clock.
- **Arabic and RTL:** The range uses Arabic digits.

### ENC-709 What a slow device cannot promise

- **Parent / sub-features:** parent ENC-700
- **What it does:** The limits are stated, because a long wait can look like a fault.
- **Rules and edge cases:**
  - 1. It cannot make the derivation fast without lowering the protection, and the product does not offer a lower setting.
  - 2. It cannot promise the estimate, since device load, heat and battery change the wait.
  - 3. It cannot resume a cancelled derivation, and a cancel costs the whole wait again.
  - 4. It cannot unlock a device that never finishes the derivation, and another device or the export path is the answer.
  - 5. It cannot hide the wait from a person watching the screen, and it does not pretend the work is shorter.
  - 6. It cannot tell a slow device from a throttled one, since both look like a longer duration.
  - 7. Nothing here weakens a permission check, and a conflict between a shorter wait and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the unlock help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-700, ENC-704, ENC-708.
- **Acceptance:**
  - [ ] The no lower setting limit is stated.
  - [ ] The estimate limit is stated.
  - [ ] The no resume limit is stated.
  - [ ] The never finishes limit is stated.
  - [ ] The visible wait limit is stated.
  - [ ] The slow versus throttled limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: the lane catalog has no limits sentence for a long wait.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
