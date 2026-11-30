# 11.67 Someone asking to join a workspace

A person can ask for access without being invited. These entries say what an approver sees, what the requester learns, and how a domain rule changes it.

### PRM-710 A join request is not a share

- **Parent / sub-features:** children PRM-711 (what approvers see), PRM-714 (domain), PRM-719 (limits)
- **What it does:** A join request grants nothing until it is approved, and approval creates a membership rather than a share.
- **Rules and edge cases:**
  - 1. The request records the workspace, the requester, the requested role, and the time.
  - 2. A pending request grants no read access, no listing, and no search result.
  - 3. Approval creates a membership with the approved role, and the request is closed.
  - 4. A requester can request one workspace at a time and cannot request a role above member.
  - 5. A test asserts that a pending requester cannot read any item in the workspace.
  - 6. The request expires after 14 days and the requester is told once.
  - 7. A requester who is already a member gets a stated refusal and no duplicate request.
- **Data:** the join request.
- **API and events:** the request event.
- **UI:** The request form and the pending state.
- **Repo placement:** `packages/core/src/workspace/join-requests.ts` (new).
- **Dependencies:** PRM-010, PRM-110, PRM-711.
- **Acceptance:**
  - [ ] The request records four fields.
  - [ ] Pending grants nothing.
  - [ ] Approval creates a membership.
  - [ ] One workspace at a time and no role above member.
  - [ ] The no access test exists.
  - [ ] Expiry is 14 days.
  - [ ] A member's request is refused.
- **Test plan:** a no access test, an expiry test, a duplicate refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no join request exists.
- **Arabic and RTL:** The request form is Arabic and the address stays in Latin characters.

### PRM-711 What an approver sees about a requester

- **Parent / sub-features:** parent PRM-710
- **What it does:** The approver sees the address, the domain, and the reason the person wrote, and never a profile built from other workspaces.
- **Rules and edge cases:**
  - 1. The approver sees the address, its domain, the requested role, and the reason text the person wrote, capped at 500 characters.
  - 2. The approver does not see whether the person belongs to other workspaces, since that is other customers' information.
  - 3. The approver sees whether the address was verified by the account, as one of two labels.
  - 4. A test asserts that no other workspace name appears in the approver's view.
  - 5. The reason text is shown as written, without link previews and without rendering embedded content.
  - 6. The approver can approve, refuse with an optional reason, or block the address from requesting again.
  - 7. A block is recorded and applies to that workspace only, not to the account.
- **Data:** the request reason and the block record.
- **API and events:** none.
- **UI:** The approver view and the three actions.
- **Repo placement:** `packages/core/src/workspace/join-requests.ts` (new).
- **Dependencies:** PRM-710, PRM-310, PRM-719.
- **Acceptance:**
  - [ ] Four fields are shown.
  - [ ] No other workspace appears.
  - [ ] The verification label is one of two.
  - [ ] The no workspace name test exists.
  - [ ] The reason is shown without rendering.
  - [ ] Three actions exist.
  - [ ] A block is per workspace.
- **Test plan:** an approver view test, a rendering test, a block test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The approver view is Arabic and the reason renders right to left.

### PRM-712 What a requester learns after a decision

- **Parent / sub-features:** parent PRM-710
- **What it does:** A refusal tells the person the outcome and not who decided or why, unless the approver chose to write a reason.
- **Rules and edge cases:**
  - 1. An approval tells the person the workspace and their role, and how to start.
  - 2. A refusal tells the person that the request was not approved, with no name and no default reason.
  - 3. A reason written by the approver is shown if one was written, and it is shown verbatim.
  - 4. A block tells the person that they cannot request this workspace again, with no further detail.
  - 5. A test asserts that a refusal without a reason contains no reason field.
  - 6. The person cannot reply to a refusal through the product, and the notice says so in one line.
  - 7. The decision is not shown to other requesters, and the queue does not reveal other pending requests.
- **Data:** none new.
- **API and events:** none.
- **UI:** The three outcome notices.
- **Repo placement:** `packages/core/src/workspace/join-requests.ts` (new).
- **Dependencies:** PRM-710, PRM-711, PRM-719.
- **Acceptance:**
  - [ ] Approval states workspace and role.
  - [ ] A refusal has no name and no default reason.
  - [ ] A written reason is shown verbatim.
  - [ ] A block is stated plainly.
  - [ ] The no reason field test exists.
  - [ ] No reply path exists, stated in one line.
  - [ ] The queue is not revealed.
- **Test plan:** a notice test per outcome, a field check, a queue test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notices are Arabic.

### PRM-713 A requester with a domain that is verified

