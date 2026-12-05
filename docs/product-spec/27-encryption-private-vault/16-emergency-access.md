# 27.16 Emergency access for a nominee

**Status:** reachable - `packages/core/src/private-vault/emergency.ts` exists and the import graph reaches it; `packages/core/tests/private-vault-emergency.test.ts` imports it; not driven in a browser.

A person may want someone to reach the vault when they cannot. This is the only path in this folder where a second person gets a key, and it is bounded at every step.

### ENC-150 The emergency access model

- **Parent / sub-features:** children ENC-151 (setup), ENC-152 (waiting), ENC-158 (server role)
- **What it does:** A person names a nominee who can request access, and the nominee receives a wrapped copy of the vault data key only after a waiting period the owner sets, which the owner can cancel.
- **Rules and edge cases:**
  - 1. The owner wraps the data key to the nominee's public key at setup time (ENC-020, ENC-032), so the nominee never needs the owner's passphrase.
  - 2. The server stores the wrapped key and cannot open it, which keeps ENC-037 true for the service.
  - 3. The nominee must be an account holder with a published key, and a nominee without a key cannot be added.
  - 4. Access is scoped to the vault and nothing else: no workspace content, no sessions, no account settings.
  - 5. The owner can name one nominee in release 1, and the model allows more later without changing the wrapped-key shape.
  - 6. Emergency access is off unless the owner sets it up, and the vault works normally without it.
- **Data:** `emergency_access` (new): `id`, `owner_id`, `nominee_id`, `wrapped_key`, `waiting_days`, `created_at`, `revoked_at`.
- **API and events:** `POST /api/vault/emergency`; audit `emergency.nominee_added`.
- **UI:** A section in vault settings with the nominee and the waiting period.
- **Repo placement:** `packages/core/src/vault/emergency.ts` (new), `apps/web/src/app/(settings)/vault/`.
- **Dependencies:** ENC-020, ENC-032, ENC-037, ENC-028.
- **Acceptance:**
  - [ ] The key is wrapped to the nominee at setup.
  - [ ] The server cannot open the wrapped key. (Core policy keeps every key-material field out of the record; the wrap and its storage are not built.)
  - [x] The nominee needs a published key. (`canInviteNominee` refuses `nominee_has_no_key`.)
  - [x] Scope is the vault only. (`routeAccess` allows the vault namespace and answers not-found elsewhere.)
  - [x] One nominee in release 1. (`canInviteNominee` refuses a second nominee unless it is a replacement.)
  - [x] Off unless set up. (No emergency record means no access; nothing is granted by default.)
- **Test plan:** integration test that the server never decrypts the wrapped key, manual script (set up a nominee on two fixture accounts).
- **Sources:** our design; the wrapping model in ENC-032 is reused rather than replaced.
- **Baseline:** `[x]` the model's rules exist as pure policy in `packages/core/src/private-vault/emergency.ts`: setup, invite, waiting period, request, cancel, grant, nominee session scope and the record. The wrap itself, the routes and the settings section are not built.
- **Arabic and RTL:** The section heading is Arabic and the waiting period is a number with the Arabic day noun.

### ENC-151 Setting up a nominee

- **Parent / sub-features:** children ENC-151.1 (steps), ENC-151.2 (consent), ENC-151.3 (change)
- **What it does:** Adding a nominee requires the owner's unlock, a confirmation from the nominee, and a plain statement of what the nominee will be able to read.
- **Rules and edge cases:**
  - 1. The owner must unlock the vault to add a nominee, because the wrap is computed with the data key in memory.
  - 2. The nominee gets an invitation that names the owner and states that they will be able to read the vault after a waiting period, and must accept.
  - 3. An unaccepted invitation expires in 14 days (`proposal`) and stores no wrapped key until accepted.
  - 4. The owner can change the nominee at any time, which re-wraps to the new nominee and destroys the previous wrap.
  - 5. Removing a nominee deletes the wrap and the nominee is told once.
  - 6. Changing the waiting period re-wraps nothing, since the period is server-side policy and not part of the key material.
