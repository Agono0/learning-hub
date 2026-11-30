# 11.60 Getting back in after losing a phone

Losing a device is the most common reason a person asks for access help. These entries say what recovery restores, what it never grants, and who may start it.

### PRM-640 Recovery restores a sign in, not access

- **Parent / sub-features:** children PRM-641 (steps), PRM-645 (shares), PRM-649 (limits)
- **What it does:** Account recovery gives the person a session on a new device and does not change any share, role, or item permission.
- **Rules and edge cases:**
  - 1. Recovery verifies control of the account's address and then issues a session on the new device.
  - 2. It does not add a share, raise a role, or restore access the person lost before the loss.
  - 3. Shares that were tied to the lost device's sessions stay in place, because shares belong to the person and not the device.
  - 4. Every session on the lost device is revoked as part of recovery, and the person is told the count.
  - 5. Recovery does not unlock an encrypted vault, which needs the vault's own route (PRM-649 and the vault recovery entries).
  - 6. A recovery that happens within 24 hours of a password change is held for review and the person is told why.
  - 7. A test asserts that the permission set after recovery equals the set before the loss.
- **Data:** the recovery record.
- **API and events:** the session revoke events.
- **UI:** The recovery flow and the revoked count.
- **Repo placement:** `packages/core/src/accounts/recovery.ts` (new).
- **Dependencies:** PRM-310, PRM-641, PRM-645.
- **Acceptance:**
  - [ ] Recovery verifies the address and issues a session.
  - [ ] No share or role changes.
  - [ ] Device tied sessions are revoked.
  - [ ] The revoked count is shown.
  - [ ] The vault needs its own route.
  - [ ] The 24 hour review rule applies.
  - [ ] The permission equality test exists.
- **Test plan:** a permission equality test, a session revoke test, a review rule test.
- **Sources:** our design.
- **Baseline:** `[ ]` no account recovery module exists.
- **Arabic and RTL:** The recovery flow is Arabic and the address stays in Latin characters.

### PRM-641 The steps and their order

- **Parent / sub-features:** parent PRM-640
- **What it does:** Recovery runs a fixed sequence, and a person who cannot finish one step is told what the next option is rather than left at a dead end.
- **Rules and edge cases:**
  - 1. The steps are: identify the account, verify the address, wait a stated hold, set a new password, revoke old sessions, sign in.
  - 2. The hold is 15 minutes for an account with a second factor and 60 minutes without, and the screen states the remaining time.
  - 3. A person without access to the address gets a support route that requires a workspace admin vouch when the account belongs to a workspace.
  - 4. The vouch route needs two admins and is recorded with both names (PRM-500).
  - 5. A person with no admin and no address access has no self service route, and the screen says so plainly.
  - 6. A test asserts that the hold cannot be skipped by restarting the flow.
  - 7. Each step records its time, and the record is readable by the person afterwards.
- **Data:** the step times.
- **API and events:** none.
- **UI:** The step list and the hold countdown.
- **Repo placement:** `packages/core/src/accounts/recovery.ts` (new).
- **Dependencies:** PRM-640, PRM-500, PRM-310.
- **Acceptance:**
  - [ ] The six steps are in order.
  - [ ] Holds are 15 and 60 minutes and shown.
  - [ ] The vouch route exists for workspace accounts.
  - [ ] Two admins are required and recorded.
  - [ ] The no route case is stated plainly.
  - [ ] The hold cannot be skipped, tested.
  - [ ] Step times are recorded and visible.
- **Test plan:** a step order test, a hold skip test, a vouch test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The countdown uses Arabic digits and the step labels are Arabic.

### PRM-642 A second factor the person still has

- **Parent / sub-features:** parent PRM-640; children PRM-310
- **What it does:** A person who still holds a second factor uses it, and that path is shorter than the vouch path by design.
- **Rules and edge cases:**
  - 1. A recovery code or an authenticator on another device shortens the hold to 15 minutes.
  - 2. Using a recovery code consumes it and the person is told how many remain.
  - 3. A code that was already used is refused with the same message as a wrong code, so a code's state is not disclosed.
  - 4. The shorter path still revokes old sessions and still sets a new password.
  - 5. A test asserts that a consumed code cannot be reused.
  - 6. A person with no remaining codes is offered the vouch route or the address route.
  - 7. The recovery does not reveal which factor the person used to anyone but the person.
- **Data:** the remaining code count.
- **API and events:** none.
- **UI:** The factor choice and the remaining count.
- **Repo placement:** `packages/core/src/accounts/recovery.ts` (new).
- **Dependencies:** PRM-310, PRM-640, PRM-641.
- **Acceptance:**
  - [ ] The shorter hold applies with a factor.
  - [ ] A code is consumed and the count shown.
  - [ ] A used code gets the wrong code message.
  - [ ] Sessions are revoked and the password reset.
  - [ ] The reuse test exists.
  - [ ] No codes leads to the other routes.
  - [ ] The factor used is private to the person.
- **Test plan:** a code reuse test, a hold test, a remaining count test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The count uses Arabic digits.

