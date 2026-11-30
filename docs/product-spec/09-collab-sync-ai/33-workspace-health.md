# 09.33 Workspace health for owners

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`note_links`, notes, comments, `task_attachments`), COL-031 (roles and permission matrix), COL-261 (what makes a page stale), HIS-060 (bounded list queries), HIS-203 (retention and export). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

An owner inherits a workspace after a term and cannot tell what has gone wrong in it: links to deleted pages, pages nobody has opened, members who left, files nobody references. These entries give owners one bounded list of things worth fixing, with no score and no nagging.

### COL-360 One health view

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-360.1 to COL-360.3
- **What it does:** Shows owners a short list of fixable conditions in the workspace, each with a count and a link to the affected items.
- **Rules and edge cases:**
  1. The view lists five checks: broken links, stale pages, pages never reviewed, members with no recent activity, and attachments with no live reference.
  2. Each check shows a count and at most five example items, with a link to the full filtered list.
  3. The view loads in one request with bounded queries per check (HIS-060).
  4. A workspace with nothing to fix shows one sentence, not five empty sections.
  5. Only owners see the view; other members see nothing of it.
  6. The view is read-only except for the actions each item offers.
  7. A test asserts one request, the five checks and the owner-only access.
- **Data:** computed from live tables; no new table.
- **API and events:** `GET /api/workspaces/:id/health`; no event.
- **UI:** a health section on the workspace settings screen with five rows.
- **Repo placement:** `packages/core/src/health/index.ts` (new); handler `apps/web/src/server/handlers/workspaces/[id]/health/route.ts` (new).
- **Dependencies:** COL-031, COL-261, HIS-060, HIS-203.
- **Acceptance:**
  - [ ] Five checks are listed with counts.
  - [ ] One request serves the view.
  - [ ] A clean workspace shows one sentence.
  - [ ] A non-owner sees nothing.
- **Test plan:** a query-count test; a role test; a component test for the clean state.
- **Sources:** none external.
- **Baseline:** [ ] No health view exists; an owner has no way to find these conditions.
- **Arabic and RTL:** Check labels are Arabic-ready; counts use Western digits and the rows mirror in RTL.

### COL-361 Broken links and orphaned references

- **Parent / sub-features:** parent COL-360, children COL-361.1 to COL-361.2
- **What it does:** Lists links whose target is gone and attachments whose file is missing, with one action each.
- **Rules and edge cases:**
  1. A broken link is one whose target page was permanently deleted (HIS-323).
  2. An orphaned attachment is a row whose object is missing from storage (HIS-243).
  3. Each row names the source page and the missing target, and offers remove or recreate.
  4. The list caps at 100 rows with an exact total.
  5. A link to a page the owner cannot read is not listed, because the owner cannot judge it.
  6. Fixing one row removes it from the list without a reload.
  7. A test asserts an unreadable target is excluded and the total is exact.
- **Data:** reads links and attachment rows; no new table.
- **API and events:** `GET /api/workspaces/:id/health/links`; no event.
- **UI:** filtered list with per-row actions.
- **Repo placement:** `packages/core/src/health/links.ts` (new).
- **Dependencies:** COL-360, HIS-323, HIS-243, COL-211.
- **Acceptance:**
  - [ ] Broken links and orphaned attachments are both listed.
  - [ ] Each row offers remove or recreate.
  - [ ] Unreadable targets are excluded.
  - [ ] Fixing a row updates the list without reload.
- **Test plan:** unit tests per condition; an exclusion test; a count test.
- **Sources:** none external.
- **Baseline:** [ ] No list of broken links or orphaned attachments exists.
- **Arabic and RTL:** Page names keep their own direction; the two actions are Arabic-ready.

### COL-362 Stale and never-reviewed pages

- **Parent / sub-features:** parent COL-360, children COL-362.1 to COL-362.2
- **What it does:** Lists pages past the workspace review interval and pages never reviewed, ordered by how long they have waited.
- **Rules and edge cases:**
  1. Two groups: past the interval, and never reviewed and older than the interval (COL-261).
  2. Each row shows the page, the last edit and the days waited, in that order.
  3. The list orders by days waited, longest first, and caps at 50 with an exact total.
  4. A page marked out of date on purpose is excluded while its marker is set (COL-262).
  5. An action assigns a review round from the list (COL-263).
  6. Turning the stale label off for the workspace does not empty this list, because it is an owner tool.
  7. A test asserts the ordering and the exclusion of on-purpose pages.
- **Data:** reads review fields; no new table.
- **API and events:** `GET /api/workspaces/:id/health/reviews`.
- **UI:** two groups with a days-waited column and a round action.
- **Repo placement:** `packages/core/src/health/reviews.ts` (new).
- **Dependencies:** COL-360, COL-261, COL-262, COL-263.
- **Acceptance:**
  - [ ] Two groups appear.
  - [ ] Ordering is by days waited.
  - [ ] On-purpose pages are excluded.
  - [ ] A review round can be started from the list.
