# 24.57 Exam timing controls depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-450+). Anchors: simulation lifecycle ARE-017, session recovery ARE-141, accessibility ARE-242, focus timer module (verified `focus-timer.ts`).

### ARE-450 Per-section timers

- **Parent / sub-features:** ARE-017.
- **What it does:** exams split into sections, each with its own timer; the exam defines whether sections are sequential or free-order.
- **Rules and edge cases:**
  1. Sequential sections lock on submit or expiry; the lock states before the section starts.
  2. Free-order exams show all section timers and warn when any approaches expiry.
  3. Unused time never carries between sections unless the exam says so, stated per exam.
  4. The section structure shows on the pre-start screen (ARE-248).
  5. Section timers run server-trustless from the local clock with drift checks against sync heartbeats.
- **Data:** Section timer config per exam; per-attempt section state.
- **API and events:** Exam routes.
- **UI:** Section timer UI.
- **Repo placement:** Exam player; exam editor.
- **Dependencies:** ARE-017, ARE-248.
- **Acceptance:**
  - [ ] Lock on expiry (handler test).
  - [ ] Drift check corrects display (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-451 Pause and break rules

- **Parent / sub-features:** ARE-450.
- **What it does:** an exam defines pauses: none, limited count, or scheduled breaks; the player shows remaining pauses.
- **Rules and edge cases:**
  1. Pausing freezes the timer and blanks the question area; resume restores exactly.
  2. Scheduled breaks announce at exam start with their times and durations.
  3. Pause during media playback stops playback and the replay counter stays put (ARE-444).
  4. Offline pauses sync their timing data on reconnect (ARE-141 rules).
  5. The attempt log records pauses for review disputes (ARE-085).
- **Data:** Pause event rows per attempt.
- **API and events:** Exam routes.
- **UI:** Pause controls.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-085, ARE-141, ARE-444, ARE-450.
- **Acceptance:**
  - [ ] Timer freeze exact (unit test).
  - [ ] Pauses logged (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-452 Extended-time accommodations

- **Parent / sub-features:** ARE-242.
- **What it does:** per-learner time extensions (for example 1.5x) apply automatically to timed exams when the teacher assigns them.
- **Rules and edge cases:**
  1. Extensions show on the pre-start screen so the learner sees the accommodation before starting.
  2. The timer displays the extended total; the extension factor never shows to other learners.
  3. Extensions apply per learner per exam or per workspace, teacher-set.
  4. Analytics (ARE-308) normalize or annotate extended attempts per the teacher's choice, stated.
  5. Self-exams offer self-set extensions as practice settings (ARE-231 rules).
- **Data:** Extension rows per learner per exam.
- **API and events:** Exam routes; workspace routes.
- **UI:** Extension assignment.
- **Repo placement:** Exam editor; exam player; workspaces.
- **Dependencies:** ARE-231, ARE-242, ARE-308.
- **Acceptance:**
  - [ ] Extension applies automatically (handler test).
  - [ ] Privacy of factors (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-453 Timezone handling for live windows

- **Parent / sub-features:** ARE-226.
- **What it does:** live exam windows state their timezone explicitly and convert for each learner's device timezone.
- **Rules and edge cases:**
  1. The window screen always shows both the exam's stated timezone and the learner's local equivalent.
  2. A learner traveling across timezones sees a notice when their device timezone differs from the exam's.
  3. Late-join rules (ARE-226) compute from absolute instants, never local clock text.
  4. Countdown displays use the device clock with drift correction (ARE-450 rules).
  5. Recorded deadlines in history (ARE-187) store absolute instants and render per viewer locale.
- **Data:** Window instants with timezone labels.
- **API and events:** Exam routes.
- **UI:** Window screens.
- **Repo placement:** Exam library; exam player.
- **Dependencies:** ARE-187, ARE-226, ARE-450.
- **Acceptance:**
  - [ ] Conversion correct across zones (unit test).
  - [ ] Late-join from instants (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Timezone names localize where CLDR provides them.

### ARE-454 Timer warnings and end flow

- **Parent / sub-features:** ARE-450.
- **What it does:** warnings fire at exam-defined marks (defaults 10 and 2 minutes, `proposal`); expiry runs a defined end flow.
- **Rules and edge cases:**
  1. Warnings are visual and optional audio per the learner's sound settings (SND block).
  2. On expiry the player saves all answers, then shows the end screen; no answer is lost to expiry.
  3. Unanswered questions list on the end screen when the exam permits review before final submit.
  4. Forced submit at expiry is stated in the pre-start screen, never a surprise.
  5. The end flow matches the standard lifecycle end states (ARE-017).
- **Data:** Warning config per exam; end-state rows.
- **API and events:** Exam routes.
- **UI:** Warning banners; end screen.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-017, ARE-248, ARE-450, SND-001.
- **Acceptance:**
  - [ ] No answer loss on expiry (integration test).
  - [ ] Warnings fire at marks (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-455 Practice-mode untimed conversion

- **Parent / sub-features:** ARE-450.
- **What it does:** any timed exam converts to untimed practice with one toggle, keeping structure and scoring keys.
- **Rules and edge cases:**
  1. The conversion hides timers entirely; it never runs a paused timer in the background.
  2. Practice attempts flag as untimed in history (ARE-187) and analytics.
  3. Converting back restores the original timing config untouched.
  4. Teachers see aggregate untimed-attempt stats separately (ARE-308).
  5. Self-exam learners convert freely; assigned exams convert only where the teacher allows, stated on the exam.
- **Data:** Untimed flag on attempts.
- **API and events:** Exam routes.
- **UI:** Untimed toggle.
- **Repo placement:** Exam library; exam player.
- **Dependencies:** ARE-187, ARE-231, ARE-308, ARE-450.
- **Acceptance:**
  - [ ] No background timer (unit test).
  - [ ] History flags untimed (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
