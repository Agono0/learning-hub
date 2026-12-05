# 22.37 League invite and moderation tests

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `apps/worker/tests/league-invites.test.ts` (289 lines): test names and assertions read for invite only rooms (invite required 409, equal invite invalid bodies for spent and unknown codes, expiry on the room clock, immediate revoke, digest only storage, public views with only policy and a live count), rename and leave, a restart, founder removal and blocking (blocked 409, not founder), a spectate view without blocked handles or the log, and founder transfer. The room code was not read and the tests were not run here.

### REL-2680 Invite only rooms

- **Parent / sub-features:** REL-2674.
- **What it does:** A room that needs an invite refuses a join without a code.
- **Rules and edge cases:**
  - 1. A join with no code answers 409 with the code invite required.
  - 2. A valid code lets the join succeed.
  - 3. A spent code answers 409 invite invalid, the same body as an unknown code.
  - 4. The same answer for spent and unknown codes means a guesser learns nothing about which codes existed.
  - 5. Revoking a code takes effect at once and the next use answers invite invalid.
  - 6. Codes expire on the room's own clock and not the sender's clock.
  - 7. Public views show that the room is invite only and a live code count, nothing else about invites.
  - 8. The tests assert the codes, the equal bodies and the count.
- **Data:** the league room state in worker storage.
- **API and events:** the room join, mutate, state and spectate routes with the codes in the rules.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-invites.test.ts`:`:85` to `:168`.
- **Dependencies:** REL-2680.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-invites.test.ts`:`:85` to `:168`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Codes are shown as translated messages.

### REL-2681 Invite codes are never stored in plain text

- **Parent / sub-features:** REL-2680.
- **What it does:** Only a digest of a code is kept.
- **Rules and edge cases:**
  - 1. The room digests the code and stores the digest.
  - 2. The stored text does not contain the code and does contain the digest.
  - 3. The public view contains neither the code nor the digest.
  - 4. The spectate view does not contain the digest.
  - 5. The state view has no invites list.
  - 6. A founder sees a code once, when it is made, `[unverified]`.
  - 7. A leaked storage dump does not give a working code.
  - 8. The test asserts the three absences.
- **Data:** the league room state in worker storage.
- **API and events:** the room join, mutate, state and spectate routes with the codes in the rules.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-invites.test.ts`:`:94` to `:108` and `:157` to `:168`.
- **Dependencies:** REL-2680.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-invites.test.ts`:`:94` to `:108` and `:157` to `:168`.
- **Baseline:** `[x]` test exists.
- **Arabic and RTL:** Codes are shown as translated messages.

### REL-2682 Names and leaving

- **Parent / sub-features:** REL-2680.
- **What it does:** A member can rename and leave, and views follow.
- **Rules and edge cases:**
  - 1. A rename shows in the member view as the alias.
  - 2. A leave removes the member from the spectator list.
  - 3. The test expects the aliases Bobby and Fay, then Fay alone after a leave.
  - 4. Aliases are the member's own text and may be Arabic.
  - 5. Aliases are shown right to left when Arabic.
  - 6. A leave is allowed at any time.
  - 7. Leaving does not erase past results, `[unverified]`.
  - 8. The test asserts the list before and after.
- **Data:** the league room state in worker storage.
- **API and events:** the room join, mutate, state and spectate routes with the codes in the rules.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-invites.test.ts`:`:169` to `:182`.
- **Dependencies:** REL-2680.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-invites.test.ts`:`:169` to `:182`.
- **Baseline:** `[x]` test exists.
- **Arabic and RTL:** Aliases may be Arabic.

### REL-2683 State survives a restart

- **Parent / sub-features:** REL-2680.
- **What it does:** Invites and members are stored and reloaded.
- **Rules and edge cases:**
  - 1. A new room instance with the same storage keeps its invites.
  - 2. A code still works after the restart.
  - 3. A spent code stays spent.
  - 4. A revoked code stays revoked.
  - 5. Restart needs no manual step.
  - 6. The test covers one restart.
  - 7. More restarts are `[ ]`.
  - 8. The test asserts a join succeeds with a pre restart code.
- **Data:** the league room state in worker storage.
- **API and events:** the room join, mutate, state and spectate routes with the codes in the rules.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-invites.test.ts`:`:183` to `:209`.
- **Dependencies:** REL-2680.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-invites.test.ts`:`:183` to `:209`.
- **Baseline:** `[x]` one restart tested.
- **Arabic and RTL:** Codes are shown as translated messages.

### REL-2684 Founder moderation

- **Parent / sub-features:** REL-2680.
- **What it does:** Only the founder removes members, and removal blocks a return.
- **Rules and edge cases:**
  - 1. Founder removal answers 200.
  - 2. The removed member gets 409 with the code blocked on rejoin.
  - 3. A non founder cannot remove anyone and gets not founder with a status that is never 200.
  - 4. The spectate view does not list blocked handles.
  - 5. The member state view records moderation in a log and the spectate view never shows the log or the blocked list.
  - 6. Moderation is private to the room's members.
  - 7. No moderation action changes anyone's points, `[unverified]`.
  - 8. The tests assert the codes and the absent words.
- **Data:** the league room state in worker storage.
- **API and events:** the room join, mutate, state and spectate routes with the codes in the rules.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-invites.test.ts`:`:210` to `:266`.
- **Dependencies:** REL-2680.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-invites.test.ts`:`:210` to `:266`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Codes are shown as translated messages.

### REL-2685 Founder transfer

- **Parent / sub-features:** REL-2680.
- **What it does:** The founder role can pass to another member.
- **Rules and edge cases:**
  - 1. After a transfer the new founder can moderate.
  - 2. The old founder is refused with 409 not founder.
  - 3. The log records one transfer action.
  - 4. A transfer is an explicit action and never automatic.
  - 5. A room always has one founder.
  - 6. A founder who leaves must transfer first, `[unverified]` as no test covers it.
  - 7. The test asserts the log list is transfer only.
  - 8. A test for leaving as the founder is `[ ]`.
- **Data:** the league room state in worker storage.
- **API and events:** the room join, mutate, state and spectate routes with the codes in the rules.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-invites.test.ts`:`:268` to `:290`.
- **Dependencies:** REL-2680.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-invites.test.ts`:`:268` to `:290`.
- **Baseline:** `[x]` the transfer tests exist, the leave case `[ ]`.
- **Arabic and RTL:** Codes are shown as translated messages.