### PRM-643 Recovery when the account is the only admin

- **Parent / sub-features:** parent PRM-640; children PRM-013
- **What it does:** A sole admin who loses their device gets a route that does not require a vouch they cannot obtain, and the route is slower rather than absent.
- **Rules and edge cases:**
  - 1. The route is the address route with a 24 hour hold, and the workspace is notified at the start and at the end.
  - 2. The notification goes to every member with admin visibility, so someone can object during the hold.
  - 3. An objection pauses the recovery and routes it to support, and the person is told.
  - 4. The route is available only when the workspace has one admin, so it cannot be used to bypass a second admin.
  - 5. A test asserts that the route is unavailable when a second admin exists.
  - 6. The longer hold is stated on the screen, with the reason: the workspace has one admin.
  - 7. The recovery is recorded with the workspace and the hold duration.
- **Data:** the recovery record with the workspace.
- **API and events:** the workspace notifications.
- **UI:** The longer hold screen with the reason.
- **Repo placement:** `packages/core/src/accounts/recovery.ts` (new).
- **Dependencies:** PRM-013, PRM-640, PRM-641.
- **Acceptance:**
  - [ ] The 24 hour hold applies.
  - [ ] The workspace is notified at start and end.
  - [ ] An objection pauses and routes to support.
  - [ ] It is only available with one admin.
  - [ ] The unavailability test exists.
  - [ ] The reason is shown.
  - [ ] The record names the workspace and hold.
- **Test plan:** a sole admin test, an objection test, a two admin refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The reason line is one Arabic sentence.

### PRM-644 What the lost device can still do

- **Parent / sub-features:** parent PRM-640; children PRM-240
- **What it does:** The product states what a lost device can still do, and offers the actions that actually reduce it.
- **Rules and edge cases:**
  - 1. The recovery screen states that a lost device stays signed in until it next connects, unless it is removed.
  - 2. Removing the device revokes its sessions and its refresh tokens, and the next request from it fails.
  - 3. A device that never connects again keeps its cached content, and the screen says so.
  - 4. The screen offers removal as one action, with a confirmation that names the device.
  - 5. A remote wipe of local content is offered where the platform supports it and is described as best effort (PRM-240).
  - 6. A test asserts that a removed device's token fails on the next request.
  - 7. The limits repeat the cached content point, because it is the one people assume away.
- **Data:** the device removal record.
- **API and events:** the removal event.
- **UI:** The removal action and the statements.
- **Repo placement:** `apps/web/src/components/accounts/lost-device.tsx` (new).
- **Dependencies:** PRM-240, PRM-640, PRM-649.
- **Acceptance:**
  - [ ] The until it connects statement is shown.
  - [ ] Removal revokes sessions and tokens.
  - [ ] The cached content statement is shown.
  - [ ] Removal is one action with a named confirmation.
  - [ ] Remote wipe is best effort and stated.
  - [ ] The token failure test exists.
  - [ ] The limits repeat the cache point.
- **Test plan:** a removal test, a token failure test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The device name keeps its own script and the statements are Arabic.

### PRM-645 Shares and groups after recovery

- **Parent / sub-features:** parent PRM-640
- **What it does:** Recovery leaves every share and group membership as it was, and the person can see what they have as soon as they sign in.
- **Rules and edge cases:**
  - 1. Direct shares, group shares, and workspace memberships are unchanged by recovery.
  - 2. The person's access review assignments stay, and a review due during the hold still counts them.
  - 3. A share that was created from the lost device in the last hour is listed for the person to confirm, because a stolen device could have created it.
  - 4. That list is shown once after recovery and can be reviewed later in the share activity view.
  - 5. A test asserts that recovery changes no share row.
  - 6. A share the person does not recognize can be removed in the same view, and the removal is audited.
  - 7. The recent share list covers 24 hours, not one hour, so a person who recovers late still sees it.
- **Data:** none new.
- **API and events:** none.
- **UI:** The recent share review after recovery.
- **Repo placement:** `packages/core/src/accounts/recovery.ts` (new).
- **Dependencies:** PRM-640, PRM-010, PRM-022.
- **Acceptance:**
  - [ ] Shares and memberships are unchanged.
  - [ ] Review assignments stay.
  - [ ] Recent shares are listed for confirmation.
  - [ ] The list is shown once and available later.
  - [ ] The no change test exists.
  - [ ] Unrecognized shares can be removed and audited.
  - [ ] The window is 24 hours.
- **Test plan:** a share equality test, a recent share test, a removal test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The review view is Arabic and item names keep their own script.

### PRM-646 Recovery started by someone else

- **Parent / sub-features:** parent PRM-640
- **What it does:** A colleague or an admin cannot start a recovery for another person, and the only route they have is a report to support.
- **Rules and edge cases:**
  - 1. There is no admin initiated recovery for another person's account, in any role.
  - 2. An admin can report that a person's account looks compromised, which starts the security flow (PRM-150) and not a recovery.
  - 3. The security flow can suspend sessions without changing the password, and the person is told on their next sign in.
  - 4. A suspension by an admin is recorded with the reason and the actor.
  - 5. A test asserts that no admin endpoint exists that sets another person's password.
  - 6. A support person cannot reset a password either, and the help says so once.
  - 7. The person can end the suspension themselves after a step up check, and the end is recorded.
