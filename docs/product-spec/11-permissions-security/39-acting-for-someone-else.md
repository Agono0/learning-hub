# 11.39 Acting for someone else

A workspace sometimes needs one person to act with another person's authority for a while. These entries define that grant, its limits, and how it stays visible.

### PRM-430 Delegation is a scoped grant, not a role

- **Parent / sub-features:** children PRM-431 (limits), PRM-432 (ending), PRM-433 (audit), PRM-439 (review)
- **What it does:** A delegation lets one member act with another member's permissions for a named scope and a named end, without changing either person's role.
- **Rules and edge cases:**
  - 1. A delegation record carries the delegator, the delegate, the scope (a workspace, a folder subtree, or a list of item ids), the permission ids it covers, a start, an end, and a reason.
  - 2. The scope is closed: a delegation over a folder does not reach a folder outside it, and a delegation over item ids does not reach items created later.
  - 3. The covered permissions are a subset of what the delegator holds at grant time. A permission the delegator loses later is removed from the delegation at the next check.
  - 4. A delegate never gains a permission the delegator did not hold, even if the delegate's own role would allow it.
  - 5. Only the delegator or a workspace owner creates the delegation, and the delegate accepts it before it takes effect.
  - 6. A delegation is capped at 90 days and cannot be renewed automatically.
  - 7. A delegation is not a role: it does not appear in role lists, is not inherited by a group, and does not pass to a successor.
- **Data:** `delegations` table with the fields above, a status of offered, active, ended or expired, and an accept timestamp.
- **API and events:** create, accept, end, and list; a `delegation.changed` event on each transition.
- **UI:** A delegation section on the member page and on the item's sharing panel.
- **Repo placement:** `packages/core/src/permissions/delegation.ts` (new), `apps/web/src/app/workspace/[id]/members/delegations.tsx` (new).
- **Dependencies:** PRM-050, PRM-120, PRM-433.
- **Acceptance:**
  - [ ] Every delegation has all seven fields.
  - [ ] A folder scope does not reach outside itself.
  - [ ] Later items are outside an item list scope.
  - [ ] A lost permission drops from the delegation.
  - [ ] Acceptance is required before effect.
  - [ ] The 90 day cap is enforced.
  - [ ] A delegation never appears in a role list.
- **Test plan:** unit tests over scope resolution, a handler test for the cap, a test for the lost permission case.
- **Sources:** our design.
- **Baseline:** `[ ]` no delegation table or module exists.
- **Arabic and RTL:** The delegation panel uses "ينوب عن" for acting on behalf, and the scope line reads right to left with item ids kept left to right.

### PRM-431 What a delegate may not do

- **Parent / sub-features:** parent PRM-430; children PRM-435 (shared accounts), PRM-438 (support)
- **What it does:** Some actions stay with the person even while a delegation is active.
- **Rules and edge cases:**
  - 1. A delegate cannot grant access to anyone, including to themselves, from the delegated scope.
  - 2. A delegate cannot change the delegator's role, password, second factor, or email address.
  - 3. A delegate cannot delete the delegator's account, leave a workspace on their behalf, or transfer ownership.
  - 4. A delegate cannot create a further delegation from the delegated authority.
  - 5. A delegate cannot accept a legal hold notice or a data request on the delegator's behalf.
  - 6. A delegate cannot read the delegator's private vault, their own notes, or their direct messages, because those are outside any workspace scope.
  - 7. The refusal for each of these uses the standard denial shape and names the action, not the missing permission id.
- **Data:** a fixed block list of action ids attached to the delegation check.
- **API and events:** the same block list applies on every surface, including the API and the CLI.
- **UI:** Blocked actions are hidden in the delegated view rather than shown and refused where the surface allows it.
- **Repo placement:** `packages/core/src/permissions/delegation-blocks.ts` (new).
- **Dependencies:** PRM-430, PRM-420.
- **Acceptance:**
  - [ ] All six blocked classes are enforced in one list.
  - [ ] The block list applies on API and CLI.
  - [ ] A refusal names the action.
  - [ ] No blocked action is reachable by a direct API call.
- **Test plan:** a table test over every blocked action id, one case per surface.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each refusal is one Arabic sentence naming the action.

