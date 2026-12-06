# 27.101 Logs that must not hold secrets

**Baseline recheck, 2026-12-05, main 02520e002e:** 4 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/components/LogRedactionAudit.tsx` exists and the import graph reaches it; `apps/web/tests/api-helpers.test.ts` imports it; not driven in a browser.

The product keeps logs. These entries say what a log may contain and how a secret is kept out of it.

### ENC-1000 A log line names an item and never its value

- **Parent / sub-features:** children ENC-1001 (rule), ENC-1005 (traces), ENC-1009 (limits)
- **What it does:** A log line may carry an item id, an action, a person id, and a time, and it may not carry a field value.
- **Rules and edge cases:**
  - 1. The allowed fields are the item id, the action, the person id, the time, and a result code.
  - 2. A field value, a file name, and a note are not logged anywhere.
  - 3. A test asserts that a log line for a reveal has no value.
  - 4. The rule is enforced by the log call's own signature, which takes no free text, so a caller cannot pass a value by accident.
  - 5. A test asserts that the log call has no free text parameter.
  - 6. An error from a service is logged as a code and not as its message, since a message can echo a request body.
  - 7. The limits say that a log without values is still a record of who did what and when, which is what a review needs.
- **Data:** none new.
- **API and events:** none.
- **UI:** A small audit screen at `/settings/log-redaction` showing which log fields are redacted and why.
- **Repo placement:** `packages/core/src/vault/logs.ts` (new).
- **Dependencies:** ENC-560, ENC-700, ENC-1001.
- **Acceptance:**
  - [x] Five fields are allowed.
  - [x] Values and names are not logged.
  - [x] The reveal test exists.
  - [x] The signature prevents free text.
  - [x] The signature test exists.
  - [x] Service errors log a code.
  - [x] The review value limit is stated.
- **Test plan:** a log scan test, a signature test, a copy review.
- **Sources:** our design.
- **Baseline:** AS-BUILT. `packages/core/src/vault/logs.ts` holds the five allowed fields, `logLine` (whose parameter is those five and nothing else, with extra keys dropped at runtime), `revealLogLine`, `errorCode` (a code, never a message), the debug line and its one hour, and `logPolicy()`. `GET /api/vault/log-policy` serves that policy and `/settings/log-redaction` renders it in en and ar. Tests: 7 core (including the `@ts-expect-error` signature test and the reveal line with no value) and 1 API. The server's route error path calls it: `withRoute` in `apps/web/src/lib/api.ts` logs the path, the action, the actor, the time and `errorCode(err)`, and a test proves the error message never reaches the log. Still open: other writers (background jobs, the vault worker) must use `logLine` rather than their own console calls.
- **Arabic and RTL:** The help text is Arabic.

### ENC-1001 A debug log that a person turns on

- **Parent / sub-features:** parent ENC-1000
- **What it does:** A person can turn on a debug log for their own device, and it still carries no values.
- **Rules and edge cases:**
  - 1. The debug log adds timing and state names to the five fields and nothing else.
  - 2. It is per device and turns itself off after one hour, which is our number.
  - 3. A test asserts that the debug log has no value field.
  - 4. The person can read and clear their own debug log from the settings screen.
  - 5. The log is never uploaded by the product, and the person can copy it themselves if they choose (ENC-890).
  - 6. Turning it on shows one line saying that the log holds no secrets by design.
  - 7. The limits say that a debug log helps a support question and cannot show the content that caused it.
- **Data:** none new.
- **API and events:** none.
- **UI:** The setting.
- **Repo placement:** `packages/core/src/vault/logs.ts` (new).
- **Dependencies:** ENC-1000, ENC-884, ENC-890.
- **Acceptance:**
  - [ ] Only timing and states are added.
  - [ ] It is per device and lasts an hour.
  - [ ] The no value test exists.
  - [ ] The person can read and clear it.
  - [ ] Nothing is uploaded.
  - [ ] The line appears.
  - [ ] The support limit is stated.
- **Test plan:** a log scan test, a setting test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a debug line exists with its own two fields and a one hour lifetime (`packages/core/src/vault/logs.ts:28,36,64`); there is no switch a person turns on.
- **Arabic and RTL:** The setting is Arabic.

### ENC-1002 A crash report

- **Parent / sub-features:** parent ENC-1000
- **What it does:** A crash report carries a stack trace with addresses and function names and no memory content, and it is sent only if the person chooses.
- **Rules and edge cases:**
  - 1. The report has the app version, the platform, the stack, and a random session id, and nothing else.
  - 2. It is offered once per crash and not sent automatically.
  - 3. A test asserts that a crash report holds no item id and no value.
  - 4. The person sees the report's text before sending.
  - 5. The product does not attach the item that was open, since the item id is content-adjacent.
  - 6. A declined report is not stored on the device beyond the crash itself.
  - 7. The limits say that a stack trace can name a function and not a value, and the person's review is the last check.
- **Data:** none new.
- **API and events:** the crash report sent event.
- **UI:** The report screen.
- **Repo placement:** `packages/core/src/vault/logs.ts` (new).
- **Dependencies:** ENC-1000, ENC-884, ENC-1001.
- **Acceptance:**
  - [ ] Four fields only.
  - [ ] Sending is a choice.
  - [ ] The no value test exists.
  - [ ] The text is shown first.
  - [ ] No item is attached.
  - [ ] A decline stores nothing.
  - [ ] The review limit is stated.
- **Test plan:** a report scan test, a choice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/vault/logs.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing produces a crash report; `errorCode` (`logs.ts:74`) reduces an error to a code and stops there.
- **Arabic and RTL:** The screen is Arabic.

### ENC-1003 A log that a support person reads

- **Parent / sub-features:** parent ENC-1000; children PRM-480
- **What it does:** Support can read a person's logs only with the person's consent for that session, and the logs hold no values to see.
- **Rules and edge cases:**
  - 1. The person grants a support session, and the grant names the log range (PRM-480).
  - 2. The session records what support read, per the support rule (PRM-481).
  - 3. A test asserts that a log read needs the consent.
  - 4. Support sees the five fields and the debug additions and no content.
  - 5. The consent ends when the session ends and does not persist.
  - 6. A person can revoke a session at any time, and the log read stops at once.
  - 7. The limits say that a log read cannot answer what a secret was, and the person's own description is what support needs.
- **Data:** none new.
- **API and events:** the log access granted event.
- **UI:** The consent screen.
- **Repo placement:** `packages/core/src/vault/logs.ts` (new).
- **Dependencies:** ENC-1000, PRM-480, PRM-481.
- **Acceptance:**
  - [ ] Consent is required.
  - [ ] The read is recorded.
  - [ ] The consent test exists.
  - [ ] No content is visible.
  - [ ] Consent ends with the session.
  - [ ] Revocation stops it.
  - [ ] The cannot answer limit is stated.
- **Test plan:** a consent test, a revocation test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the policy a support person would read exists and is served (`logs.ts:91,94`; `apps/web/src/server/handlers/vault/log-policy/route.ts:12`); no reader of log lines exists.
- **Arabic and RTL:** The screen is Arabic.

### ENC-1004 A log that holds a search query

- **Parent / sub-features:** parent ENC-1000
- **What it does:** A search query is not logged as text, and the log records only that a search happened and how many results it returned.
- **Rules and edge cases:**
  - 1. The log line carries a count and no query text, since a query can contain a secret's name.
  - 2. A test asserts that a search log line has no query.
  - 3. The product's search index holds encrypted names, so the server sees no query either (ENC-560).
  - 4. A slow query record carries the count and the time and no text.
  - 5. The help says that a search is not logged, so a person can search for a name without it becoming a record.
  - 6. A support session does not reveal past queries, since none are stored.
  - 7. The limits say that a search's own effect on the index is outside the log rule, and the index is encrypted.
- **Data:** none new.
- **API and events:** none.
- **UI:** The help line.
- **Repo placement:** `packages/core/src/vault/logs.ts` (new).
- **Dependencies:** ENC-1000, ENC-560, ENC-991.
- **Acceptance:**
  - [ ] No query text is logged.
  - [ ] The no query test exists.
  - [ ] The index is encrypted.
  - [ ] Slow query records hold a count.
  - [ ] The help says so.
  - [ ] Support sees no queries.
  - [ ] The index limit is stated.
- **Test plan:** a log scan test, a help test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/vault/logs.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing logs a search query; `REDACTED_FIELDS` (`logs.ts:39`) names what may never appear in a line.
- **Arabic and RTL:** The line is Arabic.

### ENC-1005 What a log keeps out by construction

- **Parent / sub-features:** parent ENC-1000
- **What it does:** The log module has no function that accepts a value, so a future caller cannot log one without changing the module's own interface.
- **Rules and edge cases:**
  - 1. The module exports a fixed set of calls, one per action, and each takes ids and codes only.
  - 2. A new action needs a new call, which is a change a reviewer sees.
  - 3. A test asserts that every exported call has no string parameter other than an id or a code.
  - 4. A caller that needs to log free text has no path, and the module's help says why.
  - 5. The rule is checked in the build, so a new call with a text parameter fails the test suite.
  - 6. The error path logs a code from a fixed list, so a service message cannot reach a log.
  - 7. The limits say that construction is a stronger guard than a review, and a future change can still weaken it.
- **Data:** none new.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/logs.ts` (new).
- **Dependencies:** ENC-1000, ENC-1001, ENC-1002.
- **Acceptance:**
  - [ ] Calls are fixed per action.
  - [ ] A new action is a visible change.
  - [ ] The signature test exists.
  - [ ] No free text path exists.
  - [ ] The build checks it.
  - [ ] Errors use a fixed code list.
  - [ ] The future change limit is stated.