- **Data:** the suspension record.
- **API and events:** the security flow events.
- **UI:** The suspension notice on next sign in.
- **Repo placement:** `packages/core/src/accounts/recovery.ts` (new).
- **Dependencies:** PRM-150, PRM-640, PRM-310.
- **Acceptance:**
  - [ ] No admin initiated recovery exists.
  - [ ] The report route starts the security flow.
  - [ ] Sessions can be suspended without a password change.
  - [ ] The suspension is recorded.
  - [ ] The no endpoint test exists.
  - [ ] The support limit is stated once.
  - [ ] The person can end it after step up.
- **Test plan:** an endpoint absence test, a suspension test, a self end test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic.

### PRM-647 Recovery and the audit log

- **Parent / sub-features:** parent PRM-640; children PRM-040
- **What it does:** A recovery is a reviewable event with steps and times, and it never records the factors or the new password.
- **Rules and edge cases:**
  - 1. The record holds the account, the route used, each step time, and the outcome.
  - 2. It holds no password, no code, and no factor secret.
  - 3. The route value is one of a fixed set: address, factor, vouch, sole admin.
  - 4. A held recovery records the hold duration and any objection.
  - 5. The workspace admins can see recoveries for accounts in their workspace, and other people cannot.
  - 6. A test asserts that no record field contains a code or a password hash.
  - 7. The rows follow the account audit retention.
- **Data:** the recovery record.
- **API and events:** the recovery audit class.
- **UI:** The admin view of recoveries.
- **Repo placement:** `packages/core/src/permissions/audit-events.ts` (new).
- **Dependencies:** PRM-040, PRM-640, PRM-641.
- **Acceptance:**
  - [ ] The record has route, step times and outcome.
  - [ ] No password, code or secret.
  - [ ] The route set is fixed.
  - [ ] Holds and objections are recorded.
  - [ ] Admins see their workspace only.
  - [ ] The field scan test exists.
  - [ ] Retention applies.
- **Test plan:** a field scan test, a visibility test, a hold record test.
- **Sources:** our design.
- **Baseline:** `[ ]` no recovery audit class exists.
- **Arabic and RTL:** The admin view is Arabic.

### PRM-648 Recovery of an account with a service role

- **Parent / sub-features:** parent PRM-640; children PRM-440
- **What it does:** A service account cannot use the person recovery flow, and its credentials are rotated by an admin with a second approver instead.
- **Rules and edge cases:**
  - 1. The person recovery flow refuses a service account with a stated reason.
  - 2. Rotation of a service account's credential needs an admin and a second approver (PRM-500).
  - 3. The rotation invalidates the old credential on the next call and records the actor and approver.
  - 4. A service account has no second factor and no recovery codes, and the settings say so.
  - 5. A test asserts that a recovery request for a service account is refused.
  - 6. The rotation does not change the service account's roles or shares.
  - 7. The rotation notice goes to the workspace admins with the time and the actor.
- **Data:** the rotation record.
- **API and events:** the credential rotation event.
- **UI:** The refusal and the rotation screen.
- **Repo placement:** `packages/core/src/accounts/recovery.ts` (new).
- **Dependencies:** PRM-440, PRM-500, PRM-640.
- **Acceptance:**
  - [ ] The flow refuses a service account.
  - [ ] Two people are required to rotate.
  - [ ] The old credential fails on the next call.
  - [ ] The no factor statement is shown.
  - [ ] The refusal test exists.
  - [ ] Roles and shares are unchanged.
  - [ ] The notice has time and actor.
- **Test plan:** a refusal test, a rotation test, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is one Arabic sentence.

### PRM-649 What recovery cannot promise

- **Parent / sub-features:** parent PRM-640
- **What it does:** The limits are stated, because recovery is often read as a way to get everything back.
- **Rules and edge cases:**
  - 1. It cannot restore content that was deleted before the loss, since deletion is deletion.
  - 2. It cannot unlock an encrypted vault, which needs the vault's own recovery route and the person's key material.
  - 3. It cannot reach a device that never connects again, and its cached content stays there.
  - 4. It cannot give a person access they did not have before the loss.
  - 5. It cannot be done without a route the person can complete, and a person with no address, no factor, and no admin vouch has none.
  - 6. It cannot be instant, because the hold is the protection against a fast takeover.
  - 7. Nothing here weakens a permission check, and a conflict between a faster recovery and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the account help.
- **Repo placement:** `packages/core/src/accounts/recovery.ts` (new).
- **Dependencies:** PRM-640, PRM-641, PRM-644.
- **Acceptance:**
  - [ ] The deleted content limit is stated.
  - [ ] The vault limit is stated.
  - [ ] The offline device limit is stated.
  - [ ] The no new access limit is stated.
  - [ ] The no route case is stated.
  - [ ] The hold limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
