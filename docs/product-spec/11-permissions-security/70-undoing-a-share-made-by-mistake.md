# 11.70 Undoing a share made by mistake

Sharing the wrong thing to the wrong person is common. These entries say what can be taken back, how fast, and what stays true afterwards.

### PRM-740 A share can be revoked at once, not undone

- **Parent / sub-features:** children PRM-741 (exposure), PRM-744 (grace), PRM-749 (limits)
- **What it does:** Revoking a share takes effect on the next request, and the product says plainly that it cannot undo what was already read.
- **Rules and edge cases:**
  - 1. Revocation removes the share row and takes effect on the recipient's next request, within the cache window (PRM-270).
  - 2. The revoke confirmation states that a recipient who already opened the item keeps what they read.
  - 3. The revoke is recorded with the actor and the time, and the recipient is not notified (PRM-614).
  - 4. A link share revoke is immediate, since the link is checked on every request.
  - 5. A test asserts that a revoked share stops access on the next request.
  - 6. The revoke does not delete the item and does not change its other shares.
  - 7. A revoke of a share that does not exist returns a stated error and changes nothing.
- **Data:** the revoke record.
- **API and events:** the revoke event.
- **UI:** The confirmation with the read statement.
- **Repo placement:** `packages/core/src/share/revoke.ts` (new).
- **Dependencies:** PRM-010, PRM-270, PRM-741.
- **Acceptance:**
  - [ ] Revocation applies on the next request.
  - [ ] The confirmation states the read limit.
  - [ ] The actor and time are recorded and no notice is sent.
  - [ ] A link revoke is immediate.
  - [ ] The next request test exists.
  - [ ] Other shares are unchanged.
  - [ ] A missing share returns a stated error.
