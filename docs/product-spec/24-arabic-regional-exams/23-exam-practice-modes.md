# 24.23 Exam practice modes (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-229+). Anchors: exam-prep module (verified), weakness module (verified), exam-sim interfaces (verified).

### ARE-229 Weakest-only drill

- **Parent / sub-features:** ARE-013.
- **What it does:** one-tap drill over the exam pool's weakest cards, using the verified weakness radar as the source.
- **Rules and edge cases:**
  1. The pool orders by the radar's skill scores (verified) and takes the bottom slice the learner sizes (10, 20, 50).
  2. Cards under the low-confidence threshold (ARE-143) are marked as such in the drill.
  3. Drill results write normal review state; the drill screen links the radar after finishing.
  4. The drill never repeats a card the learner already passed today (minGain rule applies, verified constant).
- **Data:** Radar inputs; review rows (existing).
- **API and events:** Prep routes; weakness module (existing).
- **UI:** Drill setup and session.
- **Repo placement:** Exam-prep; `weakness.ts` (existing).
- **Dependencies:** ARE-013, ARE-134, ARE-143.
- **Acceptance:**
  - [ ] The slice contains only bottom-slice cards (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified modules).
- **Baseline:** [~] radar exists; [ ] drill mode.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-230 Timed sprint mode

- **Parent / sub-features:** ARE-020.
- **What it does:** a short fixed-question sprint (10 questions, 5 minutes default, editable) for daily pace practice.
- **Rules and edge cases:**
  1. Sprint length and question count are editable within bounds (5..50 questions, 1..30 minutes, `proposal`).
  2. Sprints grade instantly and show per-question time against the sprint average.
  3. Sprints do not count as exam attempts; they log as practice (ARE-177 rule).
  4. Daily sprint streaks feed the general streak through ARE-148.
- **Data:** Sprint session rows. New migration, number assigned at implementation.
- **API and events:** Practice routes.
- **UI:** Sprint setup; result screen.
- **Repo placement:** Exam-sim; practice area.
- **Dependencies:** ARE-020, ARE-148, ARE-177.
- **Acceptance:**
  - [ ] Sprint results never appear in attempt history (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Timer digits per FMT-001.

### ARE-231 Error-log review mode

- **Parent / sub-features:** ARE-144.
- **What it does:** a dedicated mode replays the questions the learner got wrong across attempts, newest first, until each is answered correctly once.
- **Rules and edge cases:**
  1. The error log builds from graded attempts (ARE-048); practice modes feed it too.
  2. A question leaves the log after one correct replay; it re-enters on a new error.
  3. The log filters by section and by error age.
  4. Clearing the log is one action with confirm and an audit note.
- **Data:** Error log rows. New migration, number assigned at implementation.
- **API and events:** Practice routes.
- **UI:** Error log screen; replay session.
- **Repo placement:** Exam-sim; grading area.
- **Dependencies:** ARE-048, ARE-144, ARE-170.
- **Acceptance:**
  - [ ] A correct replay removes the entry (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Question text renders bidi-safe.

### ARE-232 Section-focused practice

- **Parent / sub-features:** ARE-229.
- **What it does:** the learner picks one section and drills only it, with the section's grading model applied.
- **Rules and edge cases:**
  1. The pool limits to the section's questions; counts show before start.
  2. Results roll up into the section's radar score (ARE-143).
  3. A section with no questions offers the import and authoring actions (ARE-182, ARE-127).
  4. Practice here never touches other sections' scheduling.
- **Data:** Section pools (existing concept).
- **API and events:** Practice routes.
- **UI:** Section picker; session.
- **Repo placement:** Exam-prep; exam authoring.
- **Dependencies:** ARE-127, ARE-143, ARE-182, ARE-229.
- **Acceptance:**
  - [ ] The session draws only from the chosen section (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Section names render bidi-safe.

### ARE-233 Mock exam day rehearsal

- **Parent / sub-features:** ARE-020.
- **What it does:** a full rehearsal mode runs the exam end to end under real conditions: full timing, lockdown options (ARE-196), no pauses, embargoed review until finished.
- **Rules and edge cases:**
  1. Rehearsal uses a fresh assembly (ARE-010) excluding questions from the last 3 attempts where the pool allows.
  2. The result presents as a rehearsal with the estimate label (ARE-137), never as a predicted score.
  3. Rehearsal attempts store as attempts flagged rehearsal; statistics can filter them (ARE-142).
  4. The mode suggests the exam's real start time of day for circadian fidelity (`proposal`).
- **Data:** Attempt rows with rehearsal flag.
- **API and events:** Attempt routes.
- **UI:** Rehearsal setup; result screen.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-010, ARE-020, ARE-137, ARE-142, ARE-196.
- **Acceptance:**
  - [ ] Rehearsal attempts filter out of trend views when excluded (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-234 Marathon mode

- **Parent / sub-features:** ARE-230.
- **What it does:** an endurance mode: the full pool in one session with breaks the learner schedules, tracking stamina metrics.
- **Rules and edge cases:**
  1. Breaks schedule every N questions (learner-set, default 50) with a countdown and resume.
  2. The session saves state at every answer; quitting resumes later (ARE-236 area).
  3. Stamina metrics show accuracy per quarter of the session (facts, not judgments).
  4. Marathon sessions count once for the streak (ARE-148).
- **Data:** Session rows with quarter markers.
- **API and events:** Practice routes.
- **UI:** Marathon setup; break screens.
- **Repo placement:** Exam-sim; practice area.
- **Dependencies:** ARE-148, ARE-230, ARE-236.
- **Acceptance:**
  - [ ] Accuracy per quarter computes from fixture answers (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-235 Flash review mode

- **Parent / sub-features:** ARE-229.
- **What it does:** a rapid flip-through of card fronts with self-grading, for the last hours before an exam.
- **Rules and edge cases:**
  1. Flash mode skips the scheduler: self-grades never change card state; the mode says so up front.
  2. Session size and section scope are pickable (ARE-232 mechanism).
  3. The mode is available offline from packs (ARE-086).
  4. Flash sessions log as activity (ARE-148) but not as reviews.
- **Data:** Session log rows.
- **API and events:** Practice routes.
- **UI:** Flash session screen.
- **Repo placement:** Exam-prep; review flow.
- **Dependencies:** ARE-086, ARE-148, ARE-229, ARE-232.
- **Acceptance:**
  - [ ] Self-grades leave card state unchanged (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Card faces follow ARB-002 shaping.
