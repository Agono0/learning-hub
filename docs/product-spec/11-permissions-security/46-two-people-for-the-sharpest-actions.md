# 11.46 Two people for the sharpest actions

Some actions are hard to undo and easy to do alone. These entries add a second person to those actions, and say exactly which ones.

### PRM-500 The list of dual control actions

- **Parent / sub-features:** children PRM-501 (flow), PRM-502 (who may approve), PRM-503 (records), PRM-509 (limits)
- **What it does:** A fixed list of actions needs two different people, and the list is short enough that people do not route around it.
- **Rules and edge cases:**
  - 1. The list is: delete a workspace, purge the trash permanently, change audit retention downward, export the full audit log, transfer workspace ownership, merge workspaces, and release a legal hold.
  - 2. Everything else needs one person, and the settings page says so plainly so nobody assumes a second approval exists where it does not.
  - 3. An enterprise workspace can add at most three of its own actions to the list, chosen from a fixed set of destructive actions the product knows about.
  - 4. A workspace cannot remove an action from the base list.
  - 5. A dual control action started by one person stays pending until a second person approves or it expires.
  - 6. An expired request changes nothing and is recorded as expired, so a later attempt is a new request.
  - 7. The list is the same in the API, the UI, and the CLI, and a test asserts that.
- **Data:** a `dual_control_actions` list in code, and a per workspace additions list in settings.
- **API and events:** the action endpoints return a pending request id instead of acting.
- **UI:** The settings page listing the seven base actions and the additions.
- **Repo placement:** `packages/core/src/permissions/dual-control.ts` (new).
- **Dependencies:** PRM-050, PRM-501, PRM-503.
- **Acceptance:**
  - [ ] The seven base actions are enforced.
  - [ ] Everything else is one person and said so.
  - [ ] At most three additions are allowed.
  - [ ] Base actions cannot be removed.
  - [ ] A pending request blocks the action until approved.
  - [ ] Expiry changes nothing and is recorded.
  - [ ] The list is identical on all three surfaces.
- **Test plan:** a table test per action per surface, an expiry test with a fake clock.
- **Sources:** our design.
- **Baseline:** `[ ]` no dual control module exists.
- **Arabic and RTL:** The seven action names have Arabic labels and the list reads right to left.

### PRM-501 The request and approval flow

- **Parent / sub-features:** parent PRM-500
- **What it does:** A requester states the action and the reason, and an approver sees exactly what will happen before approving.
- **Rules and edge cases:**
  - 1. The request carries the action, the target, the reason, the requester, and an expiry of 24 hours.
  - 2. The approver sees a preview of the effect, such as the number of items to be purged or the retention before and after.
  - 3. Approval executes the action immediately, in the same request, so there is no window between approval and effect.
  - 4. A rejection records the reason and notifies the requester once.
  - 5. The requester can cancel a pending request, and cancellation is recorded.
  - 6. The approver cannot edit the request, only approve or reject it; a change means a new request.
  - 7. The pending request appears in the workspace security page for anyone who can approve, so it is not lost in an inbox.
- **Data:** `dual_control_requests` table with the fields and a status.
- **API and events:** request, approve, reject, cancel; `dual_control.changed`.
- **UI:** The request form with the reason and the approval view with the preview.
- **Repo placement:** `packages/core/src/permissions/dual-control.ts` (new).
- **Dependencies:** PRM-500, PRM-502.
- **Acceptance:**
  - [ ] All five fields are required.
  - [ ] The approver sees an effect preview.
  - [ ] Approval and execution are one request.
  - [ ] Rejection records a reason and notifies once.
  - [ ] Cancellation is recorded.
  - [ ] No editing of a pending request.
  - [ ] Pending requests appear in the security page.
- **Test plan:** handler tests per transition, a preview test per action.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The preview numbers use Arabic digits and the reason field reads right to left.

### PRM-502 Who may approve, and who may not