- **Test plan:** a signature test, a build test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `logLine` takes only the five fields and drops extra keys at runtime (`logs.ts:16,53`), and the open half is ENC-1000's: other writers still call their own console.
- **Arabic and RTL:** The help is Arabic.

### ENC-1006 A log on a shared device

- **Parent / sub-features:** parent ENC-1000; children ENC-880
- **What it does:** On a shared device the log is cleared by the clear action, and the debug log cannot be turned on.
- **Rules and edge cases:**
  - 1. The clear action removes the device's logs, per the clear rule (ENC-885).
  - 2. The debug log is refused while the shared setting is on, since a debug log on a shared device is a record someone else can read.
  - 3. A test asserts that the debug setting is refused.
  - 4. The refusal names the shared setting.
  - 5. The log still records the five fields, since an audit of the device's use is useful.
  - 6. Turning the shared setting off does not bring back a cleared log.
  - 7. The limits say that a shared device's log can name who used it, and the clear action is the person's own step.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal.
- **Repo placement:** `packages/core/src/vault/logs.ts` (new).
- **Dependencies:** ENC-1000, ENC-885, ENC-881.
- **Acceptance:**
  - [ ] The clear removes logs.
  - [ ] The debug log is refused.
  - [ ] The refusal test exists.
  - [ ] The setting is named.
  - [ ] The five fields still record.
  - [ ] No log returns after a clear.
  - [ ] The who used it limit is stated.
