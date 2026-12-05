# 11.32 When support needs to see what the person sees

**Status:** reachable - `packages/core/src/permissions/index.ts` exists and the import graph reaches it; `packages/core/tests/support-session.test.ts` imports it; not driven in a browser.

Support cannot fix a screen it cannot see. These entries set how a support person gets temporary access, what that access reaches, and how the person keeps control of it.

### PRM-360 Access starts with the person's agreement

- **Parent / sub-features:** children PRM-361 (scope), PRM-363 (notice), PRM-369 (limits)
- **What it does:** A support person can enter a person's workspace only after that person agrees in the product, and the agreement names what will be visible.
- **Rules and edge cases:**
  - 1. The person starts it from the support screen, not the support agent, and the request names the support person's team and the duration.
  - 2. The agreement lists the scope: workspace settings, the page they reported, and the audit events of the last 7 days, and nothing else.
  - 3. Consent is per session and expires with it; there is no standing consent setting.
  - 4. A person can withdraw consent at any moment from the banner, which ends the session immediately.
  - 5. The support person cannot widen the scope; a wider scope needs a new request that the person accepts.
  - 6. A test asserts that a support session cannot start without a consent row and that withdrawal ends it within one request.
- **Data:** `support_sessions` (new): `id`, `actor_id`, `support_agent_id`, `scope`, `started_at`, `expires_at`, `ended_at`, `ended_by`.
- **API and events:** `POST /api/support/sessions`, `POST /api/support/sessions/:id/end`; audit `support.session_started`, `support.session_ended`.
- **UI:** The support screen with the request, the scope list and the consent button.
- **Repo placement:** `packages/core/src/support/session.ts` (new), `apps/web/src/app/(settings)/support/page.tsx` (new).
- **Dependencies:** PRM-150, PRM-280, PRM-361.
- **Acceptance:**
  - [ ] The person starts the session.
  - [ ] Three scope items are listed.
  - [ ] Consent is per session.
  - [ ] Withdrawal is immediate.
  - [ ] Scope cannot be widened mid session.
  - [ ] The consent test exists.
- **Test plan:** handler tests for start and withdrawal, UI test for the scope list.
- **Sources:** our design.
- **Baseline:** `[ ]` no support session exists.
- **Arabic and RTL:** The scope list is three Arabic items, and the duration is stated in minutes.

### PRM-361 What a support session can actually see

- **Parent / sub-features:** parent PRM-360; children PRM-362 (duration)
- **What it does:** Inside the agreed scope, support sees what the person sees, and outside it every request is refused by the same permission check as any other actor.
- **Rules and edge cases:**
  - 1. Support reads through the same permission layer with the person's role and the support scope intersected, so the narrower of the two wins.
  - 2. Support never sees anything the person cannot see, including items hidden from them by a deny rule.
  - 3. Private messages between members are outside every scope and are never readable in a support session.
  - 4. Billing details are outside the scope and have their own path with the account owner.
  - 5. A support session does not inherit admin rights the person does not have.
  - 6. A test asserts that a support session on a member account cannot open an owner-only settings page.
- **Data:** none new; the scope is a stored list of permission ids.
- **API and events:** audit `support.scope_refused` when a request falls outside the scope.
- **UI:** The support view shows a reduced navigation matching the scope.
- **Repo placement:** `packages/core/src/support/session.ts` (new), `packages/core/src/permissions/index.ts` (verified).
- **Dependencies:** PRM-360, PRM-004, PRM-313.
- **Acceptance:**
  - [ ] Scope intersects with the person's role.
  - [ ] Nothing hidden from the person is shown.
  - [ ] Private messages are excluded.
  - [ ] Billing is excluded.
  - [ ] No inherited admin rights.
  - [ ] The owner-only test exists.
- **Test plan:** handler tests per excluded area, unit test for the intersection.
- **Sources:** our design.
- **Baseline:** `[~]` the permission layer exists and can be intersected; no support scope exists (verified).
- **Arabic and RTL:** The reduced navigation keeps the interface direction and hides items rather than greying them.

