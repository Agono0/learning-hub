# 24.49 Exam sync and conflict depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-400+). Anchors: sync engine (verified `crypto-sync.ts`), offline merge ARE-302, conflict inspector DVO-002, attempt integrity ARE-170.

### ARE-400 Attempt sync atomicity

- **Parent / sub-features:** ARE-302.
- **What it does:** an attempt syncs as one unit: answers, timing and events commit together or not at all.
- **Rules and edge cases:**
  1. Partial attempt states never appear to teachers; the queue shows synced attempts only.
  2. A failed attempt sync retries as a unit with exponential backoff (OFF-005 rules).
  3. The learner sees their attempt's sync state on the receipt (ARE-392) until it lands.
  4. Interruption mid-sync resumes without duplicating events (ARE-302 dedupe).
  5. The unit boundary is documented in the sync module for reviewers.
- **Data:** Attempt envelope rows.
- **API and events:** Sync engine; attempt routes.
- **UI:** Sync states.
- **Repo placement:** Exam-sim; sync.
- **Dependencies:** ARE-302, ARE-392, OFF-005, SYN-001.
- **Acceptance:**
  - [ ] Teacher never sees partial attempts (handler test).
  - [ ] Retry produces no duplicates (handler test).
- **Test plan:** Handler.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State strings are catalog entries.

### ARE-401 Exam edit versus in-flight attempts

- **Parent / sub-features:** ARE-400.
- **What it does:** editing a published exam while attempts run versions the edit (ARE-378); in-flight attempts finish against their start version.
- **Rules and edge cases:**
  1. The edit screen warns when in-flight attempts exist, with counts.
  2. New starts after the publish use the new version; the pre-start screen states the version date.
  3. Results pages name the version they ran against (ARE-327).
  4. The teacher compares versions with a diff view of questions.
  5. Emergency corrections offer a notify-all action to affected members (ARE-192 pattern).
- **Data:** Version links on attempts.
- **API and events:** Exam routes; attempt routes.
- **UI:** Edit warning; version diff.
- **Repo placement:** Exam editor; exam-sim.
- **Dependencies:** ARE-192, ARE-327, ARE-378, ARE-400.
- **Acceptance:**
  - [ ] In-flight attempts pinned to start version (handler test).
  - [ ] Diff view accurate (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-402 Grading conflict resolution

- **Parent / sub-features:** ARE-303.
- **What it does:** when the same answer was graded on two devices, the conflict resolves by explicit teacher choice, never silently.
- **Rules and edge cases:**
  1. The conflict surfaces in the queue as a resolution item with both mark sets (DVO-002 inspector pattern).
  2. The resolution records who chose and when, in the audit trail (ARE-170).
  3. Members see only the final published grade (ARE-217 rules).
  4. Second-marking flows (ARE-363) use the same resolution component.
  5. Unresolved conflicts block publish with their count shown.
- **Data:** Conflict rows per answer.
- **API and events:** Grading routes; sync engine.
- **UI:** Resolution item.
- **Repo placement:** Grading area.
- **Dependencies:** ARE-170, ARE-217, ARE-303, ARE-363, DVO-002.
- **Acceptance:**
  - [ ] Publish blocked while conflicts open (handler test).
  - [ ] Resolution logged (handler test).
- **Test plan:** Handler.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-403 Workspace membership sync races

- **Parent / sub-features:** ARE-302.
- **What it does:** a member taking an exam while removed from the workspace keeps their attempt; the removal takes effect for future actions.
- **Rules and edge cases:**
  1. In-flight attempts finish and sync per ARE-400.
  2. The removal notice states the attempt survives (ARE-194 rules).
  3. Results visibility follows the share terms at the time of the attempt (ARE-289 rule).
  4. The teacher's member list marks removed members with in-flight attempts distinctly until they land.
  5. The audit trail records both events with order.
- **Data:** Membership event rows.
- **API and events:** Workspace routes; sync engine.
- **UI:** Member list states.
- **Repo placement:** Workspaces; sync.
- **Dependencies:** ARE-194, ARE-289, ARE-292, ARE-400.
- **Acceptance:**
  - [ ] In-flight attempt lands post-removal (handler test).
  - [ ] Event order recorded (handler test).
- **Test plan:** Handler.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-404 Exam content sync priority

- **Parent / sub-features:** ARE-400.
- **What it does:** sync prioritizes exam-start prerequisites: an exam about to start fetches its content ahead of background sync.
- **Rules and edge cases:**
  1. Starting an exam with unsynced content shows a short targeted sync with progress, not a spinner.
  2. Priority fetches cover only the exam's own data; everything else waits.
  3. The priority path exists online only; offline starts require the packet (ARE-301).
  4. The sync status (OFF-003) shows priority fetches as such.
  5. Failures degrade to a retry with the reason shown.
- **Data:** Priority fetch rows.
- **API and events:** Sync engine; exam routes.
- **UI:** Targeted sync screen.
- **Repo placement:** Exam-sim; sync.
- **Dependencies:** ARE-301, ARE-400, OFF-003, SYN-001.
- **Acceptance:**
  - [ ] Priority fetch precedes start (handler test).
  - [ ] Background sync unaffected (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-405 Exam media sync for low-bandwidth

- **Parent / sub-features:** ARE-404.
- **What it does:** exam media (question images, audio) downloads per the OFF-002 policy with a pre-download action per exam.
- **Rules and edge cases:**
  1. The exam detail shows media size and download state before the exam date.
  2. Pre-download respects Wi-Fi-only policy and offers a one-time override per exam.
  3. Missing media during an attempt shows a placeholder with a retry, never a broken image.
  4. Media integrity verifies by checksum before the attempt starts where media is essential.
  5. The storage screens (STG-001, STG-004) count exam media separately.
- **Data:** Media state rows per exam.
- **API and events:** Media module; sync engine.
- **UI:** Media states; pre-download.
- **Repo placement:** Exams area; settings.
- **Dependencies:** ARE-301, ARE-404, OFF-002, STG-001, STG-004.
- **Acceptance:**
  - [ ] Checksum verified pre-start (unit test).
  - [ ] Placeholder with retry renders (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (media verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-406 Sync audit view for exams

- **Parent / sub-features:** ARE-400.
- **What it does:** teachers and learners see an exam-scoped sync view: which attempts synced, which are pending, which failed with reasons.
- **Rules and edge cases:**
  1. The teacher view lists member attempts by sync state without content.
  2. The learner view lists their own attempts with the same states.
  3. Failed items offer retry and a copy-diagnostics action (STG-005 scrub).
  4. The view refreshes live during grading sessions.
  5. The view renders in both locales.
- **Data:** Computed from sync rows.
- **API and events:** Sync engine.
- **UI:** Exam sync view.
- **Repo placement:** Exams area; workspaces.
- **Dependencies:** ARE-400, OFF-003, STG-005.
- **Acceptance:**
  - [ ] States match sync rows (unit test).
  - [ ] Diagnostics scrubbed (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
