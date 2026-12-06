# 27.121 Practising a recovery before it is needed

**Baseline recheck, 2026-12-05, main 02520e002e:** 5 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/automations/runner.ts` exists and the import graph reaches it; `apps/web/tests/vault-shred-api.test.ts` imports it; not driven in a browser.

A recovery that was never tried may fail when needed. These entries say how a person can test it safely.

### ENC-1164 A dry run of recovery

- **Parent / sub-features:** children ENC-1165, ENC-1166, ENC-1167, ENC-1171
- **What it does:** The vault offers a dry run that goes through the recovery steps on a copy and changes nothing.
- **Rules and edge cases:**
  - 1. The dry run uses a throwaway copy of the wrapped key and not the live one.
  - 2. It asks for the recovery key and checks that it unwraps the copy.
  - 3. A test asserts that the live wrap is unchanged after a dry run.
  - 4. The result says passed or failed and nothing about the key.
  - 5. A failed dry run says which step failed.
  - 6. The dry run needs the vault open.
  - 7. The limits say that a pass shows the key works now.
- **Data:** a copy in memory.
- **API and events:** recovery rehearsal event.
- **UI:** The test screen.
- **Repo placement:** `packages/core/src/vault/recovery-test.ts` (new).
- **Dependencies:** ENC-560, ENC-1165, ENC-1166, ENC-1167, ENC-1171
- **Acceptance:**
  - [ ] A copy is used.
  - [ ] The recovery key is checked.
  - [ ] The live wrap test exists.
  - [ ] The result is plain.
  - [ ] A failure names a step.
  - [ ] The vault must be open.
  - [ ] The now limit is stated.
- **Test plan:** a copy test, a step test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` recovery key material exists and the destructive steps are already ordered: `RECOVERY_KEY_BYTES` (`packages/core/src/private-vault/recovery-key.ts:12`), `encodeCrockford` (28), `decodeCrockford` (46), and `assertKeysFirst` around `runShred` (`packages/core/src/private-vault/shred.ts:51`, 59). That covers the key's format and the order of a wipe; the entry adds a rehearsal that runs the steps over a copy and changes nothing. A dry-run precedent exists elsewhere: `dryRun` at `packages/core/src/automations/runner.ts:188` and `rotationRehearsal()` at `packages/core/src/platform-release-edge/index.ts:41`. `packages/core/src/vault/recovery-test.ts` is absent.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1165 A reminder to test

- **Parent / sub-features:** parent ENC-1164
- **What it does:** The app suggests a dry run once a year and after a device change.
- **Rules and edge cases:**
  - 1. The reminder is a fixed text.
  - 2. It can be snoozed for 30 days, our number.
  - 3. A test asserts that the reminder appears a year after the last pass.
  - 4. It appears after the last device is replaced.
  - 5. It can be turned off.
  - 6. The limits say that a person may ignore it.
- **Data:** a last pass time.
- **API and events:** none.
- **UI:** The reminder.
- **Repo placement:** `packages/core/src/vault/recovery-test.ts` (new).
- **Dependencies:** ENC-1164
- **Acceptance:**
  - [ ] The text is fixed.
  - [ ] Snooze is 30 days.
  - [ ] The year test exists.
  - [ ] Device changes trigger it.
  - [ ] It can be off.
  - [ ] The ignore limit is stated.
- **Test plan:** a time test, a snooze test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/recovery-test.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no yearly or device-change reminder of any kind for the vault.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1166 Checking a printed or stored key

- **Parent / sub-features:** parent ENC-1164
- **What it does:** A person can scan or type the stored key to check that it was copied right.
- **Rules and edge cases:**
  - 1. A check uses the key's own check characters.
  - 2. A wrong character is shown by position and not by value.
  - 3. A test asserts that the screen never repeats the typed key.
  - 4. A scanned key is cleared from memory after the check.
  - 5. A checked key is not saved by the check.
  - 6. The limits say that a check cannot find a key that was stored where others can read it.
- **Data:** none.
- **API and events:** key checked event.
- **UI:** The check screen.
- **Repo placement:** `packages/core/src/vault/recovery-test.ts` (new).
- **Dependencies:** ENC-1164
- **Acceptance:**
  - [ ] Check characters are used.
  - [ ] Wrong positions are shown.
  - [ ] The echo test exists.
  - [ ] Memory is cleared.
  - [ ] Nothing is saved.
  - [ ] The stored limit is stated.
- **Test plan:** a check test, an echo test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a typed key can already be normalized and grouped, so a mistyped one is detectable: `normalizeRecoveryInput` (`packages/core/src/private-vault/recovery-key.ts:68`) and `groupRecoveryKey` (81). That covers typing; the entry adds a scan path and a check screen.
- **Arabic and RTL:** The key is shown in Latin characters and the screen is Arabic.

### ENC-1167 A rehearsal with a helper