- **Parent / sub-features:** parent PRM-710; children PRM-530
- **What it does:** A verified domain can join without approval when the workspace allows it, and the person gets member access and nothing more.
- **Rules and edge cases:**
  - 1. The workspace setting chooses one of three: approval always, auto join for a verified domain, or no requests at all.
  - 2. Auto join requires a verified domain (PRM-530) and a verified account address at that domain.
  - 3. Auto join grants member and never admin, and the person is told which setting let them in.
  - 4. The workspace is notified of each auto join in a daily summary rather than per person.
  - 5. A test asserts that auto join cannot grant admin.
  - 6. Auto join is refused when the domain verification is older than 180 days and has not been rechecked.
  - 7. The setting change is recorded with the count of auto joins since the last change.
- **Data:** the join setting.
- **API and events:** the join event.
- **UI:** The setting and the summary.
- **Repo placement:** `packages/core/src/workspace/join-requests.ts` (new).
- **Dependencies:** PRM-530, PRM-710, PRM-719.
- **Acceptance:**
  - [ ] Three settings exist.
  - [ ] Auto join needs a verified domain and address.
  - [ ] It grants member only and says so.
  - [ ] A daily summary is sent.
  - [ ] The admin refusal test exists.
  - [ ] The 180 day recheck applies.
  - [ ] The setting change records the count.
- **Test plan:** a setting test per value, a role test, a recheck test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The setting labels are short Arabic phrases.

### PRM-714 A join request from an address on a blocked domain

- **Parent / sub-features:** parent PRM-710; children PRM-530
- **What it does:** A blocked domain refuses the request at the form, and the person is told the domain is not allowed without being told who blocked it.
- **Rules and edge cases:**
  - 1. The workspace can block a domain, and a request from it is refused at submission.
  - 2. The refusal names the domain rule and not the person who set it.
  - 3. A blocked domain does not affect existing members from that domain, and their access stays.
  - 4. Removing the block allows new requests and does not retroactively approve any.
  - 5. A test asserts that a request from a blocked domain creates no request record.
  - 6. The block list is visible to workspace admins with the actor and time of each entry.
  - 7. The limits say that a person can still be invited by an admin from a blocked domain, since the block covers requests and not invitations.
- **Data:** the domain block list.
- **API and events:** none.
- **UI:** The refusal and the block list.
- **Repo placement:** `packages/core/src/workspace/join-requests.ts` (new).
- **Dependencies:** PRM-530, PRM-710, PRM-719.
- **Acceptance:**
  - [ ] The request is refused at submission.
  - [ ] The rule is named and the actor is not.
  - [ ] Existing members are unaffected.
  - [ ] Removing the block allows new requests only.
  - [ ] The no record test exists.
  - [ ] The list has actor and time.
  - [ ] The invitation exception is stated.
- **Test plan:** a blocked domain test, an existing member test, a list test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is one Arabic sentence.

### PRM-715 A join request for a workspace that is archived

- **Parent / sub-features:** parent PRM-710; children PRM-190
- **What it does:** An archived workspace refuses requests with a stated reason, and the reason is the archive rather than a permission.
- **Rules and edge cases:**
  - 1. The request is refused at submission with the archive reason.
  - 2. The refusal does not reveal the archive's contents or its member count.
  - 3. A restore allows requests again, and the setting is unchanged.
  - 4. A pending request that was open when the archive started expires with the archive reason.
  - 5. A test asserts that a request during an archive creates no record.
  - 6. The workspace's public page, if one exists, shows the archive state rather than accepting a request.
  - 7. The limits say that an archived workspace can still be found by name, which is outside the request flow.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal and the public page state.
- **Repo placement:** `packages/core/src/workspace/join-requests.ts` (new).
- **Dependencies:** PRM-190, PRM-710, PRM-719.
- **Acceptance:**
  - [ ] The refusal names the archive.
  - [ ] Nothing about contents or members is revealed.
  - [ ] A restore allows requests.
  - [ ] Pending requests expire with the archive reason.
  - [ ] The no record test exists.
  - [ ] The public page shows the state.
  - [ ] The findability limit is stated.
- **Test plan:** an archive test, a restore test, a public page test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic.

### PRM-716 A request that an admin wants to grant more than member

- **Parent / sub-features:** parent PRM-710; children PRM-020
- **What it does:** An approver can grant a higher role, and the grant is a separate decision with its own record and a second approver for admin.
- **Rules and edge cases:**
  - 1. The approver can raise the role above member at approval time, and the screen shows the difference from the request.
  - 2. Granting admin needs a second approver, per the dual control rule (PRM-500).
  - 3. The requester is told the role they actually received, which may differ from what they asked for.
  - 4. A test asserts that a single approver cannot grant admin through a join request.
  - 5. The record notes that the role was raised at approval, with both values.
  - 6. A raised role is not retrospective, and the person's access starts at approval time.
  - 7. The limits say that a raised role is a decision the approver owns, and the product only records it.