### PRM-432 Ending a delegation

- **Parent / sub-features:** parent PRM-430
- **What it does:** A delegation ends on its end date, when either side ends it, or when the delegator leaves the workspace, and the end takes effect on the next request.
- **Rules and edge cases:**
  - 1. Either the delegator or the delegate ends it at any time with one action and no reason required.
  - 2. A workspace owner can end any delegation in their workspace.
  - 3. Removing the delegator from the workspace ends every delegation they granted in that workspace.
  - 4. Suspending either account ends the delegations that person is part of, and they are not restored automatically on reactivation.
  - 5. The end is effective at the next permission check, with no grace window beyond the cache lifetime (PRM-310).
  - 6. Items created by the delegate during the delegation stay where the delegate put them, and the audit log keeps the acting person.
  - 7. A person who holds an ended delegation sees a notice on their next visit that names the scope that ended.
- **Data:** an end reason and end timestamp on the delegation row, kept after the end.
- **API and events:** `delegation.changed` with an ended status, and a notice record for the delegate.
- **UI:** An end action on both sides with a confirmation that names the scope.
- **Repo placement:** `packages/core/src/permissions/delegation.ts` (new).
- **Dependencies:** PRM-310, PRM-430.
- **Acceptance:**
  - [ ] Either side can end it.
  - [ ] An owner can end it.
  - [ ] Removal and suspension end it.
  - [ ] Effect is at the next check.
  - [ ] Items created stay put.
  - [ ] The delegate is notified.
- **Test plan:** handler tests for each ending path, a test that the cache does not extend the delegation past its end.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The end confirmation names the scope in Arabic with the dates in the local calendar format.

### PRM-433 Acting on behalf in the audit log

- **Parent / sub-features:** parent PRM-430; children PRM-439
- **What it does:** Every action taken under a delegation records both people: who acted and whose authority was used.
- **Rules and edge cases:**
  - 1. The audit row carries `actor` (the delegate) and `on_behalf_of` (the delegator) as separate fields.
  - 2. The delegation id is on the row, so a reviewer can group every action under one grant.
  - 3. The item history shows the delegate's name with the phrase "acting for" and the delegator's name.
  - 4. An export of the audit log keeps both fields and does not flatten them into one name.
  - 5. A search by person returns the action for both names, because a reviewer checking either person needs it.
  - 6. The delegator sees a weekly summary of actions taken under their grants while any grant is active.
  - 7. A row is never rewritten to remove the on-behalf field after the delegation ends.
- **Data:** `on_behalf_of` and `delegation_id` columns on the audit table, both nullable.
- **API and events:** audit read endpoints return both fields and accept either as a filter.
- **UI:** Item history and audit view show the pair.
- **Repo placement:** `packages/core/src/permissions/audit.ts`, `packages/core/src/db/schema.ts`.
- **Dependencies:** PRM-430, PRM-100.
- **Acceptance:**
  - [ ] Both fields are recorded.
  - [ ] The delegation id is on the row.
  - [ ] History shows both names.
  - [ ] Export keeps both.
  - [ ] Filtering by either name works.
  - [ ] The weekly summary exists.
  - [ ] Rows are never rewritten.
- **Test plan:** handler test asserting the pair on a delegated write, an export test, a filter test.
- **Sources:** our design.
- **Baseline:** `[~]` the audit table exists in `packages/core/src/db/schema.ts`; no on-behalf field.
- **Arabic and RTL:** "بالنيابة عن" is used for the acting phrase, and both names keep their own direction.

### PRM-434 Delegation and the denial path

- **Parent / sub-features:** parent PRM-430
- **What it does:** A denial under a delegation says which grant was in play and what the person can do about it.
- **Rules and edge cases:**
  - 1. When the action is outside the delegation scope, the message says the delegation does not cover this item and offers to open the item under the person's own access if they have any.
  - 2. When the delegation has ended, the message says it ended and when.
  - 3. When the delegator lost the permission, the message says the grant no longer covers the action, and does not name the delegator's role.
  - 4. The message never names other people's delegations or their scopes.
  - 5. A delegate asking for more scope gets a request path to the delegator only, not to workspace owners.
  - 6. The denial does not reveal whether the item exists outside the delegated scope (PRM-385).
