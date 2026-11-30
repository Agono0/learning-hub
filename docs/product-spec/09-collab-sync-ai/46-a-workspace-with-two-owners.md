# 09.46 A workspace with two owners

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (member rows with a role column, `user_settings`), COL-031 (roles and permission matrix), COL-183 (transferring ownership), COL-030 (members and invitations), HIS-220 (workspace settings record). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Ownership is written as one owner today: transfer replaces the owner. A study group with two people who both run it needs two owners, and nothing states what they may each do to the other. These entries state it.

### COL-490 A second owner

- **Parent / sub-features:** parent COL-031, children COL-490.1 to COL-490.3
- **What it does:** Allows more than one owner and states how a member becomes one.
- **Rules and edge cases:**
  1. An existing owner promotes a member to owner; the member is told and can decline.
  2. A workspace may hold at most 5 owners (proposal).
  3. A promotion is recorded in the settings record with both names (HIS-220).
  4. A declined promotion leaves the member's role unchanged and records the decline.
  5. A guest cannot be promoted without first becoming a member.
  6. A test asserts the cap and the decline path.
- **Data:** role column with owner value; no new table.
- **API and events:** `POST /api/workspaces/:id/owners`; event `workspace.owner_added`.
- **UI:** an owner list on the members screen with an add action.
- **Repo placement:** `packages/core/src/workspace/owners.ts` (new).
- **Dependencies:** COL-031, COL-183, HIS-220.
- **Acceptance:**
  - [ ] A member can be promoted to owner.
  - [ ] The cap is 5.
  - [ ] Both paths are recorded.
  - [ ] A guest is promoted only after joining.
- **Test plan:** unit tests per rule; a cap test; a decline test.
- **Sources:** none external; the cap of 5 is our proposal.
- **Baseline:** [~] A single owner exists; `COL-183` transfers ownership rather than adding it.
- **Arabic and RTL:** The owner list is Arabic-ready; names keep their own direction.

### COL-491 What one owner cannot do to another

- **Parent / sub-features:** parent COL-490, children COL-491.1 to COL-491.2
- **What it does:** States the actions that need both owners and the ones one owner may take alone.
- **Rules and edge cases:**
  1. One owner alone may: invite, remove a non-owner member, change settings, delete content.
  2. Both owners are needed to: remove an owner, archive the workspace, delete the workspace, change the workspace's data-ownership terms.
  3. A request needing both owners is held for 72 hours and expires (proposal).
  4. An owner who is the subject of the request cannot approve it.
  5. A workspace with one owner skips the second approval and states that in the request.
  6. A test asserts each two-owner action and the self-approval refusal.
- **Data:** approval request rows; no new table.
- **API and events:** `POST /api/workspaces/:id/approvals`; event `workspace.approval_requested`.
- **UI:** a pending approvals panel on the members screen.
- **Repo placement:** `packages/core/src/workspace/dual-approval.ts` (new).
- **Dependencies:** COL-490, COL-184, COL-214.
- **Acceptance:**
  - [ ] The two lists behave as stated.
  - [ ] A held request expires in 72 hours.
  - [ ] A subject cannot approve.
  - [ ] A single-owner workspace states the skip.
- **Test plan:** unit tests per action; an expiry test.
- **Sources:** none external; the 72-hour window is our proposal.
- **Baseline:** [ ] No action requires two owners today.
- **Arabic and RTL:** The pending approvals panel is Arabic-ready.

### COL-492 Two owners disagreeing

- **Parent / sub-features:** parent COL-490, children COL-492.1 to COL-492.2
- **What it does:** States what happens when one owner's decision is undone by the other.
- **Rules and edge cases:**
  1. Any owner may reverse a setting change another owner made, and both changes stay in the settings record.
  2. A reversal of a member removal restores the member's access and their content.
  3. A reversal of a content deletion follows the trash path, not a special path (HIS-252).
  4. A reversal never erases the earlier change from the record.
  5. A member removed by one owner and restored by another is told which owner did what.
  6. A test asserts the record keeping and the restore path.
- **Data:** none.
- **API and events:** settings and member paths; no new event.
- **UI:** the settings record shows both entries in time order.
- **Repo placement:** `packages/core/src/workspace/owner-reversal.ts` (new).
- **Dependencies:** COL-490, HIS-220, HIS-252.
- **Acceptance:**
  - [ ] Reversals are allowed and recorded twice.
  - [ ] A restored member regains access and content.
  - [ ] Deletions reverse through trash.
  - [ ] The member is told which owner acted.
