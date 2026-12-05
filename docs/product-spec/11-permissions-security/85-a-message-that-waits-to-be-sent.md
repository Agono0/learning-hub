# 11.85 A message that waits to be sent

A scheduled message is written now and sent later, when permissions may have changed. These entries say what is checked at send time.

### PRM-890 A scheduled message is rechecked before it sends

- **Parent / sub-features:** children PRM-891 (checks), PRM-896 (cancel), PRM-899 (limits)
- **What it does:** The sender's access to the conversation and to every attached item is checked again at send time, and a failure cancels the send.
- **Rules and edge cases:**
  - 1. The check covers the sender's membership in the conversation and their read access to each attached item.
  - 2. A failed check cancels the send and tells the sender once with the reason.
  - 3. The message is not sent in a degraded form, such as without the attachment.
  - 4. A test asserts that a scheduled message to a conversation the sender left is cancelled.
  - 5. A cancelled message stays as a draft so the sender can fix and send it.
  - 6. The check runs at the scheduled minute and not earlier, so a permission removed a minute before is caught.
  - 7. The limits say that a permission removed a second after the send cannot be caught, and the send stands.
- **Data:** the scheduled row with its checks.
- **API and events:** the send cancelled event.
- **UI:** The cancellation notice.
- **Repo placement:** `packages/core/src/permissions/schedule.ts` (new).
- **Dependencies:** PRM-010, PRM-040, PRM-891.
- **Acceptance:**
  - [ ] Membership and item access are checked.
  - [ ] A failure cancels and tells the sender.
  - [ ] No degraded send happens.
  - [ ] The left conversation test exists.
  - [ ] The message stays as a draft.
  - [ ] The check runs at the minute.
  - [ ] The late removal limit is stated.
- **Test plan:** a check test, a cancellation test, a draft test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no scheduled send.
- **Arabic and RTL:** The notice is Arabic.

### PRM-891 Who sees a scheduled message before it sends

- **Parent / sub-features:** parent PRM-890
- **What it does:** A scheduled message is visible only to its sender and to no one else, not even a conversation admin.
- **Rules and edge cases:**
  - 1. The message is not in the conversation until it sends, so no reader sees it early.
  - 2. An admin cannot read a scheduled message, since it is not yet part of the conversation.
  - 3. The sender's own list shows the scheduled message with its time.
  - 4. A test asserts that a conversation admin cannot list another person's scheduled messages.
  - 5. A scheduled message counts toward the sender's own draft list and not the conversation's.
  - 6. Deleting the conversation cancels its scheduled messages, and the sender is told once.
  - 7. The limits say that a person who shares their screen reveals a scheduled message, and the product cannot prevent that.
- **Data:** none new.
- **API and events:** none.
- **UI:** The sender's scheduled list.
- **Repo placement:** `packages/core/src/permissions/schedule.ts` (new).
- **Dependencies:** PRM-890, PRM-520, PRM-040.
- **Acceptance:**
  - [ ] It is invisible until sent.
  - [ ] Admins cannot read it.
  - [ ] The sender sees the time.
  - [ ] The admin test exists.
  - [ ] It counts as a draft.
  - [ ] A deleted conversation cancels it.
  - [ ] The screen share limit is stated.
- **Test plan:** a visibility test, an admin test, a deletion test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-892 A scheduled message with an attachment

- **Parent / sub-features:** parent PRM-890
- **What it does:** An attachment on a scheduled message is a link to the item, and the item's access is checked at send time rather than at schedule time.
- **Rules and edge cases:**
  - 1. The scheduled row holds an item reference and not a copy of the item.
  - 2. The recipient's access is checked at send, so a share removed in between cancels the send.
  - 3. The sender sees one line at schedule time saying the recipient reads the current version (ENC-740).
  - 4. A test asserts that a removed share cancels the scheduled send.
  - 5. The cancellation notice names the item, so the sender knows what changed.
  - 6. A rescheduled message re-runs the check at its new time, and the old row is removed.
  - 7. The limits say that a scheduled send is a delayed grant of attention and not a delayed grant of access, and the item's own share decides.
- **Data:** the item reference on the row.
- **API and events:** none.
- **UI:** The schedule time line.
- **Repo placement:** `packages/core/src/permissions/schedule.ts` (new).
- **Dependencies:** PRM-890, ENC-740, PRM-040.
- **Acceptance:**
  - [ ] The row holds a reference.
  - [ ] Access is checked at send.
  - [ ] The line appears at schedule time.
  - [ ] The removed share test exists.
  - [ ] The notice names the item.
  - [ ] Rescheduling re-checks.
  - [ ] The attention limit is stated.
- **Test plan:** a reference test, a removed share test, a reschedule test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-893 A scheduled message from a person who is suspended