- **Data:** `emergency_access` plus `emergency_invites` (new): `id`, `owner_id`, `nominee_id`, `expires_at`, `accepted_at`.
- **API and events:** `POST /api/vault/emergency/invite`, `POST /api/vault/emergency/accept`; audit `emergency.nominee_accepted`.
- **UI:** The invite screen for the nominee and the settings row for the owner.
- **Repo placement:** `apps/web/src/app/(settings)/vault/`, `packages/core/src/vault/emergency.ts`.
- **Dependencies:** ENC-150, ENC-031, ENC-026.
- **Acceptance:**
  - [x] The owner must be unlocked to add a nominee. (`canInviteNominee` refuses `owner_locked`.)
  - [x] The nominee accepts before a wrap exists. (`mayStoreWrap` refuses `invite_not_accepted`.)
  - [x] The invite expires in 14 days. (`createInvite` sets `expiresAt`.)
  - [ ] Changing the nominee re-wraps and destroys the old wrap. (A replacement is allowed; the re-wrap and the destroy are not built.)
  - [ ] Removal deletes the wrap and notifies once.
  - [x] The waiting period change re-wraps nothing. (The period is stored beside the wrap and never feeds it.)
- **Test plan:** integration test per rule, manual script (invite and accept between two accounts).
- **Sources:** our design.
- **Baseline:** `[x]` the invite lifecycle exists in `packages/core/src/private-vault/emergency.ts`: create, accept by the named nominee, expire at 14 days, and a wrap stored only after acceptance. Re-wrap on change, the removal notice and the invite screen are not built.
- **Arabic and RTL:** The invite screen is Arabic and names the owner as their display name.

### ENC-152 The waiting period

- **Parent / sub-features:** children ENC-152.1 (range), ENC-152.2 (start), ENC-152.3 (no shortcut)
- **What it does:** A nominee request waits for a period the owner chose, between 3 and 30 days, and nothing shortens it except the owner cancelling or approving early.
- **Rules and edge cases:**
  - 1. The default is 7 days (`proposal`) and the allowed range is 3 to 30 days.
  - 2. The period starts when the nominee confirms the request, and the confirmation requires the nominee to be signed in.
  - 3. The owner receives a notification at the start and again 24 hours before the period ends.
  - 4. The owner can approve immediately, which ends the wait, or cancel, which ends the request.
  - 5. No support role, admin or organization owner can shorten or skip the period, and the API has no such parameter.
  - 6. The remaining time is computed on the server and returned as an absolute time, so a client clock cannot shorten it.
- **Data:** `emergency_requests` (new): `id`, `access_id`, `requested_at`, `unlocks_at`, `state`, `cancelled_at`, `approved_at`.
- **API and events:** `POST /api/vault/emergency/request`; audit `emergency.requested`, `emergency.cancelled`.
- **UI:** The nominee's request screen with the remaining time, and the owner's notifications.
- **Repo placement:** `packages/core/src/vault/emergency.ts`, `apps/web/src/app/(settings)/vault/`.
- **Dependencies:** ENC-150, ENC-151, PRM-180.
- **Acceptance:**
  - [x] Default 7 days, range 3 to 30. (`normalizeWaitingDays` clamps and falls back to 7.)
  - [x] The clock starts at confirmation. (`startRequest` sets `requestedAt` and an absolute `unlocksAt`.)
  - [x] Two notifications to the owner. (The start and reminder times are computed; delivery is not built.)
  - [x] Early approval and cancellation both exist. (`approveEarly`, `cancelRequest`.)
  - [x] No role can skip the period. (No function here takes a role or an override.)
  - [x] The remaining time is server computed. (`remainingMs` takes the server clock and never goes below zero.)
- **Test plan:** integration test with a 3 day period and a clock override, manual script (request and cancel).
- **Sources:** our design.
- **Baseline:** `[x]` the period's rules exist in `packages/core/src/private-vault/emergency.ts`: the 7 day default and 3 to 30 range, the clock starting at confirmation, the two owner notice times, early approval, cancellation, remaining time from the server clock and no role parameter. The routes and the screens are not built.
- **Arabic and RTL:** The remaining time shows whole days or hours with Arabic unit words.

