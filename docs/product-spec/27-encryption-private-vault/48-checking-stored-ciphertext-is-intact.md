# 27.48 Checking that stored ciphertext is intact

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/sync-crypto.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

A vault can be intact and still be corrupt. These entries define the checks that find damage before a person needs the item.

### ENC-470 What an integrity check covers

- **Parent / sub-features:** children ENC-471 (schedule), ENC-472 (repair), ENC-473 (reporting), ENC-479 (limits)
- **What it does:** A periodic check verifies that every stored record authenticates, and it never needs the plaintext to do it.
- **Rules and edge cases:**
  - 1. The check verifies the authentication tag of every stored record against its header, using the item key.
  - 2. It verifies the record's position against the store's index, so a missing record is found as well as a damaged one.
  - 3. It verifies the version chain of each item, so a deleted version is detected (ENC-260).
  - 4. It does not decrypt bodies, so it costs a tag computation and no content handling.
  - 5. It covers the current version of every item and every kept version, because an old version is still a record.
  - 6. It does not cover the write queue, which is verified when it is replayed instead.
  - 7. A record that fails is quarantined in place and reported, never silently deleted.
- **Data:** a check result with counts per outcome and the failing record ids.
- **API and events:** none.
- **UI:** The check result in the vault settings.
- **Repo placement:** `packages/core/src/vault/integrity.ts` (new).
- **Dependencies:** ENC-020, ENC-260, ENC-472.
- **Acceptance:**
  - [ ] Tags are verified for every record.
  - [ ] Positions are verified against the index.
  - [ ] Version chains are verified.
  - [ ] No bodies are decrypted.
  - [ ] Old versions are covered.
  - [ ] The queue is excluded and verified on replay.
  - [ ] Failures are quarantined, not deleted.
