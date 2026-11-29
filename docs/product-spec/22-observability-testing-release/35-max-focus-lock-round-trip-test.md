# 22.35 Max Focus lock round trip test

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `tests/e2e/max-focus-lock-roundtrip.test.ts` (285 lines; header, the force unlock test, the resume test, the cooldown and pin lines and the parity test read; the apply and persist middle part read as assertion lines only): a headless smoke that cannot create real lock windows, since that needs the Tauri runtime covered by cargo tests and the native CI job, so it checks the contract the web view, the core machine and the Rust commands share: start, apply a snapshot in the wire format the Rust command accepts (serde field names), persist (atomic tmp plus rename file, a corrupt file fails closed), status (advance stays locked), release by every unlock reason of the union with junk rejected, re-apply, and resume from a persisted record; the round trip tests run only on Windows CI and are skipped elsewhere, while the parity test runs on every OS; an exit request starts a cooldown and an early confirm with a verified PIN still holds in cooldown (reflection gate), later the session can confirm, a wrong PIN is denied and a right PIN ends it with reason pin; battery, failure and tamper force unlock at once with no cooldown; a persisted record (session id, start, planned end, hard cap at 240 minutes, allowed apps, saved time, resume expected) rebuilds a locked session after restart with preserved deadlines and a fresh monotonic anchor, and it ends by timer; the five unlock reasons are battery, failure, pin, tamper and timer, listed in both core and Rust. This lane records tests, and the lock rules themselves belong to other lanes.

### REL-2667 What a headless lock test can and cannot prove

- **Parent / sub-features:** REL-2501 area 22.
- **What it does:** The smoke test checks the shared contract and says it does not make real lock windows.
- **Rules and edge cases:**
  - 1. 1. Real lock windows need the Tauri runtime and are covered by cargo tests and the native CI job.
  - 2. 2. The smoke test covers start, apply, persist, status, release, re-apply and resume.
  - 3. 3. It uses plain Node with no Tauri and no database.
  - 4. 4. It works in a temporary folder that it removes in a finally step.
  - 5. 5. A pass is not proof that a window locked on a screen.
  - 6. 6. A device test on Windows is the proof, and is a proposal here.
  - 7. 7. The test file says all of this in its header.
  - 8. 8. A test asserts the temporary folder is gone after each case.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/max-focus-lock-roundtrip.test.ts:1` to `:24`.
- **Dependencies:** REL-2501.
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] Temp folders are removed.
- **Test plan:** a header check; a cleanup test; a device-test proposal.
- **Sources:** `tests/e2e/max-focus-lock-roundtrip.test.ts:1` to `:24`.
- **Baseline:** `[x]` exists, the device test `[ ]`.
- **Arabic and RTL:** Not applicable.

### REL-2668 Windows only, with a visible skip

- **Parent / sub-features:** REL-2667.
- **What it does:** The round trip cases run only on Windows CI and are skipped elsewhere.
- **Rules and edge cases:**
  - 1. 1. The cases use a skip when not on Windows.
  - 2. 2. The parity case runs on every system.
  - 3. 3. A skip shows in the test report and is not a pass.
  - 4. 4. The desktop lock applies only on Windows by the lock lane's rules.
  - 5. 5. A system that is not Windows still checks the shared reason list.
  - 6. 6. The CI report counts skipped cases.
  - 7. 7. A rise in skipped cases on Windows is a failure signal, a proposal.
  - 8. 8. A test asserts the skip flag equals the platform check.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/max-focus-lock-roundtrip.test.ts:125` and `:272`.
- **Dependencies:** REL-2667.
- **Acceptance:**
  - [ ] Skips are visible.
  - [ ] Parity runs everywhere.
- **Test plan:** a platform test; a skip-count test; a parity test.
- **Sources:** `tests/e2e/max-focus-lock-roundtrip.test.ts:14` to `:19` and `:125` to `:130`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### REL-2669 Release by timer and re-apply

- **Parent / sub-features:** REL-2667.
- **What it does:** A locked session ends by timer, the snapshot file is cleared and a new session can lock again.
- **Rules and edge cases:**
  - 1. 1. A started session has state locked.
  - 2. 2. The snapshot keys match the names the Rust command expects.
  - 3. 3. A snapshot read back from the file equals the one written.
  - 4. 4. A status check in the middle keeps the state locked and gives no events.
  - 5. 5. At the planned end the state is ended with reason timer and the event session ended.
  - 6. 6. After release the snapshot file reads as none.
  - 7. 7. A second session applies and stays locked after 31 minutes if it is longer.
  - 8. 8. A test asserts the key list, the equal round trip, the timer end and the cleared file.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/max-focus-lock-roundtrip.test.ts:135` to `:182`.
- **Dependencies:** REL-2667.
- **Acceptance:**
  - [ ] The wire names are checked.
  - [ ] The file is cleared at the end.
- **Test plan:** a key test; a round-trip test; a clear test.
- **Sources:** `tests/e2e/max-focus-lock-roundtrip.test.ts:139` to `:180`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### REL-2670 Exit needs a cooldown and a PIN

- **Parent / sub-features:** REL-2667.
- **What it does:** A normal exit waits for a cooldown and then needs a right PIN.
- **Rules and edge cases:**
  - 1. 1. A request to exit moves the state to cooldown.
  - 2. 2. A confirm during the cooldown, even with a verified PIN, stays in cooldown.
  - 3. 3. After the cooldown the state can confirm.
  - 4. 4. A wrong PIN is denied and the state stays can confirm.
  - 5. 5. A right PIN ends the session with reason pin.
  - 6. 6. The cooldown is a reflection gate by design.
  - 7. 7. The PIN is verified by the caller and not stored in the session.
  - 8. 8. A test walks the four steps and asserts the states cooldown, cooldown, can confirm and ended.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/max-focus-lock-roundtrip.test.ts:190` to `:213`.