### ENC-153 Cancelling a request

- **Parent / sub-features:** children ENC-153.1 (who), ENC-153.2 (effect), ENC-153.3 (repeat)
- **What it does:** The owner cancelling ends the request immediately, keeps the nominee relationship, and is stated to both people.
- **Rules and edge cases:**
  - 1. Only the owner can cancel, and cancelling requires a signed-in session but not an unlock, since the owner may be away from their key.
  - 2. Cancelling sets the request state to `cancelled` and destroys nothing else; the wrap stays for the next request.
  - 3. The nominee is told the request was cancelled by the owner, with no reason, because the owner may not want to give one.
  - 4. A cancelled request cannot be resumed; a new request starts a new waiting period.
  - 5. A request that has already unlocked cannot be cancelled, and the screen says access is already granted.
  - 6. Three cancellations within 90 days keep the nominee relationship but show the owner a note that the nominee has requested repeatedly.
- **Data:** `emergency_requests.state`.
- **API and events:** `POST /api/vault/emergency/:id/cancel`; audit `emergency.cancelled`.
- **UI:** The cancel action on the owner's notification and settings row.
- **Repo placement:** `packages/core/src/vault/emergency.ts`, `apps/web/src/app/(settings)/vault/`.
- **Dependencies:** ENC-152, ENC-154, PRM-180.
- **Acceptance:**
  - [x] Only the owner can cancel. (`cancelRequest` refuses anyone else.)
  - [x] No unlock is required. (The call takes no key or unlock fact.)
  - [x] The wrap survives. (Only the request state changes.)
  - [ ] The nominee is told without a reason.
  - [x] A cancelled request cannot resume. (A cancelled request never unlocks; a new request starts a new period.)
  - [x] Repeat requests show a note after three. (`repeatRequestNote` over 90 days.)
- **Test plan:** integration test per rule, manual script (cancel twice and read the note).
- **Sources:** our design.
- **Baseline:** `[x]` the cancel verdicts exist in `packages/core/src/private-vault/emergency.ts`: owner only, no unlock, the wrap survives, no resume, and the note after three cancellations in 90 days. The nominee notice and the owner's cancel action are not built.
- **Arabic and RTL:** The nominee's notice is one Arabic sentence with no reason field.

### ENC-154 What the nominee receives

- **Parent / sub-features:** children ENC-154.1 (grant), ENC-154.2 (scope), ENC-154.3 (limits)
- **What it does:** When the period ends, the nominee can unwrap the data key and read the vault as it stands at that moment, and nothing else changes for them.
- **Rules and edge cases:**
  - 1. The nominee unwraps the key on their own device, and the server never sees the unwrapped key.
  - 2. The nominee reads the vault items that exist at the moment of unlock; items deleted before that are gone and items added later are readable too, since the key is the vault key.
  - 3. The nominee does not get the owner's account, sessions, workspace access, or the ability to change the owner's unlock method.
  - 4. The nominee's access is read-only in the interface, and a write attempt is refused with a typed denial even if the API would allow it for the owner.
  - 5. The owner is notified when the nominee unlocks, and the notification says the vault was opened.
  - 6. The nominee cannot add a further nominee, since that would extend the chain beyond what the owner agreed to.
- **Data:** `emergency_grants` (new): `id`, `request_id`, `nominee_id`, `granted_at`, `revoked_at`.
- **API and events:** the unlock route returns the wrapped key to the nominee; audit `emergency.granted`, `emergency.opened`.
- **UI:** A read-only vault view for the nominee with a banner naming the owner.
- **Repo placement:** `packages/core/src/vault/emergency.ts`, `apps/web/src/app/(app)/vault/`.
- **Dependencies:** ENC-152, ENC-037, ENC-032.
- **Acceptance:**
  - [ ] Unwrapping happens on the nominee's device.
  - [ ] The nominee reads the vault as it stands.
  - [x] No account or workspace access. (`routeAccess` answers not-found outside the vault for a nominee.)
  - [x] Read-only is enforced server side. (`methodAllowed` refuses every non-read method; the route wiring is not built.)
  - [ ] The owner is notified on unlock.
  - [x] No chained nominee. (`mayNameNominee` refuses `chained_nominee`.)
