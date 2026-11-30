# 09.55 Groups inside a workspace

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (member rows with a role column), COL-030 (members, groups and invitations), COL-031 (roles and permission matrix), COL-028 (mentions and notification routing), COL-096 (mention precedence). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

COL-030 names groups; these entries state their rules in detail: who is in one, what a group mention does, and how access by group interacts with access by person.

### COL-580 A group and its members

- **Parent / sub-features:** parent COL-030, children COL-580.1 to COL-580.3
- **What it does:** Defines a group as a named set of members of one workspace.
- **Rules and edge cases:**
  1. A group name is 1 to 40 characters and unique within the workspace after trimming and case folding.
  2. Only members of the workspace can be in a group; guests cannot.
  3. A workspace holds at most 50 groups, and a group at most 200 members (proposal).
  4. A member can be in many groups.
  5. Removing a member from the workspace removes them from all groups.
  6. A test asserts the unique name, the guest refusal and the removal cascade.
- **Data:** group and group member rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/:id/groups`; event `group.created`.
- **UI:** a groups screen under members.
- **Repo placement:** `packages/core/src/groups/model.ts` (new).
- **Dependencies:** COL-030, COL-031.
- **Acceptance:**
  - [ ] Names are unique.
  - [ ] Guests cannot join groups.
  - [ ] Caps hold.
  - [ ] Removal cascades.
- **Test plan:** unit tests per rule.
- **Sources:** none external; caps are our proposals.
- **Baseline:** [~] Groups are named in COL-030; no group tables exist in the schema.
- **Arabic and RTL:** Names keep their own direction and compare without diacritics (proposal).

### COL-581 Who manages a group

- **Parent / sub-features:** parent COL-580, children COL-581.1 to COL-581.2
- **What it does:** States who can create, edit and delete groups.
- **Rules and edge cases:**
  1. Owners can create, rename, change members of and delete any group.
  2. A group can have up to 3 group leads who manage its members only (proposal).
  3. A lead cannot rename or delete the group.
  4. A member can leave a group they are in unless they are its only lead, in which case an owner must act.
  5. Every change is recorded with actor and time (HIS-220).
  6. A test asserts the lead limits and the only-lead rule.
- **Data:** none.
- **API and events:** group paths; events `group.changed`, `group.deleted`.
- **UI:** a leads list on the group.
- **Repo placement:** `packages/core/src/groups/manage.ts` (new).
- **Dependencies:** COL-580, HIS-220.
- **Acceptance:**
  - [ ] Owners manage all.
  - [ ] Leads manage members only.
  - [ ] The only lead cannot leave alone.
  - [ ] Changes are recorded.
- **Test plan:** unit tests per role.
- **Sources:** none external; the lead cap is our proposal.
- **Baseline:** [ ] No group management exists.
- **Arabic and RTL:** Names keep their own direction.

### COL-582 Access by group

- **Parent / sub-features:** parent COL-580, children COL-582.1 to COL-582.2
- **What it does:** States how a group grant combines with a personal grant.
- **Rules and edge cases:**
  1. An item can grant a role to a group.
  2. A member's effective role is the highest of their personal grant and every group grant.
  3. Removing a member from a group removes only that group's grant.
  4. A group grant never exceeds the workspace role cap of any member (COL-031).
  5. Deleting a group removes its grants and shows affected item counts first.
  6. A test asserts the highest-role rule and the deletion preview.
- **Data:** group grant rows; new migration, number assigned at implementation.
- **API and events:** `PUT /api/items/:id/group-access`; event `access.group_granted`.
- **UI:** a group picker in the share dialog.
- **Repo placement:** `packages/core/src/groups/access.ts` (new).
- **Dependencies:** COL-580, COL-031.
- **Acceptance:**
  - [ ] Highest role wins.
  - [ ] Leaving a group removes only its grant.
  - [ ] Workspace caps hold.
  - [ ] Deletion previews item counts.
- **Test plan:** unit tests per rule; a combined-grant test.
- **Sources:** none external.
- **Baseline:** [ ] No group grants exist.
- **Arabic and RTL:** The picker lists names in their own direction.

### COL-583 Mentioning a group

- **Parent / sub-features:** parent COL-580, children COL-583.1 to COL-583.2
- **What it does:** States what a group mention does.
- **Rules and edge cases:**
  1. A group mention notifies every member of the group who can read the item (COL-028).
  2. A member who cannot read the item is not notified and the author is told how many were skipped.
  3. A group of more than 25 members asks the author to confirm before sending (proposal).
  4. A member in a group and mentioned personally gets one notification (COL-096).
  5. A group mention in a thread of a deck or page uses the same class as a personal mention.
  6. A test asserts the skipped count and the single notification.
- **Data:** none.
- **API and events:** mention path; no new event.
- **UI:** group entries in the mention picker.
- **Repo placement:** `packages/core/src/groups/mention.ts` (new).
- **Dependencies:** COL-580, COL-028, COL-096.
- **Acceptance:**
  - [ ] Readers are notified.
  - [ ] Skipped members are counted.
  - [ ] Large groups need a confirmation.
  - [ ] Duplicates collapse.
- **Test plan:** unit tests per rule; a dedupe test.
- **Sources:** none external; the 25 threshold is our proposal.
- **Baseline:** [ ] No group mention exists.
- **Arabic and RTL:** The mention chip keeps the name's direction.

### COL-584 Group privacy

- **Parent / sub-features:** parent COL-580, children COL-584.1 to COL-584.2
- **What it does:** States who can see a group and its members.
- **Rules and edge cases:**
  1. An owner sees all groups and members.
  2. A member sees the groups they belong to with members, and other groups by name only.
  3. An owner can mark a group hidden, so non-members do not see it, even by name.
  4. A hidden group can still be granted access on items; affected members see the role, not the group name.
  5. A guest sees no groups.
  6. A test asserts hidden-group privacy.
- **Data:** hidden flag on groups.
- **API and events:** read paths filter by viewer; no new event.
- **UI:** a hidden toggle for owners.
- **Repo placement:** `packages/core/src/groups/privacy.ts` (new).
- **Dependencies:** COL-580, COL-214.
- **Acceptance:**
  - [ ] Members see own groups in full.
  - [ ] Hidden groups are invisible to non-members.
  - [ ] Role shows without group name for hidden groups.
  - [ ] Guests see none.
- **Test plan:** unit tests per viewer.
- **Sources:** none external.
- **Baseline:** [ ] No group privacy exists.
- **Arabic and RTL:** Names keep their own direction.

### COL-585 Groups in export and duplication

- **Parent / sub-features:** parent COL-580, children COL-585.1 to COL-585.2
- **What it does:** States how groups travel when a workspace is exported or copied.
- **Rules and edge cases:**
  1. The workspace bundle lists groups with member names and grants, for owners only (COL-441).
  2. Duplicating a workspace copies group names and leads as unfilled groups, with no members.
  3. Group grants on copied items point at the copied groups.
  4. An import never creates groups from file data.
  5. A group leaving no members after duplication still exists until an owner deletes it.
  6. A test asserts the empty copy and the no-import rule.
- **Data:** none.
- **API and events:** export and duplicate paths; no new event.
- **UI:** none.
- **Repo placement:** `packages/core/src/groups/portability.ts` (new).
- **Dependencies:** COL-580, COL-441, COL-190.
- **Acceptance:**
  - [ ] Bundles list groups for owners.
  - [ ] Copies have empty groups.
  - [ ] Grants point at copies.
  - [ ] Imports create no groups.
- **Test plan:** unit tests per path.
- **Sources:** none external.
- **Baseline:** [ ] No group portability exists.
- **Arabic and RTL:** Names keep their own direction.
