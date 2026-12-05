# 11.42 Access that ends on its own

**Status:** reachable - `packages/core/src/permissions/index.ts` exists and the import graph reaches it; `packages/core/tests/review.test.ts` imports it; not driven in a browser.

Some access should not last. These entries define time bounded grants: who can give them, what they cover, and what happens to the work when the clock runs out.

### PRM-460 A grant with an end date

- **Parent / sub-features:** children PRM-461 (scope), PRM-462 (expiry job), PRM-463 (content made), PRM-469 (review)
- **What it does:** A time bounded grant gives a person access to a folder or a set of items until a stated moment, then removes it without anyone having to remember.
- **Rules and edge cases:**
  - 1. The grant names the person, the scope, the permission level, the end time, and the person who granted it.
  - 2. The end time is required and is at most 180 days away.
  - 3. The scope is a folder subtree or a list of item ids, and it never widens later.
  - 4. The grant adds to whatever access the person already has, and ending it removes only what it added.
  - 5. An owner or a person with the manage access permission creates one; the recipient does not accept, because it adds access rather than acting as them.
  - 6. The recipient is notified at creation, and the notice names the end time in their timezone.
  - 7. A grant cannot cover workspace settings, member management, or the audit log.
- **Data:** `time_bounded_grants` table with the five fields and a status of active or ended.
- **API and events:** create, extend, end, list; `grant.changed` on each transition.
- **UI:** The sharing panel with a time option, and a grants list on the member page.
- **Repo placement:** `packages/core/src/permissions/time-bounded-grant.ts` (new).
- **Dependencies:** PRM-050, PRM-461, PRM-469.
- **Acceptance:**
  - [ ] All five fields are required.
  - [ ] The 180 day maximum is enforced.
  - [ ] The scope never widens.
  - [ ] Ending removes only what it added.
  - [ ] The recipient is notified with the end time.
  - [ ] The three excluded areas are refused.
- **Test plan:** handler tests for the maximum and for a recipient who already had access.
- **Sources:** our design.
- **Baseline:** `[ ]` no time bounded grant table exists; `packages/core/src/permissions/index.ts` has no expiry field.
- **Arabic and RTL:** The notice gives the end time in the recipient's timezone with the date written out.

### PRM-461 What the scope covers and what it does not

- **Parent / sub-features:** parent PRM-460
- **What it does:** The scope is resolved once at creation and written down, so a folder that grows later does not quietly extend the grant.
- **Rules and edge cases:**
  - 1. A folder grant covers the folder and its contents at creation, and items added to the folder later are also covered, because a folder grant follows the folder.
  - 2. An item list grant covers exactly those items and nothing added later, even inside the same folder.
  - 3. A subfolder moved into a covered folder is covered from the move, and the person sees the change in the grant's history.
  - 4. A subfolder moved out of a covered folder is no longer covered, and the recipient loses access at the move.
  - 5. A grant never covers a folder outside the named subtree, including a shortcut or a link that points into it.
  - 6. A grant over an item that is later moved to the trash gives no access to the trashed item's content, only to the fact that it was deleted.
  - 7. The grant page shows the resolved item count at creation and the current count, so drift is visible.
- **Data:** the scope kind (folder or item list) and the resolved ids stored with the grant.
- **API and events:** the grant read endpoint returns both counts.
- **UI:** The grant page with the two counts and the history of scope changes.
- **Repo placement:** `packages/core/src/permissions/time-bounded-grant.ts` (new).
- **Dependencies:** PRM-460, PRM-030.
- **Acceptance:**
  - [ ] A folder grant follows the folder.
  - [ ] An item list grant does not grow.
  - [ ] A move in is covered and shown in history.
  - [ ] A move out removes coverage.
  - [ ] No shortcut or link widens the scope.
  - [ ] A trashed item gives no content access.
  - [ ] Both counts are shown.
- **Test plan:** scope resolution tests for each move case, a trash test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The two counts use Arabic digits with the unit spelled out.

### PRM-462 The expiry job and its guarantees

- **Parent / sub-features:** parent PRM-460
- **What it does:** Expiry runs on a schedule and also at request time, so a late job never leaves access open.
- **Rules and edge cases:**
  - 1. The permission check treats a grant past its end time as ended, whether or not the job has run, so expiry does not depend on the job.
  - 2. The job runs every five minutes and marks ended grants, writes the audit row, and sends the notice.
  - 3. A grant ended by the check is also marked by the job on its next run, so the record and the check agree.
  - 4. The notice to the recipient and to the granter goes out once, with the scope named.
  - 5. A failed job run retries with backoff and raises an alert after three failures, because the record is behind even though access is closed.
  - 6. The job never extends a grant; only a person does, and an extension is a new end time with its own audit row.
  - 7. A grant ending while the recipient has an item open closes the item on the next request and shows the ended message, without losing unsaved text.