- **Data:** the raised role record.
- **API and events:** none.
- **UI:** The role comparison at approval.
- **Repo placement:** `packages/core/src/workspace/join-requests.ts` (new).
- **Dependencies:** PRM-500, PRM-710, PRM-020.
- **Acceptance:**
  - [ ] The role can be raised and the difference is shown.
  - [ ] Admin needs a second approver.
  - [ ] The requester is told the actual role.
  - [ ] The single approver test exists.
  - [ ] Both values are recorded.
  - [ ] Access starts at approval.
  - [ ] The ownership limit is stated.
- **Test plan:** a raise test, an admin approval test, a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The comparison is Arabic.

### PRM-717 A flood of join requests

- **Parent / sub-features:** parent PRM-710; children PRM-012
- **What it does:** Requests are rate limited per address and per workspace, and a flood suspends requests rather than burying the approvers.
- **Rules and edge cases:**
  - 1. The limits are three requests per address per day and 50 per workspace per day.
  - 2. A workspace at its limit turns the setting to no requests until the next day, and the admins are told once.
  - 3. An address at its limit is refused with a retry time.
  - 4. A test asserts that the 51st request in a day is refused and the setting changes.
  - 5. The approvers see one summary line rather than a queue that grows without bound.
  - 6. The rate limits are per workspace, so one flood does not affect another workspace.
  - 7. The limits say that an attacker can still fill a workspace's daily allowance, and that the remedy is to turn requests off.
- **Data:** the request counts.
- **API and events:** none.
- **UI:** The summary line and the retry time.
- **Repo placement:** `packages/core/src/workspace/join-requests.ts` (new).
- **Dependencies:** PRM-012, PRM-710, PRM-719.
- **Acceptance:**
  - [ ] Three per address and 50 per workspace per day.
  - [ ] The setting turns off and admins are told.
  - [ ] The retry time is shown.
  - [ ] The 51st request test exists.
  - [ ] One summary line is shown.
  - [ ] Limits are per workspace.
  - [ ] The allowance limit is stated.
- **Test plan:** a rate test, a setting change test, a summary test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The retry time uses Arabic digits.

### PRM-718 The record of a join request

- **Parent / sub-features:** parent PRM-710; children PRM-040
- **What it does:** The request, the decision, and any block are recorded, and the reason text is kept only while the request is live.
- **Rules and edge cases:**
  - 1. The record holds the address, the domain, the requested role, the decision, the approver, and the times.
  - 2. The reason text is deleted 30 days after the decision, since it is the requester's words and not needed later.
  - 3. A block is recorded with its actor and time and is kept until it is removed.
  - 4. A test asserts that the reason text is gone after 30 days and the decision rows remain.
  - 5. The record is readable by workspace admins and by the requester for their own request.
  - 6. A refused request's record does not name the approver to the requester.
  - 7. The record follows the audit retention for the decision rows.
- **Data:** the request record.
- **API and events:** the audit class.
- **UI:** The request history for admins.
- **Repo placement:** `packages/core/src/workspace/join-requests.ts` (new).
- **Dependencies:** PRM-040, PRM-710, PRM-712.
- **Acceptance:**
  - [ ] Six fields are recorded.
  - [ ] The reason text goes after 30 days.
  - [ ] Blocks are kept until removed.
  - [ ] The 30 day test exists.
  - [ ] Admins and the requester can read it.
  - [ ] The approver is hidden from the requester.
  - [ ] Retention follows the audit log.
- **Test plan:** a retention test, a visibility test, a block record test.
- **Sources:** our design.
- **Baseline:** `[ ]` no audit class exists.
- **Arabic and RTL:** The history is Arabic.

### PRM-719 What a join request cannot promise

- **Parent / sub-features:** parent PRM-710
- **What it does:** The limits are stated, because a request looks like a way in and it is only a question.
- **Rules and edge cases:**
  - 1. It cannot grant access before approval, and a pending requester sees nothing.
  - 2. It cannot tell the requester who decided or why, unless the approver wrote a reason.
  - 3. It cannot stop a flood from consuming a workspace's daily allowance.
  - 4. It cannot bypass a blocked domain or an archived workspace.
  - 5. It cannot grant admin through a single approver.
  - 6. It cannot reveal whether a workspace exists when requests are off, since the form gives the same answer either way.
  - 7. Nothing here weakens a permission check, and a conflict between an open workspace and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the workspace help.
- **Repo placement:** `packages/core/src/workspace/join-requests.ts` (new).
- **Dependencies:** PRM-710, PRM-712, PRM-717.
- **Acceptance:**
  - [ ] The no early access limit is stated.
  - [ ] The anonymity of the approver is stated.
  - [ ] The flood limit is stated.
  - [ ] The block and archive limits are stated.
  - [ ] The admin limit is stated.
  - [ ] The existence limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