- **Parent / sub-features:** parent PRM-500
- **What it does:** The approver must be a different person with the authority for that action, and self approval is impossible.
- **Rules and edge cases:**
  - 1. The approver must be a different account from the requester, checked by account id and not by name or email.
  - 2. The approver must hold the permission for the action itself, so a dual control action still needs the right authority.
  - 3. A workspace with only one person who can approve shows that fact when the action is attempted, and the action cannot proceed; the fix is to add another owner.
  - 4. A person cannot approve their own request through a second account they control, and the product does not attempt to detect that; the settings text says a second person means a second person.
  - 5. A machine identity can request an action but cannot approve one, because approval is a human decision.
  - 6. An owner who is the subject of an ownership transfer cannot approve it, and another owner must.
  - 7. An approver who loses the permission before approving cannot approve, and the request stays pending for someone else.
- **Data:** the approver id and the permission check at approval time.
- **API and events:** refusals for self approval and for missing permission.
- **UI:** The approval view showing why a person cannot approve.
- **Repo placement:** `packages/core/src/permissions/dual-control.ts` (new).
- **Dependencies:** PRM-500, PRM-441, PRM-080.
- **Acceptance:**
  - [ ] Approval compares account ids.
  - [ ] The action permission is required to approve.
  - [ ] A single approver workspace is blocked with the fix named.
  - [ ] The second person limit is stated.
  - [ ] A machine identity cannot approve.
  - [ ] The transfer subject cannot approve.
  - [ ] A lost permission blocks approval only.
- **Test plan:** handler tests for each refusal, a two account fixture test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is one Arabic sentence naming the reason.

### PRM-503 The record of a dual control action

- **Parent / sub-features:** parent PRM-500; children PRM-100
- **What it does:** Both people and both moments are recorded, and the record is readable by the workspace's auditors.
- **Rules and edge cases:**
  - 1. The audit row carries the requester, the approver, the request id, the reason, and both timestamps.
  - 2. The executed action's own rows carry the request id, so the reason travels with the effect.
  - 3. A rejected or expired request is recorded with its status, so a reviewer sees attempts and not only successes.
  - 4. The export includes request rows with their status.
  - 5. The rows are kept for the workspace retention period, at least 400 days.
  - 6. A request that was never acted on is kept for 90 days and then removed, because it changed nothing.
  - 7. The record never stores the content of the items affected, only counts and ids.
- **Data:** request id on audit rows for the affected action.
- **API and events:** the audit filter for dual control requests.
- **UI:** The audit view with a request column.
- **Repo placement:** `packages/core/src/permissions/audit.ts` (new).
- **Dependencies:** PRM-100, PRM-500, PRM-501.
- **Acceptance:**
  - [ ] All five fields are on the row.
  - [ ] The action rows carry the request id.
  - [ ] Rejected and expired requests are recorded.
  - [ ] The export includes statuses.
  - [ ] Retention is at least 400 days.
  - [ ] Never acted requests go after 90 days.
  - [ ] No content is stored.
- **Test plan:** handler tests per status, a retention test with a clock.
- **Sources:** our design.
- **Baseline:** `[~]` the audit table exists in `packages/core/src/db/schema.ts`; no request column.
- **Arabic and RTL:** The request column shows an id in Latin characters inside the Arabic table.

### PRM-504 What happens when nobody approves

- **Parent / sub-features:** parent PRM-500
- **What it does:** An unapproved request expires quietly, and the workspace keeps working, because a stuck request must not become an outage.
- **Rules and edge cases:**
  - 1. The request expires after 24 hours and the action does not happen.
  - 2. The requester is notified once at expiry, with the reason that no approval came.
  - 3. The pending list shows the remaining hours, so nobody wonders whether it is still live.
  - 4. An expired request can be repeated in one action, which creates a new request with the same fields and a new expiry.
  - 5. Expiry never partially applies an action; the action either ran at approval or it did not run.
  - 6. A workspace with pending requests still allows every other action, including the same kind of action on a different target.
  - 7. The security page shows a count of pending requests older than 12 hours, so an ignored request is visible.
- **Data:** an expires at time and a status per request.
- **API and events:** `dual_control.changed` with an expired status.
- **UI:** The pending list with remaining hours and the repeat action.
- **Repo placement:** `packages/core/src/permissions/dual-control.ts` (new).
- **Dependencies:** PRM-501, PRM-260.
- **Acceptance:**
  - [ ] Expiry is 24 hours and nothing happens.
  - [ ] The requester is told once.
  - [ ] Remaining hours are shown.
  - [ ] Repeat creates a new request.
  - [ ] No partial application.
  - [ ] Other actions are unaffected.
  - [ ] The 12 hour count exists.