- **Data:** an ended at timestamp and a notice sent flag on the grant row.
- **API and events:** a scheduled job and the `grant.changed` event.
- **UI:** The ended message on an open item, with the unsaved text kept in the editor.
- **Repo placement:** `packages/core/src/permissions/grant-expiry.ts` (new), `packages/core/src/jobs/grant-expiry.ts` (new).
- **Dependencies:** PRM-460, PRM-260, PRM-310.
- **Acceptance:**
  - [ ] The check enforces the end time without the job.
  - [ ] The job runs every five minutes.
  - [ ] The job marks grants the check already closed.
  - [ ] Notices go out once to both people.
  - [ ] Three job failures raise an alert.
  - [ ] Only a person extends.
  - [ ] Unsaved text survives an expiry.
- **Test plan:** a fake clock test for check and job agreement, a job failure test, an editor state test.
- **Sources:** our design.
- **Baseline:** `[ ]` no expiry job exists.
- **Arabic and RTL:** The ended message is one Arabic sentence and the editor keeps the text direction it had.

### PRM-463 Work created under a grant

- **Parent / sub-features:** parent PRM-460; children PRM-130 (ownership)
- **What it does:** Items the recipient creates inside the scope belong to the workspace, and the recipient loses them when the grant ends unless they are shared back.
- **Rules and edge cases:**
  - 1. A created item takes the workspace as owner and the recipient as creator, so the grant ending does not orphan it.
  - 2. When the grant ends, the recipient loses access to what they created, and the notice says so with a count and links for an owner.
  - 3. The workspace owner gets the same notice with the list of items created under the grant, so nothing is stranded unnoticed.
  - 4. A comment or a note the recipient left stays with the item, attributed to them.
  - 5. The recipient can ask for a copy of what they created, and the copy is an export that respects the item's label (PRM-453).
  - 6. A created item that the recipient shared with someone outside the scope keeps that share only while the sharer had access; the share is cancelled at the end.
  - 7. Nothing created under a grant is deleted at expiry, because deletion is a separate decision.
- **Data:** creator id on items, already present; a grant id on items created under a grant for the notice list.
- **API and events:** a notice event to both people at expiry with counts.
- **UI:** The expiry notice with the count and the request a copy action.
- **Repo placement:** `packages/core/src/permissions/grant-expiry.ts` (new).
- **Dependencies:** PRM-130, PRM-460, PRM-453.
- **Acceptance:**
  - [ ] Created items are owned by the workspace.
  - [ ] The recipient loses access and is told with a count.
  - [ ] The owner gets the list.
  - [ ] Comments stay attributed.
  - [ ] The copy request respects the label.
  - [ ] Shares made by the recipient are cancelled.
  - [ ] Nothing is deleted at expiry.
- **Test plan:** handler tests for creation and expiry, a share cancellation test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The count in the notice uses Arabic plural forms for each band.

### PRM-464 Extending and shortening

- **Parent / sub-features:** parent PRM-460
- **What it does:** Extending a grant is a visible new decision, and shortening it takes effect at once.
- **Rules and edge cases:**
  - 1. Extending sets a new end time, still within 180 days of the extension, and writes an audit row with both times.
  - 2. The recipient is notified of an extension with the new end time.
  - 3. Shortening takes effect at the next permission check and the recipient is notified with the reason when one is given.
  - 4. The granter can shorten or extend their own grants; an owner can change any grant in the workspace.
  - 5. A grant that already ended cannot be extended; a new grant is created instead, so the history stays readable.
  - 6. Repeated extensions are visible in the review as a pattern, with the number of extensions on the row.
  - 7. An extension never widens the scope; a wider need is a new grant.
- **Data:** an extensions counter and an ended at timestamp.
- **API and events:** `grant.changed` with an extended or shortened reason.
- **UI:** The extend action with the new end time and the extension count on the row.
- **Repo placement:** `packages/core/src/permissions/time-bounded-grant.ts` (new).
- **Dependencies:** PRM-460, PRM-469.
- **Acceptance:**
  - [ ] Extension stays within 180 days.
  - [ ] Both times are recorded.
  - [ ] Shortening is effective at the next check.
  - [ ] Owners can change any grant.
  - [ ] An ended grant cannot be extended.
  - [ ] The extension count is on the review row.
  - [ ] Scope never widens.