- **Data:** denial reason codes for out of scope, ended, and lost permission.
- **API and events:** the codes appear in the API error body.
- **UI:** The denial component with the request path.
- **Repo placement:** `packages/core/src/permissions/denial-copy.ts` (new).
- **Dependencies:** PRM-420, PRM-430, PRM-385.
- **Acceptance:**
  - [ ] Each of the three cases has its own copy.
  - [ ] No other person's delegation is named.
  - [ ] The request path goes to the delegator.
  - [ ] Existence outside scope is not revealed.
- **Test plan:** copy table test, handler tests for the three codes.
- **Sources:** our design.
- **Baseline:** `[ ]` no delegation copy exists.
- **Arabic and RTL:** Each case is a separate Arabic sentence.

### PRM-435 One person per seat, whatever the login is shared for

- **Parent / sub-features:** parent PRM-431
- **What it does:** A shared login is not a delegation, and the product does not treat it as one.
- **Rules and edge cases:**
  - 1. The product never asks two people to use one account, and does not offer a shared seat.
  - 2. Where a team today shares a login, the supported path is a delegation or a role change, offered in the migration guide.
  - 3. A session that shows signs of two people, such as two devices in different countries at once, is flagged to the owner as a security notice, not blocked.
  - 4. The audit log never guesses a person from a shared login; the actor stays the account.
  - 5. An enterprise workspace can require one account per person as a policy, and the check runs at invite time.
- **Data:** a workspace setting for the one-account-per-person requirement.
- **API and events:** the invite endpoint refuses a duplicate person handle when the setting is on.
- **UI:** A setting in the workspace security page with an explanation of the delegation alternative.
- **Repo placement:** `packages/core/src/permissions/seat-policy.ts` (new).
- **Dependencies:** PRM-430, PRM-350.
- **Acceptance:**
  - [ ] No shared seat is offered.
  - [ ] The migration guide names the alternative.
  - [ ] The two-device signal produces a notice.
  - [ ] The actor is never guessed.
  - [ ] The policy check runs at invite.
- **Test plan:** handler test for the invite refusal, a test for the notice.
- **Sources:** our design.
- **Baseline:** `[ ]` no seat policy exists.
- **Arabic and RTL:** The setting description uses "حساب واحد لكل شخص" and the explanation follows in the same paragraph.

### PRM-436 Time boxes and expiry notices

- **Parent / sub-features:** parent PRM-430
- **What it does:** Every delegation has an end date, and the people involved hear about it before it lands.
- **Rules and edge cases:**
  - 1. The end date is required at creation; there is no open ended delegation.
  - 2. The default is 14 days, and the maximum is 90.
  - 3. The delegate gets a notice 48 hours before the end and again at the end.
  - 4. The delegator gets the same two notices.
  - 5. The notices name the scope and the end time in the reader's timezone.
  - 6. Extending means creating a new delegation, which the delegate accepts again, so an extension is a visible event.
  - 7. An expired delegation stays in the list for 30 days for the audit view, then is archived.
- **Data:** end date, notice records, archive timestamp.
- **API and events:** a scheduled job for the notices, at most one per delegation per notice kind.
- **UI:** The delegation list shows the remaining time in days.
- **Repo placement:** `packages/core/src/permissions/delegation.ts` (new), `packages/core/src/jobs/delegation-expiry.ts` (new).
- **Dependencies:** PRM-430, PRM-260.
- **Acceptance:**
  - [ ] The end date is required.
  - [ ] The default and maximum are enforced.
  - [ ] Both people get both notices.
  - [ ] Times render in the reader's timezone.
  - [ ] Extension is a new grant with a new acceptance.
  - [ ] The archive happens at 30 days.
- **Test plan:** job test with a clock, a copy test for the notices.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Notice copy gives the end time in the reader's timezone with the date written out, not as a bare number.

### PRM-437 Delegation across workspaces