- **Test plan:** unit tests over ordering and exclusion; a round action test.
- **Sources:** none external.
- **Baseline:** [ ] No review health list exists.
- **Arabic and RTL:** Day counts use Western digits with a localized plural form; page names keep their own direction.

### COL-363 Members who may need attention

- **Parent / sub-features:** parent COL-360, children COL-363.1 to COL-363.2
- **What it does:** Shows owners members who have not signed in for 90 days and invites that were never accepted, without exposing member activity.
- **Rules and edge cases:**
  1. The list shows the member name, the role and the last sign-in month, never an exact time.
  2. An unaccepted invite shows its age and its expiry.
  3. A member who has never signed in since joining is listed separately from an inactive one.
  4. The list is owner-only and is not exportable, because it is a working aid rather than a record.
  5. An action offers to remove the member or resend the invite (COL-035, COL-034).
  6. The list caps at 50 with an exact total.
  7. A test asserts the month granularity and that the list is not exportable.
- **Data:** reads membership and invite rows; no new table.
- **API and events:** `GET /api/workspaces/:id/health/members`.
- **UI:** two groups with the stated columns and two actions.
- **Repo placement:** `packages/core/src/health/members.ts` (new).
- **Dependencies:** COL-360, COL-035, COL-034, COL-033.
- **Acceptance:**
  - [ ] Last sign-in is shown by month only.
  - [ ] Never-signed-in members are separate.
  - [ ] The list is not exportable.
  - [ ] Both actions work from the list.
- **Test plan:** unit tests over granularity; an export-absence test; an action test.
- **Sources:** none external.
- **Baseline:** [ ] No member attention list exists.
- **Arabic and RTL:** Month names follow the learner's locale; names keep their own direction.

### COL-364 Duplicate and oversized content

- **Parent / sub-features:** parent COL-360, children COL-364.1 to COL-364.2
- **What it does:** Shows pages that look like copies of each other and attachments stored more than once, so storage can be freed deliberately.
- **Rules and edge cases:**
  1. A duplicate page is one with the same title in the same workspace and near-identical content, compared by a hash of the block text.
  2. A duplicate attachment is a row whose object is already referenced by another row (HIS-241), listed as a group.
  3. The list shows the group, the combined size and the oldest member.
  4. An action opens the group so the owner can choose one to keep; nothing is merged automatically.
  5. The check never compares across workspaces, because the audiences differ.
  6. The list caps at 20 groups with an exact total.
  7. A test asserts no cross-workspace comparison and that nothing is merged without a choice.
- **Data:** reads content hashes; no new table.
- **API and events:** `GET /api/workspaces/:id/health/duplicates`.
- **UI:** grouped list with a combined size and a compare action.
- **Repo placement:** `packages/core/src/health/duplicates.ts` (new).
- **Dependencies:** COL-360, HIS-241, COL-142.
- **Acceptance:**
  - [ ] Duplicates are grouped with a combined size.
  - [ ] Nothing is merged automatically.
  - [ ] No cross-workspace comparison happens.
  - [ ] The group cap is stated.
- **Test plan:** unit tests with fixtures; a no-merge test; a scope test.
- **Sources:** none external.
- **Baseline:** [ ] No duplicate detection exists.
- **Arabic and RTL:** Sizes use Western digits with a localized unit; titles keep their own direction.

### COL-365 Health is a list, not a score

- **Parent / sub-features:** parent COL-360, children COL-365.1 to COL-365.2
- **What it does:** Fixes the limits of the health view: no score, no badge, no notification, no automatic fixes.
- **Rules and edge cases:**
  1. There is no numeric score and no letter grade for a workspace.
  2. The view produces no notification and no badge; an owner sees it when they open settings.
  3. Nothing is fixed automatically; every action is a member's choice.
  4. A dismissed check stays dismissed for 30 days and the count is still shown (proposal).
  5. The view never deletes content, even for duplicates.
  6. A check that fails to compute shows its own error and the other checks still render.
  7. A test asserts no score field, no notification write and no delete path.
- **Data:** dismissal state per workspace per check; no new table.
- **API and events:** `POST /api/workspaces/:id/health/dismiss`.
- **UI:** dismiss action per check; per-check error state.
- **Repo placement:** `packages/core/src/health/index.ts`.
- **Dependencies:** COL-360, COL-090, COL-205.
- **Acceptance:**
  - [ ] No score exists.
  - [ ] No notification or badge is produced.
  - [ ] No delete path is called.
  - [ ] A dismissed check still shows its count.
- **Test plan:** negative tests per rule; a dismissal test; a partial-failure test.
- **Sources:** none external; the 30-day dismissal is our proposal.
- **Baseline:** [ ] The boundary is undecided today because no health view exists.
- **Arabic and RTL:** Copy is Arabic-ready; the rules are direction-neutral.
