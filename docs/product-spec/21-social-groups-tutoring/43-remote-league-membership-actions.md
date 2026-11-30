# 21.43 Remote league membership actions

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `apps/web/tests/remote-leagues-actions.test.ts` (about 200 lines, read in full): tests for building membership requests (leave, rename, policy, join, revoke, remove, unblock, transfer), invite creation with a device kept code and a digest only request, number parsing and `submitMembership` (enqueue then sync, pending, refusal, sync failure, queue failure). The implementation in `apps/web/src/lib/remote-leagues-actions` was not read and the tests were not run here.

### SOC-2515 Membership requests are built on the device

- **Parent / sub-features:** SOC-2446 area 21.
- **What it does:** The panel turns a form into a queued change before anything is sent.
- **Rules and edge cases:**
  - 1. The builders live in `apps/web/src/lib/remote-leagues-actions` and are pure, `[unverified]` beyond the names the test imports.
  - 2. Leave, rename and invite policy each build an enqueue body with the server address, the league id and a mutation.
  - 3. A rename trims the alias.
  - 4. A blank name is refused with a message that starts with Enter a.
  - 5. A join sends the invite only when one is given, and trims it.
  - 6. A too short invite code and a digest that is not hex are refused.
  - 7. A pasted digest is lower cased before it is checked.
  - 8. The tests assert the bodies and the refusals.
- **Data:** a queue of signed league changes on the device.
- **API and events:** the remote league sync route with the enqueue and sync actions.
- **UI:** the remote league panel.
- **Repo placement:** `apps/web/tests/remote-leagues-actions.test.ts`:`:1` to `:61`.
- **Dependencies:** SOC-2515.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/web/tests/remote-leagues-actions.test.ts`:`:1` to `:61`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Aliases and messages may be Arabic and are shown right to left.

### SOC-2516 Moderation requests

- **Parent / sub-features:** SOC-2515.
- **What it does:** A founder can remove, unblock or transfer from a handle.
- **Rules and edge cases:**
  - 1. Remove and unblock build mutations from a handle, trimmed.
  - 2. A blank handle gives a message asking for a handle and queues nothing.
  - 3. Transfer founder builds a mutation from a handle and asks for one when blank.
  - 4. The device only builds the request, and the room decides who may do it, as REL-2685 shows.
  - 5. Handles are shown as text.
  - 6. No moderation changes points.
  - 7. A removed member can be unblocked later.
  - 8. The tests assert the three mutations and the blank refusals.
- **Data:** a queue of signed league changes on the device.
- **API and events:** the remote league sync route with the enqueue and sync actions.
- **UI:** the remote league panel.
- **Repo placement:** `apps/web/tests/remote-leagues-actions.test.ts`:`:62` to `:92`.
- **Dependencies:** SOC-2515.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/web/tests/remote-leagues-actions.test.ts`:`:62` to `:92`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Aliases and messages may be Arabic and are shown right to left.

### SOC-2517 A new invite keeps its code on the device

- **Parent / sub-features:** SOC-2515.
- **What it does:** Only a digest of an invite code goes out.
- **Rules and edge cases:**
  - 1. A new code is 32 characters from letters, digits, dash and underscore.
  - 2. The request holds the digest, the maximum uses and the lifetime in milliseconds, 3 uses and 2 hours give 7200000.
  - 3. The request text never contains the code.
  - 4. Each call makes a different code and a different digest.
  - 5. The code is shown to the founder to pass on and is not stored in the request.
  - 6. Out of range options are reported as a refusal and never thrown.
  - 7. The limits in the test are uses 1 to 20 and hours 1 to 192 hours, 8 days is refused.
  - 8. The tests assert the pattern, the absence and the four refused option sets.
- **Data:** a queue of signed league changes on the device.
- **API and events:** the remote league sync route with the enqueue and sync actions.
- **UI:** the remote league panel.
- **Repo placement:** `apps/web/tests/remote-leagues-actions.test.ts`:`:93` to `:127`.
- **Dependencies:** SOC-2515.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/web/tests/remote-leagues-actions.test.ts`:`:93` to `:127`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Aliases and messages may be Arabic and are shown right to left.

### SOC-2518 Number fields

- **Parent / sub-features:** SOC-2515.
- **What it does:** Number inputs fall back when blank or junk.
- **Rules and edge cases:**
  - 1. A padded 5 gives 5.
  - 2. A blank gives the fallback.
  - 3. Letters give the fallback.
  - 4. 2.5 gives 2.5, so a decimal can pass, a finding for whole number fields.
  - 5. Whole number checks happen in the request builder, `[unverified]`.
  - 6. The fallback is the field default.
  - 7. The form shows the value used.
  - 8. The test asserts the four cases.
- **Data:** a queue of signed league changes on the device.
- **API and events:** the remote league sync route with the enqueue and sync actions.
- **UI:** the remote league panel.
- **Repo placement:** `apps/web/tests/remote-leagues-actions.test.ts`:`:129` to `:136`.
- **Dependencies:** SOC-2515.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/web/tests/remote-leagues-actions.test.ts`:`:129` to `:136`.
- **Baseline:** `[x]` exists, the decimal case needs a check.
- **Arabic and RTL:** Aliases and messages may be Arabic and are shown right to left.

### SOC-2519 Queue first, then sync

- **Parent / sub-features:** SOC-2515.
- **What it does:** A change is saved on the device first and sent after.
- **Rules and edge cases:**
  - 1. An invalid form makes no server call.
  - 2. A valid change calls enqueue and then sync, in that order.
  - 3. With nothing pending the message is Done.
  - 4. If the push leaves work pending the message says it is waiting.
  - 5. If the league refuses, the message says the league refused the change.
  - 6. If sync throws, the change stays queued and the message says Saved, not sent yet with the reason.
  - 7. If queueing fails the flow stops and says it could not queue the change.
  - 8. The tests assert the call lists and the messages.
- **Data:** a queue of signed league changes on the device.
- **API and events:** the remote league sync route with the enqueue and sync actions.
- **UI:** the remote league panel.
- **Repo placement:** `apps/web/tests/remote-leagues-actions.test.ts`:`:138` to `:200`.
- **Dependencies:** SOC-2515.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/web/tests/remote-leagues-actions.test.ts`:`:138` to `:200`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Aliases and messages may be Arabic and are shown right to left.

### SOC-2520 No ranking and no money in remote actions

- **Parent / sub-features:** SOC-2515.
- **What it does:** The actions are about membership only.
- **Rules and edge cases:**
  - 1. No action sets a score or a rank.
  - 2. No action sets a price or a prize.
  - 3. Invite codes are free and limited by use and time.
  - 4. The roster the actions work on is alphabetical, as SOC-2443 says.
  - 5. Messages never name another person's device key.
  - 6. The refusal text is neutral.
  - 7. The learner can leave at any time.
  - 8. A test scans the built bodies for rank, score and price and asserts none.
- **Data:** a queue of signed league changes on the device.
- **API and events:** the remote league sync route with the enqueue and sync actions.
- **UI:** the remote league panel.
- **Repo placement:** `apps/web/tests/remote-leagues-actions.test.ts`:`:11` to `:128`.
- **Dependencies:** SOC-2515.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/web/tests/remote-leagues-actions.test.ts`:`:11` to `:128`.
- **Baseline:** `[x]` by the test shapes, the scan `[ ]`.
- **Arabic and RTL:** Aliases and messages may be Arabic and are shown right to left.
