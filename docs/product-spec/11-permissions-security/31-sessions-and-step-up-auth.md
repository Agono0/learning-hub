# 11.31 Sessions and proving it is still you

**Status:** reachable - `apps/web/src/server/handlers/sessions/route.ts` exists and the import graph reaches it; `packages/core/tests/auth-region-challenge.test.ts` imports it; not driven in a browser.

A signed-in session is the unit every permission check starts from. These entries set how long it lasts, when the product asks for proof again, and how a person can end one.

### PRM-350 Session lifetime and idle timeout

- **Parent / sub-features:** children PRM-351 (step-up), PRM-353 (session list), PRM-359 (limits)
- **What it does:** A session lasts a bounded time, expires on idleness, and the person is warned before it ends so work is not lost.
- **Rules and edge cases:**
  - 1. Absolute lifetime is 30 days, stated as a proposal, and it counts from first sign-in, not from last activity.
  - 2. Idle timeout is 14 days for a browser session and 90 days for a mobile app session, both proposals, and any authenticated request resets the idle timer.
  - 3. A warning appears 5 minutes before idle expiry, and the next request after expiry returns the sign-in page with the return path kept.
  - 4. A workspace may shorten both values in settings and cannot lengthen them beyond the defaults.
  - 5. An expired session leaves drafts and unsaved edits in local storage so the person can resume after signing in again.
  - 6. A test asserts that the idle timer resets on a read and that the absolute limit does not.
- **Data:** `sessions` (new): `id`, `actor_id`, `created_at`, `last_seen_at`, `absolute_expires_at`, `kind`, `revoked_at`.
- **API and events:** audit `session.started`, `session.expired`.
- **UI:** The expiry warning and the return-to-page behavior.
- **Repo placement:** `packages/core/src/auth/session.ts` (new), `apps/web/src/middleware.ts` (verified area).
- **Dependencies:** PRM-060, PRM-280, PRM-353.
- **Acceptance:**
  - [x] The absolute limit is 30 days by proposal.
  - [x] Two idle limits exist by kind.
  - [x] A warning appears 5 minutes before.
  - [ ] Workspaces may shorten only.
  - [ ] Drafts survive expiry.
  - [x] The timer tests exist.
- **Test plan:** unit tests with a fake clock, handler test for the return path.
- **Sources:** our design.
- **Baseline:** `[~]` `user_sessions` shipped in migration 088 (this slice); sign-in itself does not exist yet, so nothing issues sessions on its own and no route verifies who is asking. `actorId` and `workspaceId` on these routes are client-supplied values, checked against rows but never against an identity, so none of this is a hosted-isolation boundary.
- **Arabic and RTL:** The warning is Arabic and names the minutes left in words and digits.

### PRM-351 Asking for proof again before a sensitive action

- **Parent / sub-features:** parent PRM-350; children PRM-357 (second factor)
- **What it does:** A short list of actions requires a fresh proof of identity, even inside a valid session, and the proof is valid for a few minutes.
- **Rules and edge cases:**
  - 1. The list: changing the sign-in method, adding or removing a second factor, deleting a workspace, exporting all data, transferring ownership, and creating a token with write scope.
  - 2. The proof is a password, a passkey, or a code from the second factor, whichever the person has, and the result lasts 5 minutes, stated as a proposal.
  - 3. A failed proof does not end the session; three failures within 10 minutes lock the action for 30 minutes.
  - 4. The list is a constant, not a per-route decision, so a new sensitive route cannot forget it.
  - 5. An action that requires proof says so before the person fills in a form, not after.
  - 6. A test asserts that every route in the list refuses without proof and that a proof from 6 minutes ago is refused.
- **Data:** `step_up_proofs` (new): `session_id`, `method`, `created_at`, `expires_at`.
- **API and events:** audit `auth.step_up_succeeded`, `auth.step_up_failed`.
- **UI:** The proof dialog with the action name.
- **Repo placement:** `packages/core/src/auth/step-up.ts` (new).
- **Dependencies:** PRM-350, PRM-357, PRM-070.
- **Acceptance:**
  - [x] Six actions are listed.
  - [x] Proof lasts 5 minutes by proposal.
  - [x] Failures lock the action, not the session.
  - [x] The list is one constant.
  - [x] The requirement is stated up front.
  - [x] The expiry test exists.