- **Parent / sub-features:** parent PRM-430
- **What it does:** A delegation lives inside one workspace and never reaches another.
- **Rules and edge cases:**
  - 1. The delegator and the delegate must both be members of the workspace where the grant is made.
  - 2. A grant made in one workspace has no effect in another, even where the delegate is a member of both.
  - 3. A person acting under a grant in one workspace sees the other workspace's items under their own access only.
  - 4. Moving an item out of the delegated scope ends the delegate's access to it at the move.
  - 5. A personal workspace cannot delegate to a member of a team workspace, because the personal workspace has one member by definition.
  - 6. An enterprise with several workspaces does not get cross-workspace delegation; the supported path is a membership in each workspace.
- **Data:** a workspace id on every delegation row, required.
- **API and events:** a create call with a scope in another workspace is refused.
- **UI:** The delegation form lists only workspaces the person is a member of.
- **Repo placement:** `packages/core/src/permissions/delegation.ts` (new).
- **Dependencies:** PRM-430, PRM-080.
- **Acceptance:**
  - [ ] Both people must be members.
  - [ ] No effect in another workspace.
  - [ ] Moving an item ends access.
  - [ ] Personal workspaces cannot delegate outward.
  - [ ] The create call refuses a foreign scope.
- **Test plan:** handler tests for each refusal and for the move case.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The workspace name appears as a proper noun inside the Arabic sentence.

### PRM-438 Support acting for a person is not delegation

- **Parent / sub-features:** parent PRM-431; children PRM-360
- **What it does:** Support access has its own consent path and never uses a delegation record.
- **Rules and edge cases:**
  - 1. Support access requires the person's consent for a named session, and the session ends on a timer.
  - 2. Support never holds a delegation, so no support action appears under a delegation id.
  - 3. Support sessions are visible to the person while they run, with an end button.
  - 4. The audit row for a support action names the support person and the session id, and the on-behalf field is filled with the consenting person.
  - 5. A support session cannot be extended by the support person alone.
  - 6. A delegation cannot be used to reach the vault, and neither can a support session (ENC-150).
- **Data:** session id on the audit row for support actions.
- **API and events:** the support session endpoints are separate from the delegation endpoints.
- **UI:** A banner during a support session.
- **Repo placement:** `packages/core/src/permissions/support-session.ts` (new).
- **Dependencies:** PRM-360, PRM-433, ENC-150.
- **Acceptance:**
  - [ ] Consent is per session.
  - [ ] No delegation id on support actions.
  - [ ] The banner shows while the session runs.
  - [ ] On-behalf carries the consenting person.
  - [ ] Only the person extends a session.
- **Test plan:** handler tests for consent, expiry, and the banner state.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The banner text is one Arabic sentence with the session end time in the reader's timezone.

### PRM-439 Reviewing delegations for drift

- **Parent / sub-features:** parent PRM-430
- **What it does:** A workspace owner can see every active delegation at once and spot the ones that should not exist.
- **Rules and edge cases:**
  - 1. The list shows the pair of people, the scope, the covered permissions, the end date, and the count of actions taken.
  - 2. Rows are sorted by actions taken, so the busiest grants come first.
  - 3. A grant with no actions in 14 days is marked unused and can be ended from the list.
  - 4. A grant that covers a permission the delegator no longer holds is marked broken and is ended by the system at the next check.
  - 5. The owner can end any grant in one action, and the delegate and delegator both get a notice.
  - 6. The list exports as CSV with the same columns.
  - 7. Reviewing delegations is a task the access review can schedule (PRM-220), with each grant as one row.
- **Data:** derived counts from the audit table, no new storage.
- **API and events:** a list endpoint with the sort and a CSV export.
- **UI:** A delegations table in the workspace security page.
- **Repo placement:** `apps/web/src/app/workspace/[id]/security/delegations.tsx` (new).
- **Dependencies:** PRM-433, PRM-220, PRM-430.
- **Acceptance:**
  - [ ] All six columns are shown.
  - [ ] The sort is by actions taken.
  - [ ] The unused mark appears at 14 days.
  - [ ] The broken mark and the automatic end exist.
  - [ ] Owner end notifies both people.
  - [ ] CSV export matches the columns.
  - [ ] The review task can include grants.
- **Test plan:** a fixture test for the sort and marks, an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Column headers are Arabic and the pair of names keeps each name's own direction.
