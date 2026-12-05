# 11.61 When two owners disagree

Two people with the same power can deadlock. These entries say how a disagreement resolves, who breaks a tie, and what happens when nobody can.

### PRM-650 A deadlock is a state, not an error

- **Parent / sub-features:** children PRM-651 (tie break), PRM-654 (break glass), PRM-659 (limits)
- **What it does:** When two approvers disagree, the action stays pending with both decisions recorded, and nothing happens silently.
- **Rules and edge cases:**
  - 1. A refusal by one approver leaves the request in a refused state with the refuser recorded, and the requester can withdraw or resubmit.
  - 2. A request where one approves and one refuses is refused, and the approver who agreed is told.
  - 3. A request with no decision after its expiry is expired, which is a refusal for practical purposes and is labelled differently.
  - 4. Both decisions are recorded with times, and a request never shows one decision as if it were the only one.
  - 5. A resubmission creates a new request with a new id and does not reuse the old approvals.
  - 6. A test asserts that a mixed decision results in refused and not in approved.
  - 7. The requester is told which decision blocked it, without a comment from the refuser unless they wrote one.
- **Data:** both decisions per request.
- **API and events:** the decision events.
- **UI:** The request state with both decisions.
- **Repo placement:** `packages/core/src/permissions/approvals.ts` (new).
- **Dependencies:** PRM-500, PRM-651, PRM-659.
- **Acceptance:**
  - [ ] A refusal leaves a refused state.
  - [ ] A mixed decision is refused.
  - [ ] Expiry is labelled separately.
  - [ ] Both decisions are recorded.
  - [ ] A resubmission is a new request.
  - [ ] The mixed decision test exists.
  - [ ] The requester sees which decision blocked it.
