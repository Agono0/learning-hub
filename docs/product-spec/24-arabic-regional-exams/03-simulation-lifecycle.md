# 24.2 Exam simulation lifecycle and states (detailed entries)

**Status:** reachable - `apps/web/app/exam-sim/page.tsx` exists and the import graph reaches it; `packages/core/tests/fsrs-optimizer.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Anchors: `apps/web/app/exam-sim/page.tsx` (existing simulator), `packages/core/src/exam-prep/` (planner, verified). Every state below names its error and offline behavior.

### ARE-020 Assembly preconditions and empty states

- **Parent / sub-features:** ARE-021. Related: ARE-002.
- **What it does:** before an exam starts, assembly checks that the request can produce a paper at all, and every failure is a named state the user can fix.
- **Rules and edge cases:**
  1. No decks selected: the picker state explains that a profile needs at least one source deck or topic.
  2. Fewer cards than total questions: assembly either scales down with a visible note or refuses, per profile option `smallPool: scale | refuse` (default refuse, `proposal`).
  3. All cards filtered out by the mix (ARE-010): the error names the mix rule that emptied the pool.
  4. An exam of zero questions is never assembled.
  5. Assembly is idempotent on a client retry: the same request id returns the same assembly instead of a second paper.
- **Data:** Assembly request gains requestId and smallPool option.
- **API and events:** Assembly route returns 422 with {code, sectionId?, detail} for each named failure.
- **UI:** Pre-start screen states: empty pool, partial pool (with scale offer), ready. Loading state is a skeleton; offline start is refused with the cached-paper offer (ARE-086).
- **Repo placement:** Assembly module `packages/core/src/exam-sim/assemble.ts` (new); pre-start UI in exam-sim page.
- **Dependencies:** ARE-002, ARE-010, ARE-086.
- **Acceptance:**
  - [ ] Each failure code above has a handler test.
  - [ ] A double-clicked start creates one attempt row.
- **Test plan:** Unit per code; handler idempotency; UI snapshot per state.
- **Sources:** Our design; existing `ExamAssembly.ok` flag verified.
- **Baseline:** [~] `ExamAssembly.ok` exists; failure taxonomy not verified.
- **Arabic and RTL:** State messages are catalog strings (I18N-001).

### ARE-021 Assembly report

- **Parent / sub-features:** ARE-020.
- **What it does:** every assembly produces a report: what was drawn, what was substituted, what was missing, so the learner or teacher trusts the paper.
- **Rules and edge cases:**
  1. The report lists per-section counts by type and level, the seed (ARE-012), and every deviation from the profile.
  2. Deviations are phrased as plain sentences, not codes.
  3. The report is stored with the attempt and shown on a details expander on the results screen.
  4. A clean assembly still stores a report that says so.
- **Data:** Attempt row gains assemblyReport JSON.
- **API and events:** Included in the assembly response and the attempt detail response.
- **UI:** Results screen expander; pre-start screen shows the report when deviations exist.
- **Repo placement:** Assembly module.
- **Dependencies:** ARE-012, ARE-020.
- **Acceptance:**
  - [ ] A scaled-down exam lists the shortfall per section.
  - [ ] The stored report renders on the results screen after reload.
- **Test plan:** Unit; handler; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Report sentences are catalog strings.

### ARE-022 Exam start and attempt row creation

- **Parent / sub-features:** ARE-020. Children: ARE-023, ARE-024.
- **What it does:** starting an exam creates the attempt row, freezes the profile snapshot and starts the server clock.
- **Rules and edge cases:**
  1. The attempt row is created before the first question renders; a crash after start leaves a resumable attempt, not a lost one.
  2. Start records the server instant and the client-reported instant; a large skew is logged, not blocked.
  3. Starting requires the assembly to be fresh (under 10 minutes old, `proposal`); stale assemblies re-assemble.
  4. One active attempt per profile per user: starting a new one with an unfinished attempt offers resume or abandon.
- **Data:** Attempt row: id, userId, profileVersionId, snapshot, seed, startedAt (server), clientStartedAt, state (active, submitted, expired, abandoned).
- **API and events:** Start route POST; resume route GET returns the attempt with saved answers.
- **UI:** Start button, resume banner on the exam list, abandon with confirm.
- **Repo placement:** Attempt repo `packages/db/src/repos/exam-attempts.ts` (new); routes under `apps/web/src/server/handlers/exam-sim/` (new).
- **Dependencies:** ARE-006, ARE-012.
- **Acceptance:**
  - [ ] A refresh mid-exam resumes with answers intact.
  - [ ] Starting twice yields one active attempt.
- **Test plan:** Handler lifecycle tests; manual refresh mid-exam.
- **Sources:** Our design; `courseExamAttempts` append-only pattern verified.
- **Baseline:** [~] course exam attempts exist; simulator attempt lifecycle not verified.
- **Arabic and RTL:** Banner and confirm strings are catalog entries.

### ARE-023 Answer autosave and resume

- **Parent / sub-features:** ARE-022.
- **What it does:** every answer saves as it is made, so an exam survives a crash, a closed tab or a dead battery.
- **Rules and edge cases:**
  1. Each answer change writes within 2 seconds (`proposal`) and shows a saved indicator; a failed write marks the answer unsaved and retries with backoff.
  2. Resume restores answers, the current position, per-question flags and the elapsed clock from the server record.
  3. Answers save per question, never as a whole-exam blob, so a conflict touches at most one question.
  4. Two tabs on the same attempt: the later write wins per question and the older tab shows a 'resumed elsewhere' notice.
- **Data:** Answer rows: attemptId, questionIndex, value JSON, updatedAt. Per-question flag boolean.
- **API and events:** Answer PUT per question; attempt GET for resume.
- **UI:** Saved and saving indicators per question; resume notice.
- **Repo placement:** Attempt repo; routes above; client autosave in exam-sim page.
- **Dependencies:** ARE-022.
- **Acceptance:**
  - [ ] Kill the tab mid-exam, reopen: all saved answers are back.
  - [ ] A failed save is visible and retried.
- **Test plan:** Handler conflict test; UI test for the indicator; manual offline toggle.
- **Sources:** Our design.
- **Baseline:** [ ] not verified in the existing page.
- **Arabic and RTL:** Indicator strings are catalog entries.

### ARE-024 Running timer behavior

- **Parent / sub-features:** ARE-003. Children: ARE-026 expiry.
- **What it does:** the countdown the learner sees, including warnings and what happens at zero.
- **Rules and edge cases:**
  1. The countdown renders from the server end instant, corrected for clock skew measured at start.
  2. Warnings at 10 minutes and 1 minute (profile-adjustable) use the in-app banner; OS notifications only if the app is backgrounded and NTF-001 allows.
  3. At zero the exam locks input and submits automatically (ARE-026).
  4. The timer never hides; on small screens it collapses to a chip.
  5. Reduced-motion setting replaces the warning pulse with a static banner (SET-012).
- **Data:** No new fields; reads the attempt start and profile timing.
- **API and events:** Attempt GET returns the server now for skew correction.
- **UI:** Header countdown, warning banners, auto-submit interstitial.
- **Repo placement:** Exam-sim page; timing core `packages/core/src/exam-sim/timing.ts` (new).
- **Dependencies:** ARE-003, NTF-001, SET-012.
- **Acceptance:**
  - [ ] Skewed device clock shows the correct remaining time.
  - [ ] At zero, input locks and a submission starts without user action.
- **Test plan:** Unit with fake timers; manual backgrounding test.
- **Sources:** Our design.
- **Baseline:** [~] durationMinutes exists; running behavior not verified.
- **Arabic and RTL:** Timer digits follow LAN-006; warning strings are catalog entries.

### ARE-025 Question navigation and flagging

- **Parent / sub-features:** ARE-022.
- **What it does:** the learner moves between questions, sees which are answered, and flags questions to revisit, within the section's navigation rules.
- **Rules and edge cases:**
  1. A question map shows answered, unanswered, flagged and current states with more than color (ACC-003): icons plus counts.
  2. Keyboard: arrow keys move, F toggles flag, and the map is reachable and operable by keyboard (ACC-001).
  3. In a locked section (ARE-002), leaving the section asks once and then locks its map cells.
  4. Flagging is local to the attempt and has no effect on grading.
  5. The map counts update on every autosave (ARE-023).
- **Data:** Per-question flag on the answer row (ARE-023).
- **API and events:** None new.
- **UI:** Question map sheet; prev and next controls; flag toggle on each question.
- **Repo placement:** Exam-sim page.
- **Dependencies:** ARE-002, ARE-023, ACC-001, ACC-003.
- **Acceptance:**
  - [ ] Map states distinguish four states without relying on color alone.
  - [ ] Keyboard-only completion of the map interactions is possible.
- **Test plan:** UI tests; manual keyboard script.
- **Sources:** Our design.
- **Baseline:** [~] Flag icon is imported in the existing page (verified); behavior not verified.
- **Arabic and RTL:** Map mirrors in RTL (LAN-002); icons with direction meaning mirror (LAN-004).

### ARE-026 Time expiry and auto-submit

- **Parent / sub-features:** ARE-024.
- **What it does:** when time runs out, the server closes the attempt and grades what is saved, without depending on the client.
- **Rules and edge cases:**
  1. The server marks the attempt expired at the end instant even if the client is offline; a late submit is graded against answers saved before the end instant only.
  2. Answers saved after the end instant (clock skew edge) are stored but excluded and listed on the results screen.
  3. The client shows an interstitial ('time is up, submitting') and then the results screen.
  4. An expired attempt cannot be resumed.
- **Data:** Attempt state `expired`; answer rows keep updatedAt for the exclusion rule.
- **API and events:** Grading route applies the end-instant cutoff.
- **UI:** Interstitial, results with the excluded-answers note when it applies.
- **Repo placement:** Grading route; exam-sim page.
- **Dependencies:** ARE-024, ARE-022.
- **Acceptance:**
  - [ ] A submit 5 minutes after expiry grades only pre-expiry answers.
  - [ ] Excluded answers are listed on results.
- **Test plan:** Handler cutoff test; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Interstitial strings are catalog entries.

### ARE-027 Manual submit and confirmation

- **Parent / sub-features:** ARE-022.
- **What it does:** submitting early asks once, states how many questions are unanswered, and then grades.
- **Rules and edge cases:**
  1. The confirm dialog shows counts: answered, unanswered, flagged.
  2. Submitting is irreversible; the dialog says so in one sentence.
  3. A failed submit (network) keeps the exam open and retries; the user is never told an exam is lost.
  4. After submit the attempt is read-only.
- **Data:** Attempt state `submitted`, submittedAt.
- **API and events:** Submit route; idempotent on retry via the attempt id.
- **UI:** Confirm dialog with the three counts; retry state on the submit button.
- **Repo placement:** Grading route; exam-sim page.
- **Dependencies:** ARE-022.
- **Acceptance:**
  - [ ] Double submit yields one graded result.
  - [ ] A network failure on submit does not lose answers.
- **Test plan:** Handler idempotency; UI retry state.
- **Sources:** Our design.
- **Baseline:** [~] grading result type exists (verified); submit flow not verified.
- **Arabic and RTL:** Dialog strings are catalog entries.

### ARE-028 Offline exam start and mid-exam outage

- **Parent / sub-features:** ARE-022. Children: ARE-086 packs.
- **What it does:** an exam keeps running through a connection loss; starting offline needs a pre-fetched pack.
- **Rules and edge cases:**
  1. Mid-exam outage: questions already loaded stay answerable; autosave queues and the indicator says 'waiting for connection'.
  2. Submit during outage queues and confirms when sent; the attempt stays locally sealed (read-only) meanwhile.
  3. Starting offline is possible only from a downloaded exam pack (ARE-086); otherwise the start screen explains the blockage.
  4. Time keeps running on the device clock during an outage and reconciles with the server on reconnect (ARE-024 skew rule).
- **Data:** Outbox rows for answers and submit (existing sync outbox, `unknown`: verify).
- **API and events:** Standard outbox replay; no new routes.
- **UI:** Connection banner; sealed state after queued submit.
- **Repo placement:** Exam-sim page; sync layer `packages/db/src/sync.ts` (existing).
- **Dependencies:** ARE-023, ARE-024, ARE-086.
- **Acceptance:**
  - [ ] Airplane mode mid-exam: answer, reconnect, answers land once.
  - [ ] Offline start without a pack shows the explanatory state.
- **Test plan:** Handler replay; manual airplane-mode script.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Banner strings are catalog entries.

### ARE-029 Results screen layout and content

- **Parent / sub-features:** ARE-027. Children: ARE-030, ARE-031.
- **What it does:** the graded results screen: score, band, per-section and per-level breakdowns, and the list of missed questions with the correct answers.
- **Rules and edge cases:**
  1. The score headline uses the profile's scoring rule (ARE-004) and shows the band when defined (ARE-005).
  2. Per-section bars and the Bloom breakdown (`bloomBreakdown` exists, verified) render from the server payload.
  3. Missed questions list prompt, the learner's answer and the correct answer; dictation items show the accepted form with its diacritics.
  4. The assembly report (ARE-021) and the profile version (ARE-006) are one expander away.
  5. Empty breakdown (a section with zero questions) renders nothing, not a zero bar.
- **Data:** Grading response payload (exists, extended with band and rule sentence).
- **API and events:** Results GET on the attempt.
- **UI:** Results screen in exam-sim page; share-card export is a separate entry (ARE-030).
- **Repo placement:** Exam-sim page; grading route.
- **Dependencies:** ARE-004, ARE-005, ARE-021.
- **Acceptance:**
  - [ ] All numbers on the screen come from the server payload (code check).
  - [ ] A missed dictation question shows the fully vowelled accepted form.
- **Test plan:** UI snapshot per fixture; handler.
- **Sources:** Repo code (verified `ExamGradedResult`).
- **Baseline:** [~] result fields exist; layout rules are ours.
- **Arabic and RTL:** Screen is fully RTL in Arabic UI; score digits follow LAN-006; band names are bilingual.

### ARE-030 Shareable result card

- **Parent / sub-features:** ARE-029.
- **What it does:** an image card with the score, band, exam name and date that the learner can share, generated locally.
- **Rules and edge cases:**
  1. The card renders on device (canvas), never through a paid or third-party image service (lane rule 8).
  2. The card contains no question content, only outcome data.
  3. The learner picks the card language (English or Arabic) regardless of UI locale.
  4. The card carries the profile name and a 'practice exam' label so it cannot be mistaken for an official certificate.
- **Data:** None.
- **API and events:** None; local render and download.
- **UI:** Share button on results; language toggle on the card preview.
- **Repo placement:** New component under `apps/web/src/components/` (new).
- **Dependencies:** ARE-029.
- **Acceptance:**
  - [ ] Card renders identically offline.
  - [ ] Arabic card renders RTL with correct joining (visual test).
- **Test plan:** Visual snapshot both languages; manual share sheet.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Full Arabic card layout with RTL and Arabic-Indic digit option.

### ARE-031 Missed cards loop back into study

- **Parent / sub-features:** ARE-029.
- **What it does:** one action turns the missed questions into review work: add them to a catch-up deck or schedule them in the prep plan.
- **Rules and edge cases:**
  1. Missed cards are offered as a one-click 'review these' session using the existing review flow.
  2. The offer names the count; cards already due are not double-scheduled.
  3. The action never changes the attempt; it only touches study state through the normal scheduler.
  4. Missed dictation items enter review with the same diacritics policy they were graded under.
- **Data:** None new; uses card and review state.
- **API and events:** Existing review queue routes (`unknown`: verify the review route names before wiring).
- **UI:** Results screen action row.
- **Repo placement:** Exam-sim page calling the review flow; core scheduler `packages/core/src/fsrs.ts` (existing).
- **Dependencies:** ARE-029, ARE-041.
- **Acceptance:**
  - [ ] After the action, exactly the missed cards are due next.
  - [ ] Attempt rows unchanged by the action (query check).
- **Test plan:** Handler; manual end-to-end.
- **Sources:** Repo code (fsrs.ts verified to exist).
- **Baseline:** [~] `missedCards` is already returned (verified); the loop-back is not verified.
- **Arabic and RTL:** Action strings are catalog entries.

### ARE-032 Attempt history and trends

- **Parent / sub-features:** ARE-022.
- **What it does:** a per-profile history of attempts: dates, scores, bands, duration used, so progress toward the real exam is visible.
- **Rules and edge cases:**
  1. History lists every attempt, newest first, with state (submitted, expired, abandoned).
  2. A trend chart plots score over attempts of one profile; with fewer than two attempts it shows a placeholder, not a fake line.
  3. Abandoned attempts are listed but excluded from the trend.
  4. History deletes with the profile's archive rules (ARE-019), never silently.
- **Data:** Reads attempt rows only.
- **API and events:** Attempts list route per profile.
- **UI:** Attempts tab on the profile page; trend chart.
- **Repo placement:** Profile page; attempt repo.
- **Dependencies:** ARE-019, ARE-022.
- **Acceptance:**
  - [ ] Trend excludes abandoned runs (test).
  - [ ] List renders 500 attempts paginated without layout breakage (performance check).
- **Test plan:** Handler; UI; manual.
- **Sources:** Our design.
- **Baseline:** [~] `courseExamAttempts` is append-only (verified); simulator history UI not verified.
- **Arabic and RTL:** Chart numerals follow LAN-006; chart chrome mirrors in RTL.

### ARE-033 Retake rules

- **Parent / sub-features:** ARE-022.
- **What it does:** whether and when the same profile can be retaken, and how retakes draw fresh questions.
- **Rules and edge cases:**
  1. Retake policy per profile: unlimited, cooldown hours, or max attempts per day.
  2. A retake draws a new assembly with a new seed unless the user picks 'same paper' on a past attempt (ARE-012).
  3. Cooldown is server-enforced; the start route returns the remaining time.
  4. Retake never reuses a submitted attempt's answers.
- **Data:** Profile config gains retakePolicy {kind, hours | perDay}.
- **API and events:** Start route enforces and returns 429 with retryAfterMinutes when cooling down.
- **UI:** Start screen shows the cooldown state with the time left.
- **Repo placement:** Profile config; start route.
- **Dependencies:** ARE-012, ARE-022.
- **Acceptance:**
  - [ ] Cooldown blocks a start and reports the remaining time.
  - [ ] 'Same paper' reproduces the question list.
- **Test plan:** Handler; unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cooldown message is a plural-sensitive catalog string (I18N-005).

### ARE-034 Integrity rules without proctoring

- **Parent / sub-features:** ARE-022.
- **What it does:** practice exams do not spy. Integrity features are limited to what helps self-study: focus loss counting and an honesty pledge, both visible to the learner.
- **Rules and edge cases:**
  1. Tab-switch and blur events during an exam are counted and shown to the learner on the results screen as 'focus losses: N', never sent anywhere else.
  2. No webcam, no screen recording, no keylogging, no lockdown browser: the product does not do proctoring (lane rule 8 and privacy stance).
  3. An optional honesty pledge (one checkbox, off by default) shows before start.
  4. Focus-loss counting can be disabled in settings; the results screen notes when it was off.
- **Data:** Attempt row gains focusLossCount and pledgeChecked.
- **API and events:** Attempt PATCH for the counter; batched with autosave.
- **UI:** Settings toggle; pledge sheet; results line.
- **Repo placement:** Exam-sim page; attempt repo.
- **Dependencies:** ARE-022.
- **Acceptance:**
  - [ ] Counter visible only to the attempt owner.
  - [ ] No recording APIs are touched (dependency and permission audit).
- **Test plan:** Unit counter; manual tab switching.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Pledge and results strings are catalog entries.

### ARE-035 Exam accessibility behaviors

- **Parent / sub-features:** ARE-022.
- **What it does:** exam-specific accessibility on top of the app-wide rules: extended time, question zoom, and screen-reader announcements of state changes.
- **Rules and edge cases:**
  1. Extended time per profile or per user setting multiplies section and total clocks by a factor (1.25x, 1.5x, 2x) and shows the adjusted duration before start.
  2. Question text zoom scales the question area without breaking the map or timer (ACC-006).
  3. State changes (saved, flagged, section locked, time warnings) announce through a live region (ACC-002).
  4. Dictation questions offer a transcript fallback for deaf users, marked as a different task than listening.
- **Data:** Profile timing block gains extendedTimeFactor; user setting under accessibility.
- **API and events:** None new.
- **UI:** Settings row; in-exam zoom control; live region wiring.
- **Repo placement:** Exam-sim page; timing module.
- **Dependencies:** ARE-003, ACC-001..006.
- **Acceptance:**
  - [ ] Extended time changes both clocks and the pre-start text.
  - [ ] A screen reader announces a time warning (manual test, one platform).
- **Test plan:** Unit timing factor; UI zoom; manual SR script.
- **Sources:** Our design; app-wide rules from folder 13.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements are catalog strings in the UI locale.

### ARE-036 Exam lists and discovery

- **Parent / sub-features:** ARE-001.
- **What it does:** the exam-sim landing page: available profiles, in-progress attempts, and recent results in one place.
- **Rules and edge cases:**
  1. Sections: resume (active attempts), start (profiles), history (recent attempts).
  2. Each profile row shows name, section count, duration and last score when one exists.
  3. Empty state offers presets (ARE-007) and profile creation.
  4. The page works offline from cached profiles; starting offline follows ARE-028.
- **Data:** Reads profiles and attempts.
- **API and events:** List routes from ARE-001 and ARE-032.
- **UI:** Exam-sim landing (rework of the existing page's top level).
- **Repo placement:** Exam-sim page.
- **Dependencies:** ARE-001, ARE-007, ARE-028, ARE-032.
- **Acceptance:**
  - [ ] An active attempt pins to the top with a resume button.
  - [ ] Empty state renders both offers.
- **Test plan:** UI states; handler lists.
- **Sources:** Our design.
- **Baseline:** [~] page exists (verified); its current structure differs.
- **Arabic and RTL:** Page is fully RTL in Arabic UI.

### ARE-037 Exam reminders and countdowns

- **Parent / sub-features:** ARE-022.
- **What it does:** exam dates from the profile or the course feed the countdown channel and the prep planner.
- **Rules and edge cases:**
  1. An exam date anchors: the countdown notification channel (`exam_countdown` exists, verified), the exam-prep plan horizon, and the planner banner.
  2. Countdown notifications follow the fixed delivery gate (NTF-001) and quiet hours (NTF-003).
  3. The day-of-exam reminder uses the time-sensitive class (NTF-005) only when the user enabled it.
  4. Exam dates store a zone id and never shift across travel (CAL-024 all-day rule).
- **Data:** `examDates` table (verified) gains optional profileId and zoneId (migration 040).
- **API and events:** Existing reminders and notification-center routes.
- **UI:** Exam date editor on the profile; countdown chip on the dashboard.
- **Repo placement:** `packages/core/src/exam-prep/` (existing) and notification-center (existing).
- **Dependencies:** NTF-001, NTF-003, NTF-005, CAL-024.
- **Acceptance:**
  - [ ] A date with a zone shows the same calendar day after a device zone change.
  - [ ] Day-of reminder respects DND.
- **Test plan:** Unit date math across zones; handler; manual.
- **Sources:** Repo code (verified `examDates`, `exam_countdown` channel).
- **Baseline:** [~] anchors exist; profile link and zone id are new.
- **Arabic and RTL:** Countdown strings are plural-sensitive (I18N-005); optional Hijri label per CAL-003.

### ARE-038 Exam stats for teachers

- **Parent / sub-features:** ARE-008.
- **What it does:** when a profile is shared into a workspace, the owner sees aggregate stats: attempts, mean score, per-question miss rates, with small-group privacy guards.
- **Rules and edge cases:**
  1. Aggregates show only when at least 5 attempts exist from at least 3 distinct members (`proposal` thresholds), otherwise a 'not enough data' state.
  2. Per-question miss rates list questions by card id with a title snippet, never the learner names beside answers.
  3. The owner sees no individual answers, only the aggregate and the per-member score list members opted to share.
  4. Export of stats is CSV through the existing export path (folder 15), marked with the workspace name.
- **Data:** Aggregate queries over attempt rows; no new tables.
- **API and events:** Stats route under profile handlers, workspace-scoped.
- **UI:** Stats tab on the profile for owners.
- **Repo placement:** Profile handlers; attempt repo.
- **Dependencies:** ARE-008, ARE-032.
- **Acceptance:**
  - [ ] Under the threshold, the route returns the not-enough-data state.
  - [ ] No individual answer text appears in any stats payload (test).
- **Test plan:** Handler threshold tests; payload audit test.
- **Sources:** Our design; thresholds are proposals.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Stats strings are catalog entries; CSV headers stay English.

### ARE-039 Exam-sim error and denied states

- **Parent / sub-features:** ARE-022.
- **What it does:** the full list of ways the exam surface can fail, each with a named UI state and a recovery.
- **Rules and edge cases:**
  1. Assembly 422 codes map to the named pre-start states (ARE-020).
  2. Grading failure after submit: the attempt shows 'grading pending' and retries; results are never fabricated client-side.
  3. Deleted card referenced by a stored paper: results show a 'card removed' placeholder with the prompt preserved from the snapshot.
  4. Permission loss mid-share (workspace revoked): the profile stays usable for attempts already started, hidden for new starts.
  5. Unknown question type from a newer app version: render as 'cannot show this question here' and exclude from navigation counts, with the exam still submittable.
- **Data:** Placeholder rendering from the attempt snapshot.
- **API and events:** Grading status polling on the attempt.
- **UI:** The five named states.
- **Repo placement:** Exam-sim page; grading route.
- **Dependencies:** ARE-020, ARE-022.
- **Acceptance:**
  - [ ] Each state has a UI test.
  - [ ] A revoked share blocks new starts and not in-progress attempts.
- **Test plan:** UI per state; handler for the share rule.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State strings are catalog entries.