- **Test plan:** a revoke test, a link test, a missing share test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/share/index.ts` defines `lh-share/v1` with create and read, and no revoke record.
- **Arabic and RTL:** The confirmation is Arabic.

### PRM-741 Was it opened

- **Parent / sub-features:** parent PRM-740
- **What it does:** The person can learn whether the recipient opened the item, and that answer is a yes or no rather than a view log.
- **Rules and edge cases:**
  - 1. The share detail shows whether the recipient has opened the item since the share was created.
  - 2. It shows the first open time to the hour and no later opens, so it does not become a watcher.
  - 3. A person who has not opened it shows as not opened, which is a fact and not a prediction.
  - 4. A test asserts that the detail has no list of opens.
  - 5. A link share shows the number of opens as a count, because there is no recipient to name.
  - 6. The answer is available to the sharer and to workspace admins.
  - 7. The limits say that a not opened answer does not mean the content is safe, since the recipient may open it later.
- **Data:** the first open time per share.
- **API and events:** none.
- **UI:** The share detail line.
- **Repo placement:** `packages/core/src/share/revoke.ts` (new).
- **Dependencies:** PRM-740, PRM-040, PRM-749.
- **Acceptance:**
  - [ ] The detail shows opened or not.
  - [ ] Only the first open time to the hour.
  - [ ] No opens means not opened.
  - [ ] The no list test exists.
  - [ ] A link shows a count.
  - [ ] Sharer and admins can see it.
  - [ ] The later open limit is stated.
- **Test plan:** a detail test, a link count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The detail line is Arabic.

### PRM-742 A share that went to the wrong address

- **Parent / sub-features:** parent PRM-740
- **What it does:** The product warns when a share address is outside the workspace domain, and the warning is the main defence against a typo.
- **Rules and edge cases:**
  - 1. The share screen shows a warning for an address outside every verified domain of the workspace.
  - 2. The warning names the domain and asks for a confirmation, and the confirmation is required once per address per session.
  - 3. The address is checked against the workspace's contact list, and a known contact is labelled as known.
  - 4. A test asserts that an outside address requires confirmation.
  - 5. The warning does not block the share, because an outside recipient is a normal case.
  - 6. The share record notes that the address was outside the domain, so a later review can see it.
  - 7. The limits say that the product cannot tell a correct outside address from a similar wrong one.
- **Data:** the outside address flag on the share.
- **API and events:** none.
- **UI:** The warning and the confirmation.
- **Repo placement:** `packages/core/src/share/revoke.ts` (new).
- **Dependencies:** PRM-740, PRM-530, PRM-010.
- **Acceptance:**
  - [ ] The outside warning appears.
  - [ ] Confirmation is required per address per session.
  - [ ] Known contacts are labelled.
  - [ ] The confirmation test exists.
  - [ ] It does not block.
  - [ ] The flag is on the share record.
  - [ ] The typo limit is stated.
- **Test plan:** a warning test, a confirmation test, a flag test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The warning is Arabic and the address stays in Latin characters.

### PRM-743 A share that a person did not mean to make public

- **Parent / sub-features:** parent PRM-740; children PRM-029
- **What it does:** A link share that becomes public is caught by a check on the link's settings, and the product shows what a stranger would see.
- **Rules and edge cases:**
  - 1. Before a link is created, the screen shows a preview of the item as an anonymous visitor would see it.
  - 2. The preview includes the item title, the body, and the attachment names, since those are what a stranger sees.
  - 3. A link with no expiry shows a warning that it stays open until it is revoked.
  - 4. A test asserts that the anonymous preview appears before the link is created.
  - 5. The share list marks a link with no expiry as open ended, in one line.
  - 6. A workspace policy can refuse open ended links, and then the link needs an expiry (PRM-100).
  - 7. The limits say that a public link can be copied and reposted before it is revoked.
- **Data:** none new.
- **API and events:** none.
- **UI:** The anonymous preview and the open ended mark.
- **Repo placement:** `packages/core/src/share/revoke.ts` (new).
- **Dependencies:** PRM-029, PRM-100, PRM-740.
- **Acceptance:**
  - [ ] The anonymous preview precedes creation.
  - [ ] It includes title, body and attachment names.
  - [ ] A no expiry link shows the warning.
  - [ ] The preview test exists.
  - [ ] The open ended mark is shown.
  - [ ] The policy refusal exists.
  - [ ] The repost limit is stated.
- **Test plan:** a preview test, a warning test, a policy test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The preview renders the item in its own direction.

### PRM-744 A short grace period after a share

- **Parent / sub-features:** parent PRM-740
- **What it does:** A share created by mistake can be withdrawn in the first minute, and the withdrawal is offered rather than automatic.
- **Rules and edge cases:**
  - 1. After creating a share, the person sees an undo action for 60 seconds.
  - 2. The undo removes the share and, for a link, invalidates the link.
  - 3. The undo does not notify the recipient, because a share that existed for under a minute is not worth a notice.
  - 4. A test asserts that the undo is available for 60 seconds and not after.
  - 5. The undo is recorded as a withdrawal, distinct from a revoke, so a reviewer can tell them apart.
  - 6. The undo does not apply to a share that was approved through a policy, since that approval took effort.
  - 7. The limits say that the recipient may have opened the item within the minute, and the undo cannot change that.
- **Data:** the withdrawal record.
- **API and events:** none.
- **UI:** The undo action with a countdown.
- **Repo placement:** `packages/core/src/share/revoke.ts` (new).
- **Dependencies:** PRM-740, PRM-503, PRM-749.
- **Acceptance:**
  - [ ] The undo lasts 60 seconds.
  - [ ] It removes the share and invalidates a link.
  - [ ] No notice is sent.
  - [ ] The window test exists.
  - [ ] It is recorded as a withdrawal.
  - [ ] Approved shares are excluded.
  - [ ] The open within a minute limit is stated.
- **Test plan:** a window test, a withdrawal record test, an approval test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The countdown uses Arabic digits.

### PRM-745 A share to a group by mistake

- **Parent / sub-features:** parent PRM-740; children PRM-584
- **What it does:** Removing a mistaken group share shows how many people had access and how many keep access another way.
- **Rules and edge cases:**
  - 1. The removal confirmation gives both counts, computed at confirmation time (PRM-584).
  - 2. The removal does not touch direct shares, and the confirmation says how many people keep access through them.
  - 3. The group owner is not notified of the removal.
  - 4. A test asserts that both counts match the share list after the removal.
  - 5. The removal is recorded with the group, the counts, and the actor.
  - 6. A group share removed within the undo window follows the withdrawal rule (PRM-744).
  - 7. The limits say that the product cannot tell which group members actually opened the item.
- **Data:** none new.
- **API and events:** none.
- **UI:** The confirmation with two counts.
- **Repo placement:** `packages/core/src/share/revoke.ts` (new).
- **Dependencies:** PRM-584, PRM-580, PRM-744.
- **Acceptance:**
  - [ ] Both counts are shown.
  - [ ] Direct shares are untouched and counted.
  - [ ] No notice to the group owner.
  - [ ] The count accuracy test exists.
  - [ ] The record has group, counts and actor.
  - [ ] The undo window applies.
  - [ ] The member read limit is stated.
- **Test plan:** a count test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The confirmation is Arabic with counts in Arabic digits.

### PRM-746 A share that was approved and then found wrong

- **Parent / sub-features:** parent PRM-740; children PRM-503
- **What it does:** A share that went through approval is revoked like any other, and the revoke notes that it was approved.
- **Rules and edge cases:**
  - 1. The revoke is available to the sharer and to an admin, and it needs no second approval.
  - 2. The record notes the approver, so a reviewer can see the approval did not catch the mistake.
  - 3. The approver is not notified of the revoke, and the admins see it in the workspace audit.
  - 4. A test asserts that a revoke needs no approval.
  - 5. A pattern of approved then revoked shares is visible as a count in the audit log, and the limits say the product does not judge it.
  - 6. The approval record stays after the revoke, since it records what happened at the time.
  - 7. The person who requested the share is told the revoke happened, in one line.
- **Data:** the approval link on the revoke record.
- **API and events:** none.
- **UI:** The one line to the requester.
- **Repo placement:** `packages/core/src/share/revoke.ts` (new).
- **Dependencies:** PRM-503, PRM-740, PRM-040.
- **Acceptance:**
  - [ ] A revoke needs no approval.
  - [ ] The approver is on the record.
  - [ ] No notice to the approver.
  - [ ] The no approval test exists.
  - [ ] The pattern is a count only.
  - [ ] The approval record stays.
  - [ ] The requester gets one line.
- **Test plan:** a revoke test, an approval record test, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The one line is Arabic.

### PRM-747 A mistaken share on many items

- **Parent / sub-features:** parent PRM-740
- **What it does:** A person can revoke one recipient across many items in one action, with a count and a confirmation.
- **Rules and edge cases:**
  - 1. The action takes a person and a workspace and lists the items they can currently read, with a count.
  - 2. The confirmation requires typing the count, so a bulk revoke is deliberate.
  - 3. The action revokes direct shares and group shares cannot be removed this way, since they are the group's.
  - 4. A test asserts that the count in the confirmation matches the number of shares removed.
  - 5. The action is recorded as one record with the count, and each share removal is also recorded.
  - 6. The recipient is not notified, per PRM-614.
  - 7. The limits say that the action cannot revoke access that comes from a workspace membership.
- **Data:** the bulk revoke record.
- **API and events:** none.
- **UI:** The list and the typed count.
- **Repo placement:** `packages/core/src/share/revoke.ts` (new).
- **Dependencies:** PRM-740, PRM-580, PRM-020.
- **Acceptance:**
  - [ ] The action lists items with a count.
  - [ ] The count is typed to confirm.
  - [ ] Group shares are excluded.
  - [ ] The count accuracy test exists.
  - [ ] One record plus per share records.
  - [ ] No notice to the recipient.
  - [ ] The membership limit is stated.
- **Test plan:** a bulk revoke test, a group exclusion test, a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The confirmation is Arabic with the count in Arabic digits.

### PRM-748 What the recipient sees after a revoke

- **Parent / sub-features:** parent PRM-740
- **What it does:** The recipient loses the item without a notice, and their own activity list no longer offers it.
- **Rules and edge cases:**
  - 1. The item disappears from the recipient's list on the next request.
  - 2. A bookmark to the item returns not found, per the confirming denial rule (PRM-616), since they had access and lost it.
  - 3. The recipient is not notified, and the limits say why: a notice per revoke would be noise and a signal.
  - 4. A test asserts that the recipient's bookmark shows the access ended message.
  - 5. Their activity list keeps no entry for the item after the revoke.
  - 6. A comment they wrote on the item stays, attributed, because it is part of the item's history (PRM-520).
  - 7. The limits say that the product cannot make the recipient forget the content.
- **Data:** none new.
- **API and events:** none.
- **UI:** The access ended message.
- **Repo placement:** `packages/core/src/share/revoke.ts` (new).
- **Dependencies:** PRM-616, PRM-520, PRM-740.
- **Acceptance:**
  - [ ] The item disappears on the next request.
  - [ ] A bookmark shows access ended.
  - [ ] No notice, with the reason stated.
  - [ ] The bookmark test exists.
  - [ ] No activity entry remains.
  - [ ] Comments stay attributed.
  - [ ] The memory limit is stated.
- **Test plan:** a bookmark test, an activity test, a comment test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The message is one Arabic sentence.

### PRM-749 What undoing a share cannot promise

- **Parent / sub-features:** parent PRM-740
- **What it does:** The limits are stated, because undo sounds like the mistake did not happen.
- **Rules and edge cases:**
  - 1. It cannot unsee content a recipient already read, and the confirmation says so.
  - 2. It cannot recall a copy a recipient made, including a screenshot.
  - 3. It cannot reach a device that is offline until that device reconnects and re-checks.
  - 4. It cannot remove the audit rows that record the share, and those rows say the item existed.
  - 5. It cannot undo a group share for the group's members beyond removing the share itself.
  - 6. It cannot revoke access that comes from a workspace membership, which needs a membership change.
  - 7. Nothing here weakens a permission check, and a conflict between a faster undo and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the sharing help.
- **Repo placement:** `packages/core/src/share/revoke.ts` (new).
- **Dependencies:** PRM-740, PRM-741, PRM-747.
- **Acceptance:**
  - [ ] The unsee limit is stated.
  - [ ] The copy limit is stated.
  - [ ] The offline device limit is stated.
  - [ ] The audit row limit is stated.
  - [ ] The group limit is stated.
  - [ ] The membership limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
