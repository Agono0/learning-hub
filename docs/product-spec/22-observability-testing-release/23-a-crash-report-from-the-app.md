# 22.23 A crash report from the app itself

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-2201..2208 (the worker that receives a report) and REL-1501..1508 (support and access review). Grounded in `apps/worker/src/telemetry.ts` (the report schema with `crashPlatformSchema` of `android`, `windows`, `web` and `other`; `CRASH_LIMITS` of 120 characters for the error name, 2000 for the message, 16000 for the stack, 200 for the component, 64 for the app version and the device ABI, 50 breadcrumbs of 500 characters, and a 64KB streamed body cap; the per-IP rate limit; and the issue-per-fingerprint behaviour), and in `apps/worker/src/signed-request.ts` for the anonymous case. The worker side is REL-2205 and REL-2204; this file is the client side: what the app sends, when it asks, and what it never includes.

### REL-2501 A report is sent after a crash, and the person is told once

- **Parent / sub-features:** REL-2205, area 22. Children REL-2502 (contents), REL-2504 (consent).
- **What it does:** After a crash the app offers to send a report, and it says what will be sent rather than sending silently.
- **Rules and edge cases:**
  - 1. A crash is detected on the next start or at the moment it happens where the platform allows, and the app shows one screen about it.
  - 2. The screen states that a report would help, what it contains, and offers send and not now, with no pre-ticked consent.
  - 3. The report is sent once per crash, and a crash that repeats is grouped by the worker's fingerprint rather than sending a second report for the same instance.
  - 4. The screen appears once per crash and not on every launch.
  - 5. A person who chooses not now is not asked again for that crash.
  - 6. The send action does not require an account, and the report carries no account id.
  - 7. A crash during onboarding is handled the same way, with the screen after onboarding rather than in the middle of it.
  - 8. A test crashes the app in a harness and asserts one screen, one send, and no second prompt on relaunch.
- **Data:** none stored before sending.
- **API and events:** the report post. Events: `crash.detected`, `crash.report.sent` (`new`).
- **UI:** the crash screen.
- **Repo placement:** `apps/web/src/` (new work), client for `apps/worker/src/telemetry.ts` (exists).
- **Dependencies:** REL-2205.
- **Acceptance:**
  - [ ] One screen per crash with what is sent.
  - [ ] No pre-ticked consent.
  - [ ] One send per crash instance.
  - [ ] No account id is attached.
- **Test plan:** the one-screen test; a no-repeat-prompt test; a no-account-id test.
- **Sources:** `apps/worker/src/telemetry.ts:11` (`crashPlatformSchema`), `:14` (`CRASH_LIMITS`).
- **Baseline:** `[x]` `crashScreenDecision` and `mayBuildReport` in `packages/core/src/crash-client`: one screen per crash, deferred during onboarding, no pre-ticked consent. `[ ]` no screen, crash detection or harness test exists.
- **Arabic and RTL:** The screen is written in both languages and the buttons read as verbs.

### REL-2502 What the report contains, and what it does not

- **Parent / sub-features:** REL-2501. Children REL-2503 (size).
- **What it does:** The report holds the error and the context needed to reproduce it, and it holds nothing about what the person was doing.
- **Rules and edge cases:**
  - 1. It holds the error name, the message, the stack, the component, the app version, the platform and the device ABI, each within the bounds in `CRASH_LIMITS`.
  - 2. It holds up to 50 breadcrumbs of up to 500 characters each, and breadcrumbs are the app's own state labels rather than the person's content.
  - 3. It holds no note text, card text, message body, search query, file name or email address.
  - 4. It holds no account id, no device identifier beyond the ABI, and no location.
  - 5. A field over its bound is refused at the worker rather than truncated, per REL-2204, so the client trims to the bound before sending.
  - 6. The client applies the same normalization the worker applies, so a message with an id in it is stripped before it leaves the device.
  - 7. The screen lists the field names in the person's words, so "what is sent" is checkable rather than a promise.
  - 8. A test builds a report from a crash with a card text in scope and asserts the text is absent from the payload.