### PRM-362 How long it lasts

- **Parent / sub-features:** parent PRM-360; children PRM-365 (ending)
- **What it does:** A support session lasts at most 60 minutes, and every extension needs a new agreement from the person.
- **Rules and edge cases:**
  - 1. The default is 30 minutes and the maximum is 60, both proposals, chosen by the person when they consent.
  - 2. At 5 minutes before the end the banner counts down, and at the end the session closes and the support view returns to its own.
  - 3. An extension is a new request with a new consent, and the person may refuse it.
  - 4. A session ends early if the person signs out, loses their session, or their role changes.
  - 5. A support session never survives a restart of the support agent's own session; it must be re-established.
  - 6. A test asserts the 60 minute cap and that an extension without consent is refused.
- **Data:** `support_sessions.expires_at`.
- **API and events:** audit `support.session_extended`.
- **UI:** The countdown in the banner and the extension request.
- **Repo placement:** `packages/core/src/support/session.ts` (new).
- **Dependencies:** PRM-360, PRM-365.
- **Acceptance:**
  - [ ] The default is 30 minutes by proposal.
  - [ ] The cap is 60 minutes.
  - [ ] The banner counts down at 5 minutes.
  - [ ] Extensions need consent.
  - [ ] Four early-end cases exist.
  - [ ] The cap test exists.
- **Test plan:** unit tests with a fake clock, handler test for the extension path.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The countdown reads as Arabic text with digits, not a bare number.

### PRM-363 The person always knows

- **Parent / sub-features:** parent PRM-360; children PRM-362 (duration)
- **What it does:** While a session is open, a banner is present on every screen the person sees, and a notice reaches them on the channel they chose.
- **Rules and edge cases:**
  - 1. The banner names the support team, the time left, and a button to end it, and it cannot be dismissed.
  - 2. A notice goes to the person's email and to any second channel they enabled, once at start and once at end.
  - 3. The notice says what was in scope, never what support looked at.
  - 4. If the person has notifications off, the banner is still shown, because the banner is not a notification.
  - 5. The banner appears on the mobile app and the browser, and the two show the same remaining time from the server.
  - 6. A test asserts that the banner cannot be dismissed and that both channels get a notice.
- **Data:** none new.
- **API and events:** notice rows per channel.
- **UI:** The banner component on all signed-in screens.
- **Repo placement:** `apps/web/src/components/support-banner.tsx` (new), `apps/mobile/` (verified area).
- **Dependencies:** PRM-362, PRM-180.
- **Acceptance:**
  - [ ] The banner names team, time and an end button.
  - [ ] Two channels get notices.
  - [ ] The notice does not say what was viewed.
  - [ ] The banner is not a notification.
  - [ ] Both clients show the server's time.
  - [ ] The dismiss test exists.
- **Test plan:** UI tests for the banner, handler test for the notice rows.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The banner is a full-width Arabic strip and sits at the top in both directions.

### PRM-364 What support cannot do inside a session

- **Parent / sub-features:** parent PRM-361; children PRM-369 (limits)
- **What it does:** A support session is read-mostly: it can change settings that are in scope, and it can never touch credentials, members, money or deletion.
- **Rules and edge cases:**
  - 1. Forbidden: changing a password, adding or removing a second factor, inviting or removing a member, changing a role, deleting a workspace, transferring ownership, changing a payment method.
  - 2. Forbidden actions are refused by the permission layer, not hidden by the interface, so a direct request fails the same way.
  - 3. Allowed writes are limited to settings inside the scope, such as a broken integration's configuration.
  - 4. A write made by support is recorded with the support agent as the actor and the person as the subject, so the audit line is unambiguous.
  - 5. Support cannot impersonate for a step-up action, because step-up requires the person's own proof (PRM-351).
  - 6. A test asserts each forbidden action returns `support_forbidden` and writes no row.
