# 11.44 Reporting and blocking a person

A workspace needs a way to stop one person reaching another, and it needs to work without asking the person being reported to cooperate.

### PRM-480 Blocking is a personal control

- **Parent / sub-features:** children PRM-481 (scope), PRM-482 (reports), PRM-483 (owners), PRM-489 (limits)
- **What it does:** A person can block another person, and the block stops direct contact without changing either person's access to workspace content.
- **Rules and edge cases:**
  - 1. A block stops direct mentions, direct messages, invitations to items, and share links sent directly to the blocked person.
  - 2. A block does not remove either person's access to shared items, because taking content away would be a permission change with a different owner.
  - 3. The blocked person is not told about the block, because telling them invites retaliation.
  - 4. The blocker sees the block in their own settings, with the person's name and the date.
  - 5. A block applies in every workspace both people are in, because it is a personal control rather than a workspace one.
  - 6. A block can be lifted by the blocker at any time, and the other person is still not told.
  - 7. A person cannot block themselves, and a person cannot block an owner who is acting on a report about them; that case goes to another owner (PRM-483).
- **Data:** `blocks` table with blocker id, blocked id, and created at.
- **API and events:** create and delete a block; no event to the blocked person.
- **UI:** The block action on a profile and the block list in settings.
- **Repo placement:** `packages/core/src/permissions/blocks.ts` (new).
- **Dependencies:** PRM-050, PRM-140, PRM-482.
- **Acceptance:**
  - [ ] All four contact routes are stopped.
  - [ ] Content access is unchanged.
  - [ ] The blocked person is never notified.
  - [ ] The blocker sees the entry with a date.
  - [ ] The block applies in every shared workspace.
  - [ ] Lifting is silent.
  - [ ] The self block and owner exception are handled.
- **Test plan:** handler tests per contact route, a test that no notice is sent.
- **Sources:** our design.
- **Baseline:** `[ ]` no blocks table exists.
- **Arabic and RTL:** The settings row shows the name as stored and the date in the reader's timezone.

### PRM-481 What a block does and does not stop

- **Parent / sub-features:** parent PRM-480
- **What it does:** The block's edges are stated, so nobody relies on it for something it does not do.
- **Rules and edge cases:**
  - 1. A block stops a direct share with the blocked person and stops their direct share with the blocker.
  - 2. It does not stop a share through a group both people are in, because that is a group decision.
  - 3. It does not stop comments on an item both people can read, and the blocker can mute comments from that person on their own view.
  - 4. It does not stop a workspace owner from contacting the blocker about workspace matters, which is why the report path exists.
  - 5. It does not hide the blocked person's edits from shared items, because the content belongs to the workspace.
  - 6. It does not stop a share link that was created before the block and is held by someone else.
  - 7. The settings text lists these six edges in plain words.
- **Data:** none new.
- **API and events:** the block check in the share and mention paths.
- **UI:** The settings text with the six edges.
- **Repo placement:** `packages/core/src/permissions/blocks.ts` (new).
- **Dependencies:** PRM-480, PRM-290, PRM-140.
- **Acceptance:**
  - [ ] Direct shares are stopped both ways.
  - [ ] Group shares are not stopped.
  - [ ] Comments are muted per view, not removed.
  - [ ] Owner contact is unaffected.
  - [ ] Edits stay visible.
  - [ ] Older links held by others are unaffected.
  - [ ] The six edges are stated.
- **Test plan:** a handler test per edge, a copy review of the settings text.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each edge is one Arabic sentence so the list survives translation.

### PRM-482 Reporting a person to the workspace

- **Parent / sub-features:** parent PRM-480
- **What it does:** A report reaches a workspace owner with enough context to act and without exposing the reporter to the reported person.
- **Rules and edge cases:**
  - 1. A report names the person, the item or message it concerns, a category from a short fixed list, and an optional description.
  - 2. The report goes to owners of the workspace where the item lives, and to no one else.
  - 3. The reporter's name is visible to the owners, because an anonymous report cannot be followed up, and the reporter is told that before sending.
  - 4. The reported person is not told who reported them, and the report is not shown to them at all.
  - 5. The report is a record with a status of open, actioned, or dismissed, and the owner must record a reason for either closing state.
  - 6. A report about an owner goes to the other owners, and when there is only one owner it goes to the workspace's support contact if one is set.
  - 7. The reporter gets one acknowledgement and one outcome notice, and nothing about the details of any action taken.