- **Data:** none.
- **API and events:** the report post.
- **UI:** the field list on the crash screen.
- **Repo placement:** `apps/web/src/` (new work) with `apps/worker/src/telemetry.ts` (exists).
- **Dependencies:** REL-2501.
- **Acceptance:**
  - [ ] The field set matches the schema and its bounds.
  - [ ] No content and no identifier is included.
  - [ ] The client normalizes before sending.
  - [ ] The field list is shown in plain words.
- **Test plan:** the content-absent test; a bounds test; a normalization test.
- **Sources:** `apps/worker/src/telemetry.ts:14` (`CRASH_LIMITS`), `:186` (`normalizeMessage`).
- **Baseline:** `[x]` `buildReport` (allow list, bounds, identifier stripping), `REPORT_FIELDS` and the field labels in English and Arabic; a worker test asserts the limits equal `CRASH_LIMITS`. `[ ]` no screen lists them yet.
- **Arabic and RTL:** The field list mirrors; a Latin field name sits inside the Arabic sentence without breaking it.

### REL-2503 The size of a report and a slow connection

- **Parent / sub-features:** REL-2502. Children REL-2505.
- **What it does:** A report is small enough to send on a bad connection, and one that cannot be sent is kept or dropped with a stated rule rather than retried forever.
- **Rules and edge cases:**
  - 1. The whole body is capped at 64KB by the worker, and the client refuses to build a larger one by trimming the stack and the breadcrumbs in that order.
  - 2. A report is sent with a short timeout and one retry, and a second failure drops it with a stated rule.
  - 3. A dropped report is counted locally, and the count is shown to the person only if they open the diagnostics screen.
  - 4. No report is queued for days, and a queued report older than a stated period (`proposal`: 24 hours) is dropped rather than sent late.
  - 5. A report is never sent over a metered connection if the person has set the app to avoid it, and the screen says the report was not sent for that reason.
  - 6. Sending a report never blocks the app from starting, and the app is usable while it happens.
  - 7. A test sends with a timeout and asserts one retry and then a drop, and a test asserts a 65KB body is trimmed before sending.
  - 8. A test sets the metered restriction and asserts no send and the stated reason.
- **Data:** a small local queue with a cap (`new`).
- **API and events:** the report post. Events: `crash.report.dropped` (`new`).
- **UI:** the diagnostics count.
- **Repo placement:** `apps/web/src/` (new work).
- **Dependencies:** REL-2502.
- **Acceptance:**
  - [ ] The body is capped and trimmed in the stated order.
  - [ ] One retry, then a drop.
  - [ ] An old queued report is dropped.
  - [ ] The metered restriction is respected with a reason.
- **Test plan:** the timeout-and-drop test; a trim test; a metered test.
- **Sources:** `apps/worker/src/telemetry.ts:27` (`bodyBytes`), `apps/worker/src/body.ts` (`readBytesCapped`).
- **Baseline:** `[x]` `buildReport` trims the stack, then breadcrumbs, to 64 KB; `decideSend` retries once, drops after the hold period and skips a metered connection. `[ ]` no sender uses it yet.
- **Arabic and RTL:** The reason is written in both languages and mirrors.

### REL-2504 A person who never wants to send reports

- **Parent / sub-features:** REL-2501, REL-2503.
- **What it does:** Sending is optional, the choice can be turned off for good, and turning it off does not degrade the app.
- **Rules and edge cases:**
  - 1. The choice is off unless the person chooses send for that crash, and there is no standing auto-send.
  - 2. A setting turns the crash screen off entirely, and with it on the app shows nothing about a crash.
  - 3. The setting does not affect the local diagnostics screen, which still counts dropped and unsent reports.
  - 4. Turning the setting off does not disable any feature, and nothing is gated behind reporting.
  - 5. The setting is one line in the diagnostics screen, per REL-2107, and not buried in a consent list.
  - 6. A person who turned it off can turn it back on, and the change takes effect for the next crash.
  - 7. A test sets the choice off and crashes the app and asserts no screen and no network call.
  - 8. A test asserts every other feature works with the choice off, by running the smoke path.
