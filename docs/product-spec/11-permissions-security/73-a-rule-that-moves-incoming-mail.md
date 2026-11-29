# 11.73 A rule that moves incoming mail

A rule acts while nobody is watching, on mail that has not been read. These entries say what a rule may do, who may write one, and where its reach stops.

### PRM-770 A rule is owned by a person and runs with their rights

- **Parent / sub-features:** children PRM-771 (actions), PRM-776 (audit), PRM-779 (limits)
- **What it does:** A rule runs with the rights of the person who created it, so a rule never reaches mail its owner cannot read.
- **Rules and edge cases:**
  - 1. The rule row carries the owner, the shared inbox, the conditions, the actions, and the state.
  - 2. A rule whose owner loses access to the inbox stops running rather than running with another person's rights.
  - 3. A rule created by a person who leaves is paused, and an admin can adopt it, which is recorded.
  - 4. A test asserts that a rule owned by a person without inbox access does nothing.
  - 5. A rule cannot be owned by a group or a bot, and a bot that needs routing uses a webhook (PRM-757).
  - 6. The rule list shows the owner on every row, so a departing person's rules are findable.
  - 7. The limits say that a rule can act on mail that arrives after its owner's last sign in, and the mail may be missed if the rule is paused.
- **Data:** the rule row with its owner.
- **API and events:** the rule paused event.
- **UI:** The rule list with owner names.
- **Repo placement:** `packages/core/src/permissions/inbox-rule.ts` (new).
- **Dependencies:** PRM-010, PRM-020, PRM-771.
- **Acceptance:**
  - [ ] The row carries owner, inbox, conditions, actions and state.
  - [ ] A rule stops when its owner loses access.
  - [ ] A leaver's rule pauses and can be adopted.
  - [ ] The no access test exists.
  - [ ] Groups and bots cannot own a rule.
  - [ ] Owners are shown on every row.
  - [ ] The missed mail limit is stated.
