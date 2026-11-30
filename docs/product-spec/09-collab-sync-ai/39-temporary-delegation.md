# 09.39 Temporary delegation when the owner is away

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (membership rows with one role), COL-031 (roles and permission matrix), COL-183 (transferring ownership), COL-036 (assignments and review requests), HIS-152 (membership entries). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

An owner travels for two weeks and the workspace needs decisions: invites, removals, a review. Transferring ownership permanently is too much, and leaving it ownerless stops everything. These entries add a delegation that ends by itself.

### COL-420 Delegation is a grant with an end date

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-420.1 to COL-420.3
- **What it does:** Lets an owner grant another member a named set of owner duties until a stated date, without changing their role.
- **Rules and edge cases:**
  1. A delegation names the member, the duties and an end date of at most 90 days (proposal).
  2. Duties are a closed set: invite, remove member, change default role, start a review round, publish.
  3. The member's role does not change; their effective permissions include the delegated duties only.
  4. A delegation can be revoked at any time by any owner.
  5. A member may hold at most one delegation per workspace.
  6. A test asserts the duty set, the 90-day cap and that the role is unchanged.
- **Data:** `delegations` (id, workspace_id, member_id, duties, granted_by, starts_at, ends_at, revoked_at); migration: new migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/:id/delegations`; events `delegation.granted`, `delegation.revoked`.
- **UI:** a delegation section in workspace settings with the duty checkboxes and a date.
- **Repo placement:** `packages/core/src/delegation/index.ts` (new); `packages/db/src/schema.ts`; handler under `apps/web/src/server/handlers/workspaces/[id]/delegations/`.
- **Dependencies:** COL-031, COL-183, COL-036.
- **Acceptance:**
  - [ ] Duties come from the closed set.
  - [ ] The end date is capped at 90 days.
  - [ ] The member's role is unchanged.
  - [ ] An owner can revoke at any time.
- **Test plan:** unit tests per duty; a cap test; a revoke test.
- **Sources:** none external; the 90-day cap is our proposal.
- **Baseline:** [ ] Only a permanent ownership transfer exists.
- **Arabic and RTL:** Duty labels are Arabic-ready; names keep their own direction and dates follow the learner's calendar setting.

### COL-421 What a delegate sees

- **Parent / sub-features:** parent COL-420, children COL-421.1 to COL-421.2
- **What it does:** Shows the delegate their duties in one place and marks every action taken under delegation.
- **Rules and edge cases:**
  1. The delegate sees a delegation line on the workspace home with the duties and the end date.
  2. Actions taken under delegation record both the delegate and the delegation id.
  3. A delegated action is shown in the activity log as taken by the delegate on behalf of the owner who granted it.
  4. The delegate sees no other owner-only surface: no billing, no deletion, no ownership transfer.
  5. A duty outside the grant is absent from the UI and refused by the server.
  6. A test asserts the record pair and the refusal of an ungranted duty.
- **Data:** delegation id on activity entries; no new table.
- **API and events:** authorization checks the grant; no new event.
- **UI:** a delegation line on the home; action labels naming the delegate.
- **Repo placement:** `packages/core/src/delegation/effects.ts` (new).
- **Dependencies:** COL-420, COL-031, HIS-029.
- **Acceptance:**
  - [ ] The delegate sees their duties and end date.
  - [ ] Actions record delegate and delegation.
  - [ ] Billing and deletion stay hidden.
  - [ ] An ungranted duty is refused server-side.
- **Test plan:** authorization tests per duty; a record test; a negative test.
- **Sources:** none external.
- **Baseline:** [ ] No delegate view exists.
- **Arabic and RTL:** The delegation line is Arabic-ready.

### COL-422 Delegation ending

- **Parent / sub-features:** parent COL-420, children COL-422.1 to COL-422.2
- **What it does:** States what happens when a delegation expires, is revoked or the delegate leaves.
- **Rules and edge cases:**
  1. On expiry the duties stop at the end date's midnight in the workspace's time zone.
  2. A scheduled action the delegate created still runs, and the activity log names the delegate.
  3. Revocation stops duties immediately and is recorded with the actor.
  4. A delegate who leaves the workspace loses the delegation, which is marked ended.
  5. Ending a delegation does not undo actions already taken.
  6. A test asserts the expiry boundary and that scheduled actions survive.
- **Data:** `ended_reason` on the delegation row.
- **API and events:** expiry job; event `delegation.ended`.
- **UI:** an ended label in the delegation section.
- **Repo placement:** `packages/core/src/delegation/end.ts` (new); `apps/worker/src/delegation-expiry.ts` (new).
- **Dependencies:** COL-420, COL-035, HIS-205.
- **Acceptance:**
  - [ ] Expiry happens at the workspace's midnight.
  - [ ] Scheduled actions still run.
  - [ ] Revocation is immediate and recorded.
  - [ ] Ending does not undo past actions.
- **Test plan:** unit tests with fixed clocks and zones; a scheduled-action test; a leave test.
- **Sources:** none external.
- **Baseline:** [ ] No delegation exists, so no end rule exists.
- **Arabic and RTL:** The ended label is one Arabic-ready word.

### COL-423 A delegate who acts against the owner's wishes

- **Parent / sub-features:** parent COL-420, children COL-423.1 to COL-423.2
- **What it does:** States the owner's recourse: revoke, review the record, and reverse what can be reversed.
- **Rules and edge cases:**
  1. Every delegated action is listed in one filtered view for owners, newest first.
  2. Actions that can be reversed offer the reversal inline: a removal can be restored from trash, an invite can be revoked.
  3. A reversal records the owner and the original action.
  4. A reversal of a publish creates a new version rather than deleting the published one (COL-245).
  5. The view is owner-only and is not exportable while the delegation is active.
  6. A test asserts the reversal actions and the export restriction.
- **Data:** none.
- **API and events:** `GET /api/workspaces/:id/delegations/:id/actions`.
- **UI:** a filtered action list with inline reversals.
- **Repo placement:** `packages/core/src/delegation/audit.ts` (new).
- **Dependencies:** COL-420, HIS-029, HIS-001, COL-245.
- **Acceptance:**
  - [ ] All delegated actions are listed.
  - [ ] Reversible actions offer a reversal.
  - [ ] A reversal is recorded.
  - [ ] The list is not exportable while active.
- **Test plan:** unit tests per reversal; an export test; a record test.
- **Sources:** none external.
- **Baseline:** [ ] No delegated action list exists.
- **Arabic and RTL:** Action labels are Arabic-ready.

### COL-424 Delegation and the member directory

- **Parent / sub-features:** parent COL-420, children COL-424.1 to COL-424.2
- **What it does:** States whether other members know a delegation exists, since it changes who can decide things.
- **Rules and edge cases:**
  1. Members see one line naming the delegate and the duties, without the end date.
  2. The line appears in the members summary (COL-283) and nowhere else.
  3. An ended delegation removes the line immediately.
  4. A delegate is not listed as an owner anywhere.
  5. A member cannot see the delegation's grant history.
  6. A test asserts the line, its absence after ending, and that the delegate is not an owner.
- **Data:** none.
- **API and events:** members summary read includes active delegations.
- **UI:** one line in the members summary.
- **Repo placement:** `packages/core/src/delegation/visibility.ts` (new).
- **Dependencies:** COL-420, COL-283, COL-033.
- **Acceptance:**
  - [ ] Members see the delegate and duties.
  - [ ] The end date stays hidden.
  - [ ] An ended delegation removes the line.
  - [ ] A delegate is never listed as an owner.
- **Test plan:** unit tests over the line; an end test; a role-list test.
- **Sources:** none external.
- **Baseline:** [ ] No delegation visibility rule exists.
- **Arabic and RTL:** The line is Arabic-ready; names keep their own direction.

### COL-425 Delegation is not a second owner

- **Parent / sub-features:** parent COL-420, children COL-425.1 to COL-425.2
- **What it does:** Fixes the boundary: a delegation never grants ownership, never changes the member count of owners and never survives a workspace transfer.
- **Rules and edge cases:**
  1. A delegate cannot grant a delegation, transfer ownership, delete the workspace or change billing.
  2. The owner count excludes delegates in every count and in every export.
  3. A workspace ownership transfer ends all delegations and states that.
  4. A delegation is not included in a member's contributions list (HIS-290).
  5. A delegation cannot be granted to a guest (COL-032).
  6. A test asserts the refusals, the owner count and the transfer ending.
- **Data:** none.
- **API and events:** authorization checks; no new event.
- **UI:** no owner controls for a delegate.
- **Repo placement:** `packages/core/src/delegation/index.ts`.
- **Dependencies:** COL-420, COL-183, COL-032, HIS-290.
- **Acceptance:**
  - [ ] Four actions are refused for a delegate.
  - [ ] Owner counts exclude delegates.
  - [ ] A transfer ends delegations.
  - [ ] A guest cannot receive one.
- **Test plan:** authorization tests; a count test; a transfer test.
- **Sources:** none external.
- **Baseline:** [ ] The boundary is undecided today because delegation does not exist.
- **Arabic and RTL:** Refusal sentences are Arabic-ready.