- **Test plan:** a decision matrix test, a resubmission test, an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` no approvals module exists.
- **Arabic and RTL:** The state labels are short Arabic words.

### PRM-651 Who breaks a tie on a sharp action

- **Parent / sub-features:** parent PRM-650
- **What it does:** A third approver is available for the sharpest actions, and the tie break is a person rather than a rule that lets the requester win.
- **Rules and edge cases:**
  - 1. The sharpest actions, which are workspace deletion, turning encryption off, and ownership transfer, accept a third approver when the first two disagree.
  - 2. The third approver must be an owner and must not be the requester or either of the first two.
  - 3. A workspace with fewer than three owners cannot use the tie break, and the request is refused with that reason.
  - 4. The third decision is recorded as a tie break, and the request shows three decisions rather than a merged one.
  - 5. The tie break is available once per request and does not loop.
  - 6. A test asserts that the third approver cannot be the requester.
  - 7. The screen names the three roles so a person can see why a third was asked.
- **Data:** the tie break decision.
- **API and events:** the tie break event.
- **UI:** The three decision view.
- **Repo placement:** `packages/core/src/permissions/approvals.ts` (new).
- **Dependencies:** PRM-650, PRM-500, PRM-013.
- **Acceptance:**
  - [ ] Three actions allow a tie break.
  - [ ] The third approver is an owner and not the requester.
  - [ ] Fewer than three owners refuses with a reason.
  - [ ] The decision is recorded as a tie break.
  - [ ] It is available once.
  - [ ] The requester exclusion test exists.
  - [ ] The roles are named on screen.
- **Test plan:** a tie break test, an owner count test, a requester exclusion test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The three role labels are Arabic.

### PRM-652 A disagreement about a share

- **Parent / sub-features:** parent PRM-650; children PRM-010
- **What it does:** A share does not need two approvers, so a disagreement about one is a conversation and not a blocked action.
- **Rules and edge cases:**
  - 1. A share is not a dual control action, and a second person cannot block it.
  - 2. An owner who disagrees can remove the share after it is created, and the removal is recorded.
  - 3. The removal does not require the creator's agreement, and the creator is told.
  - 4. A pattern of one owner removing another's shares is visible in the audit log as counts, and the limits say the product does not adjudicate it.
  - 5. A test asserts that a share is created with one actor and removed with one actor.
  - 6. A workspace policy can require approval for shares to external addresses, and then that share alone is a dual control action (PRM-503).
  - 7. The policy class is named in the request so the approver knows what they are approving.
- **Data:** none new.
- **API and events:** the share and removal events.
- **UI:** The removal action and the creator notice.
- **Repo placement:** `packages/core/src/permissions/approvals.ts` (new).
- **Dependencies:** PRM-010, PRM-503, PRM-650.
- **Acceptance:**
  - [ ] A share needs one actor.
  - [ ] An owner can remove another's share.
  - [ ] The creator is told.
  - [ ] The pattern is visible as counts only.
  - [ ] The one actor test exists.
  - [ ] The external approval policy exists.
  - [ ] The class is named in the request.
- **Test plan:** a removal test, a policy test, an audit count test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic.

### PRM-653 A disagreement about a policy change

- **Parent / sub-features:** parent PRM-650; children PRM-100
- **What it does:** A policy change is one admin's action with a visible diff and a rollback, so disagreement is handled after the fact.
- **Rules and edge cases:**
  - 1. A policy change takes one admin and does not need approval.
  - 2. Every change shows a diff of the setting before and after, and the diff is kept in the audit log.
  - 3. Another admin can revert to the previous version in one action, and the revert is recorded as a revert rather than a new setting.
  - 4. A revert does not undo denials that already happened, and the help says so once.
  - 5. A test asserts that a revert restores the exact previous value and records the revert.
  - 6. A workspace can require approval for policy changes in its own settings, and then the change is dual control.
  - 7. The approval class names the setting and the two values.
- **Data:** the policy version history.
- **API and events:** the policy change event.
- **UI:** The diff and the revert action.
- **Repo placement:** `packages/core/src/permissions/approvals.ts` (new).
- **Dependencies:** PRM-100, PRM-040, PRM-650.
- **Acceptance:**
  - [ ] One admin can change a policy.
  - [ ] The diff is shown and kept.
  - [ ] Revert is one action and recorded as a revert.
  - [ ] A revert does not undo denials, stated once.
  - [ ] The revert value test exists.
  - [ ] The self imposed approval setting exists.
  - [ ] The class names setting and values.
- **Test plan:** a diff test, a revert test, an approval setting test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The diff view is Arabic and the values keep their own script.

### PRM-654 Break glass for a real emergency

- **Parent / sub-features:** parent PRM-650; children PRM-150
- **What it does:** One owner can act alone in an emergency, and the action is loudly recorded and reviewed afterwards.
- **Rules and edge cases:**
  - 1. Break glass covers suspending a compromised account and revoking a token, and not deleting a workspace or turning encryption off.
  - 2. The action needs a reason from a fixed set and a typed confirmation of the workspace name.
  - 3. It takes effect immediately and notifies every owner and admin within one minute.
  - 4. A review is opened automatically and is due within 24 hours, and the review is assigned to an owner who did not act.
  - 5. A break glass action appears in a dedicated section of the audit log and cannot be filtered out of the default admin view.
  - 6. A test asserts that a break glass action creates a review and a notification.
  - 7. A workspace with one owner gets the review assigned to the workspace's most senior admin instead.
- **Data:** the break glass record and the review.
- **API and events:** the break glass event.
- **UI:** The confirmation and the dedicated audit section.
- **Repo placement:** `packages/core/src/permissions/approvals.ts` (new).
- **Dependencies:** PRM-150, PRM-013, PRM-500.
- **Acceptance:**
  - [ ] The covered actions are listed.
  - [ ] A reason and a typed name are required.
  - [ ] Notification within one minute.
  - [ ] A review is due within 24 hours and assigned to another owner.
  - [ ] It cannot be filtered out.
  - [ ] The review and notification test exists.
  - [ ] The single owner fallback exists.
- **Test plan:** a break glass test, a notification test, a review assignment test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The confirmation is Arabic with the workspace name in its own script.

### PRM-655 A disagreement that blocks a departure

- **Parent / sub-features:** parent PRM-650; children PRM-013
- **What it does:** An ownership transfer needs both owners, and a refusal leaves the transfer pending with the old owner still responsible.
- **Rules and edge cases:**
  - 1. The transfer needs the current owner and the incoming owner to accept, and either can refuse.
  - 2. A refusal keeps the current owner in place, and the refusal is recorded with the refuser.
  - 3. The current owner cannot force the transfer, and a departing owner who is refused must find another successor.
  - 4. A workspace with an owner who has left without a successor uses the succession rule (PRM-013), which is not a transfer.
  - 5. A test asserts that a refused transfer changes no owner.
  - 6. The incoming owner sees what they are accepting: member count, plan, and open reviews.
  - 7. The record names both people and the decision times.
- **Data:** the transfer record.
- **API and events:** the transfer events.
- **UI:** The acceptance screen for the incoming owner.
- **Repo placement:** `packages/core/src/permissions/approvals.ts` (new).
- **Dependencies:** PRM-013, PRM-650, PRM-654.
- **Acceptance:**
  - [ ] Both must accept.
  - [ ] A refusal keeps the current owner.
  - [ ] No forced transfer.
  - [ ] Succession is a separate path.
  - [ ] The no change test exists.
  - [ ] The incoming owner sees the three facts.
  - [ ] Both people and times are recorded.
- **Test plan:** a transfer test, a refusal test, a succession distinction test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The acceptance screen is Arabic.

### PRM-656 A disagreement in an access review

- **Parent / sub-features:** parent PRM-650; children PRM-022
- **What it does:** A reviewer's decision stands unless another reviewer is assigned, and two reviewers on one item is a configuration error.
- **Rules and edge cases:**
  - 1. An item in a review has exactly one assigned reviewer, and the assignment is made when the review opens.
  - 2. A second reviewer can be added only by replacing the first, and the replacement is recorded.
  - 3. A reviewer who disagrees with an earlier decision can reopen it while the review is open, and the reopen is recorded.
  - 4. Once the review closes, a decision is changed only by a new review.
  - 5. A test asserts that an item cannot have two active reviewers.
  - 6. An owner can review the reviewer's decisions before the close, and the review shows who decided what.
  - 7. The limits state that the product does not adjudicate a disagreement about whether access is appropriate.
- **Data:** the reviewer assignment and decisions.
- **API and events:** the assignment events.
- **UI:** The decision list with reviewers.
- **Repo placement:** `packages/core/src/permissions/approvals.ts` (new).
- **Dependencies:** PRM-022, PRM-650, PRM-659.
- **Acceptance:**
  - [ ] One reviewer per item.
  - [ ] Replacement is recorded.
  - [ ] Reopening is possible while open.
  - [ ] After close a new review is needed.
  - [ ] The two reviewer test exists.
  - [ ] The owner can see who decided what.
  - [ ] The adjudication limit is stated.
- **Test plan:** an assignment test, a reopen test, a post close test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The decision list is Arabic.

### PRM-657 When the disagreement is about a person's role

- **Parent / sub-features:** parent PRM-650; children PRM-020
- **What it does:** A role change is one admin's action, and a disagreement is resolved by the next change, with the history showing both.
- **Rules and edge cases:**
  - 1. A role change takes one admin and is recorded with the old and new role.
  - 2. Another admin can change it back, and the history shows the sequence with times and actors.
  - 3. A role change that would leave a workspace with no admin is refused with a stated reason.
  - 4. A role change for the last owner is refused, and the succession path applies instead.
  - 5. A test asserts that the last admin cannot demote themselves.
  - 6. The person whose role changed is told, with the new role and who set it.
  - 7. A pattern of rapid role changes is visible in the audit log as a count, and the limits say the product does not stop it.
- **Data:** the role history.
- **API and events:** the role change event.
- **UI:** The role history view.
- **Repo placement:** `packages/core/src/permissions/approvals.ts` (new).
- **Dependencies:** PRM-020, PRM-013, PRM-040.
- **Acceptance:**
  - [ ] One admin can change a role.
  - [ ] Changing back is possible and recorded.
  - [ ] No admin left is refused.
  - [ ] The last owner case is refused.
  - [ ] The last admin test exists.
  - [ ] The person is told with the new role and actor.
  - [ ] The pattern is visible as counts.
- **Test plan:** a role change test, a last admin test, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic.

### PRM-658 A disagreement that should go to a person outside the workspace

- **Parent / sub-features:** parent PRM-650
- **What it does:** Some disputes are outside the product, and the product says so rather than offering a fake resolution.
- **Rules and edge cases:**
  - 1. A dispute about who owns a piece of content, or about whether a share was appropriate, is outside the product's decisions.
  - 2. The help names the two things the product can do: show the record, and change the setting.
  - 3. A workspace can record an external decision, such as a legal ruling, as a note on the workspace, and the note is admin readable.
  - 4. The note does not change any permission by itself, and a change still needs the normal action.
  - 5. A test asserts that a note changes no permission.
  - 6. The note is versioned like a policy, so a later decision can supersede it.
  - 7. The limits state that the product is not an arbiter and does not hold money or content in escrow.
- **Data:** the workspace note.
- **API and events:** none.
- **UI:** The note in the workspace settings.
- **Repo placement:** `packages/core/src/permissions/approvals.ts` (new).
- **Dependencies:** PRM-650, PRM-100, PRM-659.
- **Acceptance:**
  - [ ] The outside scope is stated.
  - [ ] Two product capabilities are named.
  - [ ] An external decision can be recorded.
  - [ ] The note changes no permission.
  - [ ] The no change test exists.
  - [ ] The note is versioned.
  - [ ] The no arbiter limit is stated.
- **Test plan:** a note test, a versioning test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The note renders right to left.

### PRM-659 What disagreement handling cannot promise

- **Parent / sub-features:** parent PRM-650
- **What it does:** The limits are stated, because a tie break sounds like a fair outcome and it is only a decision.
- **Rules and edge cases:**
  - 1. It cannot make two people agree, and a third approver decides rather than reconciles.
  - 2. It cannot stop an owner from acting alone where the action is single actor, and those actions are listed.
  - 3. It cannot undo a share, a policy change, or a role change that already happened, only record it.
  - 4. It cannot prevent a rapid back and forth, and the audit log is the record rather than a brake.
  - 5. It cannot resolve a dispute about ownership or appropriateness, which is outside the product.
  - 6. It cannot give a workspace with one owner a second opinion, and that is a stated gap with a suggested fix: appoint a second owner.
  - 7. Nothing here weakens a permission check, and a conflict between a faster decision and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the admin help.
- **Repo placement:** `packages/core/src/permissions/approvals.ts` (new).
- **Dependencies:** PRM-650, PRM-651, PRM-654.
- **Acceptance:**
  - [ ] The no agreement limit is stated.
  - [ ] The single actor actions are listed.
  - [ ] The no undo limit is stated.
  - [ ] The rapid change limit is stated.
  - [ ] The outside dispute limit is stated.
  - [ ] The single owner gap and fix are stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