- **Test plan:** a refusal test, a clear test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/vault/logs.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; `logs.ts` takes no shared-device input.
- **Arabic and RTL:** The refusal is Arabic.

### ENC-1007 A log that outlives its purpose

- **Parent / sub-features:** parent ENC-1000
- **What it does:** The device log keeps a stated number of days and drops the oldest, and the server keeps the audit lines per their own rule.
- **Rules and edge cases:**
  - 1. The device log keeps thirty days, which is our number, and the oldest lines drop first.
  - 2. The server's audit lines follow the audit rule's own retention (PRM-460).
  - 3. A test asserts that a line older than thirty days is gone from the device.
  - 4. The drop is by age and not by count, so a busy day does not erase a quiet one.
  - 5. The person can clear the device log early (ENC-1001).
  - 6. The drop is not announced, since a log is not a record a person relies on.
  - 7. The limits say that the device log is short and the audit lines are the durable record.
- **Data:** none new.
- **API and events:** none.
- **UI:** The settings line.
- **Repo placement:** `packages/core/src/vault/logs.ts` (new).
- **Dependencies:** ENC-1000, PRM-460, ENC-1001.
- **Acceptance:**
  - [ ] Thirty days is stated.
  - [ ] Audit retention is separate.
  - [ ] The age test exists.
  - [ ] The drop is by age.
  - [ ] An early clear works.
  - [ ] The drop is silent.
  - [ ] The durable record limit is stated.
