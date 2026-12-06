# 27.15 Support without keys

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/app/vault-health/page.tsx` exists and the import graph reaches it; `packages/core/tests/support-log-scrub.test.ts` imports it; not driven in a browser.

Support helps people with encrypted data every day. These entries define what support can see, what it must never ask for, and how a guided recovery works when nobody can read the data.

### ENC-140 Support never holds a key

- **Parent / sub-features:** children ENC-141 (diagnostics), ENC-142 (guided recovery), ENC-143 (no impersonation)
- **What it does:** No support role has a key, a wrapped key, a passphrase or a way to derive one, and the tooling is built so a support person cannot ask for one without the request being visible.
- **Rules and edge cases:**
  - 1. Support roles have no access to any key table, and the access review in PRM-123 records this as a scope limit.
  - 2. Support cannot reset a vault to a new passphrase on a person's behalf; the only reset path deletes the old ciphertext with the person's confirmation (ENC-064).
  - 3. A support reply that asks for a passphrase, a PIN or a recovery key is a policy violation, and the canned replies contain no such request.
  - 4. Support can see whether a vault exists, whether a recovery key was confirmed (ENC-103) and the last unlock error code, all from the local record the person shares (ENC-109).
  - 5. A support session that touches a vault account is recorded with the account id and the actions taken.
  - 6. An audit check runs monthly to assert that no support role appears in the key table grants.
- **Data:** no table; `support_sessions` (new): `id`, `person_id`, `actor`, `started_at`, `ended_at`, `actions`.
- **API and events:** audit `support.session_opened`, `support.action`.
- **UI:** The support console with the account facts above and nothing decrypted.
- **Repo placement:** `packages/core/src/support/session.ts` (new), `apps/web/src/app/(support)/` (new).
- **Dependencies:** ENC-109, ENC-064, PRM-123.
- **Acceptance:**
  - [ ] No key access for support.
  - [ ] No passphrase reset on the person's behalf.
  - [ ] Canned replies never ask for a secret.
  - [ ] Three facts are visible without a key.
  - [ ] Vault sessions are recorded.
  - [ ] The monthly grant check exists.
- **Test plan:** the grant check as a scheduled query, manual script (open a support session and read the console).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/support/session.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no support console and no support role. `GuardRole` (`packages/core/src/permissions/guard.ts:9`) is `'owner' | 'admin' | 'editor' | 'commenter' | 'viewer' | 'none'`; the nearest console is the admin handler set (`apps/web/src/server/handlers/admin/roles/route.ts`).
- **Arabic and RTL:** The console labels are Arabic and the account facts are values, not sentences.

### ENC-141 A diagnostics bundle

- **Parent / sub-features:** children ENC-141.1 (contents), ENC-141.2 (consent), ENC-141.3 (redaction)
- **What it does:** A person can produce a diagnostics bundle from the app that support can read, and it contains no secret, no plaintext and no item title unless the person chooses to include titles.
- **Rules and edge cases:**
  - 1. Contents: app version, platform, the ceremony record (ENC-109), the last 200 diagnostic entries (ENC-129), envelope versions seen, and error codes with counts.
  - 2. Excluded by default: item titles, item ids, addresses, and the workspace name.
  - 3. The person sees a preview of every section and can uncheck any of them before generating.
  - 4. Titles can be included only through an explicit second checkbox that says what it reveals.
  - 5. The bundle is a zip with one JSON file and a plain text summary, and it is saved locally, not uploaded automatically.
  - 6. The bundle carries a random id so support can match a follow-up without the person sending it twice.
- **Data:** local files only.
- **API and events:** none.
- **UI:** The preview with checkboxes and the generate action.
- **Repo placement:** `apps/web/src/app/(settings)/support/`, `packages/core/src/support/bundle.ts` (new).
- **Dependencies:** ENC-109, ENC-129, ENC-017.
- **Acceptance:**
  - [ ] Five kinds of content are included.
  - [ ] Four things are excluded by default.
  - [ ] Every section is previewed and can be unchecked.
  - [ ] Titles need a second checkbox.
  - [ ] The bundle is local and never auto-uploaded.
  - [ ] It carries a random id.
- **Test plan:** unit test asserting the default bundle has no title strings, manual script (generate and read the preview).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: redacted crash reporting - `CRASH_REPORT_FIELDS` (`packages/core/src/platform-crash/index.ts:10`), `crashUploadsAutomatically` (17), `remoteCrashOptIn` (22), `CRASH_LOOP` (27), `safeModeDisables` (34), with `CRASH_REDACTION_RULES` (`packages/core/src/logging/scrub.ts:14`) and `redactCrashText` (42). NOT BUILT: a bundle a person hands to support.
- **Arabic and RTL:** The preview is Arabic and shows the excluded list before the included list.

### ENC-142 Guided recovery when nobody can read the data

- **Parent / sub-features:** children ENC-142.1 (steps), ENC-142.2 (no promises), ENC-142.3 (record)
- **What it does:** When the recovery key is also lost, support walks the person through the only remaining options and states clearly that the data cannot be recovered.
- **Rules and edge cases:**
  - 1. Steps: confirm the recovery key is not stored anywhere the person can reach, try a second device with an approved join, then offer a reset that deletes the old ciphertext.
  - 2. The script says in one sentence that without the key the contents cannot be recovered, and does not soften it with "try again later".
  - 3. Support does not ask for a copy of the encrypted data, since possession of it does not help and holding it creates a risk.
  - 4. The reset requires the person's typed confirmation and produces a new vault with no items.
  - 5. The reset is recorded with the person's confirmation time and the actor who guided it.
  - 6. The person is offered the diagnostics bundle afterward so the cause can be reviewed without a second incident.
- **Data:** `support_sessions`, `vault_resets` (new): `id`, `person_id`, `confirmed_at`, `guided_by`.
- **API and events:** `POST /api/vault/reset`; audit `vault.reset`.
- **UI:** The script as a checklist for support and the confirmation screen for the person.
- **Repo placement:** `apps/web/src/app/(settings)/support/`, `packages/core/src/support/recovery.ts` (new).
- **Dependencies:** ENC-140, ENC-064, ENC-061, ENC-141.
- **Acceptance:**
  - [ ] Three steps in order.
  - [ ] The one-sentence statement is unhedged.
  - [ ] No encrypted data is collected.
  - [ ] Reset needs typed confirmation.
  - [ ] The reset is recorded.
  - [ ] The bundle is offered afterward.
- **Test plan:** manual script with a fixture account, review of the support script copy.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/support/recovery.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no reset route. Nearest are the admin delete flow with its own confirm and cancel (`apps/web/src/server/handlers/admin/workspace/delete/route.ts`, `apps/web/src/server/handlers/admin/workspace/delete/confirm/route.ts`, `apps/web/src/server/handlers/admin/workspace/delete/cancel/route.ts`) and `ShredScope = 'vault_reset'` (`packages/core/src/private-vault/shred.ts:13`).
- **Arabic and RTL:** The statement sentence is Arabic and appears above the confirmation field.

### ENC-143 Support cannot impersonate

- **Parent / sub-features:** children ENC-143.1 (no view-as), ENC-143.2 (data requests), ENC-143.3 (check)
- **What it does:** Support has no view-as mode for a person's account, and a support action that must run on their data goes through a request the person approves.
- **Rules and edge cases:**
  - 1. There is no impersonation token, no view-as, and no ability to sign in as a person, for any role.
  - 2. Where support must change something on the account, it does so through an admin action that is recorded with the actor, not by becoming the person.
  - 3. Support can read account metadata (plan, state, memberships) but not content, and the console makes that split visible.
  - 4. A person can request a copy of every support action on their account, which is part of the access request in PRM-211.
  - 5. A test asserts that no route accepts a header or parameter that switches the acting user.
  - 6. An exception for a legal process is handled by the operator role under its own policy and is not a support capability.
- **Data:** `support_sessions`.
- **API and events:** audit `support.action` on every write support performs.
- **UI:** The console with the metadata and content split labelled.
- **Repo placement:** `packages/core/src/support/session.ts`, `apps/web/src/app/(support)/`.
- **Dependencies:** ENC-140, PRM-123, PRM-211.
- **Acceptance:**
  - [ ] No impersonation path exists.
  - [ ] Changes run as the actor.
  - [ ] Metadata and content are visibly split.
  - [ ] Support actions appear in the person's access request.
  - [ ] The header test exists.
  - [ ] Legal process is a separate role.
- **Test plan:** the header test in CI, manual script (attempt an acting-user parameter).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/support/session.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no support role, so nothing can impersonate and nothing records an attempt. Nearest are `GuardRole` (`packages/core/src/permissions/guard.ts:9`) and `assertCanMint` (`packages/core/src/publicapi/keys.ts:103`).
- **Arabic and RTL:** The two console sections are headed in Arabic with a one-line explanation under each.

### ENC-144 Reading a support log without secrets

- **Parent / sub-features:** children ENC-144.1 (fields), ENC-144.2 (scrub), ENC-144.3 (review)
- **What it does:** Server logs around encrypted routes are written with a fixed field set that cannot contain a payload, and a review checks the shape rather than the values.
- **Rules and edge cases:**
  - 1. Allowed fields: route, status, duration, principal id, request id, envelope version, and error code.
  - 2. Never logged: request bodies, response bodies, headers carrying credentials, query strings on vault routes.
  - 3. The logger takes the allowed fields as a typed object, so an arbitrary object cannot be passed and serialized.
  - 4. A scrub step runs on log lines matching vault route patterns and drops anything that looks like base64 of length above 40, as a second line of defense.
  - 5. A quarterly review samples 200 vault log lines and checks them against the field list, and the sample size and result are recorded.
  - 6. A failed review produces a fix and a re-sample of the same size.
- **Data:** log storage.
- **API and events:** the logger module.
- **UI:** none.
- **Repo placement:** `packages/core/src/logging/index.ts` (new or existing), `packages/core/src/logging/scrub.ts` (new).
- **Dependencies:** ENC-129, ENC-017, PRM-078.
- **Acceptance:**
  - [ ] Seven allowed fields.
  - [ ] Four prohibited kinds.
  - [ ] The logger is typed to the allowed set.
  - [ ] The scrub drops long base64.
  - [ ] The quarterly review records its sample.
  - [ ] A failure produces a fix and a re-sample.
- **Test plan:** unit test on the logger type, manual script (send a payload and inspect the log line).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `CRASH_REDACTION_RULES` (`packages/core/src/logging/scrub.ts:14`), `redactCrashText` (42), `vaultAnalyticsEvent` (34), `QUARTERLY_SAMPLE` (57). NOT BUILT: a support-facing view of them.
- **Arabic and RTL:** No interface text.

### ENC-145 Guiding a person to the recovery key

- **Parent / sub-features:** children ENC-145.1 (where to look), ENC-145.2 (no collection), ENC-145.3 (verify)
- **What it does:** Support helps a person find where they stored their recovery key without ever seeing it, and verification happens on the person's own screen.
- **Rules and edge cases:**
  - 1. The script lists the places a person commonly stores it: a password manager, a printed copy, a photo of the screen taken at setup (which the app does not recommend), and a note in a safe.
  - 2. Support never asks the person to read the key aloud, paste it into chat or send a photo.
  - 3. The person enters the key in their own app, and support only reads back whether the app accepted it, which the person reports.
  - 4. If the key is accepted, support confirms the next step is setting a new unlock method (ENC-061).
  - 5. If the key is rejected twice, the script moves to ENC-142 rather than asking for another attempt.
  - 6. The session record notes which step the person reached, without the key.
- **Data:** `support_sessions.actions`.
- **API and events:** audit `support.action`.
- **UI:** The checklist for support.
- **Repo placement:** `packages/core/src/support/recovery.ts`.
- **Dependencies:** ENC-142, ENC-061, ENC-102.
- **Acceptance:**
  - [ ] Four places are listed.
  - [ ] No collection of the key in any form.
  - [ ] Verification happens on the person's screen.
  - [ ] Success moves to a new unlock method.
  - [ ] Two rejections move to the reset path.
  - [ ] The session records the step only.
- **Test plan:** review of the script copy, manual script (walk the flow with a fixture).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/support/recovery.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no script. Nearest are `decodeCrockford` and `normalizeRecoveryInput` (`packages/core/src/private-vault/recovery-key.ts:46`, 68) and the security copy lane (`packages/core/src/i18n/catalogs/lanes/l5-security-vault.ts`).
- **Arabic and RTL:** The script is Arabic and the four places are a bulleted list of short nouns.

### ENC-146 Supporting a device that will not unlock

- **Parent / sub-features:** children ENC-146.1 (triage), ENC-146.2 (data check), ENC-146.3 (outcome)
- **What it does:** Support triages an unlock failure by the error code the app reports, and each code leads to one path rather than a general troubleshooting loop.
- **Rules and edge cases:**
  - 1. `locked` is not a fault and the script says so.
  - 2. `wrong_key` leads to the recovery key path (ENC-145) and to checking whether the person has a second device (ENC-108).
  - 3. `corrupt` leads to checking whether a restore or an interrupted write preceded it, and then to the reset path if the item cannot be opened.
  - 4. `unsupported_version` leads to updating the app, and the script says not to reset, since the data is intact.
  - 5. `missing_device_key` leads to the join or recovery path (ENC-124).
  - 6. `quota` is not an unlock fault and leads to the storage settings (ENC-126).
- **Data:** `support_sessions.actions`.
- **API and events:** none.
- **UI:** A code picker in the console that shows the matching script.
- **Repo placement:** `packages/core/src/support/recovery.ts`, `apps/web/src/app/(support)/`.
- **Dependencies:** ENC-120, ENC-124, ENC-126, ENC-145.
- **Acceptance:**
  - [ ] Six codes are mapped.
  - [ ] Each maps to exactly one path.
  - [ ] No general troubleshooting loop is offered.
  - [ ] The corrupt path checks for a restore.
  - [ ] Reset is never the first suggestion.
  - [ ] Quota is excluded from unlock faults.
- **Test plan:** manual script per code with fixtures, review of the script copy.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: `FREE_TRIES = 3`, `FIRST_WAIT_MS`, `MAX_WAIT_MS`, `WIPE_THRESHOLD = 15`, `BIOMETRIC_MAX_TRIES`, `initialAttemptState` (`packages/core/src/private-vault/unlock-attempts.ts:15`, 16, 17, 18, 19, 34). NOT BUILT: triage.
- **Arabic and RTL:** The code picker shows codes in Latin and the matching script in Arabic.

### ENC-147 A person's own check before contacting support

- **Parent / sub-features:** children ENC-147.1 (self-check), ENC-147.2 (result), ENC-147.3 (share)
- **What it does:** The support screen runs a short local check that answers the most common causes without involving anyone, and the result can be shared as part of a bundle.
- **Rules and edge cases:**
  - 1. Checks: vault exists, unlock method present, recovery key confirmed or skipped, ceremony steps completed, last error code, storage headroom, app version.
  - 2. Each check shows pass, fail or unknown with one line, and a fail shows the matching action from ENC-146.
  - 3. The check reads local state only and makes no network call.
  - 4. The result can be copied as text and included in a diagnostics bundle (ENC-141).
  - 5. The check never asks for a passphrase and never touches ciphertext.
  - 6. A test asserts the check performs no network request.
- **Data:** local state.
- **API and events:** none.
- **UI:** The check list on the support screen.
- **Repo placement:** `apps/web/src/app/(settings)/support/`, `packages/core/src/support/selfcheck.ts` (new).
- **Dependencies:** ENC-141, ENC-146, ENC-109.
- **Acceptance:**
  - [ ] Seven checks.
  - [ ] Each shows one of three states with one line.
  - [ ] No network call.
  - [ ] The result is copyable.
  - [ ] No passphrase is requested.
  - [ ] The no-network test exists.
- **Test plan:** the no-network test in CI, manual script (run the check on a healthy and a broken install).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: a self-check - `runHealthCheck` (`packages/core/src/vault/health.ts`), imported by `apps/web/src/components/VaultHealthStudio.tsx:16` and rendered by the page `apps/web/app/vault-health/page.tsx:4`. NOT BUILT: a check that names support or the recovery key.
- **Arabic and RTL:** The three states are three fixed Arabic words and each line fits one row.

### ENC-148 Support scripts are versioned with the app

- **Parent / sub-features:** children ENC-148.1 (version), ENC-148.2 (review), ENC-148.3 (drift)
- **What it does:** The support scripts live in the repository next to the error codes they reference, so a code change and its script change ship together.
- **Rules and edge cases:**
  - 1. Scripts live in `packages/core/src/support/scripts/` and reference error codes by name, not by string.
  - 2. A pull request that adds or renames a code must update the scripts, and a test asserts every code has a script entry.
  - 3. The script text shown to a person is in the i18n catalog, and the internal checklist is in the same folder for review.
  - 4. A change to a script that alters what a person is told is reviewed with the security copy rule (ENC-089).
  - 5. The console shows the script version it used, so a later review can tell which text a person saw.
  - 6. The test fails on an orphan script that references a code that no longer exists.
- **Data:** no table.
- **API and events:** none.
- **UI:** The script version in the console footer.
- **Repo placement:** `packages/core/src/support/scripts/` (new), tests `packages/core/tests/support-scripts.test.ts` (new).
- **Dependencies:** ENC-120, ENC-146, ENC-089.
- **Acceptance:**
  - [ ] Scripts sit next to the codes.
  - [ ] Codes are referenced by name.
  - [ ] The coverage test exists.
  - [ ] Person-facing text is in the catalog.
  - [ ] The console shows the script version.
  - [ ] Orphan scripts fail the test.
- **Test plan:** the coverage test in CI, manual script (rename a code and watch the test fail).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/support/scripts/index.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no scripts in the repo. Nearest is the copy that does ship with the app (`packages/core/src/i18n/catalogs/lanes/l5-security-vault.ts`).
- **Arabic and RTL:** The script version is a number and a date, both direction neutral.

### ENC-149 What support may never be asked to do

- **Parent / sub-features:** children ENC-149.1 (list), ENC-149.2 (refusal), ENC-149.3 (escalation)
- **What it does:** A short list of requests is refused by policy even when a workspace owner asks, and the refusal is documented so a support person is not put in the position of deciding.
- **Rules and edge cases:**
  - 1. Refused: revealing a member's vault contents, resetting a member's vault without their confirmation, sharing a member's recovery key, disabling a member's app lock, and reading a member's local diagnostic log without their action.
  - 2. The refusal is the same sentence for an owner and for a member, so a support person never has to judge who is asking.
  - 3. An owner request that would need one of these is routed to the product's documented path, such as the break-glass entry (PRM-144) for audit data, which does not include vault contents.
  - 4. A support person who is pressured to break the rule has a named escalation route, and using it is not a failure.
  - 5. The list appears in the support handbook and in the console footer link.
  - 6. A repeated request from the same account is recorded, so a pattern is visible without naming the requester to anyone outside support.
- **Data:** `support_sessions.actions`.
- **API and events:** audit `support.refused`.
- **UI:** The refusal sentence and the console footer link.
- **Repo placement:** `packages/core/src/support/session.ts`, `apps/web/src/app/(support)/`.
- **Dependencies:** ENC-140, ENC-143, PRM-144.
- **Acceptance:**
  - [ ] Five refusals.
  - [ ] One sentence for everyone.
  - [ ] The documented alternative is named per case.
  - [ ] An escalation route exists.
  - [ ] The list is in the handbook and the console.
  - [ ] Repeated requests are recorded.
- **Test plan:** review of the handbook copy, manual script (open the console footer link).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/support/session.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no policy. Nearest is `GuardRole` (`packages/core/src/permissions/guard.ts:9`), which has no support value to grant.
- **Arabic and RTL:** The refusal sentence is Arabic and does not vary by role.
