# 13.209 Locked section auto-lock timing display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LWQ-001, LWQ-002, LWQ-003, LWQ-004, LWQ-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LWQ block: the auto-lock timer for the locked section (when it re-locks after inactivity or backgrounding), its choices and its display. Lock mechanics live in the LCK block; this file covers the timing surface. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LWQ-001 Auto-lock delay choices

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Locked section -> Auto-lock.
- **What it does:** the learner chooses how quickly the locked section re-locks: immediately on background, after one minute, five minutes or fifteen minutes.
- **Rules and edge cases:**
  1. Choices: immediate, 1 minute, 5 minutes, 15 minutes; default immediate, documented.
  2. The timer counts backgrounding and inactivity per the documented rule for each choice.
  3. Immediate locks the moment the app leaves the foreground, tested.
  4. Timed choices keep the section open while the app stays foregrounded and active, tested.
  5. The choice persists per device and never syncs, documented (LCK rules).
- **Data:** Per-device delay choice.
- **API and events:** Local persistence.
- **UI:** Delay picker.
- **Repo placement:** Settings -> Privacy -> Locked section.
- **Dependencies:** LCK-001, STG-001.
- **Acceptance:**
  - [ ] Choice behavior (UI tests).
  - [ ] No sync (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design; platform lifecycle knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Picker labels localize with time units.

### LWQ-002 Lock state visibility

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Locked section -> Auto-lock.
- **What it does:** the locked state shows consistently: a lock affordance on the section and a clear unlocked indicator while open, without revealing content hints.
- **Rules and edge cases:**
  1. While unlocked, a subtle open-lock indicator shows on the section header (VLT rules), tested.
  2. Locking transitions instantly cover content before any animation, enforced.
  3. The indicators never show content previews or counts, enforced (VLT rules).
  4. The settings surface shows the current delay choice on its row, tested.
  5. The indicators follow the theme and meet contrast minimums (ACC rules).
- **Data:** None.
- **API and events:** None.
- **UI:** Lock indicators.
- **Repo placement:** Library; locked section.
- **Dependencies:** ACC-001, LWQ-001, VLT-001.
- **Acceptance:**
  - [ ] Indicator rendering (UI tests).
  - [ ] Instant cover (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indicators mirror in RTL; labels localize.

### LWQ-003 Inactivity detection honesty

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Locked section -> Auto-lock.
- **What it does:** inactivity means no touches or keyboard input; media playback and reading without touching count per a documented rule.
- **Rules and edge cases:**
  1. The docs define activity: touches, typing, scrolling; playing media alone does not hold the lock open, documented.
  2. Active media playback inside the locked section keeps the section open per the media rule (AUR rules), with the lock engaging when playback ends, tested.
  3. The timer resets on any qualifying activity, tested.
  4. Face-down or screen-off locks immediately regardless of the delay choice, documented per platform.
  5. The behavior lists in the locked-section help article.
- **Data:** Timer state.
- **API and events:** Local persistence.
- **UI:** None.
- **Repo placement:** Locked section.
- **Dependencies:** AUR-001, LWQ-001.
- **Acceptance:**
  - [ ] Timer reset (unit tests).
  - [ ] Screen-off behavior (manual device pass).
- **Test plan:** Unit; manual.
- **Sources:** Platform lifecycle knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### LWQ-004 Re-unlock flow after auto-lock

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Locked section -> Auto-lock.
- **What it does:** returning to a re-locked section shows the normal unlock prompt; auto-lock never changes the unlock method or adds friction beyond it.
- **Rules and edge cases:**
  1. The unlock prompt is identical to the manual lock prompt (LCK rules), tested.
  2. Failed attempts follow the lock's normal backoff rules, documented.
  3. Unlock returns to the exact surface state where the lock engaged, including scroll position, tested.
  4. Auto-lock never logs the learner out of the app itself, stated.
  5. The prompt shows no hints about why the lock engaged (timer versus manual), enforced.
- **Data:** None.
- **API and events:** Local persistence.
- **UI:** Unlock prompt.
- **Repo placement:** Locked section.
- **Dependencies:** LCK-001, LWQ-001.
- **Acceptance:**
  - [ ] Prompt identity (UI test).
  - [ ] State restore (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Prompt strings localize.

### LWQ-005 Auto-lock and shared devices

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Locked section -> Auto-lock.
- **What it does:** the docs position auto-lock as the shared-device safeguard and recommend the immediate choice for shared devices, without enforcing it.
- **Rules and edge cases:**
  1. Help recommends the immediate setting for shared devices in plain language.
  2. The recommendation appears once when the learner first picks a timed delay, with a do-not-show-again choice, tested.
  3. Guest mode (GST rules) always behaves as immediate regardless of the choice, enforced.
  4. The choice never reports anywhere; it is a local privacy setting, enforced.
  5. The docs state the app cannot detect shared use; the learner chooses, stated plainly.
- **Data:** Per-device flags.
- **API and events:** Local persistence.
- **UI:** Recommendation note.
- **Repo placement:** Settings; help.
- **Dependencies:** GST-001, LWQ-001.
- **Acceptance:**
  - [ ] Guest override (unit test).
  - [ ] Note behavior (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Recommendation text localizes.