- **Test plan:** integration test on the write refusal, manual script (complete a request end to end).
- **Sources:** our design.
- **Baseline:** `[x]` the grant rules exist in `packages/core/src/private-vault/emergency.ts`: the grant opens only after the wait or an early approval and only for the nominee, the nominee session reaches the vault and nothing else, writes are refused, and a nominee cannot name a further nominee. The unwrap, the read-only vault view and the owner's unlock notice are not built.
- **Arabic and RTL:** The nominee banner is one Arabic sentence naming the owner.

### ENC-155 The nominee sees the vault only

- **Parent / sub-features:** children ENC-155.1 (no workspaces), ENC-155.2 (no metadata), ENC-155.3 (check)
- **What it does:** A nominee's session shows the vault and nothing from the owner's other data, and the interface makes that boundary explicit.
- **Rules and edge cases:**
  - 1. The nominee's session is a separate session type with its own navigation containing only the vault.
  - 2. No workspace list, no notifications from the owner's account, no settings of the owner.
  - 3. The vault's item metadata is visible to the nominee, which includes titles and kinds, since the key opens them.
  - 4. The owner's vault access log records the nominee's reads with the nominee id, so the owner can see what was read after recovery.
  - 5. A request from the nominee session for any non-vault route returns not-found rather than forbidden, so the session does not advertise the rest of the account.
  - 6. A test asserts that the nominee session cannot reach ten named non-vault routes.
- **Data:** `sessions.kind` gains `nominee` (new value).
- **API and events:** the session resolver restricts routes by kind.
- **UI:** The reduced navigation.
- **Repo placement:** `packages/core/src/vault/emergency.ts`, `apps/web/src/app/(app)/vault/`.
- **Dependencies:** ENC-154, ENC-038, PRM-085.
- **Acceptance:**
  - [x] A separate session kind exists. (`EmergencySessionKind`.)
  - [x] Only the vault appears. (`routeAccess` allow-list.)
  - [ ] Item metadata is visible.
  - [ ] Reads are logged with the nominee id.
  - [x] Other routes are not-found. (`routeAccess` returns `not_found`, including for dot-dot and doubled-slash paths.)
  - [x] The ten-route test exists. (`packages/core/tests/private-vault-emergency.test.ts`, "answers not-found for ten named non-vault routes".)
- **Test plan:** the route test in CI, manual script (open a nominee session and try the workspace list).
- **Sources:** our design.
- **Baseline:** `[x]` the nominee session kind and its route rule exist in `packages/core/src/private-vault/emergency.ts`: a separate kind, the vault namespace only, not-found for everything else, and the four key-management vault routes hidden even inside the vault. The session resolver, the reduced navigation and the logging are not built.
- **Arabic and RTL:** The reduced navigation has one Arabic label.

### ENC-156 Ending a grant

- **Parent / sub-features:** children ENC-156.1 (expiry), ENC-156.2 (owner ends), ENC-156.3 (effect)
- **What it does:** A grant expires after 30 days by default, the owner can end it sooner, and ending it stops new reads without pretending the nominee forgot what they saw.
- **Rules and edge cases:**
  - 1. A grant lasts 30 days from the unlock (`proposal`) and shows the end date to both people.
  - 2. The owner can end it immediately from settings, and the nominee's session ends at the next request.
  - 3. Ending a grant does not rotate the data key, because rotation would be a separate deliberate action (ENC-063) and the entry says which one to use if the owner wants it.
  - 4. The nominee keeps any copy they exported or wrote down, which the owner's screen states before granting.
  - 5. The record keeps the grant with its end time, so a later review can see the window.
  - 6. An ended grant does not affect the nominee relationship, and a new request follows ENC-152.