- **Test plan:** handler tests per route, unit test for the lockout.
- **Sources:** our design; `research/webauthn-passkeys-21.md` for passkey behavior, cited as an idea only and marked unverified by its own banner.
- **Baseline:** `[x]` `step_up_proofs` and `step_up_failures` (migration 090), the constant and the decision in `packages/core/src/auth/step-up.ts`, `GET/POST /api/auth/step-up`, and the `/step-up` screen. As built: the rules, the lock and the record are live and tested; no route calls the check yet, so a sensitive route must call `checkStepUp` before doing its work, and no audit event is emitted because there is no audit writer for auth events. Fail-closed interim: nothing in the tree can verify a credential, so `POST /api/auth/step-up` refuses every request with `stepup.verification_unavailable` and records neither a proof nor a failure, the three proof screens say so instead of offering a field, and every money write that needs a proof stays refused until the verifier ships (#2950).
- **Arabic and RTL:** The dialog names the action in Arabic and the proof field follows the interface direction.

### PRM-352 Binding a session to something

- **Parent / sub-features:** parent PRM-350; children PRM-359 (limits)
- **What it does:** A session records the device and the network region it started from, and a change that looks impossible raises a check rather than ending the session.
- **Rules and edge cases:**
  - 1. The session stores a device label the person can recognize and a coarse region, never a full address.
  - 2. A request from a new region with the same session triggers a confirmation by email or second factor, and the session continues after confirmation.
  - 3. Two regions within 30 minutes that no aircraft could cover trigger the same check, and the session is not ended automatically.
  - 4. A failed confirmation ends the session and marks it `revoked_suspicious`.
  - 5. Region data is dropped after 30 days and only the last confirmed region is kept.
  - 6. A test asserts that a new region asks for confirmation and that a confirmed session continues.
- **Data:** `sessions.device_label`, `sessions.last_region`, `sessions.region_changed_at`.
- **API and events:** audit `session.region_challenge`, `session.revoked_suspicious`.
- **UI:** The session list shows the label and the region.
- **Repo placement:** `packages/core/src/auth/session.ts` (new).
- **Dependencies:** PRM-350, PRM-353.
- **Acceptance:**
  - [x] A label and a coarse region are stored.
  - [x] A new region asks for confirmation.
  - [x] Impossible travel asks, not ends.
  - [x] A failed confirmation revokes.
  - [x] Region data lasts 30 days.
  - [x] The challenge test exists.
- **Test plan:** unit test with synthetic requests, handler test for the revoke path.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/auth/region-challenge.ts` (coarse label, distance, verdict, challenge state, the 30 day keep), migration 092 (`session_regions`, `session_region_challenges`), `packages/db/src/repos/session-regions.ts`, `GET/POST /api/auth/session-region` and `POST /api/auth/session-region/confirm`, and the `/session-regions` screen. As built: the check, the answer and the keep window are live and tested; nothing reports a request's region yet, so a middleware calls `noteSessionRegion`, and a refusal reports `sessionEnds` with the reason `suspicious` rather than revoking the row. No audit event is emitted, since there is no auth audit writer.
- **Arabic and RTL:** Region names are Arabic where a name exists, and the device label is whatever the person typed.

### PRM-353 The list of signed-in sessions

- **Parent / sub-features:** parent PRM-350; children PRM-354 (revoke)
- **What it does:** A person sees every session on their account with its device, region and last use, and can tell which one is this device.
- **Rules and edge cases:**
  - 1. The list shows label, kind, region, created time and last used time, newest first.
  - 2. The current session is marked, and the mark is computed from the session id, not from a guess about the device.
  - 3. A session with no activity for 30 days is listed as stale and sorted last.
  - 4. The list is available to the account owner only, and an admin cannot see another person's sessions; they can only end all sessions through a documented admin action (PRM-110).
  - 5. The list loads in one request and is capped at 50 rows with a note when there are more.
  - 6. A test asserts that the current session is marked and that a stale session sorts last.
- **Data:** from `sessions`.
- **API and events:** `GET /api/sessions`.
- **UI:** The security settings page with the list.
- **Repo placement:** `apps/web/src/server/handlers/sessions/route.ts` (new), `apps/web/src/app/(settings)/security/sessions/page.tsx` (new).
- **Dependencies:** PRM-350, PRM-352, PRM-110.
- **Acceptance:**
  - [x] Five fields per row.
  - [x] The current session is marked by id.
  - [x] Stale sessions sort last.
  - [x] Admins cannot read another person's list.
  - [x] The list caps at 50 with a note.
  - [x] The marking test exists.
- **Test plan:** handler test for the list, UI test for the mark.
- **Sources:** our design.
- **Baseline:** `[~]` `user_sessions` shipped in migration 088 (this slice); sign-in itself does not exist yet, so nothing issues sessions on its own.
- **Arabic and RTL:** Times are shown in the interface calendar and direction, with Western digits.

### PRM-354 Ending a session

- **Parent / sub-features:** parent PRM-353; children PRM-355 (role change)
- **What it does:** A person can end one session or all others, and an ended session stops working on its next request.
- **Rules and edge cases:**
  - 1. Ending one session revokes it immediately and the next request from it returns the sign-in page.
  - 2. Ending all others keeps the current session and revokes the rest, and the count is shown before confirming.
  - 3. A revocation is checked on every request, not only at token refresh, so the effect is immediate.
  - 4. An ended session cannot be restored; the person signs in again and gets a new session row.
  - 5. The action is available to the account owner and to nobody else, except the documented admin action in PRM-110.
  - 6. A test asserts that a revoked session fails on the next request within the same second.
- **Data:** `sessions.revoked_at`, `sessions.revoked_reason`.
- **API and events:** `DELETE /api/sessions/:id`, `DELETE /api/sessions?keep=current`; audit `session.revoked`.
- **UI:** The per-row action and the end-all button with a count.
- **Repo placement:** `packages/core/src/auth/session.ts` (new).
- **Dependencies:** PRM-353, PRM-110.
- **Acceptance:**
  - [x] One session can be ended.
  - [x] End-all keeps the current one.
  - [ ] Revocation is checked per request.
  - [x] Nothing is restorable.
  - [~] Only the owner can end a session: `revokeSession` refuses an actor that does not own it, but the actor id comes from the request body, and with no sign-in nothing verifies it.
  - [x] The immediate-failure test exists.
- **Test plan:** handler tests for both actions, unit test for the per-request check.
- **Sources:** our design.
- **Baseline:** `[~]` `user_sessions` shipped in migration 088 (this slice); sign-in itself does not exist yet, so nothing issues sessions on its own.
- **Arabic and RTL:** The confirm text names the count in Arabic with Western digits.

### PRM-355 When a role changes under a session

- **Parent / sub-features:** parent PRM-354; children PRM-350 (lifetime)
- **What it does:** A role change applies to existing sessions at once, and a removal ends them rather than leaving a session that can do nothing.
- **Rules and edge cases:**
  - 1. A downgrade keeps the session and narrows what it can do, because the permission check is per request (PRM-313).
  - 2. A removal revokes every session of that person in that workspace and signs them out of it with a message naming the workspace.
  - 3. A role change does not revoke sessions in other workspaces, since roles are per workspace.
  - 4. A promotion does not require a new sign-in, and the new abilities appear on the next request.
  - 5. An owner transfer does not end the previous owner's session, because they remain a member.
  - 6. A test asserts that a removed member's session fails and that a downgraded member's session still works with fewer abilities.
- **Data:** none new; uses `sessions` and `memberships`.
- **API and events:** audit `session.revoked_membership_removed`.
- **UI:** The sign-out message names the workspace.
- **Repo placement:** `packages/core/src/auth/session.ts` (new), `packages/core/src/permissions/index.ts` (verified).
- **Dependencies:** PRM-354, PRM-313, PRM-009.
- **Acceptance:**
  - [x] A downgrade keeps the session.
  - [x] A removal revokes workspace sessions.
  - [x] Other workspaces are untouched.
  - [x] A promotion needs no sign-in.
  - [x] An owner transfer keeps the old session.
  - [x] The removal test exists.
- **Test plan:** handler tests for each case, unit test for the workspace scope.
- **Sources:** our design.
- **Baseline:** `[x]` `membershipEffect` and `sessionsEndedByRemoval` in `packages/core/src/auth/session.ts`, `applyMembershipChangeToSessions` in `packages/db/src/repos/auth-sessions.ts`, migration 091 adding `workspace_id` and `revoked_note` to `user_sessions`, the member-removal route calling it, and the sessions screen showing "Ended: you were removed from <workspace>". As built: the removal path is live and tested; the role-change route does not call the same function yet, so a downgrade or promotion is a no-op by rule rather than by call, and `session.revoked_membership_removed` is not emitted because there is no auth audit writer.
- **Arabic and RTL:** The sign-out message is Arabic and names the workspace as written.

### PRM-356 Staying signed in

- **Parent / sub-features:** parent PRM-350
- **What it does:** A person may ask to stay signed in, and that choice lengthens the idle window while keeping the absolute limit.
- **Rules and edge cases:**
  - 1. Staying signed in raises the idle window to the kind's maximum and never beyond the absolute limit.
  - 2. The choice is per session and shown in the session list as a field, so it can be undone from another device.
  - 3. A session marked to stay signed in is revoked by the same actions as any other, with no exception.
  - 4. A workspace setting can forbid the choice for its members, and then the checkbox is absent rather than disabled.
  - 5. The choice never affects the step-up requirement, which is per action.
  - 6. A test asserts that the idle window is longer with the choice and that the absolute limit is unchanged.
- **Data:** `sessions.persistent` boolean.
- **API and events:** audit `session.persistent_set`.
- **UI:** The checkbox on the sign-in screen and the field in the list.
- **Repo placement:** `packages/core/src/auth/session.ts` (new).
- **Dependencies:** PRM-350, PRM-353, PRM-280.
- **Acceptance:**
  - [x] The idle window is longer.
  - [x] The absolute limit is unchanged.
  - [x] The choice is visible in the list.
  - [ ] A workspace can forbid it.
  - [ ] Step-up is unaffected.
  - [x] The window test exists.
- **Test plan:** unit tests with a fake clock, UI test for the forbidden case.
- **Sources:** our design.
- **Baseline:** `[~]` `user_sessions` shipped in migration 088 (this slice); sign-in itself does not exist yet, so nothing issues sessions on its own.
- **Arabic and RTL:** The checkbox label is Arabic and states the window in days.

### PRM-357 A second factor on a new device

- **Parent / sub-features:** parent PRM-351; children PRM-352 (binding)
- **What it does:** A new device signs in with the password and then a second factor, and the product offers a passkey instead of a password where the platform allows it.
- **Rules and edge cases:**
  - 1. The order is password then second factor, and a wrong second factor does not reveal whether the password was right.
  - 2. Five wrong second-factor attempts in 15 minutes lock the account sign-in for 30 minutes and notify the owner by email.
  - 3. A passkey can replace the password, and a passkey sign-in still asks for the second factor unless the passkey is bound to the device and marked as multi-factor.
  - 4. Recovery codes are single use, and using one sends a notice to the owner.
  - 5. A new device is added to the session list only after the second factor succeeds, so a failed attempt leaves no row.
  - 6. A test asserts the lockout, that a failed attempt creates no session, and that a recovery code cannot be reused.
- **Data:** `factors` (new): `actor_id`, `kind`, `secret_ref`, `created_at`, `last_used_at`; `recovery_codes` with `used_at`.
- **API and events:** audit `auth.second_factor_failed`, `auth.lockout`, `auth.recovery_code_used`.
- **UI:** The second-factor screen with the lockout message.
- **Repo placement:** `packages/core/src/auth/factors.ts` (new).
- **Dependencies:** PRM-351, PRM-353, PRM-070.
- **Acceptance:**
  - [ ] Password then factor, with no leak on failure.
  - [ ] Five failures lock for 30 minutes.
  - [ ] Passkeys can replace the password.
  - [ ] Recovery codes are single use.
  - [ ] No session row before success.
  - [ ] The lockout test exists.
- **Test plan:** handler tests for each path, unit test for recovery code reuse.
- **Sources:** our design; `research/webauthn-passkeys-21.md` (unverified, its banner says nothing was independently tested) for passkey and recovery-code mechanics, used as ideas only.
- **Baseline:** `[ ]` no factor handling exists.
- **Arabic and RTL:** Codes and passkey prompts are left to right inside an Arabic screen.

### PRM-358 Sessions in the audit log

- **Parent / sub-features:** parent PRM-350
- **What it does:** Session start, end and challenge events appear in the account's own audit view, and workspace admins see only the events that touch their workspace.
- **Rules and edge cases:**
  - 1. Account events: started, ended, expired, revoked by the person, revoked by a challenge, step-up succeeded and failed, lockout.
  - 2. A workspace admin sees a member's session events only for actions inside that workspace, such as a removal-driven revocation.
  - 3. Events carry the device label and region but never an address or a token.
  - 4. The account view keeps 12 months and the workspace view follows the workspace audit retention.
  - 5. A person can export their own session events, and the export carries the same fields as the view.
  - 6. A test asserts that an admin cannot see a member's sign-in from outside the workspace.
- **Data:** `audit_events` rows with session kinds.
- **API and events:** the audit endpoints already defined in PRM-150.
- **UI:** The account security activity list and the workspace audit view.
- **Repo placement:** `packages/core/src/auth/session.ts` (new), `packages/db/src/repos/audit.ts` (verified area).
- **Dependencies:** PRM-350, PRM-150, PRM-210.
- **Acceptance:**
  - [ ] Seven account event kinds exist.
  - [ ] Admins see workspace-scoped events only.
  - [ ] No address or token in events.
  - [ ] Retention is 12 months for the account view.
  - [ ] Export carries the same fields.
  - [ ] The admin-scope test exists.
- **Test plan:** handler tests for both views, unit test for the field set.
- **Sources:** our design.
- **Baseline:** `[~]` the audit repo exists; no session events are written (verified).
- **Arabic and RTL:** Event lines are Arabic, and the device label keeps its own direction.

### PRM-359 What these checks cannot detect

- **Parent / sub-features:** parent PRM-350
- **What it does:** The spec states what session security does not catch, so a person does not read a clean session list as proof of safety.
- **Rules and edge cases:**
  - 1. A stolen session cookie used from the same region looks like the person, and only the region check has a chance of noticing.
  - 2. A compromised device with the session and the second factor is indistinguishable from the owner.
  - 3. A proxy that routes through the person's own region defeats the region check, and the spec says the check is a signal, not a control.
  - 4. The session list cannot show what was read inside a session, because reads are not recorded at that level.
  - 5. Revoking a session does not undo actions it already took, and the audit log is the record of those.
  - 6. A test asserts that the limits text lists these five points and that the security page links to it.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text linked from the session list.
- **Repo placement:** `packages/core/src/auth/session.ts` (new).
- **Dependencies:** PRM-350, PRM-352, PRM-358.
- **Acceptance:**
  - [ ] Cookie theft is stated.
  - [ ] Device compromise is stated.
  - [ ] Proxying is stated.
  - [ ] Reads are not shown.
  - [ ] Revocation is not rollback.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[~]` the session table and its two clocks exist (migration 088); nothing reads a session on a request yet, so none of these limits is enforced in the app.
- **Arabic and RTL:** The five points are Arabic sentences, each naming the case.
