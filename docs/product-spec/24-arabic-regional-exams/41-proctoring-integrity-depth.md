# 24.41 Proctoring and integrity depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-347+). Anchors: integrity options ARE-196, monitoring ARE-275 block, audit trail ARE-170, identity window (verified SIGNED_REQUEST_WINDOW_MS 5min in identity-crypto.ts).

### ARE-347 Attempt focus tracking, honest scope

- **Parent / sub-features:** ARE-196.
- **What it does:** where the platform allows, the attempt records app-focus loss events with timestamps; it never records screenshots, audio or other apps' identities.
- **Rules and edge cases:**
  1. The pre-start screen lists exactly what focus tracking records before the learner starts.
  2. Events write to the audit trail (ARE-170) and show to the learner in their own attempt detail.
  3. The teacher sees the same event list the learner sees, nothing more.
  4. Where the platform cannot detect focus loss, the exam states tracking is unavailable rather than pretending.
  5. Focus events never auto-fail an attempt; they are evidence for the teacher's judgment.
- **Data:** Focus event rows on the attempt.
- **API and events:** Attempt routes; platform bridge.
- **UI:** Pre-start disclosure; event list.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-170, ARE-196, ARE-275.
- **Acceptance:**
  - [ ] Event list identical for learner and teacher (handler test).
  - [ ] Unavailable state renders where unsupported (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-348 Question and option shuffling

- **Parent / sub-features:** ARE-196.
- **What it does:** teachers shuffle question order and option order per exam; the shuffle is per attempt and recorded.
- **Rules and edge cases:**
  1. The shuffle seed stores on the attempt so review shows the order the learner saw.
  2. Shuffling never separates a question from its shared stimulus block; block questions move together.
  3. Option shuffle preserves correct-answer mapping exactly; a verification pass runs per attempt.
  4. Practice sessions (ARE-314) may reshuffle freely; recorded attempts never change order retroactively.
  5. The teacher previews a sample shuffle before publishing.
- **Data:** Shuffle seed and order rows.
- **API and events:** Attempt routes.
- **UI:** Shuffle preview.
- **Repo placement:** Exam editor; exam-sim.
- **Dependencies:** ARE-196, ARE-314.
- **Acceptance:**
  - [ ] Seed reproduces the attempt order (unit test).
  - [ ] Answer mapping intact after shuffle (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (exam-sim verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Applies in both directions.

### ARE-349 Attempt identity confirmation

- **Parent / sub-features:** ARE-196.
- **What it does:** high-stakes marked exams ask the learner to confirm identity at start with their account session; no webcam or ID upload exists.
- **Rules and edge cases:**
  1. The confirmation states what it proves (the account holder started) and what it does not.
  2. Sessions use the signed-request window (verified 5-minute window) for start and submit actions.
  3. A stale session at submit re-authenticates gracefully without losing answers (ARE-279 autosave).
  4. Teachers marking an exam high-stakes see the honest limits of the confirmation.
  5. The confirmation step is skippable nowhere when the teacher required it.
- **Data:** Confirmation rows with timestamps.
- **API and events:** Identity module; attempt routes.
- **UI:** Confirmation step.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-196, ARE-279, ARE-347.
- **Acceptance:**
  - [ ] Stale session recovers without data loss (handler test).
  - [ ] Required confirmation cannot be skipped (handler test).
- **Test plan:** Handler.
- **Sources:** Repo code (identity-crypto verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-350 Time-window enforcement

- **Parent / sub-features:** ARE-154.
- **What it does:** exams with a fixed window (start between X and Y) enforce it at attempt start, with the window shown in the learner's timezone.
- **Rules and edge cases:**
  1. The window displays in the learner's timezone with the teacher's timezone noted.
  2. Late starts within a teacher-set grace period (`proposal`, default 15 minutes) start with the lateness recorded.
  3. An attempt running past the window end submits automatically with the same autosave guarantees (ARE-279).
  4. The learner sees a countdown to window close distinct from the exam timer.
  5. Offline attempts (ARE-301) carry the window in the packet and enforce it locally.
- **Data:** Window rows per exam; lateness on attempts.
- **API and events:** Attempt routes.
- **UI:** Window display; countdown.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-154, ARE-155, ARE-279, ARE-301, TWF-001.
- **Acceptance:**
  - [ ] Start outside window refused (handler test).
  - [ ] Auto-submit at window end preserves answers (handler test).
- **Test plan:** Handler.
- **Sources:** Repo code (exam-sim verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Times localize fully.

### ARE-351 Integrity report for teachers

- **Parent / sub-features:** ARE-347.
- **What it does:** per exam, teachers get an integrity report: focus events, timing anomalies (answers faster than a floor), lateness, device changes.
- **Rules and edge cases:**
  1. Every flagged item links its raw events; no score or verdict is computed by the app.
  2. The report states its limits: it records signals, it does not detect cheating.
  3. The anomaly floor is teacher-set per exam with a default of 5 seconds per answer (`proposal`).
  4. Learners see their own report before the teacher publishes results when the teacher enables review-first.
  5. The report exports anonymized (ARE-291) for moderation discussions.
- **Data:** Computed from attempt event rows.
- **API and events:** Stats routes; attempt routes.
- **UI:** Integrity report.
- **Repo placement:** Teacher exams.
- **Dependencies:** ARE-170, ARE-291, ARE-347, ARE-350.
- **Acceptance:**
  - [ ] No auto-verdict text exists (UI test).
  - [ ] Events link from each flag (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-352 Collaboration detection, stated honestly

- **Parent / sub-features:** ARE-351.
- **What it does:** where two attempts show identical unusual patterns, the report flags them for teacher review with the shared evidence listed.
- **Rules and edge cases:**
  1. The flag lists the shared evidence: same wrong answers, same timing pattern, never a probability score.
  2. Both learners see that a flag exists and what evidence it cites, before publication when review-first is on.
  3. The teacher resolves flags with notes recorded to the audit trail (ARE-170).
  4. Flags never affect grades automatically.
  5. The feature documents its false-positive nature in one plain sentence on the report.
- **Data:** Flag rows with evidence links.
- **API and events:** Stats routes.
- **UI:** Flag list; resolution flow.
- **Repo placement:** Teacher exams.
- **Dependencies:** ARE-170, ARE-351.
- **Acceptance:**
  - [ ] Flags never change grades (handler test).
  - [ ] Evidence list renders per flag (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