- **Test plan:** an age test, a clear test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a debug line already has a lifetime (`logs.ts:36`, one hour) and the access log a ninety day retention (`private-vault/access-log.ts:29`); a log line itself has no retention.
- **Arabic and RTL:** The line is Arabic.

### ENC-1008 A log that a person asks to see

- **Parent / sub-features:** parent ENC-1000
- **What it does:** A person can read their own device log in the app, and the view names the five fields in plain words.
- **Rules and edge cases:**
  - 1. The view lists the lines newest first with the action in plain words.
  - 2. The view offers a copy of the whole log as text, per the copy rule (ENC-890).
  - 3. A test asserts that the view's copy carries no value.
  - 4. The view is available with no unlock, since a log holds no secrets.
  - 5. A person sees their own device's log and not another device's, since the log is local.
  - 6. The plain words come from a fixed list, so a new action needs a new word and the build catches a missing one.
  - 7. The limits say that a device log answers what happened on that device and not across devices.
- **Data:** none new.
- **API and events:** none.
- **UI:** The log view.
- **Repo placement:** `packages/core/src/vault/logs.ts` (new).
- **Dependencies:** ENC-1000, ENC-890, ENC-1007.
- **Acceptance:**
  - [ ] Lines are newest first.
  - [ ] A copy is offered.
  - [ ] The copy test exists.
  - [ ] No unlock is needed.
  - [ ] Only the own device appears.
  - [ ] The words are from a fixed list.
  - [ ] The device only limit is stated.
- **Test plan:** a view test, a copy test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the policy is served and rendered (`apps/web/src/server/handlers/vault/log-policy/route.ts:12`; `apps/web/src/components/LogRedactionAudit.tsx:35`); no view of the log lines themselves.
- **Arabic and RTL:** The view is Arabic.

### ENC-1009 What a log cannot promise

- **Parent / sub-features:** parent ENC-1000
- **What it does:** The limits are stated, because a log looks like a full account of what happened.
- **Rules and edge cases:**
  - 1. It cannot show a value, a name, or a query, by design.
  - 2. It cannot show a crash's memory content or the item that was open.
  - 3. It cannot show what another device did, since the log is local.
  - 4. It cannot keep a line past thirty days on the device.
  - 5. It cannot be a substitute for the audit lines, which are the durable record.
  - 6. It cannot keep a secret out of a platform log the product does not write.
  - 7. Nothing here weakens a permission check, and a conflict between a useful log and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the log help.
- **Repo placement:** `packages/core/src/vault/logs.ts` (new).
- **Dependencies:** ENC-1000, ENC-1004, ENC-1007.
- **Acceptance:**
  - [ ] The no value limit is stated.
  - [ ] The crash limit is stated.
  - [ ] The device limit is stated.
  - [ ] The retention limit is stated.
  - [ ] The audit limit is stated.
  - [ ] The platform log limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/vault/logs.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no limits copy for a log.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
