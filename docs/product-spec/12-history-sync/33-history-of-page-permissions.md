# 12.33 History of who could read a page

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against the page permission store: `page_permission_settings` (`packages/db/src/schema.ts:4681`: inheritPermissions, linkState, linkLevel, linkAddress) and `page_share_grants` (`:4706`: one level per person per page), the functions in `packages/db/src/repos/page-permissions.ts` (`getPagePermissionSettings` at :28, `setPageInheritance` at :82, `setPageLinkAccess` at :90, `rotatePageLink` at :110, `listPageGrants` at :132, `getPageGrant` at :147, `setPageGrant` at :166, `removePageGrant` at :189), the access-request repo (`packages/db/src/repos/access-requests.ts`), `exportStoredVault` (`packages/db/src/repos/vault.ts:425`), COL-031 (roles and permission matrix), COL-032 (guest access), COL-211 (a member's private layer), HIS-152 (membership entries), HIS-220 (every workspace setting change is recorded). Correction to the earlier header: it said there is no per-page audience table. There are two, and what is missing is the record of how they changed. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

When a page becomes readable by more people, nobody can say afterwards who could read it last month. Membership changes are recorded; page-level visibility is not, because a page's audience is derived from the workspace. These entries record the derived audience at each change and answer the question directly.

### HIS-390 The audience is recorded when it changes

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-390.1 to HIS-390.3
- **What it does:** Writes one entry whenever a page's effective audience changes, whether from a role change, a membership change or a page move.
- **Rules and edge cases:**
  1. An entry holds the page, the change kind, the member count before and after, and the actor.
  2. Change kinds are: role change, member added, member removed, page moved between workspaces, guest setting changed.
  3. The counts are stored as numbers, so the entry stays readable after later changes.
  4. An entry is written once per change, not once per affected member.
  5. A change that leaves the count the same writes nothing, even when the people differ.
  6. A test asserts one entry per change and none for an equal count.
- **Data:** `page_audience_changes` (id, page_id, kind, members_before, members_after, actor, at); migration: `page_audience_changes` created; number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** written by role, membership and move paths; event `page.audience_changed`.
- **UI:** an audience section in the page's history panel.
- **Repo placement:** `packages/core/src/audience/history.ts` (new); `packages/db/src/schema.ts`.
- **Dependencies:** COL-031, HIS-152, HIS-220, HIS-310.
- **Acceptance:**
  - [ ] One entry per audience change.
  - [ ] Counts are stored as numbers.
  - [ ] An equal count writes nothing.
  - [ ] All five change kinds are covered.
- **Test plan:** unit tests per kind; an equal-count test; a count-freeze test.
- **Sources:** none external.
- **Baseline:** [~] A page's audience exists as current state and never as a record: `page_permission_settings` (`packages/db/src/schema.ts:4681`) holds the inherit flag, the link state and the link level, `page_share_grants` (`:4706`) holds one level per person, and `setPageGrant` (`packages/db/src/repos/page-permissions.ts:166`), `removePageGrant` (`:189`), `setPageInheritance` (`:82`) and `setPageLinkAccess` (`:90`) write them. No table records a change of audience, and no function writes one.
- **Arabic and RTL:** Counts use Western digits; the entry sentence is Arabic-ready.

### HIS-391 Answering who could read this page

- **Parent / sub-features:** parent HIS-390, children HIS-391.1 to HIS-391.2
- **What it does:** Answers, for a chosen date, which members could read a page, from the recorded changes.
- **Rules and edge cases:**
  1. The answer is computed by walking the recorded changes back from today to the date.
  2. The answer names members and their role at that date, not just a count.
  3. A member who has left is listed with their former role and marked as departed.
  4. The answer states its confidence: exact when a change is recorded for every step, approximate when a gap exists.
  5. A page created after the chosen date says the page did not exist.
  6. A test asserts the walk-back and the approximate flag on a seeded gap.
- **Data:** reads the change table and membership history; no new table.
- **API and events:** `GET /api/pages/:id/audience?at=`.
- **UI:** a date picker in the audience section with the member list.
- **Repo placement:** `packages/core/src/audience/walk.ts` (new); handler `apps/web/src/server/handlers/pages/[id]/audience/route.ts` (new).
- **Dependencies:** HIS-390, HIS-152, COL-033.
- **Acceptance:**
  - [ ] The answer walks back from today.
  - [ ] Roles at that date are named.
  - [ ] A departed member is marked.
  - [ ] A gap marks the answer approximate.
- **Test plan:** unit tests with seeded histories; a gap test; a pre-creation test.
- **Sources:** none external.
- **Baseline:** [ ] No answer function exists. Today's audience is what the readers return: `getPagePermissionSettings` (`packages/db/src/repos/page-permissions.ts:28`), `listPageGrants` (`:132`) and `getPageGrant` (`:147`), and all three answer for now, not for a date.
- **Arabic and RTL:** Names keep their own direction; the date follows the learner's calendar setting.

### HIS-392 Who can see the audience history

- **Parent / sub-features:** parent HIS-390, children HIS-392.1 to HIS-392.2
- **What it does:** Restricts the audience history to owners and to the member asking about themselves, so it does not become a directory of who read what.
- **Rules and edge cases:**
  1. Owners can read the full audience history of a page.
  2. A member can ask whether they themselves could read a page at a date, and gets a yes or no.
  3. A member cannot see the list of other members for a past date.
  4. The history never shows who actually opened a page, because that is not recorded anywhere.
  5. A guest cannot read the audience history at all.
  6. A test asserts the self-answer and the owner-only list.
- **Data:** none.
- **API and events:** the audience route checks role and scope.
- **UI:** the self-answer is one line; the owner view is the list.
- **Repo placement:** `packages/core/src/audience/permissions.ts` (new).
- **Dependencies:** HIS-390, HIS-391, COL-031, COL-032.
- **Acceptance:**
  - [ ] Owners see the full list.
  - [ ] A member gets a yes or no about themselves.
  - [ ] No read history is implied.
  - [ ] A guest sees nothing.
- **Test plan:** role tests; a self-answer test; a negative test for read history.
- **Sources:** none external.
- **Baseline:** [ ] No audience history exists, so no access rule is stated for one. The grants that do exist are read through `listPageGrants` (`packages/db/src/repos/page-permissions.ts:132`).
- **Arabic and RTL:** The yes or no line is Arabic-ready.

### HIS-393 Audience changes and the private layer

- **Parent / sub-features:** parent HIS-390, children HIS-393.1 to HIS-393.2
- **What it does:** States that the audience record covers shared content only and never the private layer a member keeps on a page.
- **Rules and edge cases:**
  1. The audience record describes who can read the shared page, not any member's private layer (COL-211).
  2. A private layer is readable only by its member and is never included in an audience count.
  3. An audience change never changes a private layer's visibility.
  4. An owner asking about a member's private layer gets a refusal, not a count.
  5. A page's audience answer never reveals that a private layer exists.
  6. A test asserts the refusal and that no count includes private layers.
- **Data:** none.
- **API and events:** none.
- **UI:** no private-layer control in the audience section.
- **Repo placement:** `packages/core/src/audience/private.ts` (new).
- **Dependencies:** HIS-390, COL-211, HIS-392.
- **Acceptance:**
  - [ ] Private layers are excluded from counts.
  - [ ] An owner's request about a private layer is refused.
  - [ ] The answer never mentions private layers.
  - [ ] An audience change does not alter a private layer.
- **Test plan:** privacy tests; a count test; a refusal test.
- **Sources:** none external.
- **Baseline:** [ ] The private layer is not part of any audience computation: neither `page_permission_settings` (`packages/db/src/schema.ts:4681`) nor `page_share_grants` (`:4706`) has a column for it, and no function in `packages/db/src/repos/page-permissions.ts` reads one.
- **Arabic and RTL:** The refusal sentence is Arabic-ready.

### HIS-394 Audience changes in export and audit

- **Parent / sub-features:** parent HIS-390, children HIS-394.1 to HIS-394.2
- **What it does:** Includes audience changes in an owner's export and in a backup, with the counts and actors.
- **Rules and edge cases:**
  1. An owner's workspace export includes audience changes with page names and counts.
  2. A member's export includes only their own audience changes as a member.
  3. A backup includes the table.
  4. A restore keeps audience changes and never recomputes them.
  5. An export caps at 20,000 rows and states the count (proposal).
  6. A test asserts a restore does not recompute and that a member's export excludes other members' rows.
- **Data:** backup manifest section `page_audience_changes`.
- **API and events:** export and backup routes.
- **UI:** export options list the section with a count.
- **Repo placement:** `packages/db/src/backup.ts`; export module.
- **Dependencies:** HIS-390, HIS-050, HIS-203, HIS-392.
- **Acceptance:**
  - [ ] Owner export carries names and counts.
  - [ ] Member export excludes others' rows.
  - [ ] A restore does not recompute.
  - [ ] The cap is stated.
- **Test plan:** export tests per role; a restore test; a cap test.
- **Sources:** none external; the 20,000 cap is our proposal.
- **Baseline:** [ ] No audience record exists, so it is absent from export and backup: `exportStoredVault` (`packages/db/src/repos/vault.ts:425`) exports the vault's pages, files and canvases, and there is no audience row to carry.
- **Arabic and RTL:** Section headings are Arabic-ready; names keep their own direction.

### HIS-395 What the audience record cannot tell you

- **Parent / sub-features:** parent HIS-390, children HIS-395.1 to HIS-395.2
- **What it does:** States the limits plainly, so nobody reads the record as proof that a member saw a page.
- **Rules and edge cases:**
  1. The record says who could read a page, never who did.
  2. It cannot recover a page's audience before the first recorded change; that period is marked unknown.
  3. It does not cover content inside an attachment; an attachment's audience is the page's (COL-112).
  4. It does not cover a downloaded copy or a handout, which leave the app (COL-340).
  5. It never infers an audience from a member's activity.
  6. A test asserts the unknown period and the statement about downloads.
- **Data:** none.
- **API and events:** none.
- **UI:** one statement at the foot of the audience section.
- **Repo placement:** `packages/core/src/audience/limits.ts` (new).
- **Dependencies:** HIS-390, HIS-391, COL-112, COL-340.
- **Acceptance:**
  - [ ] The record never claims who read a page.
  - [ ] A pre-record period is marked unknown.
  - [ ] Downloads are excluded with a statement.
  - [ ] No inference from activity happens.
- **Test plan:** unit tests per statement; an unknown-period test.
- **Sources:** none external.
- **Baseline:** [ ] No such statement exists because no record exists. The only permission data is the current state read by `getPagePermissionSettings` (`packages/db/src/repos/page-permissions.ts:28`).
- **Arabic and RTL:** The statement is Arabic-ready.