- **Data:** the settings row.
- **API and events:** none.
- **UI:** the setting.
- **Repo placement:** `apps/web/src/` (new work).
- **Dependencies:** REL-2503.
- **Acceptance:**
  - [ ] No standing auto-send exists.
  - [ ] The setting removes the screen and the call.
  - [ ] Local counts still work.
  - [ ] No feature is gated.
- **Test plan:** the off-and-crash test; a smoke-path test; a setting-position test.
- **Sources:** REL-2107 (the diagnostics screen), our design.
- **Baseline:** `[x]` `crashScreenDecision` shows nothing when the screen is off, and `decideSend` skips. `[ ]` no diagnostics setting or smoke test exists.
- **Arabic and RTL:** The setting mirrors and reads as one sentence.

### REL-2505 A crash on a device with no network

- **Parent / sub-features:** REL-2504, REL-2503.
- **What it does:** A crash while offline produces a report that is either held briefly or dropped, and the app never claims a report was sent when it was not.
- **Rules and edge cases:**
  - 1. With no network, the screen offers to keep the report for the stated period and send it later, and states the period.
  - 2. The person can decline the hold, and the report is discarded.
  - 3. A held report is sent on the next start with a network, once, and the person is not asked again.
  - 4. A held report that expires is dropped and the count is recorded locally.
  - 5. The app never says "report sent" unless the worker answered with success, and a refusal is stated as a refusal.
  - 6. A refusal because of the rate limit, per REL-2205, is stated as "not recorded" rather than as a network problem.
  - 7. A test crashes offline, holds, restores the network and asserts exactly one send.
  - 8. A test simulates a rate-limit refusal and asserts the stated message and no retry.
- **Data:** the local queue from REL-2503.
- **API and events:** the report post.
- **UI:** the offline offer and the refusal message.
- **Repo placement:** `apps/web/src/` (new work).
- **Dependencies:** REL-2504.
- **Acceptance:**
  - [ ] The hold period is stated.
  - [ ] One send after the network returns.
  - [ ] No false success message.
  - [ ] A rate-limit refusal is distinguished.
- **Test plan:** the offline-hold test; a rate-limit message test; an expiry test.
- **Sources:** `apps/worker/src/telemetry.ts` (the per-IP limit), REL-2205.
- **Baseline:** `[x]` `decideSend`, `nextAfterHold` and `interpretResponse`: a held report is sent once, a rate limit is stated as not recorded with no retry. `[ ]` no offline harness test exists.
- **Arabic and RTL:** The messages are written in both languages and state the period as a duration.

### REL-2506 What the person is told about a report they sent

- **Parent / sub-features:** REL-2505, REL-1501.
- **What it does:** A person who sends a report can quote something afterwards, and is not promised a fix or a reply.
- **Rules and edge cases:**
  - 1. A sent report returns a fingerprint reference and the time, and the app stores it locally for the person to quote.
  - 2. The reference is the same fingerprint the worker computes, so support can find the issue, per REL-2205.
  - 3. The app states that sending a report does not create a support ticket and does not promise a reply.
  - 4. A person who wants an answer uses the support path in REL-1507, and the crash screen says so in one line.
  - 5. The reference contains no personal data and can be shared safely.
  - 6. A report is not linked to an account, so support cannot look it up by account and asks for the reference, per REL-2308.
  - 7. A test sends a report and asserts a reference is shown and stored, and a test asserts the no-ticket line is present.
  - 8. A test asserts the reference matches the fingerprint the worker returns.
- **Data:** a local reference list with a cap (`new`).
- **API and events:** the report post response.
- **UI:** the reference and the support line.
- **Repo placement:** `apps/web/src/` (new work).
- **Dependencies:** REL-2505, REL-1501.
- **Acceptance:**
  - [ ] A reference and time are returned.
  - [ ] The reference is the worker's fingerprint.
  - [ ] No ticket or reply is promised.
  - [ ] The support route is one line away.