- **Data:** `reports` table with the fields, status, and the decision reason.
- **API and events:** create, list, decide; `report.changed`.
- **UI:** The report form with the disclosure line, and the report queue for owners.
- **Repo placement:** `packages/core/src/permissions/reports.ts` (new), `apps/web/src/app/workspace/[id]/security/reports.tsx` (new).
- **Dependencies:** PRM-480, PRM-483, PRM-050.
- **Acceptance:**
  - [ ] All four fields are captured.
  - [ ] Only workspace owners see it.
  - [ ] The reporter is told their name is visible first.
  - [ ] The reported person sees nothing.
  - [ ] Both closing states need a reason.
  - [ ] An owner report goes to other owners.
  - [ ] The reporter gets two notices and no details.
- **Test plan:** handler tests for routing including the single owner case, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` no reports table exists.
- **Arabic and RTL:** The disclosure line is one Arabic sentence and the category list uses Arabic labels.

### PRM-483 What an owner may do about a report

- **Parent / sub-features:** parent PRM-482
- **What it does:** The owner has a small set of actions, each with a record, and none of them silently deletes evidence.
- **Rules and edge cases:**
  - 1. The owner can dismiss with a reason, warn the person, restrict the person to read only in the workspace, suspend them, or remove them.
  - 2. A warning is a message to the person that names the workspace and the category, and not the reporter.
  - 3. Restricting or suspending is recorded with the reason and the end date when one is set.
  - 4. Removing a person keeps their content in the workspace and transfers nothing, per the ownership rules (PRM-130).
  - 5. The owner cannot delete the reported message or item as part of the decision, because evidence handling is separate.
  - 6. Two owners cannot act on the same report twice; the second decision is refused with the first decision shown.
  - 7. Every decision writes an audit row with the report id, and the reporter's outcome notice is generated from the decision kind only.
- **Data:** the decision kind and reason on the report row.
- **API and events:** a decide endpoint and `report.changed`.
- **UI:** The decision panel with the five actions.
- **Repo placement:** `packages/core/src/permissions/reports.ts` (new).
- **Dependencies:** PRM-482, PRM-130, PRM-100.
- **Acceptance:**
  - [ ] The five actions exist.
  - [ ] The warning never names the reporter.
  - [ ] Restriction and suspension record reason and end.
  - [ ] Removal keeps content.
  - [ ] No evidence deletion through the report.
  - [ ] A second decision is refused.
  - [ ] The audit row carries the report id.
- **Test plan:** handler tests per action, a double decision test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The five action labels are short Arabic words and the reason field reads right to left.

### PRM-484 A block during an active investigation

- **Parent / sub-features:** parent PRM-480; children PRM-150
- **What it does:** A block never destroys evidence an investigation needs, and an investigation never overrides a block to force contact.
- **Rules and edge cases:**
  - 1. A block does not delete messages or comments already sent, so the record stays for an investigator.
  - 2. The investigator sees the messages and the block state, and knows the block exists.
  - 3. The investigation does not send messages from the reported person to the reporter, and any question to the reporter comes from an owner.
  - 4. A block placed during an investigation is recorded with its date, so the timeline is readable.
  - 5. Lifting a block is the blocker's decision alone, and an owner cannot lift it.
  - 6. A suspension overrides a block for workspace notices, which are not direct contact.
  - 7. The investigation report states the block and its date, without treating it as evidence of wrongdoing.
- **Data:** the block's created at on the investigation timeline.
- **API and events:** the investigation view reads the block table.
- **UI:** The block marker on the timeline.
- **Repo placement:** `packages/core/src/permissions/investigation.ts` (new).
- **Dependencies:** PRM-150, PRM-480, PRM-482.
- **Acceptance:**
  - [ ] Prior messages are kept.
  - [ ] The investigator sees the block.
  - [ ] No message is sent as the reported person.
  - [ ] The block date is on the timeline.
  - [ ] Only the blocker lifts it.
  - [ ] Suspension notices still reach the person.
  - [ ] The block is not treated as evidence.
- **Test plan:** an investigation fixture with a block, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` no investigation module exists in the tree.
- **Arabic and RTL:** The block marker is a short Arabic phrase after the date.

