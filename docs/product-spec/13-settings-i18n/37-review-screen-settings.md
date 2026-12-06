# 13.37 Review screen settings (detailed entries)

**Status:** reachable - `packages/core/src/review.ts` exists and the import graph reaches it; `packages/core/tests/review.test.ts` imports it; not driven in a browser.

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RVW-001, RVW-002, RVW-003, RVW-004, RVW-005, RVW-006. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RVW-001 Answer button layout

- **Parent / sub-features:** KBD-003.
- **What it does:** the user picks the grading button layout: four buttons (again, hard, good, easy, default) or two (again, good).
- **Rules and edge cases:**
  1. Two-button mode maps to the scheduler's nearest grades; the mapping is named on the setting.
  2. Button order is fixed; RTL mirrors visual order with labels unchanged (LAN-002).
  3. Intervals show per SET-043's format on each button.
  4. Exam grading never uses these buttons (ARE-121).
- **Data:** Layout preference.
- **API and events:** Local store.
- **UI:** Layout picker with preview.
- **Repo placement:** Review flow; settings.
- **Dependencies:** ARE-121, LAN-002, SET-043.
- **Acceptance:**
  - [ ] Two-button mode emits only the two mapped grades (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (review module verified to exist).
- **Baseline:** [ ] not built as a setting.
- **Arabic and RTL:** Mirroring rule is the Arabic-specific note.

### RVW-002 Swipe gestures

- **Parent / sub-features:** RVW-001.
- **What it does:** the user enables swipe-to-grade on touch devices and maps directions to grades.
- **Rules and edge cases:**
  1. Off by default; enabling shows the mapping editor with conflict checks (KBD-002 mechanism).
  2. Every swipe action has a button equivalent; gestures never remove buttons (ACC-023).
  3. A swipe shows its grade confirmation animation before applying, with undo (RVW-005).
  4. The mapping is per device.
- **Data:** Gesture map per device.
- **API and events:** Local store.
- **UI:** Gesture settings.
- **Repo placement:** Review flow; settings.
- **Dependencies:** ACC-023, KBD-002, RVW-001, RVW-005.
- **Acceptance:**
  - [ ] A mapped swipe applies its grade and offers undo (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Swipe direction semantics mirror in RTL (LAN-002).

### RVW-003 Auto-reveal answer

- **Parent / sub-features:** RVW-001.
- **What it does:** the user can set cards to reveal the answer after a chosen delay, off by default.
- **Rules and edge cases:**
  1. Delay choices: off (default), 3, 5, 10 seconds; the countdown shows subtly.
  2. Any interaction cancels the countdown.
  3. Screen reader users get the reveal announced per ACC-024 levels.
  4. The setting never applies during exams.
- **Data:** Delay preference.
- **API and events:** Local store.
- **UI:** Auto-reveal picker.
- **Repo placement:** Review flow; settings.
- **Dependencies:** ACC-024, ARE-121, RVW-001.
- **Acceptance:**
  - [ ] Interaction cancels the countdown (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No Arabic-specific behavior.

### RVW-004 Session progress display

- **Parent / sub-features:** SST-001.
- **What it does:** the user picks what the session header shows: cards remaining (default), time elapsed, both, or minimal.
- **Rules and edge cases:**
  1. Minimal shows a thin bar only; numbers stay one tap away.
  2. Counts show new versus review split when the session mixes them.
  3. The display never shows projected end times that could pressure (NTF-056 tone).
  4. Exam screens keep their own headers (ARE-209).
- **Data:** Display preference.
- **API and events:** Local store.
- **UI:** Progress display picker.
- **Repo placement:** Review flow; settings.
- **Dependencies:** ARE-209, NTF-056, SST-001.
- **Acceptance:**
  - [ ] Minimal mode hides numeric counters (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers per FMT-001.

### RVW-005 Undo window

- **Parent / sub-features:** RVW-001.
- **What it does:** grading mistakes undo within a user-set window: 5 seconds (default), 10 seconds, or until the next card.
- **Rules and edge cases:**
  1. The undo affordance stays visible for the window; until-next-card keeps it on the summary line.
  2. Undo restores the exact prior scheduling state (revlog entry marks undone, never deleted).
  3. Undo works offline and syncs as a state change (SET-044 rules).
  4. Exam grading has no undo (ARE-121 integrity).
- **Data:** Window preference; revlog marks.
- **API and events:** Review routes.
- **UI:** Undo affordance; setting.
- **Repo placement:** Review flow; settings.
- **Dependencies:** ARE-121, RVW-001, SET-044.
- **Acceptance:**
  - [ ] Undo restores the fixture prior state (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (review module verified to exist).
- **Baseline:** [ ] not built as a setting.
- **Arabic and RTL:** Strings are catalog entries.

### RVW-006 Next-card preview

- **Parent / sub-features:** RVW-003.
- **What it does:** the user can show a subtle preview of the next card's deck and type while grading, off by default.
- **Rules and edge cases:**
  1. The preview shows deck name and card type only, never content.
  2. Deck names render bidi-safe (ARB-003).
  3. The preview never appears for leech-flagged cards mid-flow (SET-041 interruptions take the screen).
  4. The setting is per device.
- **Data:** Preference flag.
- **API and events:** None.
- **UI:** Preview toggle.
- **Repo placement:** Review flow; settings.
- **Dependencies:** ARB-003, RVW-001, SET-041.
- **Acceptance:**
  - [ ] Preview renders no content fields (snapshot test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bidi-safe names are the Arabic-specific rule.
