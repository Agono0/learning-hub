# 24.60 Exam dispute evidence depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-468+). Anchors: disputes ARE-085, audit ARE-170, attempt records ARE-187, timing ARE-451.

### ARE-468 Attempt evidence bundle

- **Parent / sub-features:** ARE-085.
- **What it does:** each attempt keeps an evidence bundle: answers with timestamps, pause log, timing data and variant seed, exportable for disputes.
- **Rules and edge cases:**
  1. The bundle assembles on demand from attempt rows; nothing duplicates at capture time.
  2. The export formats as readable text with per-section timing tables.
  3. The learner sees their own bundle; teachers see bundles for their exams only.
  4. Bundles state their generation time and the app's version.
  5. No bundle includes other learners' data.
- **Data:** Computed from attempt rows.
- **API and events:** Exam routes.
- **UI:** Bundle export.
- **Repo placement:** Results; disputes.
- **Dependencies:** ARE-085, ARE-187, ARE-451.
- **Acceptance:**
  - [ ] Bundle complete vs fixture (unit test).
  - [ ] Scope rules enforced (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bundle headers localize; answer content renders as captured.

### ARE-469 Dispute filing flow

- **Parent / sub-features:** ARE-468.
- **What it does:** learners file disputes per question from the results screen, choosing a reason category and adding free text.
- **Rules and edge cases:**
  1. Categories are fixed (wrong key, ambiguous wording, media failure, timing issue) plus other with required text.
  2. The filed dispute attaches the relevant bundle excerpt automatically.
  3. The flow states the workspace's dispute-handling expectation honestly (teacher-reviewed, no SLA promised).
  4. Filing works offline and queues (QUE-001 rules).
  5. The learner sees dispute status (open, answered, closed) in history.
- **Data:** Dispute rows with status.
- **API and events:** Exam routes; sync engine.
- **UI:** Dispute flow.
- **Repo placement:** Results; exam player.
- **Dependencies:** ARE-085, ARE-468, QUE-001.
- **Acceptance:**
  - [ ] Offline filing queues (integration test).
  - [ ] Excerpt attached (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-470 Teacher dispute workbench

- **Parent / sub-features:** ARE-469.
- **What it does:** teachers review disputes in a queue with the question, the answer, the bundle excerpt and resolution actions.
- **Rules and edge cases:**
  1. Resolutions are: uphold, adjust score with stated delta, or void the question for all attempts.
  2. Void-for-all recomputes affected scores and lists the affected count before commit.
  3. Every resolution requires a written note to the learner.
  4. The queue sorts by age and filters by exam.
  5. Resolutions log in the audit trail (ARE-170).
- **Data:** Resolution rows.
- **API and events:** Exam routes; workspace routes.
- **UI:** Dispute workbench.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-170, ARE-360, ARE-469.
- **Acceptance:**
  - [ ] Void-for-all recompute correct (unit test).
  - [ ] Note required (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-471 Dispute outcome communication

- **Parent / sub-features:** ARE-470.
- **What it does:** the learner receives the resolution with the teacher's note, the score delta where any, and the final state.
- **Rules and edge cases:**
  1. Notifications follow the learner's NCH settings; the outcome always lands in history regardless.
  2. The outcome view links the updated results screen.
  3. No re-dispute loop exists inside the app; copy states the teacher's decision is final within the app.
  4. Outcomes sync to all the learner's devices.
  5. Voided questions annotate in history with the void reason.
- **Data:** Outcome rows.
- **API and events:** Exam routes; sync engine.
- **UI:** Outcome views.
- **Repo placement:** Results; notifications.
- **Dependencies:** ARE-187, ARE-470, NCH-001.
- **Acceptance:**
  - [ ] History annotated (handler test).
  - [ ] Sync delivery (integration test).
- **Test plan:** Handler; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-472 Evidence retention

- **Parent / sub-features:** ARE-468.
- **What it does:** attempt evidence keeps for the exam's retention window (default one year `proposal`), stated on the exam info screen.
- **Rules and edge cases:**
  1. The retention window is workspace-configurable with a floor stated in the UI.
  2. Expiry deletes evidence rows, not scores; history keeps the score line.
  3. Open disputes pause evidence deletion for the disputed attempts.
  4. The retention policy displays in the dispute flow so filings happen inside the window.
  5. Deletion events log in the audit trail where sync is on.
- **Data:** Retention config; deletion log rows.
- **API and events:** Exam routes.
- **UI:** Retention displays.
- **Repo placement:** Exam editor; settings-adjacent.
- **Dependencies:** ARE-170, ARE-187, ARE-468.
- **Acceptance:**
  - [ ] Open dispute pauses deletion (unit test).
  - [ ] Score survives evidence expiry (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-473 Integrity-flag correlation

- **Parent / sub-features:** ARE-468.
- **What it does:** where proctoring flags exist (ARE-347), the dispute view shows them beside the evidence, labeled as signals not verdicts.
- **Rules and edge cases:**
  1. Flags render with their exact rule names, never scores without explanation.
  2. The copy states flags can be wrong and disputes exist for that reason.
  3. Teachers dismiss or confirm flags per attempt, logged.
  4. Learners see which flags attached to their attempt when a dispute references them.
  5. No flag auto-fails anyone; consequences are always teacher actions (ARE-353 rules).
- **Data:** Flag rows per attempt.
- **API and events:** Exam routes.
- **UI:** Flag displays.
- **Repo placement:** Disputes; workspaces.
- **Dependencies:** ARE-347, ARE-353, ARE-468, ARE-470.
- **Acceptance:**
  - [ ] Flag labels shown (UI test).
  - [ ] No auto-fail path exists (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