- **Test plan:** handler tests for each transition, a review fixture test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The new end time is shown in the recipient's timezone with the date written out.

### PRM-465 Grants to people outside the workspace

- **Parent / sub-features:** parent PRM-460; children PRM-110 (guests)
- **What it does:** An outside collaborator gets a time bounded grant plus a guest membership, and both end together.
- **Rules and edge cases:**
  - 1. An outside person needs a guest membership, which is created with the grant in one action.
  - 2. The guest membership's end is the latest end among that person's grants, so a person with two grants keeps membership until both end.
  - 3. When the last grant ends, the membership is suspended and the person is told.
  - 4. A guest with no grants is suspended rather than deleted, so a later grant does not need a new invite.
  - 5. A guest can never be given workspace settings access, member management, or the audit log through a grant.
  - 6. A guest's profile shows the workspace name and the contact person, so the guest knows who to ask.
  - 7. The guest's access to a shared link is unaffected by the grant, because a link is its own route.
- **Data:** the guest membership row linked to the grants.
- **API and events:** a combined create endpoint for the membership and the grant.
- **UI:** The invite dialog with a time option for outside people.
- **Repo placement:** `packages/core/src/permissions/time-bounded-grant.ts` (new), `packages/core/src/permissions/guests.ts` (new).
- **Dependencies:** PRM-110, PRM-460.
- **Acceptance:**
  - [ ] The membership and grant are created together.
  - [ ] The end is the latest of the person's grants.
  - [ ] The last grant suspends the membership.
  - [ ] A guest with no grants is suspended, not deleted.
  - [ ] The three excluded areas are refused for guests.
  - [ ] The profile names the contact person.
  - [ ] Links are unaffected.
- **Test plan:** tests for two overlapping grants and for the last one ending.
- **Sources:** our design.
- **Baseline:** `[ ]` no guest module exists in the tree.
- **Arabic and RTL:** The profile line names the contact person and the workspace, both keeping their own direction.

### PRM-466 Grants and the audit log

- **Parent / sub-features:** parent PRM-460; children PRM-100
- **What it does:** Every grant transition is recorded, and the log can answer who had access on a given day.
- **Rules and edge cases:**
  - 1. The audit row carries the grant id, the scope, the permission level, the two people, and the transition kind.
  - 2. A point in time query returns the grants that were active at that moment, so an incident review can reconstruct access.
  - 3. Access through a grant is recorded on the item actions the recipient took, with the grant id on the row.
  - 4. A grant ended by the job and one ended by the check both produce the same row kind, so the log does not depend on timing.
  - 5. The export includes the grant rows with their columns.
  - 6. Grant rows are kept for the workspace retention period, at least 400 days.
  - 7. The log never stores the content of items the recipient read under the grant.
- **Data:** grant id column on the audit table.
- **API and events:** a point in time parameter on the grant audit query.
- **UI:** The audit view with the grant column and the point in time filter.
- **Repo placement:** `packages/core/src/permissions/audit.ts`, `packages/core/src/db/schema.ts`.
- **Dependencies:** PRM-100, PRM-460, PRM-462.
- **Acceptance:**
  - [ ] All six fields are on the row.
  - [ ] The point in time query works.
  - [ ] Item actions carry the grant id.
  - [ ] Both end paths write the same row kind.
  - [ ] The export includes grant rows.
  - [ ] Retention is at least 400 days.
  - [ ] No content is stored.