- **Test plan:** the reference-match test; a no-ticket-line test; a cap test.
- **Sources:** `apps/worker/src/telemetry.ts:209` (`computeCrashFingerprint`), REL-2308.
- **Baseline:** `[x]` `interpretResponse` returns the worker fingerprint as the reference, and the no-ticket and support lines exist in English and Arabic. `[ ]` no local store of references exists.
- **Arabic and RTL:** The reference stays Latin inside the sentence and the line mirrors.

### REL-2507 A crash in a language the report does not carry

- **Parent / sub-features:** REL-2506, REL-2502.
- **What it does:** The report is sent in one language, and the person's own words are not required to file it.
- **Rules and edge cases:**
  - 1. The report's error name and message are whatever the runtime produced, and the app does not translate them.
  - 2. The person's own account is not part of the report, and if they want to add one they use the support path, per REL-2506.
  - 3. The crash screen is written in the person's language even when the error text is in another, and the two are visually separated.
  - 4. An error message in Arabic is sent as it is, and the worker's normalization keeps it readable rather than mangling the script.
  - 5. Breadcrumbs are labels from the app, so they are in the app's own language and are marked as such.
  - 6. The screen states that the error text may be in another language, so a person is not confused by a mixed screen.
  - 7. A test builds a report from an Arabic error message and asserts the message survives to the payload.
  - 8. A test asserts the crash screen's own text is localized and the error block is not translated.
- **Data:** none.
- **API and events:** none.
- **UI:** the crash screen's two blocks.
- **Repo placement:** `apps/web/src/` (new work).
- **Dependencies:** REL-2506.
- **Acceptance:**
  - [ ] Error text is untranslated and separated.
  - [ ] The screen is localized.
  - [ ] Arabic error text survives normalization.
  - [ ] Breadcrumbs are marked as app labels.
- **Test plan:** the Arabic-message test; a localization test; a separation test.
- **Sources:** `apps/worker/src/telemetry.ts:186` (`normalizeMessage`), REL-2502.
- **Baseline:** `[x]` `buildReport` keeps an Arabic message intact, and `crashCopy` returns localised screen text with a separate error-text note. `[ ]` no screen separates the error block yet.
- **Arabic and RTL:** The error block keeps its own direction and the screen text mirrors around it.

### REL-2508 What a crash report cannot do

- **Parent / sub-features:** REL-2507.
- **What it does:** The file states the limits, so nobody treats a report as a bug that is now being fixed.
- **Rules and edge cases:**
  - 1. A report is not a ticket, per REL-2506, and it does not create a promise, a deadline or a notification when it is fixed.
  - 2. It does not carry the steps that led to the crash, because no interaction trail is recorded, per REL-2308.
  - 3. It cannot be filed for a problem that is not a crash, and a wrong answer or a missing feature is a support message instead.
  - 4. It is not a way to reach a person, and nobody replies to it.
  - 5. It does not identify the person who sent it, which is the same property that makes it safe to send, per REL-2308.
  - 6. It cannot be edited or withdrawn after sending, and the app says so before the send action.
  - 7. It is not sent when the person's setting is off, per REL-2504, and the file states that this means some crashes are never known.
  - 8. A test asserts no reply path exists on the reference, and a test asserts the send screen states that a report cannot be withdrawn.
- **Data:** none.
- **API and events:** none.
- **UI:** the send screen's statement.
- **Repo placement:** `apps/web/src/` (new work).
- **Dependencies:** REL-2507.
- **Acceptance:**
  - [ ] No ticket, promise or reply exists.
  - [ ] No steps are carried.
  - [ ] No withdrawal after sending.
  - [ ] The gaps are stated.
- **Test plan:** the no-reply test; a withdrawal-statement test; a setting-off gap review.
- **Sources:** REL-2308, REL-2506.
- **Baseline:** `[x]` the cannot-withdraw and no-ticket lines in `CRASH_COPY`, English and Arabic. `[ ]` no screen shows them before the send action.
- **Arabic and RTL:** The statement is written in both languages and reads as plain sentences.
