# 11.74 When a person is suspended

Suspension is not removal and not a role change. These entries say exactly what stops, what stays, and who can reverse it.

### PRM-780 A suspended person keeps their data and loses their access

- **Parent / sub-features:** children PRM-781 (sessions), PRM-786 (reinstating), PRM-789 (limits)
- **What it does:** Suspension blocks every request from the person at once and changes nothing about the items they own.
- **Rules and edge cases:**
  - 1. The member row carries a suspended state with the actor, the time, and an optional reason shown only to admins.
  - 2. Every request from a suspended person is denied with the confirming denial rule (PRM-616), since they were a member.
  - 3. Items they own stay owned by them, and shares they created stay in place.
  - 4. A test asserts that a suspended person's request is denied on the next call.
  - 5. Suspension does not free a seat, and the member list says so on the row.
  - 6. Suspension is available to a workspace admin and not to a manager of a folder, since it is a workspace act.
  - 7. The limits say that a suspended person keeps what they downloaded before suspension.
- **Data:** the suspended state on the member row.
- **API and events:** the member suspended event.
- **UI:** The member row with the suspended label.
- **Repo placement:** `packages/core/src/permissions/suspend.ts` (new).
- **Dependencies:** PRM-010, PRM-616, PRM-781.
- **Acceptance:**
  - [ ] The state carries actor, time and reason.
  - [ ] Requests are denied with the confirming rule.
  - [ ] Items and shares are untouched.
  - [ ] The next call test exists.
  - [ ] No seat is freed.
  - [ ] Only a workspace admin can suspend.
  - [ ] The download limit is stated.
- **Test plan:** a denial test, an ownership test, a role test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has no suspended state.
- **Arabic and RTL:** The label is Arabic.

### PRM-781 What happens to open sessions

- **Parent / sub-features:** parent PRM-780
- **What it does:** Suspension ends every session at once, and the person's devices show a plain message rather than an error.
- **Rules and edge cases:**
  - 1. Every session token for the person is invalidated at the moment of suspension, and a request with an old token is denied.
  - 2. The device shows one line saying access is paused and to contact an admin, without naming the actor.
  - 3. A device that is offline keeps its cached items readable until it next reaches the server, and the limits say so.
  - 4. A test asserts that a session opened before suspension is denied after it.
  - 5. A local vault on their device is not wiped by suspension, since wiping is a separate action (ENC-570).
  - 6. The invalidation is recorded with the count of sessions ended.
  - 7. The limits say that a suspended person who never reconnects keeps local access indefinitely.
- **Data:** the invalidation record.
- **API and events:** the sessions ended event.
- **UI:** The paused line on the device.
- **Repo placement:** `packages/core/src/permissions/suspend.ts` (new).
- **Dependencies:** PRM-780, PRM-280, ENC-570.
- **Acceptance:**
  - [ ] All sessions end at suspension.
  - [ ] The device line names no actor.
  - [ ] Offline cached items stay readable.
  - [ ] The old session test exists.
  - [ ] The vault is not wiped.
  - [ ] The count is recorded.
  - [ ] The offline limit is stated.
- **Test plan:** a session test, a device message test, an offline test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The device line is Arabic.

### PRM-782 A suspended person's shares

- **Parent / sub-features:** parent PRM-780; children PRM-040
- **What it does:** Shares the suspended person created stay active, and the admins can see which ones depend on them.
- **Rules and edge cases:**
  - 1. A share created by a suspended person keeps working, since the recipients did nothing wrong.
  - 2. The share list marks the share with the creator's suspended state, so an admin can act on it.
  - 3. An admin can revoke those shares in one action, with a count and a confirmation (PRM-747).
  - 4. A test asserts that a recipient keeps access after the creator is suspended.
  - 5. A link created by the suspended person keeps working until it expires or is revoked, and the link list marks it.
  - 6. The suspension does not change any share's expiry.
  - 7. The limits say that the product does not know whether the shares were legitimate, so it keeps them.
- **Data:** none new.
- **API and events:** none.
- **UI:** The mark on shares and links.
- **Repo placement:** `packages/core/src/permissions/suspend.ts` (new).
- **Dependencies:** PRM-780, PRM-040, PRM-747.
- **Acceptance:**
  - [ ] Shares keep working.
  - [ ] They are marked with the creator state.
  - [ ] An admin can revoke them in one action.
  - [ ] The recipient access test exists.
  - [ ] Links are marked.
  - [ ] Expiry is unchanged.
  - [ ] The legitimacy limit is stated.
- **Test plan:** an access test, a mark test, a bulk revoke test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The mark text is Arabic.

### PRM-783 A suspended person's name on things