- **Test plan:** a fake clock expiry test, a repeat test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Remaining hours use Arabic digits and the plural form for the band.

### PRM-505 Dual control and the API

- **Parent / sub-features:** parent PRM-500; children PRM-090
- **What it does:** The API cannot skip the second person, and it reports the pending state in a way a client can act on.
- **Rules and edge cases:**
  - 1. A dual control action called without a request returns a 202 with the request id and the pending state, never a 200 with the action done.
  - 2. An approval call must name the request id and is refused if the caller is the requester.
  - 3. A client cannot approve on behalf of a person through an API key alone; the approval must come from that person's own session.
  - 4. A batch call that includes a dual control action is refused as a whole, so a batch never half applies.
  - 5. The API reference marks every dual control action, and the OpenAPI document carries the flag.
  - 6. A pending request can be read by anyone who can approve, and by the requester.
  - 7. Rate limits apply to request creation as for any write, with no allowance for retries that would let a client spam approvers.
- **Data:** the flag on the route registry.
- **API and events:** the 202 shape and the approval endpoint.
- **UI:** none.
- **Repo placement:** `apps/api/src/routes/dual-control.ts` (new).
- **Dependencies:** PRM-090, PRM-500, PRM-448.
- **Acceptance:**
  - [ ] The 202 shape is used and no action runs.
  - [ ] Self approval is refused by id.
  - [ ] No approval through an API key alone.
  - [ ] Batches are refused whole.
  - [ ] The reference marks the actions.
  - [ ] Read access matches the two roles.
  - [ ] Normal rate limits apply.
- **Test plan:** endpoint tests per rule, an OpenAPI snapshot test.
- **Sources:** our design.
- **Baseline:** `[ ]` no dual control routes exist.
- **Arabic and RTL:** Developer facing, English only, and the rule is noted so the reference is not translated.

### PRM-506 Two people for a support action

- **Parent / sub-features:** parent PRM-500; children PRM-360
- **What it does:** Support access to a workspace needs the person's consent and, for the sharpest support actions, a second support person.
- **Rules and edge cases:**
  - 1. A support session that reads content needs the person's consent, per session, as today.
  - 2. A support action that changes data, such as repairing a broken share, needs a second support person's approval inside the session.
  - 3. The second support person sees the session and the proposed action but cannot act without the first person's request.
  - 4. The person who consented sees both names in the session banner and in the audit row.
  - 5. A support session cannot release a legal hold or delete a workspace under any approval, because those are owner decisions.
  - 6. The support approval is recorded with the session id and the two names.
  - 7. A support session that ends mid approval cancels the pending support action.
- **Data:** a support approval record tied to the session.
- **API and events:** the support action endpoints require an approval id.
- **UI:** The session banner naming both support people.
- **Repo placement:** `packages/core/src/permissions/support-session.ts` (new).
- **Dependencies:** PRM-360, PRM-500, PRM-502.
- **Acceptance:**
  - [ ] Reading needs consent per session.
  - [ ] Data changing support actions need a second support person.
  - [ ] The second person cannot act alone.
  - [ ] Both names show in the banner and the audit row.
  - [ ] Holds and deletion are impossible for support.
  - [ ] The approval carries the session id.
  - [ ] Session end cancels a pending action.
- **Test plan:** handler tests for the approval path, a session end test.
- **Sources:** our design.
- **Baseline:** `[ ]` no support session module exists.
- **Arabic and RTL:** The banner names both people as stored and keeps each name's direction.

### PRM-507 Dual control during an incident