- **Dependencies:** REL-2667.
- **Acceptance:**
  - [ ] The gate holds.
  - [ ] A right PIN ends it.
- **Test plan:** a cooldown test; a wrong-PIN test; a right-PIN test.
- **Sources:** `tests/e2e/max-focus-lock-roundtrip.test.ts:195` to `:213`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### REL-2671 Forced unlock without a cooldown

- **Parent / sub-features:** REL-2667.
- **What it does:** Battery, failure and tamper end the session at once.
- **Rules and edge cases:**
  - 1. 1. The reasons are battery, failure and tamper.
  - 2. 2. Each ends the session at once with that reason.
  - 3. 3. No cooldown or PIN is needed.
  - 4. 4. A low battery must never trap the learner in a lock.
  - 5. 5. A failed lock must never trap the learner either.
  - 6. 6. Tamper ends the session and is recorded as such.
  - 7. 7. The learner is told the reason in plain words.
  - 8. 8. A test forces each of the three at 5 seconds and asserts ended and the reason.
- **Data:** none.
- **API and events:** none.
- **UI:** a reason message.
- **Repo placement:** `tests/e2e/max-focus-lock-roundtrip.test.ts:217` to `:230`.
- **Dependencies:** REL-2667.
- **Acceptance:**
  - [ ] All three end at once.
  - [ ] The reason is kept.
- **Test plan:** a three-reason test; a no-cooldown test; a message test.
- **Sources:** `tests/e2e/max-focus-lock-roundtrip.test.ts:217` to `:230`.
- **Baseline:** `[x]` exists, the message `[unverified]`.
- **Arabic and RTL:** The message mirrors.

### REL-2672 Resume after a restart

- **Parent / sub-features:** REL-2667.
- **What it does:** A saved record rebuilds a locked session with the same deadlines after a restart.
- **Rules and edge cases:**
  - 1. 1. The record holds session id, start, planned end, hard cap, allowed apps, saved time and a resume flag.
  - 2. 2. The hard cap is 240 minutes after the start.
  - 3. 3. Resume gives a locked session with the planned end preserved.
  - 4. 4. The monotonic anchor is set fresh from the new clock.
  - 5. 5. The resumed session ends by timer at the planned end.
  - 6. 6. A record without the resume flag is not resumed, `[unverified]`.
  - 7. 7. A corrupt record fails closed and no lock is applied.
  - 8. 8. A test writes a record, resumes at 6 minutes and asserts locked, the planned end and the anchor 1000.
- **Data:** the persisted record.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/max-focus-lock-roundtrip.test.ts:233` to `:268`.
- **Dependencies:** REL-2667.
- **Acceptance:**
  - [ ] Deadlines are preserved.
  - [ ] A corrupt record fails closed.
- **Test plan:** a resume test; a corrupt test; a timer-end test.
- **Sources:** `tests/e2e/max-focus-lock-roundtrip.test.ts:233` to `:268`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### REL-2673 Five unlock reasons match in core and Rust

- **Parent / sub-features:** REL-2667.
- **What it does:** The core and the Rust gate list the same five reasons, checked on every system.
- **Rules and edge cases:**
  - 1. 1. The reasons are battery, failure, pin, tamper and timer.
  - 2. 2. The Rust list is typed as the core union, so a missing core reason fails the build.
  - 3. 3. A runtime check compares the sorted lists.
  - 4. 4. A new reason needs a change in both places and this test.
  - 5. 5. Junk reasons are rejected at release.
  - 6. 6. The check runs on every system, not only Windows.
  - 7. 7. A mismatch fails the test with the two lists.
  - 8. 8. A test adds a sixth reason to a copy and asserts the check fails.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/max-focus-lock-roundtrip.test.ts:272` to `:285`.
- **Dependencies:** REL-2667.
- **Acceptance:**
  - [ ] The lists are equal.
  - [ ] A new reason breaks the check.
- **Test plan:** a parity test; a mutation test; a junk-reason test.
- **Sources:** `tests/e2e/max-focus-lock-roundtrip.test.ts:272` to `:285`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.