- **Test plan:** a corruption fixture per kind, a no decrypt assertion test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/sync-crypto.ts` uses AES-256-GCM (`cipher` at `:40`, 12 byte iv, authentication tag) and no integrity check runs over stored records: `packages/core/src/vault/integrity.ts` is absent. `packages/core/src/vault/health.ts` is a secret-strength check (`HealthReason` at `:29`: reused, short, common, pattern, old), not a ciphertext check.
- **Arabic and RTL:** The result counts use Arabic digits with the unit spelled out.

### ENC-471 When the check runs

- **Parent / sub-features:** parent ENC-470
- **What it does:** The check runs on a schedule and after events that can damage a store, without ever running in a way a person notices.
- **Rules and edge cases:**
  - 1. The check runs once every 7 days while the vault is unlocked, in batches of 500 records per pass.
  - 2. It also runs after a crash recovery, after a resync, and after a storage error, on the affected records only.
  - 3. It never runs while a save is in flight, so a record being written is not checked mid write.
  - 4. It yields between batches so the vault stays responsive, and it stops if the app goes to the background.
  - 5. A stopped check resumes from its last record rather than starting again.
  - 6. The check's duration is recorded and shown, so a slow device's cost is visible.
  - 7. The schedule is per device, because damage is per device.
- **Data:** a last check time and a resume position per device.
- **API and events:** none.
- **UI:** The last check time and duration in settings.
- **Repo placement:** `packages/core/src/vault/integrity.ts` (new).
- **Dependencies:** ENC-470, ENC-414, ENC-360.
- **Acceptance:**
  - [ ] The 7 day schedule and 500 record batches are enforced.
  - [ ] The three event triggers run on affected records.
  - [ ] No check during a save.
  - [ ] The check yields and stops in the background.
  - [ ] It resumes from position.
  - [ ] Duration is recorded and shown.
  - [ ] The schedule is per device.
- **Test plan:** a fake clock schedule test, a resume test, a background stop test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/integrity-check.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing schedules or triggers an integrity check.
- **Arabic and RTL:** The last check time renders in the reader's timezone with the date written out.

### ENC-472 Repairing a damaged record

- **Parent / sub-features:** parent ENC-470; children ENC-380
- **What it does:** A damaged current version is replaced from another kept version or from the service, and the damaged bytes are kept until the person decides.
- **Rules and edge cases:**
  - 1. If an older kept version authenticates, the vault offers to restore it, naming the version's save time.
  - 2. If the service has a record that authenticates, the vault offers to fetch it, and the fetch is checked with the same tag rule.
  - 3. If neither works, the item is shown as damaged with the option to delete it, and nothing is deleted without that choice.
  - 4. The damaged bytes are moved to a quarantine area and kept for 30 days, so a person can ask for them before they go.
  - 5. A repair never merges two versions, because a merge of ciphertext is not a repair.
  - 6. Every repair writes a line in the item's local history, with the outcome and the source of the replacement.
  - 7. A repair on an item under legal hold is allowed, because a hold prevents deletion rather than repair, and the history records it.
- **Data:** a quarantine area with a 30 day retention and a repair record per item.
- **API and events:** none.
- **UI:** The damaged item state with the three offers.
- **Repo placement:** `packages/core/src/vault/integrity.ts` (new).
- **Dependencies:** ENC-470, ENC-380, PRM-370.
- **Acceptance:**
  - [ ] The older version offer names the save time.
  - [ ] The service fetch is verified.
  - [ ] Nothing is deleted without a choice.
  - [ ] Quarantine lasts 30 days.
  - [ ] No ciphertext merge.
  - [ ] The history line records outcome and source.
  - [ ] A hold does not block repair.
- **Test plan:** a repair fixture per outcome, a quarantine retention test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/integrity-check.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no repair path for a damaged record.
- **Arabic and RTL:** The three offers are short Arabic phrases and the save time renders in the reader's timezone.

### ENC-473 Telling the person about damage

- **Parent / sub-features:** parent ENC-470
- **What it does:** Damage is reported in plain words with the item, the outcome, and the one action, and never as a general warning about the vault.
- **Rules and edge cases:**
  - 1. A damaged item shows its state in the list, so it is found without opening it.
  - 2. The item's screen says what happened, what was tried, and what the person can do next.
  - 3. A check that found damage produces one summary at the end, with the count and the items, not a notice per record.
  - 4. A check that found nothing produces no notice at all, because silence is the expected result.
  - 5. The words never say corrupt or fatal, and they never suggest the vault as a whole is unsafe when one record failed.
  - 6. The summary offers a copy of the item ids for support, so a person can send the list without the log.
  - 7. The item's state clears when the repair succeeds, and the history keeps the record.
- **Data:** a damaged state per item and a check summary record.
- **API and events:** none.
- **UI:** The damaged state, the item screen, and the summary.
- **Repo placement:** `apps/web/src/components/vault/damaged-item.tsx` (new).
- **Dependencies:** ENC-470, ENC-472, ENC-421.
- **Acceptance:**
  - [ ] The list shows the state.
  - [ ] The screen gives the three parts.
  - [ ] One summary per check with damage.
  - [ ] No notice when nothing was found.
  - [ ] No corrupt or fatal wording.
  - [ ] The copy ids action exists.
  - [ ] The state clears on repair and history keeps it.
- **Test plan:** a copy review, a summary test, a state clearing test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/integrity-check.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `apps/web/src/components/vault/damaged-item.tsx` is absent and `apps/web/src/components/vault/` is not a directory.
- **Arabic and RTL:** Each of the three parts is a separate Arabic sentence.

### ENC-474 Damage in a shared vault

- **Parent / sub-features:** parent ENC-470; children ENC-120
- **What it does:** One person's damaged copy is repaired from another person's intact copy, and the repair is visible to everyone.
- **Rules and edge cases:**
  - 1. The service's copy is the reference for a shared item, so a device repairs from the service rather than from another device.
  - 2. If the service's copy also fails the tag check, the item is marked damaged for everyone, and the owner is told.
  - 3. A repair by one person does not need anyone else's approval, because it restores what was already there.
  - 4. The item's history records the repair with the person who ran it, so others see what happened.
  - 5. A damaged item cannot be edited until it is repaired or deleted, so a person cannot write on top of damage.
  - 6. The other readers see a damaged marker only when the service copy is bad, not when one device's local copy was bad.
  - 7. A repair never changes the item's label or its access, because it restores content rather than deciding anything.
- **Data:** a service level damaged flag and per device local flags.
- **API and events:** a damaged flag on the item record.
- **UI:** The damaged marker and the repair history line.
- **Repo placement:** `packages/core/src/vault/integrity.ts` (new).
- **Dependencies:** ENC-120, ENC-470, ENC-473.
- **Acceptance:**
  - [ ] Repair comes from the service.
  - [ ] A bad service copy marks the item for everyone.
  - [ ] No approval is needed to repair.
  - [ ] The history names the person.
  - [ ] No editing while damaged.
  - [ ] Others see only service level damage.
  - [ ] Label and access are unchanged.
- **Test plan:** a two device fixture test, a service bad copy test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/integrity-check.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no shared vault exists in the tree, so damage cannot be found there.
- **Arabic and RTL:** The marker is a short Arabic phrase and the history line names the person as stored.

### ENC-475 Damage and the version chain

- **Parent / sub-features:** parent ENC-470; children ENC-382
- **What it does:** A missing version is treated as damage, and the chain tells the difference between a version that was dropped by policy and one that vanished.
- **Rules and edge cases:**
  - 1. A version number present in the chain but absent from the store is reported as missing, with its number.
  - 2. A version dropped by the count or retention rule is recorded as dropped in the chain, so it is not reported as missing.
  - 3. A chain that fails its own check marks every version after the break as unverifiable, and the person is told which number the chain broke at.
  - 4. A missing version can be repaired from the service if the service has it, and the repair records which number was restored.
  - 5. A version that cannot be restored leaves a gap that the chain records permanently, so a future check does not re report it every week.
  - 6. The chain check runs with the integrity check and shares its batching, so the cost is one pass.
  - 7. A gap never blocks reading the current version, because the current version is a full body (ENC-380).
- **Data:** a gap record per item with the version number and the reason.
- **API and events:** none.
- **UI:** The version list with a gap line.
- **Repo placement:** `packages/core/src/vault/integrity.ts` (new).
- **Dependencies:** ENC-260, ENC-382, ENC-470.
- **Acceptance:**
  - [ ] Missing versions are reported by number.
  - [ ] Policy drops are not reported as missing.
  - [ ] A chain break marks later versions unverifiable with the number.
  - [ ] A service repair records the number.
  - [ ] A permanent gap is recorded once.
  - [ ] The check shares one pass.
  - [ ] The current version stays readable.
- **Test plan:** a chain fixture test per case, a repeated check test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/integrity-check.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no version chain to check.
- **Arabic and RTL:** The gap line is one Arabic sentence with the number in Arabic digits.

### ENC-476 What the check costs

- **Parent / sub-features:** parent ENC-470; children ENC-360
- **What it does:** The check has a stated cost in time and battery, and it is measured rather than assumed.
- **Rules and edge cases:**
  - 1. The budget is 1 second per 500 records on the reference device, so a 10,000 record vault takes about 20 seconds across passes.
  - 2. The check runs on a background thread and does not extend the app's foreground time.
  - 3. The measured cost is reported in the debug log per pass, with the record count and the duration.
  - 4. On a device in low power mode the check is deferred, and the settings page says when it will run next.
  - 5. The budget is a proposal until measured on the reference device with a generated store.
  - 6. A pass that exceeds three times the budget is logged as a defect with the record count, because it usually means a slow storage path.
  - 7. The check never runs while the device reports thermal throttling, so it does not add to a hot device's load.
- **Data:** a per pass cost record in the debug log.
- **API and events:** none.
- **UI:** The next check time and the last duration.
- **Repo placement:** `packages/core/src/vault/integrity.ts` (new).
- **Dependencies:** ENC-360, ENC-471, ENC-368.
- **Acceptance:**
  - [ ] The 1 second per 500 record budget is stated.
  - [ ] It runs off the main thread.
  - [ ] Cost is logged per pass.
  - [ ] Low power mode defers with a next time.
  - [ ] The budget is marked as a proposal.
  - [ ] The three times defect rule exists.
  - [ ] No check under thermal throttling.
- **Test plan:** a benchmark test on a generated store, a deferral test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/integrity-check.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no measurement of what a check would cost.
- **Arabic and RTL:** The next check time renders in the reader's timezone.

### ENC-477 A check the person runs themselves

- **Parent / sub-features:** parent ENC-470
- **What it does:** A person can run the check now, see progress, and stop it, without waiting for the schedule.
- **Rules and edge cases:**
  - 1. The settings page has a run check now action with a progress indicator.
  - 2. The action runs the same check with the same batching, not a faster or shallower version.
  - 3. The person can stop it, and the stop leaves the resume position so the schedule continues from there.
  - 4. The result is shown on the same screen with the counts and the items, and the same summary is kept.
  - 5. Running it twice in an hour is allowed, and the second run rechecks the records that were already verified, because the point is a fresh answer.
  - 6. The action states the expected duration from the record count before it starts.
  - 7. The action is available while the vault is unlocked only, because the check needs the item keys.
- **Data:** none new.
- **API and events:** none.
- **UI:** The run now action with progress, stop, and the result.
- **Repo placement:** `apps/web/src/app/settings/vault-integrity.tsx` (new).
- **Dependencies:** ENC-470, ENC-471, ENC-473.
- **Acceptance:**
  - [ ] The action exists with progress.
  - [ ] It is the same check.
  - [ ] Stop keeps the resume position.
  - [ ] The result is shown and kept.
  - [ ] A second run rechecks.
  - [ ] The expected duration is shown first.
  - [ ] It needs an unlocked vault.
- **Test plan:** a manual run test, a stop and resume test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/integrity-check.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `apps/web/src/components/vault/` is not a directory and `apps/web/app/settings/` has no vault integrity page. The health check that does exist (`packages/core/src/vault/health.ts`) reports weak or reused secrets, which is a different question.
- **Arabic and RTL:** The duration is shown in Arabic with the unit spelled out.

### ENC-478 Integrity and a device that was offline

- **Parent / sub-features:** parent ENC-470; children ENC-370
- **What it does:** A device returning from a long absence checks what it already has before trusting it, because a disk can rot while an app is closed.
- **Rules and edge cases:**
  - 1. On a return after 7 days or more, the check runs on the local records before the catch up applies anything.
  - 2. A record that fails is repaired or quarantined per the repair rules, and the catch up does not overwrite it with a service copy until the person chooses.
  - 3. The check on return is limited to records the device holds, which is a smaller set than the whole vault.
  - 4. A damaged local record that the service can replace is offered as a repair, not applied silently, because the person may want the quarantined bytes.
  - 5. The return check counts toward the same weekly schedule, so a return does not cause two checks in a day.
  - 6. A device that was offline for a very long time runs the check in the background after the metadata catch up, so the list is usable first.
  - 7. The check's result appears in the catch up summary as a line with the counts (ENC-378).
- **Data:** a last check time used to decide the return check.
- **API and events:** none.
- **UI:** The catch up summary line.
- **Repo placement:** `packages/core/src/vault/integrity.ts` (new).
- **Dependencies:** ENC-370, ENC-471, ENC-378.
- **Acceptance:**
  - [ ] The 7 day return check exists.
  - [ ] Failures are repaired or quarantined before overwrite.
  - [ ] Only held records are checked.
  - [ ] Repair is offered, not silent.
  - [ ] The weekly schedule still applies.
  - [ ] The check follows the metadata catch up on long absences.
  - [ ] The summary carries the line.
- **Test plan:** a return fixture test, a schedule interaction test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/integrity-check.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no integrity state for a device that was offline.
- **Arabic and RTL:** The summary line gives counts in Arabic digits with the plural form.

### ENC-479 What an integrity check cannot do

- **Parent / sub-features:** parent ENC-470
- **What it does:** The limits are stated, because a passing check is often read as a guarantee.
- **Rules and edge cases:**
  - 1. It cannot detect damage that happened before the record was stored, and it only proves the record matches what was written.
  - 2. It cannot detect a record rewritten by someone who holds the item key, because they can produce a valid tag.
  - 3. It cannot recover a record that is damaged and has no intact copy anywhere.
  - 4. It cannot protect against a device whose storage lies about what it wrote, which is outside the app's reach.
  - 5. It cannot run while the vault is locked, so a locked device gets no check at all.
  - 6. It cannot prove that nothing was deleted before the check first ran on that device.
  - 7. No check setting weakens encryption, and a conflict between a cheaper check and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the integrity settings.
- **Repo placement:** `packages/core/src/vault/integrity.ts` (new).
- **Dependencies:** ENC-470, ENC-472, ENC-476.
- **Acceptance:**
  - [ ] The before storage limit is stated.
  - [ ] The key holder limit is stated.
  - [ ] The no intact copy limit is stated.
  - [ ] The lying storage limit is stated.
  - [ ] The locked device limit is stated.
  - [ ] The before first check limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a settings render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no check, so none is qualified.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
