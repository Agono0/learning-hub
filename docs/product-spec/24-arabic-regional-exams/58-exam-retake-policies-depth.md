# 24.58 Exam retake policies depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-456+). Anchors: lifecycle ARE-017, history ARE-187, analytics ARE-308, self-exams ARE-231.

### ARE-456 Attempt limits and cooldowns

- **Parent / sub-features:** ARE-017.
- **What it does:** exams define max attempts and optional cooldowns between them; the policy shows before the first attempt.
- **Rules and edge cases:**
  1. The pre-start screen (ARE-248) always states attempts used, remaining, and any cooldown.
  2. Cooldowns compute from the last attempt's end instant, shown as a countdown.
  3. Teachers see per-learner attempt consumption on the board (ARE-216).
  4. Practice conversions (ARE-455) never consume graded attempts, stated on the toggle.
  5. Abandoned attempts count or not per the exam's stated policy (ARE-141 recovery rules).
- **Data:** Attempt policy per exam; attempt rows per learner.
- **API and events:** Exam routes.
- **UI:** Attempt policy displays.
- **Repo placement:** Exam library; exam player; workspaces.
- **Dependencies:** ARE-141, ARE-216, ARE-248, ARE-455.
- **Acceptance:**
  - [ ] Cooldown countdown correct (unit test).
  - [ ] Policy shown pre-start (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-457 Score aggregation across attempts

- **Parent / sub-features:** ARE-187.
- **What it does:** multi-attempt exams define aggregation: best, latest, or average; the certificate (ARE-332) states which produced it.
- **Rules and edge cases:**
  1. The aggregation rule shows on the exam info screen before any attempt.
  2. History lists all attempts with the aggregated score highlighted per the rule.
  3. Certificates name the aggregation rule and the attempts considered.
  4. Changing the rule applies to future attempts only; the change logs (ARE-170).
  5. Analytics break down per-aggregation-rule cohorts for the teacher.
- **Data:** Aggregation rule per exam.
- **API and events:** Exam routes; analytics.
- **UI:** Aggregation displays.
- **Repo placement:** Exam editor; exam library; results.
- **Dependencies:** ARE-170, ARE-187, ARE-308, ARE-332.
- **Acceptance:**
  - [ ] Aggregation computed per rule (unit test).
  - [ ] Certificate states rule (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-458 Retake with variant assembly

- **Parent / sub-features:** ARE-456.
- **What it does:** retakes can assemble a fresh variant from the question pool (ARE-375) with the same blueprint (ARE-012).
- **Rules and edge cases:**
  1. The variant respects the blueprint's topic and difficulty mix exactly.
  2. Already-seen questions deprioritize but never hard-exclude, stated in teacher docs.
  3. The learner is told the retake is a fresh variant, not the same questions.
  4. Variant assembly runs offline from the pack's full pool.
  5. The attempt row records the variant seed for dispute review (ARE-085).
- **Data:** Variant seeds per attempt.
- **API and events:** Exam routes.
- **UI:** Retake flow.
- **Repo placement:** Exam player; exam editor.
- **Dependencies:** ARE-012, ARE-085, ARE-375, ARE-456.
- **Acceptance:**
  - [ ] Blueprint respected (unit test).
  - [ ] Seed recorded (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-459 Retake review-before-retry

- **Parent / sub-features:** ARE-456.
- **What it does:** where the exam allows, the learner reviews their previous attempt's feedback before starting the retake.
- **Rules and edge cases:**
  1. Review access between attempts follows the exam's feedback-release rules (ARE-174).
  2. The review shows only what the release rules allow at that moment.
  3. The pre-retake screen links the review directly.
  4. Teachers see whether learners used review before retakes, as an aggregate stat only.
  5. Self-exams always allow review between attempts (ARE-231 rules).
- **Data:** Review-access events per attempt.
- **API and events:** Exam routes; analytics.
- **UI:** Review-before-retry flow.
- **Repo placement:** Exam player; results.
- **Dependencies:** ARE-174, ARE-231, ARE-308, ARE-456.
- **Acceptance:**
  - [ ] Release rules gate review (handler test).
  - [ ] Aggregate-only teacher stat (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-460 Attempt reset for teaching

- **Parent / sub-features:** ARE-456.
- **What it does:** teachers reset a learner's attempts (re-open consumed attempts) with a reason, logged and visible to the learner.
- **Rules and edge cases:**
  1. The reset names the reason in free text, required.
  2. The learner sees the reset and its reason in their attempt history.
  3. Reset never edits prior attempt records; it adds allowance.
  4. Bulk reset per class exists with per-learner reasons skipped only by a stated class-level reason.
  5. Resets log in the audit trail (ARE-170).
- **Data:** Reset rows with reasons.
- **API and events:** Exam routes; workspace routes.
- **UI:** Reset actions.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-170, ARE-187, ARE-456.
- **Acceptance:**
  - [ ] Reason required (handler test).
  - [ ] Learner sees reset (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-461 Retake analytics

- **Parent / sub-features:** ARE-308.
- **What it does:** teacher analytics show retake patterns: score deltas between attempts, review usage, time between attempts.
- **Rules and edge cases:**
  1. Deltas show per learner and aggregated per class.
  2. The analytics state when sample sizes are too small to interpret.
  3. Retake data exports with the class analytics export (ARE-311).
  4. Member-facing views show the learner only their own pattern.
  5. No cross-workspace comparison of retake patterns exists.
- **Data:** Computed from attempt rows.
- **API and events:** Analytics routes.
- **UI:** Retake analytics views.
- **Repo placement:** Workspaces; analytics.
- **Dependencies:** ARE-187, ARE-308, ARE-311, ARE-456.
- **Acceptance:**
  - [ ] Delta math correct (unit test).
  - [ ] Small-sample notice (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