- **Data:** `emergency_grants.revoked_at`, `expires_at`.
- **API and events:** `POST /api/vault/emergency/grants/:id/end`; audit `emergency.grant_ended`.
- **UI:** The end date on both sides and the end action for the owner.
- **Repo placement:** `packages/core/src/vault/emergency.ts`, `apps/web/src/app/(settings)/vault/`.
- **Dependencies:** ENC-154, ENC-063, ENC-039.
- **Acceptance:**
  - [x] 30 day default with a visible end date. (`openGrant` sets `expiresAt`; the screen is not built.)
  - [x] The owner can end it immediately. (`endGrant`.)
  - [x] Ending does not rotate the key and the rotation path is named. (`rotatesKey: false`, `rotationEntry: 'ENC-063'`.)
  - [ ] Copies are admitted before granting.
  - [x] The record keeps the window. (`grantState` keeps `grantedAt`, `expiresAt` and `revokedAt`.)
  - [x] The relationship survives. (`endGrant` touches only the grant.)
- **Test plan:** integration test on the session end, manual script (end a grant and open the nominee session).
- **Sources:** our design.
- **Baseline:** `[x]` the grant's window exists in `packages/core/src/private-vault/emergency.ts`: 30 days from the unlock, the owner ending it immediately, no key rotation with ENC-063 named, and the window kept in the record. The end action and the visible end date are not built.
- **Arabic and RTL:** The end date uses the app's digit style with the Arabic month name.

### ENC-157 Verifying a nominee request

- **Parent / sub-features:** children ENC-157.1 (proof), ENC-157.2 (failure), ENC-157.3 (no bypass)
- **What it does:** A nominee request requires the nominee to prove control of their account at the moment of request, so a stolen session cannot start the clock.
- **Rules and edge cases:**
  - 1. The request requires a fresh sign-in within the last 10 minutes or a re-authentication step.
  - 2. A second factor, where enrolled, is required for the request.
  - 3. A failed verification does not start the waiting period and does not notify the owner, so a probing session cannot create noise.
  - 4. Three failed verifications in an hour lock the request action for that nominee for 24 hours (PRM-165 style ladder).
  - 5. The owner's notification names the nominee's account and the time, and no device or address.
  - 6. There is no path for support to start a request on a nominee's behalf (ENC-149).
- **Data:** `emergency_requests`.
- **API and events:** `POST /api/vault/emergency/request` requires a fresh session.
- **UI:** The re-authentication step before the request.
- **Repo placement:** `packages/core/src/vault/emergency.ts`, `apps/web/src/app/(settings)/vault/`.
- **Dependencies:** ENC-152, PRM-122, ENC-149.
- **Acceptance:**
  - [x] A fresh session or re-authentication is required. (`startRequest` refuses a sign-in older than 10 minutes.)
  - [x] A second factor is required when enrolled. (`startRequest` refuses when enrolled and not passed.)
  - [x] Failures start nothing and notify nobody. (A failed verification returns a denial with no request and no notice.)
  - [x] Three failures lock the action for 24 hours. (`lockoutEndsAt`.)
  - [ ] The notification names the account and time only.
  - [x] No support bypass exists. (No function here takes a role.)
- **Test plan:** integration test per rule, manual script (fail verification twice).
- **Sources:** our design.
- **Baseline:** `[x]` the verification rules exist in `packages/core/src/private-vault/emergency.ts`: a sign-in inside 10 minutes, the second factor where enrolled, silence and no clock on a failure, and the 24 hour lock after three failures in an hour. The re-authentication screen and the notifications are not built.
- **Arabic and RTL:** The re-authentication screen is Arabic and names the action it protects.

### ENC-158 The server's role is only a timer and a mailbox

