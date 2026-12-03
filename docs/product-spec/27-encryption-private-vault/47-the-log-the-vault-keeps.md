# 27.47 The log the vault keeps on the device

A vault needs to be diagnosable without becoming a transcript. These entries set what the local log holds, for how long, and who can read it.

### ENC-460 What the local log may contain

- **Parent / sub-features:** children ENC-461 (redaction), ENC-462 (retention), ENC-463 (export), ENC-469 (limits)
- **What it does:** The local log holds events, codes, sizes, and timings, and never content, titles, names, or keys.
- **Rules and edge cases:**
  - 1. The allowed fields are a timestamp, an event code, a size, a duration, a state name, and a workspace id.
  - 2. Forbidden: item titles, bodies, comments, file names, person names, email addresses, keys, PINs, and record values such as a DNS token.
  - 3. A workspace id appears as a short hash rather than the raw id, so a log shared in a chat reveals no account.
  - 4. The log is written through one logger that takes the allowed fields as typed arguments, so a caller cannot pass a free string.
  - 5. A test asserts that the logger's type has no string field other than the event code and the state name.
  - 6. An error message from a platform API is stored as its code, not its text, because platform text can quote content.
  - 7. The log never contains a URL with a query string, because a query string can carry a token.
- **Data:** a typed logger and an allow list of event codes.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/logs.ts` (existing).
- **Dependencies:** ENC-170, ENC-461.
- **Acceptance:**
  - [ ] The six allowed fields are the only ones.
  - [ ] The forbidden list is enforced by type.
  - [ ] Workspace ids are hashed.
  - [ ] One logger writes the log.
  - [ ] The type test exists.
  - [ ] Platform errors store a code only.
  - [ ] No query strings are logged.
- **Test plan:** a type level test, a scan test over a generated log for forbidden patterns.
- **Sources:** our design.
- **Baseline:** `[~]` the line shape is built and nothing persists it: `packages/core/src/vault/logs.ts` holds `LOG_FIELDS` (item id, action, actor id, time, result code) at `:16`, `logLine` at `:53`, which takes those five and drops any other key a caller passes, `errorCode` at `:74`, which logs a code and never a message, and `REDACTED_FIELDS` at `:39`, naming value, file name, note, body and message with a reason key for each. `logPolicy` at `:94` serves all of it at `GET /api/vault/log-policy` (`apps/web/src/server/handlers/vault/log-policy/route.ts`), and `urlIsLoggable` at `:226` refuses a URL that carries a query, because a query is where a value or a note travels. There is no writer and no storage, so no line is ever written. This line replaces one that said no vault logger exists.
- **Arabic and RTL:** Developer facing, English only, and the codes are not translated.

### ENC-461 Redaction at the edge

- **Parent / sub-features:** parent ENC-460
- **What it does:** Anything that reaches the log from outside the typed logger is filtered, and the filter is tested with the cases that matter.
- **Rules and edge cases:**
  - 1. The filter drops long tokens, base64 runs, and anything that matches an email or a URL with a query.
  - 2. It replaces a dropped value with a marker and a length, so a diagnosable size survives.
  - 3. It runs on the final line, after formatting, so a value assembled from parts is still caught.
  - 4. A filter hit is counted, and a count above 50 in one session is logged as a defect, because it means a caller is passing content.
  - 5. The filter's rules are listed in one file with a test per rule and a test per false positive that matters, such as a duration in milliseconds not being treated as a token.
  - 6. The filter never throws; a filter error drops the whole line rather than writing an unfiltered one.
  - 7. The redaction runs on the export path too, so an old unfiltered line cannot leave through an export.
- **Data:** a filter rule list and a per session hit counter.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none yet for the edge filter; `packages/core/src/vault/logs.ts` holds the structural side and `packages/core/src/logging/scrub.ts` the crash-text side.
- **Dependencies:** ENC-460, ENC-463.
- **Acceptance:**
  - [ ] The three pattern classes are dropped.
  - [ ] A marker with a length replaces them.
  - [ ] The filter runs on the final line.
  - [ ] The 50 hit defect rule exists.
  - [ ] Every rule has a test and the false positive cases have tests.
  - [ ] A filter error drops the line.
  - [ ] The export path filters again.
- **Test plan:** a rule test per pattern, a false positive test set, an export filter test.
- **Sources:** our design.
- **Baseline:** `[~]` redaction is structural rather than a filter at the edge: `logLine` at `packages/core/src/vault/logs.ts:53` accepts only the five fields and drops extras, and `REDACTED_FIELDS` at `:39` lists what is never written. What is missing is the edge itself: there is no `log-redact.ts`, so text reaching a log from outside the typed logger is not filtered, and no test covers that case.
- **Arabic and RTL:** Developer facing, English only.

### ENC-462 How long the log lives

- **Parent / sub-features:** parent ENC-460
- **What it does:** The local log keeps seven days and rotates at a size cap, so it cannot grow into a shadow store.
- **Rules and edge cases:**
  - 1. The log keeps seven days of lines and no more, pruned on each start and once a day while running.
  - 2. It rotates at 5 MB per file and keeps at most three files, so the ceiling is 15 MB.
  - 3. When the size cap is reached before the time cap, the oldest file is deleted, so recent events survive.
  - 4. The log is excluded from platform backups and from any sync (ENC-450).
  - 5. The pruning runs before the vault unlocks, so a person who never unlocks still gets the time cap enforced.
  - 6. A person can clear the log in one action from the settings page, and the clear is recorded as a line in the new log.
  - 7. The size and time caps are shown on the settings page, so a person knows what the log holds.
- **Data:** rotation files with a size cap and a time cap.
- **API and events:** none.
- **UI:** The clear action and the two caps on the settings page.
- **Repo placement:** `packages/core/src/vault/logs.ts` (existing).
- **Dependencies:** ENC-460, ENC-450, ENC-392.
- **Acceptance:**
  - [ ] Seven days is enforced.
  - [ ] The 5 MB and three file caps are enforced.
  - [ ] The oldest file goes first at the size cap.
  - [ ] The log is excluded from backup and sync.
  - [ ] Pruning runs before unlock.
  - [ ] Clearing is one action and is recorded.
  - [ ] Both caps are shown.
- **Test plan:** a rotation test with generated lines, a pruning test with a fake clock.
- **Sources:** our design.
- **Baseline:** `[~]` one clock exists and the rest does not: the debug log turns itself off after an hour (`DEBUG_LOG_TTL_MINUTES` at `packages/core/src/vault/logs.ts:36`), and there is no seven day retention and no size rotation, because nothing is stored to retain or rotate.
- **Arabic and RTL:** The two caps are shown in Arabic with the numbers and units spelled out.

### ENC-463 Exporting the log for support

- **Parent / sub-features:** parent ENC-460; children ENC-150
- **What it does:** A person can export the log themselves, see what is in it, and send it without a support engineer asking for anything else.
- **Rules and edge cases:**
  - 1. The export is a text file the person can open and read before sending, with no hidden section.
  - 2. It carries the app version, the platform, the device label, and the log lines, and nothing else.
  - 3. It is produced locally and works offline (ENC-438).
  - 4. The export screen lists what is included and what is excluded, in the same words as the allow list.
  - 5. A line count and a size are shown before the export so a person knows what they are sending.
  - 6. The export filters again on the way out, so a line written before a filter fix cannot leak.
  - 7. The file is written to a temporary location and deleted after the share sheet returns, and the cleanup rule applies (ENC-452).
- **Data:** none new.
- **API and events:** none.
- **UI:** The export screen with the two lists and the counts.
- **Repo placement:** `packages/core/src/vault/log-export.ts` (new).
- **Dependencies:** ENC-461, ENC-438, ENC-452.
- **Acceptance:**
  - [ ] The file is readable and has no hidden section.
  - [ ] Only the four things are included.
  - [ ] It works offline.
  - [ ] Both lists are shown.
  - [ ] Line count and size are shown first.
  - [ ] The export filters again.
  - [ ] The temporary file is deleted.
- **Test plan:** an export content test, an offline test, a cleanup test.
- **Sources:** our design.
- **Baseline:** `[x]` in `packages/core/src/vault/log-export.ts`: `exportManifest` (the four included fields, and the excluded list in the same words as `LOG_KEEPS_OUT`), `exportText` (version, platform, device label and the lines, every line rebuilt through `logLine` so a value, a file name, a note, a body or a message a line reached the file with is dropped again on the way out, with the count and size) and `exportCleanup` (a temporary file deleted when the share sheet returns). Four tests. `[~]` the export screen is not built, so nothing shows the count and size to a person yet.
- **Arabic and RTL:** The two lists are Arabic and the log lines stay English.

### ENC-464 Logs and the app's own crash reports

- **Parent / sub-features:** parent ENC-460
- **What it does:** A crash report carries the same allowed fields as the log and never a memory snapshot.
- **Rules and edge cases:**
  - 1. A crash report carries the app version, the platform, the event codes leading to the crash, and a stack trace with symbols only.
  - 2. It never carries a memory snapshot, a heap dump, or a thread dump, because those can contain keys and content.
  - 3. It is opt in per device, and the settings text says what it contains in one line.
  - 4. It is sent only after the person reviews the file, or automatically only if they chose automatic sending, and the choice is shown in the settings.
  - 5. The stack trace is filtered with the same redaction rules, since a frame name can include a value in some languages.
  - 6. The report is capped at 256 KB and truncated from the middle of the log, keeping the last events.
  - 7. The report never includes the workspace id, not even hashed, because a crash report can be sent before a person has decided about the workspace.
- **Data:** a crash report builder and a per device setting.
- **API and events:** none.
- **UI:** The crash report setting with the one line.
- **Repo placement:** `packages/core/src/vault/crash-report.ts` (new).
- **Dependencies:** ENC-460, ENC-461.
- **Acceptance:**
  - [ ] The four fields are the only ones.
  - [ ] No memory, heap, or thread dump.
  - [ ] Opt in per device with one line.
  - [ ] Review before send unless automatic is chosen.
  - [ ] Stack traces are filtered.
  - [ ] The 256 KB cap truncates from the middle.
  - [ ] No workspace id at all.
- **Test plan:** a report content test, a truncation test.
- **Sources:** our design.
- **Baseline:** `[x]` in `packages/core/src/vault/crash-report.ts`: `crashReport` (version, platform, event codes and a stack filtered through `redactCrashText` in `packages/core/src/logging/scrub.ts`, with `carriesASnapshot` and `carriesTheWorkspaceId` both false), `truncateFromMiddle` (256 KB cap, drops from the middle, keeps the last events) and `crashReportConsent` (opt in per device, the review and automatic choices, the one-line settings text). Three tests. `[~]` there is no crash handler calling it, so no report is produced or sent today.
- **Arabic and RTL:** The one line is a single Arabic sentence.

### ENC-465 Logs and a support session

- **Parent / sub-features:** parent ENC-460; children ENC-150
- **What it does:** A support engineer sees the exported log the person chose to send, and cannot pull a log remotely.
- **Rules and edge cases:**
  - 1. There is no endpoint that returns a device's log, and support has no remote read path for it.
  - 2. Support reads the file the person attached to the case, under the normal case permissions.
  - 3. The case record keeps the file for 90 days and then deletes it, and the case says so.
  - 4. A person can ask support to delete the file earlier, and the deletion is recorded.
  - 5. The support view shows the file's own line count, so a person can confirm what was sent.
  - 6. A support session does not change the log's contents and does not add a line per session action, only a session start and end.
  - 7. The case record never stores a log excerpt separately from the file, so deleting the file removes everything.
- **Data:** a case attachment with a 90 day retention.
- **API and events:** none.
- **UI:** The case attachment view with the line count.
- **Repo placement:** `packages/core/src/support/case-attachments.ts` (new).
- **Dependencies:** ENC-150, ENC-463.
- **Acceptance:**
  - [ ] No remote log read exists.
  - [ ] Support reads only the attached file.
  - [ ] The 90 day case retention applies.
  - [ ] Earlier deletion is possible and recorded.
  - [ ] The line count is shown.
  - [ ] A session adds only start and end lines.
  - [ ] No separate excerpts are stored.
- **Test plan:** an endpoint absence test, a retention test with a fake clock.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: there is no `packages/core/src/support/case-attachments.ts`. The nearest remote refusal is `refuseRemoteUnlock` at `packages/core/src/private-vault/unlock-attempts.ts:147`, which refuses a remote unlock and says nothing about pulling a log.
- **Arabic and RTL:** The case view is Arabic and the file name stays as the person named it.

### ENC-466 Logs when the vault cannot unlock

- **Parent / sub-features:** parent ENC-460; children ENC-451
- **What it does:** The most useful log lines are written before unlock, and they carry no content because there is none yet.
- **Rules and edge cases:**
  - 1. The log records start, key store availability, ceremony state, unlock attempts as counts, and unlock outcome, all before any content is reachable.
  - 2. An unlock attempt is logged as a count and an outcome, never as a PIN length or a partial match.
  - 3. The logger is available before the vault unlocks, and it never touches the vault key.
  - 4. A failure to write the log is silent, because a locked vault must not fail because of logging.
  - 5. The lines written before unlock are the ones support needs most, and the export screen says so in one line.
  - 6. A device that cannot unlock at all can still export the log, because the export does not need the vault key.
  - 7. The log never records whether a specific item exists, even as a count, before unlock.
- **Data:** a pre unlock logger path.
- **API and events:** none.
- **UI:** The export action available on the unlock screen.
- **Repo placement:** `packages/core/src/vault/logs.ts` (existing).
- **Dependencies:** ENC-460, ENC-451, ENC-438.
- **Acceptance:**
  - [ ] The five pre unlock event kinds are logged.
  - [ ] Attempts are counts and outcomes only.
  - [ ] The logger never touches the vault key.
  - [ ] A log write failure is silent.
  - [ ] The one line on the export screen exists.
  - [ ] Export works while locked.
  - [ ] No item counts before unlock.
- **Test plan:** a pre unlock logging test, a locked export test.
- **Sources:** our design.
- **Baseline:** `[~]` the attempt state is built and nothing logs it: `FREE_TRIES` 3 at `packages/core/src/private-vault/unlock-attempts.ts:15`, `FIRST_WAIT_MS` and `MAX_WAIT_MS` at `:16-17`, `WIPE_THRESHOLD` 15 at `:18`, `gateAttempt` at `:79` and `recordWrong` at `:91` hold the state before unlock. Nothing writes a log line, so the lines this entry calls the most useful are not written anywhere yet.
- **Arabic and RTL:** The one line is a single Arabic sentence and the export action is a short Arabic phrase.

### ENC-467 Logs and the tamper evident history

- **Parent / sub-features:** parent ENC-460; children ENC-260
- **What it does:** The log and the tamper evident history are separate records with different purposes, and the difference is stated.
- **Rules and edge cases:**
  - 1. The history records what happened to items, chained so a removal is detectable; the log records diagnostic events for support.
  - 2. The log is not chained and is not evidence, and the settings text says so in one line.
  - 3. The history is never pruned by the log's seven day rule, and the log is never kept by the history's retention.
  - 4. A person who clears the log does not clear the history, and the settings text says so.
  - 5. The export of one never includes the other, and each export names which record it is.
  - 6. Support reading the log cannot see item history, because the log carries no item references.
  - 7. The one line stating the difference appears in both places, so a person does not have to remember which screen they read it on.
- **Data:** none new.
- **API and events:** none.
- **UI:** The one line in the log settings and in the history help.
- **Repo placement:** `packages/core/src/vault/logs.ts` (existing).
- **Dependencies:** ENC-260, ENC-460, ENC-462.
- **Acceptance:**
  - [ ] The two purposes are stated.
  - [ ] The log is not evidence, in one line.
  - [ ] Neither record inherits the other's retention.
  - [ ] Clearing the log leaves the history.
  - [ ] Exports name their record and never mix.
  - [ ] The log has no item references.
  - [ ] The one line appears in both places.
- **Test plan:** a copy review of the one line, a clear and export test.
- **Sources:** our design.
- **Baseline:** `[~]` the log exists and the tamper evident history does not: the log rules are in `packages/core/src/vault/logs.ts`, and the nearest audit records are `appendPageAudit` at `packages/db/src/repos/page-audit.ts:23` with `listPageAudit` at `:66` and `listAuditForWorkspace` at `:87`, which are page and workspace audits with no chain, no previous hash and no verification step. The difference this entry wants stated is stated nowhere.
- **Arabic and RTL:** The one line is a single Arabic sentence.

### ENC-468 Logs on a shared device

- **Parent / sub-features:** parent ENC-460; children ENC-393
- **What it does:** Each account's log is separate, and clearing one leaves the other, because a log names a workspace even when hashed.
- **Rules and edge cases:**
  - 1. The log is namespaced per account, and an account cannot read another account's lines.
  - 2. Clearing the log clears the current account's log only.
  - 3. The export produces the current account's log only.
  - 4. A switch between accounts stops the first account's logging, so a line is never attributed to the wrong account.
  - 5. The hashed workspace ids in two accounts' logs cannot be joined, because the hash salt is per account.
  - 6. A device level setting for log retention applies to all accounts and is stated as device level.
  - 7. A test asserts that a line written under one account does not appear in the other's export.
- **Data:** a per account log namespace and a per account salt.
- **API and events:** none.
- **UI:** The clear and export actions with the account named.
- **Repo placement:** `packages/core/src/vault/logs.ts` (existing).
- **Dependencies:** ENC-393, ENC-460, ENC-462.
- **Acceptance:**
  - [ ] Logs are namespaced per account.
  - [ ] Clear affects one account.
  - [ ] Export affects one account.
  - [ ] Switching stops the first account's logging.
  - [ ] Salts are per account.
  - [ ] The device level setting is stated as such.
  - [ ] The isolation test exists.
- **Test plan:** a two account log isolation test, a salt difference test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: `LOG_FIELDS` at `packages/core/src/vault/logs.ts:16` carries no workspace or account field, and nothing is stored, so no per account separation exists and nothing could be cleared for one account while leaving the other.
- **Arabic and RTL:** The account name is shown as stored and the actions are short Arabic phrases.

### ENC-469 What the local log cannot do

- **Parent / sub-features:** parent ENC-460
- **What it does:** The limits are stated, because a log is often assumed to be a complete record.
- **Rules and edge cases:**
  - 1. The log is not a record of what happened to items, and the history is the record for that.
  - 2. It is not tamper proof, because it is a local file a person with device access can edit.
  - 3. It cannot explain a fault that happened before the log existed, and the seven day cap means an old fault may have no trace.
  - 4. It cannot be pulled remotely, so a person who cannot export it cannot get help from its contents.
  - 5. It cannot prove that a person did or did not do something, and the audit log is the record for that.
  - 6. It cannot hold content by design, so a support case about a wrong value needs the person to describe it.
  - 7. No log setting weakens encryption or screen protection, and a conflict between diagnosability and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text on the log settings page.
- **Repo placement:** `packages/core/src/vault/logs.ts` (existing).
- **Dependencies:** ENC-460, ENC-467.
- **Acceptance:**
  - [ ] The history distinction is stated.
  - [ ] The tamper limit is stated.
  - [ ] The seven day limit is stated as a gap.
  - [ ] The no remote pull limit is stated.
  - [ ] The audit distinction is stated.
  - [ ] The no content rule is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a settings render test.
- **Sources:** our design.
- **Baseline:** `[~]` the value of a log without values is stated and the limits are not: `REVIEW_VALUE_KEY` at `packages/core/src/vault/logs.ts:91` and `logPolicy` at `:94` give the screens that sentence and the field lists. The limits the entry asks for, that a log is not a complete record and that nothing is recoverable from one, are written nowhere.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