- **Test plan:** unit tests per rule; a two-owner reversal test.
- **Sources:** none external.
- **Baseline:** [ ] No rule exists for conflicting owner decisions.
- **Arabic and RTL:** The notice names owners whose names keep their own direction.

### COL-493 An owner who leaves

- **Parent / sub-features:** parent COL-490, children COL-493.1 to COL-493.2
- **What it does:** States what happens when one of two owners leaves the workspace.
- **Rules and edge cases:**
  1. An owner may leave while another owner remains, and the workspace keeps running.
  2. The leaving owner's personal content stays and their ownership of pages passes to the workspace (HIS-432).
  3. The last owner cannot leave; they must transfer or delete the workspace (COL-183).
  4. A leaving owner's pending approvals are cancelled and the remaining owner is told.
  5. A member who left as owner and returns joins as a member, not an owner.
  6. A test asserts the last-owner refusal and the cancelled approvals.
- **Data:** none.
- **API and events:** leave path; event `workspace.owner_left`.
- **UI:** a leave action with the last-owner state shown.
- **Repo placement:** `packages/core/src/workspace/owner-leave.ts` (new).
- **Dependencies:** COL-490, COL-183, HIS-432.
- **Acceptance:**
  - [ ] One of two owners may leave.
  - [ ] Their pages become workspace-owned.
  - [ ] The last owner is refused.
  - [ ] Pending approvals are cancelled.
- **Test plan:** unit tests per rule; a last-owner test.
- **Sources:** none external.
- **Baseline:** [ ] Ownership is single, so leaving is only a transfer.
- **Arabic and RTL:** The leave confirmation is Arabic-ready.

### COL-494 Two owners and the assistant

- **Parent / sub-features:** parent COL-490, children COL-494.1 to COL-494.2
- **What it does:** States whose AI settings and caps apply when a workspace has two owners.
- **Rules and edge cases:**
  1. AI settings are workspace-level and either owner may change them (COL-134).
  2. A workspace cap set by one owner applies to all members, including the other owner.
  3. A cap change by one owner takes effect for requests made after it is saved.
  4. An owner cannot raise another owner's personal cap.
  5. A change to AI settings is recorded with the owner's name (HIS-224).
  6. A test asserts the cap applying to the other owner and the record entry.
- **Data:** none.
- **API and events:** settings path; no new event.
- **UI:** the AI settings screen names who last changed each value.
- **Repo placement:** `packages/core/src/workspace/owner-ai.ts` (new).
- **Dependencies:** COL-490, COL-134, HIS-224.
- **Acceptance:**
  - [ ] Either owner may change AI settings.
  - [ ] A workspace cap binds both owners.
  - [ ] A personal cap cannot be raised by another owner.
  - [ ] Changes are recorded with a name.
- **Test plan:** unit tests per rule; a two-owner cap test.
- **Sources:** none external.
- **Baseline:** [~] AI settings are workspace-level; the two-owner case is not stated.
- **Arabic and RTL:** The settings screen is Arabic-ready.

### COL-495 Two owners and the settings record

- **Parent / sub-features:** parent COL-490, children COL-495.1 to COL-495.2
- **What it does:** States how the settings record shows two owners acting.
- **Rules and edge cases:**
  1. Every owner action is recorded with the owner's name, never as "an owner".
  2. A filter by owner shows one owner's actions and their reversals.
  3. A record entry made by an owner who later left keeps the name as text (HIS-431).
  4. The record is readable by both owners and by no other member (HIS-221).
  5. A record export includes owner actions with names.
  6. A test asserts the per-owner filter and the removed-owner name.
- **Data:** none.
- **API and events:** settings record read path; no new event.
- **UI:** an owner filter on the record.
- **Repo placement:** `packages/core/src/workspace/owner-record.ts` (new).
- **Dependencies:** COL-490, HIS-220, HIS-221.
- **Acceptance:**
  - [ ] Actions carry the owner's name.
  - [ ] The owner filter works.
  - [ ] A left owner's name stays as text.
  - [ ] Only owners can read the record.
- **Test plan:** unit tests per rule; an access test.
- **Sources:** none external.
- **Baseline:** [~] The record exists; it is not stated for multiple owners.
- **Arabic and RTL:** Names keep their own direction in the filter and export.