- **Parent / sub-features:** parent PRM-780
- **What it does:** A suspended person's name stays on what they wrote, with a suspended note, so the record reads correctly.
- **Rules and edge cases:**
  - 1. Comments and messages keep the author's name, and the profile shows the suspended state.
  - 2. The suspended note appears on the profile and not on every comment, so a thread stays readable.
  - 3. A mention of a suspended person still links to their profile, and the mention does not notify them.
  - 4. A test asserts that a mention of a suspended person sends no notice.
  - 5. An assignment to a suspended person shows as blocked in the assignee picker, with the reason.
  - 6. A suspended person cannot be added as a reviewer of a document, and the picker says why.
  - 7. The limits say that a reader may not notice the suspended note, and the product does not badge every mention.
- **Data:** none new.
- **API and events:** none.
- **UI:** The profile note and the picker states.
- **Repo placement:** `packages/core/src/permissions/suspend.ts` (new).
- **Dependencies:** PRM-780, PRM-614, PRM-040.
- **Acceptance:**
  - [ ] Names stay and the profile carries the note.
  - [ ] The note is not on every comment.
  - [ ] Mentions link but do not notify.
  - [ ] The no notice test exists.
  - [ ] Assignment shows blocked.
  - [ ] Reviewer picker refuses.
  - [ ] The visibility limit is stated.
- **Test plan:** a profile test, a mention test, a picker test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The note is Arabic and names keep their direction.

### PRM-784 A suspended person who is the only owner of a folder

- **Parent / sub-features:** parent PRM-780
- **What it does:** Suspension of the only owner of a folder is allowed and leaves a warning, since an unowned folder is a trap.
- **Rules and edge cases:**
  - 1. The suspension screen checks for folders where the person is the only owner and lists them with a count.
  - 2. The admin can add an owner before suspending, or suspend anyway with a confirmation.
  - 3. A folder with no active owner shows an ownerless mark in the folder list, visible to admins.
  - 4. A test asserts that the ownerless mark appears when the only owner is suspended.
  - 5. An admin can take ownership of an ownerless folder, which is recorded as an admin act.
  - 6. The warning lists at most 20 folders with a total count, so the screen stays usable.
  - 7. The limits say that an ownerless folder still works for its shares, so the risk is in future changes and not in reading.
- **Data:** the ownerless mark.
- **API and events:** the ownership taken event.
- **UI:** The warning list and the mark.
- **Repo placement:** `packages/core/src/permissions/suspend.ts` (new).
- **Dependencies:** PRM-780, PRM-020, PRM-040.
- **Acceptance:**
  - [ ] The check lists folders with a count.
  - [ ] An admin can add an owner first.
  - [ ] The ownerless mark is shown.
  - [ ] The mark test exists.
  - [ ] Admins can take ownership.
  - [ ] The list caps at 20.
  - [ ] The reading limit is stated.
- **Test plan:** a check test, a mark test, an ownership test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The warning is Arabic with counts in Arabic digits.

### PRM-785 A suspended person who asks to come back

- **Parent / sub-features:** parent PRM-780
- **What it does:** A suspended person can request a review, and the request reaches the admins without a conversation.
- **Rules and edge cases:**
  - 1. The paused line on their device carries a request review action, which needs no sign in beyond their session.
  - 2. The request sends one line to the workspace admins with the person's name and the request time, and no reason.
  - 3. A second request within 7 days is refused with a stated message, so admins are not flooded.
  - 4. A test asserts that one request produces exactly one admin notice.
  - 5. The request is recorded on the member row, so an admin sees it when reviewing.
  - 6. The person gets no confirmation beyond the button state, since the admins may not act.
  - 7. The limits say that the product does not decide whether the suspension was fair.
- **Data:** the review request row.
- **API and events:** the review requested event.
- **UI:** The request action and the button state.
- **Repo placement:** `packages/core/src/permissions/suspend.ts` (new).
- **Dependencies:** PRM-780, PRM-040, PRM-614.
- **Acceptance:**
  - [ ] The action exists on the paused line.
  - [ ] One line reaches admins with name and time.
  - [ ] A 7 day limit applies.
  - [ ] The one notice test exists.
  - [ ] The request is on the member row.
  - [ ] No confirmation to the person.
  - [ ] The fairness limit is stated.
- **Test plan:** a request test, a limit test, a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-786 Reinstating a suspended person

- **Parent / sub-features:** parent PRM-780
- **What it does:** Reinstating restores the same access the person had, and it does not restore ended sessions.
- **Rules and edge cases:**
  - 1. The role, the folder shares, and the group memberships are the same after reinstating as before suspension.
  - 2. The person signs in again, since sessions were ended and are not recreated.
  - 3. The reinstating is recorded with the actor and the time, and the reason field stays from the suspension.
  - 4. A test asserts that a reinstated person has the same share list as before.
  - 5. A share revoked during the suspension stays revoked, since the revoke was a separate act.
  - 6. A role change made during the suspension stays, and the reinstating does not roll it back.
  - 7. The limits say that work done during a long suspension may be stale, and the product does not reconcile it.