- **Parent / sub-features:** children ENC-158.1 (stored), ENC-158.2 (not stored), ENC-158.3 (check)
- **What it does:** For emergency access the server stores a wrapped key and the request state, and it never stores anything it could use to open the vault.
- **Rules and edge cases:**
  - 1. Stored: the wrapped key, the nominee's public key reference, the waiting period, and the request state with times.
  - 2. Not stored: the data key, any passphrase, any recovery key, and any unwrapped material.
  - 3. The unwrap happens on the nominee's device with their private key, and the server returns the wrapped blob and nothing else.
  - 4. The server cannot distinguish a correct unwrap from an incorrect one, because it never receives the result.
  - 5. A database dump of the emergency tables is not sufficient to read a vault, and this is stated in the security note (ENC-089).
  - 6. A test asserts that the emergency routes never return a decrypted value and never accept one.
- **Data:** `emergency_access`, `emergency_requests`, `emergency_grants`.
- **API and events:** the routes above.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/emergency.ts`, tests `packages/core/tests/emergency-no-plaintext.test.ts` (new).
- **Dependencies:** ENC-150, ENC-028, ENC-089.
- **Acceptance:**
  - [x] Four things are stored. (`EMERGENCY_STORED`.)
  - [x] Four things are not stored. (`EMERGENCY_NEVER_STORED`.)
  - [ ] The server returns the wrapped blob only.
  - [ ] The server cannot tell a good unwrap from a bad one.
  - [ ] The dump claim is in the security note.
  - [ ] The no-plaintext test exists. (A key-material refusal test exists in the core test file; the named file is not written.)
- **Test plan:** the no-plaintext test in CI, manual script (inspect the route responses).
- **Sources:** our design.
- **Baseline:** `[x]` the stored and never-stored lists and the key-material guard exist in `packages/core/src/private-vault/emergency.ts`. The tables, the routes and `packages/core/tests/emergency-no-plaintext.test.ts` are not built.
- **Arabic and RTL:** The security note sentence is Arabic and names the wrapped key with a plain phrase.

### ENC-159 The emergency record and its notices

- **Parent / sub-features:** children ENC-159.1 (record), ENC-159.2 (notices), ENC-159.3 (retention)
- **What it does:** Every step of the emergency flow is recorded and both people get a notice at each step, so a later dispute has a timeline rather than a claim.
- **Rules and edge cases:**
  - 1. Recorded: nominee added, accepted, changed, removed, request started, cancelled, approved early, granted, opened, ended.
  - 2. Notices go to the owner at request start and before the deadline, and to the nominee at every state change.
  - 3. Each record row holds the step, the actor, the time and the request id, and no key material.
  - 4. The record is readable by both people and by nobody else, and it is included in both people's data exports.
  - 5. It is retained for the life of the account plus the audit retention period.
  - 6. A notice is sent once per step and a failed notice is retried per PRM-189 rather than duplicated.
- **Data:** `emergency_events` (new): `id`, `access_id`, `request_id`, `step`, `actor`, `at`.
- **API and events:** written by each handler; audit mirrors the same steps.
- **UI:** A timeline on the owner's settings row and on the nominee's request screen.
- **Repo placement:** `packages/core/src/vault/emergency.ts`, `apps/web/src/app/(settings)/vault/`.
- **Dependencies:** ENC-150, ENC-152, PRM-189, PRM-211.
- **Acceptance:**
  - [x] Ten steps are recorded. (`EMERGENCY_STEPS`.)
  - [x] Both people are notified per step. (`noticeRecipients`.)
  - [x] Rows hold no key material. (`recordEmergencyEvent` refuses a key-material field.)
  - [x] Two readers only, and both exports include it. (`mayReadRecord`; the data exports are not built.)
  - [ ] Retention follows the audit period.
  - [x] Notices are retried, not duplicated. (`noticeKey` is the same for a retry of the same step.)
- **Test plan:** integration test per step, manual script (read the timeline after a full flow).
- **Sources:** our design.
- **Baseline:** `[x]` the record's rules exist in `packages/core/src/private-vault/emergency.ts`: the ten steps, who is told at each, rows that refuse key material, the two readers, and a notice key that makes a retry reuse rather than duplicate. The event table, the exports and the timeline are not built.
- **Arabic and RTL:** Step names are ten fixed Arabic labels shown as a vertical timeline.