### PRM-485 Blocking and machine identities

- **Parent / sub-features:** parent PRM-480; children PRM-440
- **What it does:** A person cannot block a machine identity, and a machine cannot report a person, because neither is a social relationship.
- **Rules and edge cases:**
  - 1. The block action is not offered for a machine identity, and the API refuses it.
  - 2. A machine identity cannot create a report.
  - 3. A machine identity's actions can be reported by naming the identity in a report about the person who owns it, and the owner is the one an owner acts on.
  - 4. A blocked person's machine identity cannot send a direct share to the blocker, because the block check runs on the owner.
  - 5. The block list shows people only, never identities.
  - 6. A machine identity's notifications are not affected by a block, because it has none.
  - 7. The refusal for a block on an identity names the reason in one line.
- **Data:** none new.
- **API and events:** refusals in the block and report endpoints.
- **UI:** The block action hidden for identities.
- **Repo placement:** `packages/core/src/permissions/blocks.ts` (new).
- **Dependencies:** PRM-440, PRM-480, PRM-482.
- **Acceptance:**
  - [ ] Blocking an identity is refused.
  - [ ] An identity cannot report.
  - [ ] A report can name an identity through its owner.
  - [ ] The owner's block covers their identity.
  - [ ] The block list shows people only.
  - [ ] Identity notifications are unaffected.
  - [ ] The refusal is one line.
- **Test plan:** handler tests for both refusals, a share test through an identity.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal line is one Arabic sentence.

### PRM-486 Blocking and share links

- **Parent / sub-features:** parent PRM-480; children PRM-290
- **What it does:** A block stops a link from being sent to the blocked person but cannot stop a link already in their hands.
- **Rules and edge cases:**
  - 1. The send path checks the block and refuses with a message that does not reveal the block, only that the recipient cannot be reached this way.
  - 2. A link the blocked person already holds keeps working, because a link is not addressed to a person.
  - 3. A person who wants a link to stop must revoke it, and the share panel shows the revoke action next to the block message.
  - 4. A link with a password is still revocable, and revocation takes effect at the next request.
  - 5. The block does not prevent the blocked person from opening a link they find elsewhere.
  - 6. The refusal message never says "blocked", so the blocker's decision is not disclosed to the other person.
  - 7. The settings text says plainly that a block is not a revocation.
- **Data:** none new.
- **API and events:** the block check in the link send path.
- **UI:** The refusal with the revoke action and the settings text.
- **Repo placement:** `packages/core/src/permissions/blocks.ts` (new).
- **Dependencies:** PRM-290, PRM-480, PRM-481.
- **Acceptance:**
  - [ ] The send path refuses without revealing the block.
  - [ ] Held links keep working.
  - [ ] The revoke action is offered.
  - [ ] Revocation takes effect at the next request.
  - [ ] Links found elsewhere still open.
  - [ ] The word blocked never appears in the refusal.
  - [ ] The settings text says a block is not a revocation.
- **Test plan:** handler tests for the send path, a revocation test.
- **Sources:** our design.
- **Baseline:** `[~]` share links exist per `packages/core/src/share/index.ts`; no block check.
- **Arabic and RTL:** The refusal is one Arabic sentence with the revoke action as a button.

### PRM-487 Being blocked by someone you work with