- **Data:** none new.
- **API and events:** refusal code `support_forbidden`.
- **UI:** Forbidden controls are absent in the support view, with a note that they need the person.
- **Repo placement:** `packages/core/src/support/session.ts` (new).
- **Dependencies:** PRM-361, PRM-351, PRM-110.
- **Acceptance:**
  - [ ] Seven actions are forbidden.
  - [ ] Refusals come from the layer.
  - [ ] In-scope settings writes are allowed.
  - [ ] Audit names actor and subject.
  - [ ] Step-up cannot be delegated.
  - [ ] The forbidden-action tests exist.
- **Test plan:** handler tests per forbidden action, unit test for the audit fields.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The note is one Arabic sentence saying the action needs the account owner.

### PRM-365 Ending early from either side

- **Parent / sub-features:** parent PRM-362; children PRM-363 (banner)
- **What it does:** Either the person or the support person can end the session, and the other side is told immediately.
- **Rules and edge cases:**
  - 1. The person ends it from the banner; support ends it from their own view; both write the same end event with `ended_by`.
  - 2. Ending is immediate for the actor and within one request for the other side, which sees the session closed on its next call.
  - 3. Ending never needs a reason, and an optional note field is available but not required.
  - 4. A session that is ended cannot be resumed; a new one needs new consent.
  - 5. If the person's account is deleted during a session, the session ends with `account_deleted`.
  - 6. A test asserts that support's next request after the person ends fails.
- **Data:** `support_sessions.ended_by`, `ended_reason`.
- **API and events:** audit `support.session_ended` with the side that ended it.
- **UI:** The end button on both sides and the closed notice.
- **Repo placement:** `packages/core/src/support/session.ts` (new).
- **Dependencies:** PRM-362, PRM-363.
- **Acceptance:**
  - [ ] Both sides can end.
  - [ ] The other side sees it within one request.
  - [ ] No reason is required.
  - [ ] Ended sessions cannot resume.
  - [ ] Account deletion ends it by name.
  - [ ] The next-request test exists.
- **Test plan:** handler tests for both ends, unit test for the deleted-account case.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The closed notice is one Arabic sentence naming which side ended it.

### PRM-366 Accounts support may never open

- **Parent / sub-features:** parent PRM-360; children PRM-364 (forbidden)
- **What it does:** Some accounts and some data are outside support access entirely, and the refusal is a rule rather than a policy document.
- **Rules and edge cases:**
  - 1. Never openable: an account under a legal hold, an account in a security investigation, and an account whose owner has asked in writing to be excluded.
  - 2. Never openable data: private messages, vault content the person has locked, and payment instruments.
  - 3. A refusal names the rule that applied, so a support person does not retry with a different scope.
  - 4. The exclusion list is checked before consent is even requested, so the person is not offered a session that cannot start.
  - 5. An account under investigation can still be opened by the investigation role through PRM-190, which is a different path with different approval.
  - 6. A test asserts each refusal and that a locked vault stays locked inside a support session.
- **Data:** `support_exclusions` (new): `actor_id`, `reason`, `created_at`, `created_by`.
- **API and events:** audit `support.session_refused` with the rule.
- **UI:** The support screen states the refusal before the consent button.
- **Repo placement:** `packages/core/src/support/session.ts` (new).
- **Dependencies:** PRM-360, PRM-190, PRM-070.
- **Acceptance:**
  - [ ] Three account exclusions exist.
  - [ ] Three data exclusions exist.
  - [ ] The rule is named.
  - [ ] Exclusions are checked before consent.
  - [ ] The investigation path is separate.
  - [ ] The locked-vault test exists.
- **Test plan:** handler tests per exclusion, unit test for the check order.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal names the rule in Arabic and does not name the investigating team.

### PRM-367 Reviewing support access afterwards

