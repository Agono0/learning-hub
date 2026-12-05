# 24.8 Exam accessibility in detail (detailed entries)

**Status:** reachable - `packages/core/src/exam-rules/aids.ts` exists and the import graph reaches it; `packages/core/tests/exam-aids.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (new block ARE-120+ for this file). Expands ARE-035 into per-capability entries. The app-wide rules live in folder 13 (ACC-001..006); this file covers what changes inside a timed exam.

### ARE-120 Screen reader exam flow

- **Parent / sub-features:** ARE-035.
- **What it does:** a screen reader user can complete an exam end to end: navigate questions, answer every type, hear time warnings, submit.
- **Rules and edge cases:**
  1. Each question is a labeled group: question number of total, the prompt, then the answer control.
  2. Moving between questions announces the new question number and its answered or flagged state.
  3. Time warnings (ARE-024) announce assertive; autosave confirmations announce at most once per minute (`proposal`) to avoid chatter (ACC-002 throttle).
  4. The question map exposes answered, unanswered and flagged states as text, not only color (ARE-025, ACC-003).
  5. Dictation questions announce the transcript alternative for deaf users (ARE-035 rule 4).
- **Data:** None.
- **API and events:** None.
- **UI:** Whole exam surface.
- **Repo placement:** Exam-sim page; announcer helper (ACC-002).
- **Dependencies:** ARE-024, ARE-025, ARE-035, ACC-002.
- **Acceptance:**
  - [ ] A scripted screen-reader run completes a 5-question exam on one platform (manual).
- **Test plan:** Manual SR script; unit announcer.
- **Sources:** Our design.
- **Baseline:** [~] the rules for this entry are built in `packages/core/src/exam-sim/accessibility.ts` with `packages/core/tests/exam-accessibility.test.ts`: questionGroupLabel, navigationAnnouncement, announceEvent and mapStateSummary. The question group, the move announcement, the throttled event announcer and the map state as counts rather than colour. The words are catalog keys in lane `a16-exam-a11y`, in both languages, so a sitting in Arabic is announced in Arabic; the dictation transcript alternative is `dictationVariant` in `packages/core/src/exam-rules/aids.ts`. Not built: the exam page that renders these, so no manual screen-reader or switch run has been made and no UI test exists yet.
- **Arabic and RTL:** Announcements come from the catalog in the exam language.

### ARE-121 Keyboard-only exam completion

- **Parent / sub-features:** ARE-035.
- **What it does:** every exam action is keyboard-operable: answer, flag, navigate, open the map, submit.
- **Rules and edge cases:**
  1. Answer controls follow their native keyboard model: radio behavior for single choice, toggle for multi-select, text input for typed.
  2. F flags, arrows move, Enter on the map jumps to a question (ARE-025).
  3. Submit is reachable at the end of the tab order and via a documented shortcut with a confirm (ARE-027).
  4. No keyboard trap exists anywhere in the exam, including dialogs and the map sheet (ACC-001).
  5. Focus is visible at 3 pixels under increased contrast (SET-026).
- **Data:** None.
- **API and events:** None.
- **UI:** Whole exam surface.
- **Repo placement:** Exam-sim page.
- **Dependencies:** ARE-025, ARE-027, ACC-001, SET-026.
- **Acceptance:**
  - [ ] A scripted keyboard-only run completes an exam without a pointer (manual).
- **Test plan:** Manual script; UI focus tests.
- **Sources:** Our design.
- **Baseline:** [~] the rules for this entry are built in `packages/core/src/exam-sim/accessibility.ts` with `packages/core/tests/exam-accessibility.test.ts`: examKeyAction, submitControl, trapFree, focusRing and examFocusOrder. The key map, the documented submit shortcut, the trap check, the focus ring width and the rtl-aware focus order. Not built: the exam page that renders these, so no manual screen-reader or switch run has been made and no UI test exists yet.
- **Arabic and RTL:** Focus order reverses in RTL exams (ARE-063).

### ARE-122 Reading support inside exams

- **Parent / sub-features:** ARE-035.
- **What it does:** optional reading aids for dyslexic and low-vision users during exams, off by default and declared on the profile so a proctored-style sitting can disable them.
- **Rules and edge cases:**
  1. Aids offered: text spacing boost, larger Arabic-friendly font size (ARE-068), and line focus (a reading ruler).
  2. The profile can lock aids off for a sitting; the lock shows on the pre-start screen, never surprises mid-exam.
  3. Aids are presentation-only: they change no content and no grading.
  4. Tashkeel display (ARE-066) stays available as a reading aid unless the profile marks the exam as a reading-without-diacritics assessment.
- **Data:** Profile config allowedAids list; user aid prefs (device-local).
- **API and events:** None.
- **UI:** Aid controls in the exam header; pre-start lock note.
- **Repo placement:** Exam-sim page.
- **Dependencies:** ARE-035, ARE-066, ARE-068.
- **Acceptance:**
  - [ ] A locked profile hides the controls (UI test).
  - [ ] Aids on and off change no stored answer (test).
- **Test plan:** UI; manual.
- **Sources:** Our design.
- **Baseline:** [~] the rules for this entry are built in `packages/core/src/exam-rules/aids.ts` with `packages/core/tests/exam-aids.test.ts`: resolveAids and aidAffectsGrading. Aid availability under a profile lock with the lock notice shown before the start, tashkeel withdrawn only for a reading-without-diacritics exam, and aids proven presentation-only. Not built: the exam page that renders these, so no manual screen-reader or switch run has been made and no UI test exists yet.
- **Arabic and RTL:** Arabic line height and spacing follow I18N-003.

### ARE-123 Motor-impairment exam accommodations

- **Parent / sub-features:** ARE-035.
- **What it does:** exams stay completable with switch control, voice control and slow or imprecise pointing.
- **Rules and edge cases:**
  1. All targets meet the 44 pixel minimum (ACC-005), including map cells and flag toggles.
  2. No exam interaction requires a drag: ordering questions offer a tap-to-place alternative (`proposal`).
  3. Extended time (ARE-035) combines with any aid; factors stack by multiplication, capped at 3x (`proposal`).
  4. Hover-only reveals have focus and tap equivalents.
- **Data:** None.
- **API and events:** None.
- **UI:** Whole exam surface.
- **Repo placement:** Exam-sim page.
- **Dependencies:** ACC-005, ARE-035.
- **Acceptance:**
  - [ ] An ordering question completes without drag (UI test).
- **Test plan:** UI; manual with one switch or voice tool.
- **Sources:** Our design.
- **Baseline:** [~] the rules for this entry are built in `packages/core/src/exam-rules/aids.ts` with `packages/core/tests/exam-aids.test.ts`: MIN_TARGET_PX, targetMeetsMinimum, requiredInteractions, completableWithoutDrag, combineTimeFactors and hoverReveal. The 44 px minimum, the no-drag ordering alternative, the capped extended-time stack and hover reveals with focus and tap equivalents. Not built: the exam page that renders these, so no manual screen-reader or switch run has been made and no UI test exists yet.
- **Arabic and RTL:** No direction-specific behavior beyond ARE-063.

### ARE-124 Cognitive load reductions

- **Parent / sub-features:** ARE-035.
- **What it does:** options that lower exam UI pressure: hide the timer, one question per screen, and a simplified results screen.
- **Rules and edge cases:**
  1. Hide-timer keeps the clock running and warns only at the end; the pre-start screen says the timer is hidden but enforced.
  2. One-question-per-screen replaces scrolling with paging and remembers position per question (ARE-023).
  3. The simplified results screen shows score and next step only; the full breakdown stays one tap away (ARE-029).
  4. These are user preferences, allowed by the profile like other aids (ARE-122).
- **Data:** User prefs (device-local); profile aid locks.
- **API and events:** None.
- **UI:** Exam header options; results variants.
- **Repo placement:** Exam-sim page.
- **Dependencies:** ARE-023, ARE-029, ARE-122.
- **Acceptance:**
  - [ ] Hidden timer still auto-submits at zero (test).
- **Test plan:** Unit timing; UI.
- **Sources:** Our design.
- **Baseline:** [~] the rules for this entry are built in `packages/core/src/exam-rules/aids.ts` (timerDisplay) and `packages/core/src/exam-sim/accessibility.ts` (autoSubmitAt, pagedPosition, examResultsView) with `packages/core/tests/exam-aids.test.ts` and `packages/core/tests/exam-accessibility.test.ts`. The hidden-but-enforced timer, the auto-submit at zero, the one-question paging position and the simplified results with the breakdown one step away. Not built: the exam page that renders these, so no manual screen-reader or switch run has been made and no UI test exists yet.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-125 Hearing accommodations in exams

- **Parent / sub-features:** ARE-035.
- **What it does:** nothing in an exam depends on hearing: dictation has the transcript alternative, audio cues have visual twins.
- **Rules and edge cases:**
  1. Dictation questions offer the transcript variant, marked as a different skill than listening (ARE-035).
  2. Time warnings and completions never rely on sound; haptics and visual banners carry them (ARE-024).
  3. Any future audio content ships with captions or transcript as part of the content, validated at authoring (ARE-017 health check).
- **Data:** Content validation flags for audio without transcript.
- **API and events:** Health check (ARE-017).
- **UI:** Transcript variant; visual cues.
- **Repo placement:** Exam-sim page; profile editor validation.
- **Dependencies:** ARE-017, ARE-024, ARE-035.
- **Acceptance:**
  - [ ] An audio question without transcript fails the health check (test).
- **Test plan:** Unit validation; UI.
- **Sources:** Our design.
- **Baseline:** [~] the rules for this entry are built in `packages/core/src/exam-rules/aids.ts` with `packages/core/tests/exam-aids.test.ts`: dictationVariant, warningChannels and audioHealthCheck. The transcript variant as a reading skill, sound-free cues with visual and haptic twins, and the audio-without-transcript health check. Not built: the exam page that renders these, so no manual screen-reader or switch run has been made and no UI test exists yet.
- **Arabic and RTL:** Transcripts keep their content direction (LAN-003).

### ARE-126 Accessibility statement and self-test page

- **Parent / sub-features:** ARE-035.
- **What it does:** a public-in-app page lists the exam accessibility behaviors and lets users run a self-check of their setup before an exam day.
- **Rules and edge cases:**
  1. The statement names supported behaviors and known limits in plain words, per locale.
  2. The self-check verifies: screen reader announcement works, keyboard flow works, zoom at 200 percent readable, TTS available for dictation, reduced motion respected.
  3. Each self-check item reports pass or fail with a fix hint; results stay on the device.
  4. The page is reachable from settings and from the exam pre-start screen.
- **Data:** None.
- **API and events:** None.
- **UI:** Accessibility page; self-check flow.
- **Repo placement:** Settings area; exam-sim page link.
- **Dependencies:** ARE-035, ACC-001..006.
- **Acceptance:**
  - [ ] Each self-check item runs and reports (UI test).
- **Test plan:** UI; manual.
- **Sources:** Our design.
- **Baseline:** [~] the rules for this entry are built in `packages/core/src/exam-sim/accessibility.ts` with `packages/core/tests/exam-accessibility.test.ts`: EXAM_ACCESSIBILITY_SELF_TEST and selfTestSummary for the checklist the statement page shows, and EXAM_SELF_CHECK_ITEMS and runExamSelfCheck for the five things a learner verifies on their own device, each with a fix for a failure and the result kept on the device. The labels, fixes and the statement's known limits are catalog keys in lane `a16-exam-a11y`, in both languages. The statement page itself is not built, so there are no entry points to assert. Not built: the exam page that renders these, so no manual screen-reader or switch run has been made and no UI test exists yet.
- **Arabic and RTL:** The statement is fully translated (I18N-001).