- **Parent / sub-features:** parent PRM-480
- **What it does:** The blocked person experiences a normal, quiet product, and the workspace keeps working.
- **Rules and edge cases:**
  - 1. A mention of the blocker does not notify them and does not error, so the blocked person sees no signal.
  - 2. A direct share attempt shows a generic failure that says the recipient could not be reached, with a retry that will also fail.
  - 3. The blocked person can still read and edit shared items, so their work is not interrupted.
  - 4. The blocked person's comments appear for everyone except the blocker, who sees a muted count.
  - 5. The blocked person never sees a block indicator anywhere in the product.
  - 6. If the blocked person reports the blocker, the report is handled normally by an owner, and the block is visible to that owner.
  - 7. The design accepts that a determined person can infer a block from repeated failures, and the settings text for the blocker says so.
- **Data:** none new.
- **API and events:** the block check in mention, share, and comment paths.
- **UI:** The muted count for the blocker and nothing for the blocked person.
- **Repo placement:** `packages/core/src/permissions/blocks.ts` (new).
- **Dependencies:** PRM-480, PRM-481, PRM-482.
- **Acceptance:**
  - [ ] Mentions fail silently.
  - [ ] Share attempts show a generic failure.
  - [ ] Shared content stays editable.
  - [ ] Comments are muted for the blocker only.
  - [ ] No indicator for the blocked person.
  - [ ] A report is still handled.
  - [ ] The inference limit is stated to the blocker.
- **Test plan:** handler tests per path, a UI test for the muted count.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The muted count reads as a number with the word for hidden comments in Arabic.

### PRM-488 Blocks and the audit log

- **Parent / sub-features:** parent PRM-480; children PRM-100
- **What it does:** Blocks and reports are recorded for the people who need them, and not exposed more widely than that.
- **Rules and edge cases:**
  - 1. A block is recorded with the blocker, the blocked person, and the date, and is readable by the blocker only.
  - 2. A report is recorded with the reporter, the reported person, the category, and the decision, readable by workspace owners.
  - 3. Neither is included in the workspace audit export, because both name a person's private decision.
  - 4. A data export for one person includes the blocks they created and the reports they filed, as their own data.
  - 5. An investigation can read both when the report is part of the investigation, and that read is itself recorded.
  - 6. Retention follows the workspace period for reports, and blocks are kept while the account exists.
  - 7. No row stores the content of a reported message, only a reference to it.
- **Data:** audit rows for blocks and reports, with restricted read rules.
- **API and events:** read endpoints with per role access.
- **UI:** The report queue for owners and the block list for the person.
- **Repo placement:** `packages/core/src/permissions/audit.ts` (new).
- **Dependencies:** PRM-100, PRM-480, PRM-482.
- **Acceptance:**
  - [ ] A block is readable by the blocker only.
  - [ ] A report is readable by owners.
  - [ ] Neither is in the workspace export.
  - [ ] A personal export includes the person's own rows.
  - [ ] An investigation read is recorded.
  - [ ] Retention differs for the two kinds as stated.
  - [ ] No message content is stored.
- **Test plan:** access tests per role, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` the audit table exists in `packages/core/src/db/schema.ts`; no restricted kinds.
- **Arabic and RTL:** Category names in the export use Arabic labels with the English id in a separate column.

### PRM-489 What blocking cannot do

- **Parent / sub-features:** parent PRM-480
- **What it does:** The limits are stated, because a block is often assumed to be stronger than it is.
- **Rules and edge cases:**
  - 1. A block cannot take away access to shared content, which needs an owner's decision.
  - 2. A block cannot stop a link already held by someone else.
  - 3. A block cannot hide a person's edits or comments from everyone, only from the blocker.
  - 4. A block cannot be made anonymous, because a silent block still produces failures the other person can infer.
  - 5. A block cannot protect someone outside the workspace, where the product has no relationship to act on.
  - 6. A block is not a report, and reporting is the path to any action against the person.
  - 7. No block setting weakens a permission check, and a conflict between comfort and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the block settings.
- **Repo placement:** `packages/core/src/permissions/blocks.ts` (new).
- **Dependencies:** PRM-480, PRM-482, PRM-487.
- **Acceptance:**
  - [ ] The access limit is stated.
  - [ ] The held link limit is stated.
  - [ ] The visibility limit is stated.
  - [ ] The inference limit is stated.
  - [ ] The outside workspace limit is stated.
  - [ ] Block is distinguished from report.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a settings render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