- **Data:** the reinstated state.
- **API and events:** the member reinstated event.
- **UI:** The member row back to active.
- **Repo placement:** `packages/core/src/permissions/suspend.ts` (new).
- **Dependencies:** PRM-780, PRM-781, PRM-740.
- **Acceptance:**
  - [ ] Role, shares and groups are restored.
  - [ ] Sign in is required again.
  - [ ] The act is recorded.
  - [ ] The share list test exists.
  - [ ] Revoked shares stay revoked.
  - [ ] Role changes stay.
  - [ ] The staleness limit is stated.
- **Test plan:** a restore test, a revoke test, a sign in test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The member row text is Arabic.

### PRM-787 Suspending a whole group of people

- **Parent / sub-features:** parent PRM-780
- **What it does:** A bulk suspension takes a list, shows the count and the ownerless folders, and applies to each person separately.
- **Rules and edge cases:**
  - 1. The action takes a list of at most 100 people and shows the count before it applies.
  - 2. Each person is suspended individually, so one failure does not roll back the rest, and the result lists the failures.
  - 3. The ownerless folder warning covers the whole list and caps its detail at 20 folders.
  - 4. A test asserts that a partial failure leaves the successes suspended.
  - 5. The action is recorded once with the count and once per person.
  - 6. A person already suspended is skipped and counted as skipped.
  - 7. The limits say that a bulk suspension can remove the last active owner of several folders at once, and the warning is the only guard.
- **Data:** the bulk record.
- **API and events:** the bulk suspended event.
- **UI:** The count and the failure list.
- **Repo placement:** `packages/core/src/permissions/suspend.ts` (new).
- **Dependencies:** PRM-780, PRM-784, PRM-040.
- **Acceptance:**
  - [ ] The list caps at 100.
  - [ ] Each person is applied separately.
  - [ ] The folder warning covers the list.
  - [ ] The partial failure test exists.
  - [ ] One record plus per person records.
  - [ ] Already suspended people are skipped.
  - [ ] The last owner limit is stated.
- **Test plan:** a bulk test, a partial failure test, a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The counts use Arabic digits.

### PRM-788 A suspension that is not a suspension

- **Parent / sub-features:** parent PRM-780
- **What it does:** Removing a person, changing their role, and suspending them are three different acts, and the product names them so a mistaken one is visible.
- **Rules and edge cases:**
  - 1. The member menu lists the three acts with one line each saying what changes.
  - 2. Removal ends the member row and revokes shares, and it is not reversible by reinstating (PRM-756 has the bot case; a person's removal keeps their items).
  - 3. A role change keeps access and changes what it reaches, and it is reversible.
  - 4. Suspension blocks access and keeps everything else, and it is reversible.
  - 5. A test asserts that each act produces a distinct record type.
  - 6. The one line for each act is the same text wherever the act appears, so a person learns it once.
  - 7. The limits say that the three acts are easy to confuse, and the confirmation names the act in the button.
- **Data:** three record types.
- **API and events:** three events.
- **UI:** The member menu with three lines.
- **Repo placement:** `packages/core/src/permissions/suspend.ts` (new).
- **Dependencies:** PRM-780, PRM-020, PRM-786.
- **Acceptance:**
  - [ ] Three acts are listed with lines.
  - [ ] Removal is not reversible by reinstating.
  - [ ] A role change is reversible.
  - [ ] Suspension is reversible.
  - [ ] The distinct record test exists.
  - [ ] The text is identical everywhere.
  - [ ] The button names the act.
- **Test plan:** a record test, a copy review, a menu test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The three lines are Arabic.

### PRM-789 What a suspension cannot promise

- **Parent / sub-features:** parent PRM-780
- **What it does:** The limits are stated, because a suspension sounds like the person is out.
- **Rules and edge cases:**
  - 1. It cannot reach a device that stays offline, which keeps its cached items readable.
  - 2. It cannot undo a download or a copy the person made before it.
  - 3. It cannot stop a share the person created from working, and only a revoke does that.
  - 4. It cannot free a seat, so a suspended person still counts.
  - 5. It cannot tell whether the person is the only owner of a folder beyond the warning it shows.
  - 6. It cannot prevent a reinstating from restoring access the admins did not intend to restore, since the state is restored as it was.
  - 7. Nothing here weakens a permission check, and a conflict between a faster suspension and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the members help.
- **Repo placement:** `packages/core/src/permissions/suspend.ts` (new).
- **Dependencies:** PRM-780, PRM-782, PRM-786.
- **Acceptance:**
  - [ ] The offline limit is stated.
  - [ ] The download limit is stated.
  - [ ] The share limit is stated.
  - [ ] The seat limit is stated.
  - [ ] The owner warning limit is stated.
  - [ ] The restore limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