- **Test plan:** a point in time test over a fixture, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` the audit table exists in `packages/core/src/db/schema.ts`; no grant column.
- **Arabic and RTL:** The point in time filter shows a date and time in the reader's timezone.

### PRM-467 Grants and the API

- **Parent / sub-features:** parent PRM-460; children PRM-125
- **What it does:** The API can create and end grants, and it cannot create one longer than the UI allows.
- **Rules and edge cases:**
  - 1. The create endpoint validates the end time with the same 180 day rule, and refuses a missing end time.
  - 2. A machine identity cannot create a grant, because granting access is on the excluded list (PRM-441).
  - 3. The list endpoint returns active grants by default and ended ones with a parameter.
  - 4. The API never returns another workspace's grants, and a wrong workspace id is a not found rather than a forbidden.
  - 5. A bulk create of more than 100 grants in one call is refused, and the caller is told to split it.
  - 6. The API returns the resolved item count with each grant, so a caller can see the scope size.
  - 7. Rate limits apply per caller as for any write, with no special allowance for grants.
- **Data:** none new.
- **API and events:** the grant endpoints in the reference with their limits stated.
- **UI:** none.
- **Repo placement:** `apps/api/src/routes/grants.ts` (new).
- **Dependencies:** PRM-125, PRM-460, PRM-441.
- **Acceptance:**
  - [ ] The 180 day rule is enforced in the API.
  - [ ] A machine principal is refused.
  - [ ] The ended parameter exists.
  - [ ] A wrong workspace is a not found.
  - [ ] The 100 grant cap is enforced.
  - [ ] The resolved count is returned.
  - [ ] Normal rate limits apply.
- **Test plan:** endpoint tests for each rule, an OpenAPI snapshot test.
- **Sources:** our design.
- **Baseline:** `[ ]` no grant routes exist.
- **Arabic and RTL:** Developer facing, English only, and the rule is noted so the reference is not translated.

### PRM-468 When a grant is wrong

- **Parent / sub-features:** parent PRM-460
- **What it does:** A grant given to the wrong person or over the wrong scope is fixed in one action with a record, and the person is told plainly.
- **Rules and edge cases:**
  - 1. Ending a grant takes effect at the next permission check and does not wait for the job.
  - 2. The person who received it gets a notice that access ended, naming the scope, without a reason unless one is given.
  - 3. Actions the recipient took under the grant stay in the audit log and are not rewritten.
  - 4. Content they created follows the rule for work created under a grant, so it stays with the workspace.
  - 5. A share they made from inside the scope is cancelled at the end.
  - 6. A wrongly granted scope that included confidential items is marked in the audit view as notable, so a reviewer sees it.
  - 7. The granter can add a note to the ended grant explaining the correction, and the note appears in the review.
- **Data:** a note field on the grant row.
- **API and events:** `grant.changed` with an ended reason of correction.
- **UI:** The end action with an optional note.
- **Repo placement:** `packages/core/src/permissions/time-bounded-grant.ts` (new).
- **Dependencies:** PRM-460, PRM-463, PRM-466.
- **Acceptance:**
  - [ ] Ending is effective at the next check.
  - [ ] The recipient is told with the scope named.
  - [ ] Audit rows are not rewritten.
  - [ ] Created content stays with the workspace.
  - [ ] Shares are cancelled.
  - [ ] A confidential scope mistake is notable.
  - [ ] The note appears in the review.
- **Test plan:** handler tests for the end path and the note, a review fixture test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The ended notice names the scope in the recipient's language.

### PRM-469 Reviewing time bounded grants

- **Parent / sub-features:** parent PRM-460
- **What it does:** The access review lists every active grant with its remaining time and its extension count, so grants that keep getting renewed stand out.
- **Rules and edge cases:**
  - 1. The row shows the person, the scope, the level, the end time, the extensions, and the actions taken.
  - 2. Grants with three or more extensions are marked, because a repeated short grant is usually a permanent need that should be a membership.
  - 3. Grants ending within seven days are listed first.
  - 4. The reviewer can end a grant, extend it, or record a decision to leave it, each with a reason.
  - 5. The export includes the grant rows with the extension count.
  - 6. A grant covering confidential items is marked and sorted above others at the same end date.
  - 7. A decision recorded in one review appears in the next one for the same grant, so the reasoning travels.
- **Data:** derived from the grant table and the audit table, no new storage.
- **API and events:** the review endpoint returns the grant section.
- **UI:** The grant section of the review page with the two marks.
- **Repo placement:** `apps/web/src/app/workspace/[id]/security/review.tsx` (new).
- **Dependencies:** PRM-220, PRM-466, PRM-464.
- **Acceptance:**
  - [ ] All six columns are shown.
  - [ ] The three extension mark exists.
  - [ ] Grants ending within seven days come first.
  - [ ] The three reviewer actions exist with reasons.
  - [ ] The export includes the extension count.
  - [ ] Confidential scopes sort higher.
  - [ ] Previous decisions carry forward.
- **Test plan:** fixture tests for the sort and the marks, an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` the review feature does not exist; `packages/core/src/review.ts` is the study-session module and is unrelated.
- **Arabic and RTL:** Column headers are Arabic and the end time renders in the reader's timezone.