- **Parent / sub-features:** parent PRM-890
- **What it does:** A suspension cancels a person's scheduled messages, since a suspended person cannot send.
- **Rules and edge cases:**
  - 1. Suspension cancels every scheduled message from that person, and the count is recorded.
  - 2. The cancelled messages stay as drafts, so a reinstating leaves them available.
  - 3. The person is not told while suspended, and the drafts appear after a reinstating.
  - 4. A test asserts that a suspended person's scheduled message does not send.
  - 5. A reinstating does not reschedule the messages, and the person schedules them again.
  - 6. The cancellation is recorded with the suspension, so an admin sees what stopped.
  - 7. The limits say that a reinstated person may not notice their messages did not go, and the drafts are the only sign.
- **Data:** the cancelled rows.
- **API and events:** the scheduled cancelled event.
- **UI:** The drafts after a reinstating.
- **Repo placement:** `packages/core/src/permissions/schedule.ts` (new).
- **Dependencies:** PRM-890, PRM-780, PRM-786.
- **Acceptance:**
  - [ ] All scheduled messages are cancelled.
  - [ ] They stay as drafts.
  - [ ] No notice during suspension.
  - [ ] The no send test exists.
  - [ ] No automatic reschedule.
  - [ ] The cancellation is recorded.
  - [ ] The unnoticed limit is stated.
- **Test plan:** a suspension test, a draft test, a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The draft list is Arabic.

### PRM-894 A scheduled message to a group

- **Parent / sub-features:** parent PRM-890
- **What it does:** A scheduled message to a group reaches the members at send time, and a member added in between receives it.
- **Rules and edge cases:**
  - 1. The audience is computed at send time from the group's membership then.
  - 2. A member added in between receives the message, since they are a member when it sends.
  - 3. A member removed in between does not receive it.
  - 4. A test asserts that a member added after scheduling receives the message.
  - 5. The sender sees one line at schedule time saying the audience will be the group at send time.
  - 6. The message shows the group and not a member list, per the group rule (ENC-746).
  - 7. The limits say that a sender who wants the audience fixed must send now, and the product does not freeze a group's audience.
- **Data:** none new.
- **API and events:** none.
- **UI:** The audience line.
- **Repo placement:** `packages/core/src/permissions/schedule.ts` (new).
- **Dependencies:** PRM-890, PRM-580, ENC-746.
- **Acceptance:**
  - [ ] The audience is computed at send.
  - [ ] Later members receive it.
  - [ ] Removed members do not.
  - [ ] The later member test exists.
  - [ ] The line appears at schedule time.
  - [ ] The message shows the group.
  - [ ] The fixed audience limit is stated.
- **Test plan:** an audience test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-895 A scheduled message that nobody sends

- **Parent / sub-features:** parent PRM-890
- **What it does:** A scheduled message that cannot send after three attempts is kept as a draft with a failure line, and the sender is told once.
- **Rules and edge cases:**
  - 1. A transient failure is retried twice, and a third failure keeps the message as a draft.
  - 2. The draft carries one line naming the failure, which the sender sees.
  - 3. The sender is told once and not on every retry.
  - 4. A test asserts that three failures leave a draft and one notice.
  - 5. The retries are spaced a minute apart, so a short outage is survived.
  - 6. A failure that is a permission problem is not retried, per PRM-890.
  - 7. The limits say that a message can arrive after its intended time by up to two minutes, and the product does not promise a precise minute.
- **Data:** the attempt count.
- **API and events:** none.
- **UI:** The failure line on the draft.
- **Repo placement:** `packages/core/src/permissions/schedule.ts` (new).
- **Dependencies:** PRM-890, PRM-891, PRM-380.
- **Acceptance:**
  - [ ] Two retries and then a draft.
  - [ ] The failure line is shown.
  - [ ] One notice only.
  - [ ] The three failure test exists.
  - [ ] Retries are a minute apart.
  - [ ] Permission failures are not retried.
  - [ ] The two minute limit is stated.
- **Test plan:** a retry test, a draft test, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The failure line is Arabic.

### PRM-896 Cancelling and rescheduling

- **Parent / sub-features:** parent PRM-890
- **What it does:** A sender can cancel or reschedule a message up to the minute before it sends, and the change is one record.
- **Rules and edge cases:**
  - 1. Cancelling removes the scheduled row and the message never sends.
  - 2. Rescheduling changes the time and keeps the body and the attachments.
  - 3. A change made in the last minute may be too late, and the screen says the message may already be sending.
  - 4. A test asserts that a cancel a minute before prevents the send.
  - 5. The change is recorded with the actor and the time, and no one else is told.
  - 6. A reschedule to a time in the past is refused with a stated error.
  - 7. The limits say that a send already started cannot be stopped, and the screen says so instead of offering a cancel.