- **Test plan:** an owner test, a pause test, an adoption test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` defines `PERMISSION_IDS` and no rule owner model exists.
- **Arabic and RTL:** The rule list is Arabic and addresses stay Latin.

### PRM-771 What a rule may do

- **Parent / sub-features:** parent PRM-770
- **What it does:** A rule may label, move, assign, or forward inside the workspace, and each action is checked against the owner's rights at the moment it runs.
- **Rules and edge cases:**
  - 1. The allowed actions are a fixed list, and each names the permission it needs.
  - 2. A rule that needs a permission its owner lacks fails that action and records the failure, and the mail is left as it was.
  - 3. A rule cannot delete mail, since a delete is not undoable by the recipient.
  - 4. A test asserts that a move action without the move permission leaves the mail in place.
  - 5. A rule cannot change the sender, the subject, or the recipients of a message.
  - 6. A forward inside the workspace is an action with its own permission, and a forward outside the workspace is a separate and stricter action (PRM-772).
  - 7. The limits say that a rule sees only the message headers and the body, and it cannot judge whether the mail matters.
- **Data:** the action list on the rule.
- **API and events:** the action failed event.
- **UI:** The action picker with permission notes.
- **Repo placement:** `packages/core/src/permissions/inbox-rule.ts` (new).
- **Dependencies:** PRM-770, PRM-010, PRM-772.
- **Acceptance:**
  - [ ] Actions are a fixed list with permissions.
  - [ ] A missing permission fails that action only.
  - [ ] Delete is not offered.
  - [ ] The move failure test exists.
  - [ ] Sender, subject and recipients cannot change.
  - [ ] Forwarding has two permissions.
  - [ ] The judgement limit is stated.
- **Test plan:** an action test, a failure test, a picker test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Action names are Arabic words.

### PRM-772 A rule that forwards outside the workspace

- **Parent / sub-features:** parent PRM-770; children PRM-742
- **What it does:** A rule may forward to an outside address only after an admin approves that address, and each forward is capped.
- **Rules and edge cases:**
  - 1. The outside address needs an admin approval recorded against the workspace, and the approval names the address and the rule.
  - 2. The rule forwards at most 200 messages a day, and a forward past the cap pauses the rule and tells the owner.
  - 3. The forwarded message carries a header that says it came from a rule, so a reader knows a person did not send it.
  - 4. A test asserts that a forward to an unapproved address is refused and the rule records it.
  - 5. The approval can be withdrawn, and withdrawal pauses every rule that uses the address.
  - 6. The forwarded body is the message as received, and attachments follow the outside attachment rule (PRM-560).
  - 7. The limits say that once a message is forwarded outside, the product cannot recall it.
- **Data:** the approved address row.
- **API and events:** the forward refused event.
- **UI:** The approval screen.
- **Repo placement:** `packages/core/src/permissions/inbox-rule.ts` (new).
- **Dependencies:** PRM-770, PRM-742, PRM-560.
- **Acceptance:**
  - [ ] An admin approves the address.
  - [ ] The daily cap is 200.
  - [ ] A forwarded message is marked as from a rule.
  - [ ] The unapproved refusal test exists.
  - [ ] Withdrawal pauses the rules.
  - [ ] Attachments follow the outside rule.
  - [ ] The no recall limit is stated.
- **Test plan:** an approval test, a cap test, a withdrawal test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The approval screen is Arabic and the address stays Latin.

### PRM-773 A rule that sees a message before anyone else

- **Parent / sub-features:** parent PRM-770
- **What it does:** Rules run in a fixed order and the order is visible, so a person can tell which rule acted first.
- **Rules and edge cases:**
  - 1. Rules run in the order shown in the list, and the order can be changed by drag with a recorded change.
  - 2. A rule that moves a message stops later rules from seeing it, and the list says so for a move action.
  - 3. A rule that labels a message lets later rules see it, so labels compose.
  - 4. A test asserts that a move in rule two prevents rule three from acting.
  - 5. The order change is recorded with the actor and the time.
  - 6. A rule can be set to run last regardless of position, which is for catch all rules.
  - 7. The limits say that the order is a queue and not a priority, and a slow rule delays later ones.
- **Data:** the order index per rule.
- **API and events:** the order changed event.
- **UI:** The ordered list with the move note.
- **Repo placement:** `packages/core/src/permissions/inbox-rule.ts` (new).
- **Dependencies:** PRM-770, PRM-771, PRM-776.
- **Acceptance:**
  - [ ] Rules run in list order.
  - [ ] A move stops later rules.
  - [ ] A label lets later rules see the message.
  - [ ] The move blocking test exists.
  - [ ] Order changes are recorded.
  - [ ] A run last setting exists.
  - [ ] The queue limit is stated.
- **Test plan:** an order test, a blocking test, a change test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic and order numbers use Arabic digits.

### PRM-774 A rule that matches more than intended

- **Parent / sub-features:** parent PRM-770
- **What it does:** A new rule runs in a dry run over recent mail and shows what it would have done, before it is turned on.
- **Rules and edge cases:**
  - 1. The dry run covers the last 200 messages in the inbox and reports the count each action would take.
  - 2. The dry run changes nothing and is recorded as a dry run, so a later audit can see it.
  - 3. A rule that would act on more than half the dry run sample shows a warning naming the count.
  - 4. A test asserts that a dry run leaves every message unchanged.
  - 5. The dry run is required for a rule with a forward action and optional for others.
  - 6. The dry run result is kept for 7 days and then dropped, so it does not become a second mailbox.
  - 7. The limits say that a dry run on old mail cannot predict new mail, and a rule can still surprise its owner.
- **Data:** the dry run result row.
- **API and events:** the dry run event.
- **UI:** The result with counts.
- **Repo placement:** `packages/core/src/permissions/inbox-rule.ts` (new).
- **Dependencies:** PRM-770, PRM-771, PRM-772.
- **Acceptance:**
  - [ ] The sample is the last 200 messages.
  - [ ] Nothing changes and the run is recorded.
  - [ ] A broad match warns with a count.
  - [ ] The unchanged test exists.
  - [ ] A forward rule needs a dry run.
  - [ ] Results drop after 7 days.
  - [ ] The prediction limit is stated.
- **Test plan:** a dry run test, a warning test, a retention test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The counts use Arabic digits.

### PRM-775 A rule on a shared inbox that several people read

- **Parent / sub-features:** parent PRM-770
- **What it does:** A rule in a shared inbox can assign a message to a person, and the assignment respects that person's access.
- **Rules and edge cases:**
  - 1. The assign action needs the assign permission and the target person's access to the inbox.
  - 2. An assignment to a person without access is refused and recorded, and the message stays unassigned.
  - 3. The assignee sees the message in their own list and gets one notice, and no further notices follow.
  - 4. A test asserts that an assignment to a non member is refused.
  - 5. A rule cannot assign to a group, since a group cannot act on a message.
  - 6. An assignment made by a rule is labelled as automatic, so a reader knows no person chose it.
  - 7. The limits say that a rule assigns on arrival and cannot see who is on leave.
- **Data:** the assignment with its source.
- **API and events:** the assignment event.
- **UI:** The automatic label.
- **Repo placement:** `packages/core/src/permissions/inbox-rule.ts` (new).
- **Dependencies:** PRM-770, PRM-771, PRM-040.
- **Acceptance:**
  - [ ] Assign needs permission and target access.
  - [ ] A non member target is refused.
  - [ ] One notice per assignment.
  - [ ] The refusal test exists.
  - [ ] Groups cannot be assigned.
  - [ ] Automatic assignments are labelled.
  - [ ] The leave limit is stated.
- **Test plan:** an assignment test, a refusal test, a label test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The label is Arabic.

### PRM-776 What the record says about a rule

- **Parent / sub-features:** parent PRM-770
- **What it does:** Each rule action is recorded with the rule, the owner, the message id, and the result, and the record holds no message body.
- **Rules and edge cases:**
  - 1. The record has the rule id, the owner, the message id, the action, and the result.
  - 2. The record holds no subject and no body, so the audit does not become a second copy of the mail.
  - 3. A record is readable by the inbox's admins and by the rule's owner.
  - 4. A test asserts that no subject or body appears in a rule record.
  - 5. A failure record names the missing permission, which is the useful part.
  - 6. The record is kept for 90 days and then removed, per the audit retention rule (PRM-420).
  - 7. The limits say that a message id without a body means the record is only useful while the message exists.
- **Data:** the rule action record.
- **API and events:** the record write.
- **UI:** The rule history view.
- **Repo placement:** `packages/core/src/permissions/inbox-rule.ts` (new).
- **Dependencies:** PRM-770, PRM-420, PRM-010.
- **Acceptance:**
  - [ ] The record has five fields.
  - [ ] No subject or body is stored.
  - [ ] Admins and the owner can read it.
  - [ ] The no body test exists.
  - [ ] A failure names the permission.
  - [ ] Retention is 90 days.
  - [ ] The message id limit is stated.
- **Test plan:** a record test, a body scan test, a retention test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The history view is Arabic.

### PRM-777 Turning a rule off

- **Parent / sub-features:** parent PRM-770
- **What it does:** A rule can be turned off and back on, and turning it off does not undo what it already did.
- **Rules and edge cases:**
  - 1. Off stops the rule at the next message, and a message already being processed finishes.
  - 2. Turning it back on does not replay the messages it skipped, since there is no queue of skipped mail.
  - 3. The state change is recorded with the actor and the time.
  - 4. A test asserts that no skipped message is acted on when the rule returns.
  - 5. A rule that is off for 30 days is offered for deletion in one line, and it is not deleted on its own.
  - 6. A paused rule, which is paused by the product for a failure or a cap, shows the reason on its row.
  - 7. The limits say that mail that arrived while the rule was off is not re-examined, and a person must look at it.
- **Data:** the state and reason.
- **API and events:** the state changed event.
- **UI:** The state on the row with the reason.
- **Repo placement:** `packages/core/src/permissions/inbox-rule.ts` (new).
- **Dependencies:** PRM-770, PRM-772, PRM-776.
- **Acceptance:**
  - [ ] Off stops at the next message.
  - [ ] No replay on return.
  - [ ] Changes are recorded.
  - [ ] The no replay test exists.
  - [ ] A 30 day offer to delete exists.
  - [ ] A paused rule shows its reason.
  - [ ] The missed mail limit is stated.
- **Test plan:** an off test, a replay test, a reason test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The reason text is Arabic.

### PRM-778 A rule that another person wants to change

- **Parent / sub-features:** parent PRM-770
- **What it does:** A rule can be edited only by its owner or an inbox admin, and an admin's edit is recorded as an admin edit.
- **Rules and edge cases:**
  - 1. The owner edits freely, and an admin edits with the admin flag on the record.
  - 2. Another reader of the inbox can see the rule and cannot edit it.
  - 3. An admin edit notifies the owner in one line, which is a change to their rule.
  - 4. A test asserts that a reader without the admin role cannot edit a rule.
  - 5. An admin can turn off a rule without editing it, and that is recorded as a separate action.
  - 6. An edit that adds a forward action needs the admin approval again, even when the address was approved before for another rule (PRM-772).
  - 7. The limits say that an admin can always change a rule, and the owner's only recourse is the record.
- **Data:** the admin flag on the edit.
- **API and events:** the admin edit event.
- **UI:** The one line to the owner.
- **Repo placement:** `packages/core/src/permissions/inbox-rule.ts` (new).
- **Dependencies:** PRM-770, PRM-772, PRM-040.
- **Acceptance:**
  - [ ] The owner and admins can edit.
  - [ ] Other readers cannot.
  - [ ] An admin edit notifies the owner once.
  - [ ] The reader refusal test exists.
  - [ ] Turning off is a separate action.
  - [ ] A new forward needs approval again.
  - [ ] The admin power limit is stated.
- **Test plan:** an edit permission test, a notice test, an approval test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The one line is Arabic.

### PRM-779 What a mail rule cannot promise

- **Parent / sub-features:** parent PRM-770
- **What it does:** The limits are stated, because a rule feels like a guarantee that mail is handled.
- **Rules and edge cases:**
  - 1. It cannot judge whether a message matters, and a wrong label is invisible to the sender.
  - 2. It cannot act on mail that arrived while it was off or paused.
  - 3. It cannot recall a message it forwarded outside the workspace.
  - 4. It cannot hide its own actions from the inbox's admins, since every action is recorded.
  - 5. It cannot run with rights its owner does not have, and a rule that needs more stops.
  - 6. It cannot see a message that an earlier rule moved away.
  - 7. Nothing here weakens a permission check, and a conflict between a broader rule and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the rules help.
- **Repo placement:** `packages/core/src/permissions/inbox-rule.ts` (new).
- **Dependencies:** PRM-770, PRM-772, PRM-777.
- **Acceptance:**
  - [ ] The judgement limit is stated.
  - [ ] The missed mail limit is stated.
  - [ ] The no recall limit is stated.
  - [ ] The record limit is stated.
  - [ ] The owner rights limit is stated.
  - [ ] The moved message limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