- **Parent / sub-features:** parent PRM-500
- **What it does:** The second person requirement does not disappear in an incident, but the product makes it fast to meet.
- **Rules and edge cases:**
  - 1. There is no break glass route that removes the second person, because a break glass route is the first thing an attacker would use.
  - 2. The approval notification is sent to every eligible approver at once, with a direct link, so the second person can act in seconds.
  - 3. The incident view shows pending requests first, with their age.
  - 4. A person who cannot reach an approver can still do everything that is not on the list, including revoking sessions and removing devices.
  - 5. A workspace with one eligible approver is flagged in the security page as a standing risk, before an incident rather than during one.
  - 6. The product offers a readiness check that lists the dual control actions the workspace currently cannot complete, with the reason.
  - 7. The incident postmortem template asks whether a dual control step delayed a response, so the cost is measured rather than assumed.
- **Data:** a readiness result per workspace.
- **API and events:** the readiness endpoint.
- **UI:** The incident view and the readiness check.
- **Repo placement:** `packages/core/src/permissions/dual-control.ts` (new).
- **Dependencies:** PRM-500, PRM-502, PRM-150.
- **Acceptance:**
  - [ ] No break glass route exists.
  - [ ] All approvers are notified at once.
  - [ ] Pending requests show first with age.
  - [ ] Non list actions stay available.
  - [ ] The single approver risk is flagged.
  - [ ] The readiness check lists blocked actions.
  - [ ] The postmortem asks about the delay.
- **Test plan:** a notification fan out test, a readiness fixture test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The readiness list is Arabic with action names as labels.

### PRM-508 Teaching people what needs two

- **Parent / sub-features:** parent PRM-500
- **What it does:** The product says up front which actions need a second person, so nobody discovers it at the worst moment.
- **Rules and edge cases:**
  - 1. Every dual control action shows a two person marker on its control before it is pressed.
  - 2. The marker's tooltip says what will happen: a request now, and the action after someone else approves.
  - 3. The workspace onboarding names the list once, with a link to the security page.
  - 4. The security page lists the seven actions and the workspace's additions in one table, with who can approve each.
  - 5. The API reference and the CLI help carry the same list, generated from the code constant rather than retyped.
  - 6. A person who presses a dual control action and is the only approver gets the readiness message, not a silent failure.
  - 7. The wording never calls the step a confirmation, because it is a second person and not a second click.
- **Data:** the list generated into docs from the constant.
- **API and events:** none.
- **UI:** The two person marker and the security table.
- **Repo placement:** `packages/core/src/permissions/dual-control.ts` (new).
- **Dependencies:** PRM-500, PRM-080.
- **Acceptance:**
  - [ ] Every action has the marker before pressing.
  - [ ] The tooltip says request then approval.
  - [ ] Onboarding names the list once.
  - [ ] The security table has both lists and approvers.
  - [ ] Docs are generated from the constant.
  - [ ] The only approver case shows the readiness message.
  - [ ] The wording never says confirmation.
- **Test plan:** a docs generation test, a marker presence test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The marker is a short Arabic phrase and the tooltip is one Arabic sentence.

### PRM-509 What dual control cannot do

- **Parent / sub-features:** parent PRM-500
- **What it does:** The limits are stated, because two people is a control and not a guarantee.
- **Rules and edge cases:**
  - 1. It cannot stop two people who agree from doing something harmful, and it is not designed to.
  - 2. It cannot detect one person using two accounts, and the settings text says a second person means a second person.
  - 3. It cannot prevent a delay: an action that needed two people takes longer, and the incident note asks whether that mattered.
  - 4. It cannot cover an action the product does not know about, such as an action taken directly in the database by an operator.
  - 5. It cannot be enforced on a workspace with fewer than two eligible approvers, and that is flagged as a standing risk instead of pretended away.
  - 6. It cannot replace a backup, a retention rule, or an audit log; it only adds a second decision to a short list.
  - 7. Nothing here weakens a permission check, and a conflict between speed and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text on the security page.
- **Repo placement:** `packages/core/src/permissions/dual-control.ts` (new).
- **Dependencies:** PRM-500, PRM-507, PRM-508.
- **Acceptance:**
  - [ ] The agreement limit is stated.
  - [ ] The two accounts limit is stated.
  - [ ] The delay cost is stated.
  - [ ] Operator actions are named as outside.
  - [ ] The single approver risk is stated as flagged.
  - [ ] It is not a backup or retention substitute.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a security page render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