- **Parent / sub-features:** parent ENC-1164
- **What it does:** A rehearsal with a named helper checks that the helper's path works and does not recover anything.
- **Rules and edge cases:**
  - 1. The helper starts a pretend request.
  - 2. The person sees a notice marked as a rehearsal.
  - 3. A test asserts that no wait period is changed.
  - 4. The rehearsal ends in 10 minutes, our number.
  - 5. The helper sees no item data.
  - 6. The limits say that a real request has the full wait.
- **Data:** a rehearsal flag.
- **API and events:** rehearsal event.
- **UI:** The rehearsal banner.
- **Repo placement:** `packages/core/src/vault/recovery-test.ts` (new).
- **Dependencies:** ENC-1164, ENC-1108
- **Acceptance:**
  - [ ] The helper starts a pretend request.
  - [ ] The notice is marked.
  - [ ] The wait test exists.
  - [ ] The rehearsal ends in 10 minutes.
  - [ ] The helper sees no data.
  - [ ] The real wait limit is stated.
- **Test plan:** a rehearsal test, a notice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/recovery-test.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no helper path to rehearse.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1168 What the dry run touches

- **Parent / sub-features:** parent ENC-1164
- **What it does:** The dry run lists what it will do and what it will not do before it starts.
- **Rules and edge cases:**
  - 1. The list says it reads the wrap and does not write any.
  - 2. It says that it sends no data to the service except the normal sync state.
  - 3. A test asserts that the list matches the code's actual calls.
  - 4. The list is the same on every platform.
  - 5. A person can cancel at any step.
  - 6. The limits say that a dry run costs a little time and battery.
- **Data:** none.
- **API and events:** none.
- **UI:** The plan screen.
- **Repo placement:** `packages/core/src/vault/recovery-test.ts` (new).
- **Dependencies:** ENC-1164
- **Acceptance:**
  - [ ] The list says read only.
  - [ ] Network use is stated.
  - [ ] The match test exists.
  - [ ] The list is the same everywhere.
  - [ ] Cancel works.
  - [ ] The cost limit is stated.
- **Test plan:** a match test, a platform test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/recovery-test.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no dry-run plan to list.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1169 After a failed rehearsal

- **Parent / sub-features:** parent ENC-1164
- **What it does:** A failure leads to a short guide on making a new recovery key.
- **Rules and edge cases:**
  - 1. The guide lists steps in order.
  - 2. A new key replaces the old only after the new one is checked.
  - 3. A test asserts that the old key stays until the new one passes.
  - 4. The guide does not assume a particular device.
  - 5. The failure is logged as a count.
  - 6. The limits say that a failed key may mean the data is at risk.
- **Data:** none.
- **API and events:** recovery failed event.
- **UI:** The guide.
- **Repo placement:** `packages/core/src/vault/recovery-test.ts` (new).
- **Dependencies:** ENC-1164, ENC-1165
- **Acceptance:**
  - [ ] Steps are ordered.
  - [ ] The new key is checked first.
  - [ ] The test exists.
  - [ ] The guide is device neutral.
  - [ ] The log is a count.
  - [ ] The risk limit is stated.
- **Test plan:** a guide test, a replace test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/recovery-test.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no guide after a failure.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1170 Recording that a rehearsal passed

- **Parent / sub-features:** parent ENC-1164
- **What it does:** The vault keeps the time of the last pass and shows it, and shows nothing else.
- **Rules and edge cases:**
  - 1. The time is stored in the encrypted settings.
  - 2. The value is rounded to the day.
  - 3. A test asserts that the stored value holds no key material.
  - 4. A new device shows the last pass from sync.
  - 5. A reset of recovery clears the value.
  - 6. The limits say that a past pass does not prove a later key still works.
- **Data:** a day value.
- **API and events:** none.
- **UI:** The last pass line.
- **Repo placement:** `packages/core/src/vault/recovery-test.ts` (new).
- **Dependencies:** ENC-1164
- **Acceptance:**
  - [ ] The time is in encrypted settings.
  - [ ] It rounds to the day.
  - [ ] The test exists.
  - [ ] A new device shows it.
  - [ ] A reset clears it.
  - [ ] The later limit is stated.
- **Test plan:** a store test, a reset test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/recovery-test.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no rehearsal record. The vault keeps an access log (`packages/core/src/private-vault/access-log.ts:11`) and no record of a passed rehearsal.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1171 What this cannot promise

- **Parent / sub-features:** parent ENC-1164
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A rehearsal cannot prove a recovery will work later.
  - 2. A rehearsal cannot find a key stored in a bad place.
  - 3. A rehearsal cannot recover lost data.
  - 4. A rehearsal cannot make a person try it.
  - 5. A rehearsal cannot test a real wait period.
  - 6. A rehearsal cannot guard against a lost device.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/recovery-test.ts` (new).
- **Dependencies:** ENC-1164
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