- **Parent / sub-features:** parent PRM-360; children PRM-368 (locked out)
- **What it does:** Every support session is in the audit log with its scope and duration, and a workspace owner can review all sessions on their workspace monthly.
- **Rules and edge cases:**
  - 1. The audit row carries support team, scope list, start, end, and which side ended it.
  - 2. The row never carries what was viewed, because a view log inside a session would be a second surveillance surface.
  - 3. Owners receive a monthly summary of sessions on their workspace with counts and durations.
  - 4. A person can export their own support session history with the same fields.
  - 5. Audit retention for support rows follows the workspace audit retention, and the account's own view keeps 12 months.
  - 6. A test asserts the field set and that no page id appears in a support audit row.
- **Data:** `audit_events` rows of support kinds.
- **API and events:** existing audit endpoints from PRM-150.
- **UI:** The workspace audit filter for support sessions and the monthly summary.
- **Repo placement:** `packages/core/src/support/session.ts` (new), `packages/db/src/repos/audit.ts` (verified area).
- **Dependencies:** PRM-360, PRM-150, PRM-210.
- **Acceptance:**
  - [ ] Five fields are recorded.
  - [ ] No viewed-item data is recorded.
  - [ ] The monthly summary exists.
  - [ ] The person can export their history.
  - [ ] Retention follows both rules.
  - [ ] The no-page-id test exists.
- **Test plan:** handler tests for both views, unit test for the field set.
- **Sources:** our design.
- **Baseline:** `[~]` the audit repo exists; no support rows are written (verified).
- **Arabic and RTL:** The summary email is Arabic and lists durations in minutes.

### PRM-368 When the person cannot consent

- **Parent / sub-features:** parent PRM-360; children PRM-366 (exclusions)
- **What it does:** If a person is locked out and cannot reach the consent screen, support helps without entering their account, and the alternatives are listed.
- **Rules and edge cases:**
  - 1. The alternatives: a sign-in recovery flow, a documented export the person can run, and a guided screen share where the person keeps control.
  - 2. A screen share is initiated by the person, and support sees only what the person shows, with no session row on our side.
  - 3. Support never gets a bypass consent, a temporary password, or a session created on the person's behalf.
  - 4. If the person is unreachable and the workspace owner asks, the owner's own admin rights are the route, not support access.
  - 5. A locked-out person's request is recorded as a support ticket with the attempts made, and no account access.
  - 6. A test asserts that no code path creates a support session without a consent row.
- **Data:** ticket records only.
- **API and events:** audit `support.lockout_assisted` with the alternatives offered.
- **UI:** The lockout script for support with the three alternatives.
- **Repo placement:** `packages/core/src/support/session.ts` (new).
- **Dependencies:** PRM-360, PRM-110.
- **Acceptance:**
  - [ ] Three alternatives are listed.
  - [ ] Screen share is person-initiated.
  - [ ] No bypass consent exists.
  - [ ] Owner rights are the route, not support.
  - [ ] The ticket records attempts.
  - [ ] The no-consent-path test exists.
- **Test plan:** unit test over the session creation path, manual review of the lockout script.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The lockout script is Arabic and names each alternative in one line.

### PRM-369 What a support session cannot promise

- **Parent / sub-features:** parent PRM-360
- **What it does:** The spec states the limits of consented support access, so a session is not read as a guarantee of safety.
- **Rules and edge cases:**
  - 1. It cannot stop a support person from screenshotting what they are allowed to see.
  - 2. It cannot stop a support person from remembering or writing down what they saw.
  - 3. It cannot detect a support person who shares their own session with a colleague.
  - 4. It cannot cover a person's own device being compromised during the session.
  - 5. It cannot promise that a scope list stays complete as the product grows, so the list is versioned and reviewed with each release.
  - 6. A test asserts the limits text lists these five points and that the consent screen links to it.
- **Data:** scope list version constant.
- **API and events:** none.
- **UI:** The limits text on the consent screen.
- **Repo placement:** `packages/core/src/support/session.ts` (new).
- **Dependencies:** PRM-360, PRM-361, PRM-364.
- **Acceptance:**
  - [ ] Screenshotting is stated.
  - [ ] Memory is stated.
  - [ ] Session sharing is stated.
  - [ ] Device compromise is stated.
  - [ ] The scope list is versioned.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The five limits are Arabic sentences, each naming one case.