- **Data:** the change record.
- **API and events:** none.
- **UI:** The cancel and reschedule actions.
- **Repo placement:** `packages/core/src/permissions/schedule.ts` (new).
- **Dependencies:** PRM-890, PRM-891, PRM-380.
- **Acceptance:**
  - [ ] Cancel removes the row.
  - [ ] Reschedule keeps body and attachments.
  - [ ] The last minute warning appears.
  - [ ] The minute before test exists.
  - [ ] The change is recorded.
  - [ ] A past time is refused.
  - [ ] The started send limit is stated.
- **Test plan:** a cancel test, a reschedule test, a past time test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The actions are Arabic.

### PRM-897 A scheduled message in an archived workspace

- **Parent / sub-features:** parent PRM-890; children PRM-850
- **What it does:** Archiving cancels scheduled messages, since an archived workspace refuses writes.
- **Rules and edge cases:**
  - 1. The archive cancels every scheduled message in the workspace and records the count.
  - 2. The messages stay as drafts for their senders, and they cannot be rescheduled while archived.
  - 3. The senders are told once, with the count for each sender.
  - 4. A test asserts that a scheduled message does not send after an archive.
  - 5. An unarchive does not reschedule, and a sender schedules again.
  - 6. A message scheduled during the archive is refused at schedule time, since scheduling is a write.
  - 7. The limits say that a cancelled message may be forgotten by its sender, and the draft list is the only reminder.
- **Data:** the cancelled rows.
- **API and events:** none.
- **UI:** The sender notice.
- **Repo placement:** `packages/core/src/permissions/schedule.ts` (new).
- **Dependencies:** PRM-890, PRM-850, PRM-896.
- **Acceptance:**
  - [ ] The archive cancels them.
  - [ ] They stay as drafts.
  - [ ] Senders are told once.
  - [ ] The no send test exists.
  - [ ] Unarchive does not reschedule.
  - [ ] Scheduling is refused while archived.
  - [ ] The forgotten draft limit is stated.
- **Test plan:** an archive test, a notice test, a schedule refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic.

### PRM-898 A scheduled message that a policy forbids

- **Parent / sub-features:** parent PRM-890
- **What it does:** A workspace policy can forbid scheduling outside working hours, and the refusal names the allowed window.
- **Rules and edge cases:**
  - 1. The policy sets a window, and a scheduled time outside it is refused at schedule time.
  - 2. The refusal names the window in the workspace's own time zone.
  - 3. The policy does not affect a message sent now, since the rule is about timing and not content.
  - 4. A test asserts that a time outside the window is refused.
  - 5. The policy can be turned off by an admin, and turning it off is recorded.
  - 6. A message scheduled inside the window but sent later, after a retry, is not cancelled for leaving the window.
  - 7. The limits say that the policy cannot stop a person sending at an odd hour by hand, and it only covers scheduling.
- **Data:** the policy window.
- **API and events:** none.
- **UI:** The refusal with the window.
- **Repo placement:** `packages/core/src/permissions/schedule.ts` (new).
- **Dependencies:** PRM-890, PRM-100, PRM-895.
- **Acceptance:**
  - [ ] The window is enforced at schedule time.
  - [ ] The window is named in the workspace zone.
  - [ ] Sending now is unaffected.
  - [ ] The refusal test exists.
  - [ ] Turning it off is recorded.
  - [ ] Retries do not re-check the window.
  - [ ] The by hand limit is stated.
- **Test plan:** a policy test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic and the window uses Arabic digits.

### PRM-899 What a scheduled message cannot promise

- **Parent / sub-features:** parent PRM-890
- **What it does:** The limits are stated, because scheduling feels like the message is already sent.
- **Rules and edge cases:**
  - 1. It cannot send without the sender's access at send time, and a removed access cancels it.
  - 2. It cannot freeze the audience of a group, which is computed at send.
  - 3. It cannot guarantee the minute, and a retry can delay a message by up to two minutes.
  - 4. It cannot stop a send that already started.
  - 5. It cannot keep a suspended or archived workspace from cancelling it.
  - 6. It cannot hide the message from the sender's own device, and a screen share shows it.
  - 7. Nothing here weakens a permission check, and a conflict between a reliable send and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the scheduling help.
- **Repo placement:** `packages/core/src/permissions/schedule.ts` (new).
- **Dependencies:** PRM-890, PRM-894, PRM-896.
- **Acceptance:**
  - [ ] The access limit is stated.
  - [ ] The audience limit is stated.
  - [ ] The minute limit is stated.
  - [ ] The started send limit is stated.
  - [ ] The cancellation limit is stated.
  - [ ] The screen share limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
