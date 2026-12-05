# 24.37 Exam accessibility depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-320+). Anchors: accessibility ACC block, exam-sim page (verified interfaces), speech module (verified `speech.ts`, speak, isSpeechAvailable).

### ARE-320 Extra time accommodation

- **Parent / sub-features:** ARE-155.
- **What it does:** a learner profile carries an extra-time multiplier (1.25x, 1.5x, 2x) that timed exams apply automatically.
- **Rules and edge cases:**
  1. The multiplier is learner-set or teacher-granted per workspace; the attempt screen shows the adjusted time.
  2. Teacher-granted multipliers appear in the member list scope (ARE-289), never public.
  3. The multiplier applies to section timers and total timers consistently.
  4. Attempts record the multiplier used, shown on the results screen for transparency.
  5. Offline packets (ARE-301) carry the multiplier of the exporting roster state.
- **Data:** Multiplier on profile and attempt rows.
- **API and events:** Attempt routes; profile routes.
- **UI:** Timer display; results note.
- **Repo placement:** Exams area; profile.
- **Dependencies:** ARE-155, ARE-289, ARE-301.
- **Acceptance:**
  - [ ] Adjusted timers equal base times multiplier (unit test).
  - [ ] Multiplier recorded on the attempt row (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-321 Screen reader exam flow

- **Parent / sub-features:** ACC-001.
- **What it does:** the full attempt flow is operable by screen reader: questions, options, navigation, timer announcements.
- **Rules and edge cases:**
  1. Timer announcements fire at half time, 5 minutes and 1 minute, polite priority so they never interrupt answer reading.
  2. Option groups expose proper radio semantics with question context.
  3. The question navigator (ARE-281) announces answered and flagged states.
  4. Focus moves predictably on question change: to the question text, never to the timer.
  5. All flows pass a scripted screen reader run per release.
- **Data:** None beyond attempt rows.
- **API and events:** Local rendering.
- **UI:** Attempt screens.
- **Repo placement:** Exam-sim.
- **Dependencies:** ACC-001, ARE-281.
- **Acceptance:**
  - [ ] Scripted reader run completes an attempt end to end (CI test).
  - [ ] Timer announcements use polite priority (manual check).
- **Test plan:** CI; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic screen reader text follows locale, including digits (ARB block).

### ARE-322 Question text-to-speech

- **Parent / sub-features:** ARE-321.
- **What it does:** any question can be read aloud using the speech module (verified speak, isSpeechAvailable), with per-question replay.
- **Rules and edge cases:**
  1. Read-aloud is learner-controlled per question; nothing auto-plays in exams.
  2. Where speech is unavailable (verified isSpeechAvailable), the control hides with a settings link to voices (SND block).
  3. Playback pauses timers only where the extra-time accommodation applies (ARE-320); otherwise time keeps running and the UI says so.
  4. Speech rate follows the audio settings (SND block).
  5. Read-aloud never leaks to shared or proctored surfaces.
- **Data:** None.
- **API and events:** Speech module.
- **UI:** Read-aloud control.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-320, ARE-321, SND-001.
- **Acceptance:**
  - [ ] Control hides when speech unavailable (unit test).
  - [ ] Timer behavior matches accommodation state (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (speech verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic voices come from the speech module's voice selection.

### ARE-323 High-contrast and reduced-motion exam mode

- **Parent / sub-features:** THM-001.
- **What it does:** exam screens honor high-contrast and reduced-motion settings with exam-specific checks: no color-only answer states, no animated timers.
- **Rules and edge cases:**
  1. Answer state (correct, wrong, flagged) always carries an icon and text, never color alone.
  2. Timer urgency uses text and shape changes, not flashing.
  3. Contrast passes the verified assertAA check (design-tokens.ts) for every exam theme state.
  4. Reduced motion removes transitions on question change.
  5. These rules apply in practice mode (ARE-317) identically.
- **Data:** None.
- **API and events:** Local rendering.
- **UI:** Attempt screens.
- **Repo placement:** Exam-sim.
- **Dependencies:** ACC-001, ARE-317, THM-001.
- **Acceptance:**
  - [ ] Every state passes assertAA (CI test).
  - [ ] No color-only state exists (manual checklist).
- **Test plan:** CI; manual.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Applies in both directions.

### ARE-324 Keyboard-only exam completion

- **Parent / sub-features:** KBD-001.
- **What it does:** an entire attempt completes by keyboard: navigation, answer entry, flagging, submit, with a shortcut help overlay.
- **Rules and edge cases:**
  1. Every mouse action has a documented key equivalent listed in the overlay.
  2. Focus traps never occur; tab order follows the visual order in both LTR and RTL.
  3. The submit action requires a distinct two-step key path to prevent accidents.
  4. Shortcut conflicts with OS or assistive tech are listed in the help overlay.
  5. The overlay opens with one key from any exam screen.
- **Data:** None.
- **API and events:** Local.
- **UI:** Shortcut overlay.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-281, KBD-001.
- **Acceptance:**
  - [ ] Scripted keyboard run completes an attempt (CI test).
  - [ ] No focus trap found in tab-walk test (CI test).
- **Test plan:** CI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Physical keys stay fixed in RTL (QCK-003 rule).

### ARE-325 Dyslexia-friendly question display

- **Parent / sub-features:** ACC-001.
- **What it does:** question text supports increased letter and line spacing and a larger font scale independent of the app-wide text size.
- **Rules and edge cases:**
  1. Exam text scale ranges 100 to 175 percent (`proposal`) and persists per learner.
  2. Spacing changes never break layout: options wrap, images scale, no overlap at maximum.
  3. The setting lives in exam settings and accessibility settings, same value.
  4. Diagrams and tables keep their structure at all scales.
  5. The setting applies to practice and review of results too.
- **Data:** Scale value in settings store.
- **API and events:** Local rendering.
- **UI:** Scale control.
- **Repo placement:** Settings; exam-sim.
- **Dependencies:** ACC-001, ARE-317, SET-007.
- **Acceptance:**
  - [ ] No layout overlap at 175 percent on fixtures (UI test).
  - [ ] Scale persists across attempts (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic shaping stays correct at all scales and spacing.

### ARE-326 Accessible math and diagram alternatives

- **Parent / sub-features:** ARE-321.
- **What it does:** questions with images or formulas require a text alternative that screen readers and read-aloud use.
- **Rules and edge cases:**
  1. The exam editor refuses to publish a question whose image lacks alt text (ARE-190 editor rules extended).
  2. Alt text renders inline for learners who prefer reading, behind a toggle.
  3. Formulas carry a spoken-form field written by the author; no automatic math speech is promised.
  4. Legacy questions without alternatives list on the teacher board (ARE-216) with a fix queue.
  5. Exports include alt text.
- **Data:** Alt text and spoken-form columns.
- **API and events:** Exam routes.
- **UI:** Editor validation; reader toggle.
- **Repo placement:** Exam editor; exam-sim.
- **Dependencies:** ARE-190, ARE-216, ARE-321.
- **Acceptance:**
  - [ ] Publish refuses missing alt text (handler test).
  - [ ] Fix queue lists legacy gaps (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alt text in Arabic reads correctly right to left.
