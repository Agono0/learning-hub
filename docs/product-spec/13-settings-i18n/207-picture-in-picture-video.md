# 13.207 Picture-in-picture video display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PXD-001, PXD-002, PXD-003, PXD-004, PXD-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PXD block: picture-in-picture playback for video content, when it engages, its window behavior and its limits in focused contexts. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PXD-001 PiP engagement rules

- **Parent / sub-features:** Parent surface: Settings -> Media -> Picture in picture.
- **What it does:** video can keep playing in a small floating window when the learner navigates away from the player, where the platform supports it.
- **Rules and edge cases:**
  1. PiP engages from an explicit control on the player and, per platform, on navigating away; the behavior lists per platform in help.
  2. PiP never starts automatically on app backgrounding unless the platform default does so; the docs state the platform behavior honestly.
  3. The feature toggles in settings; default on where supported.
  4. Unsupported platforms hide the control and the setting explains, tested.
  5. Only video content uses PiP; audio continues per the audio background rules (AUR), documented.
- **Data:** Per-device feature flag.
- **API and events:** Platform PiP APIs.
- **UI:** PiP control.
- **Repo placement:** Video player; settings.
- **Dependencies:** AUR-001, MED-001, STG-001.
- **Acceptance:**
  - [ ] Control behavior (manual device pass).
  - [ ] Unsupported display (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Platform PiP knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Control and setting labels localize.

### PXD-002 PiP window behavior

- **Parent / sub-features:** Parent surface: Settings -> Media -> Picture in picture.
- **What it does:** the PiP window follows platform window rules: movable, resizable within platform bounds, with play, close and return-to-app controls.
- **Rules and edge cases:**
  1. The window uses the platform's PiP chrome; the app adds no custom buttons beyond platform-supported ones, documented.
  2. Return-to-app lands on the video's record, not a generic home, tested.
  3. Closing the window pauses playback and remembers position per the media resume rules, tested.
  4. The window never shows content beyond the video itself (no titles over other apps), enforced.
  5. Behavior under orientation change follows the platform contract, documented.
- **Data:** Playback position (media rules).
- **API and events:** Platform PiP APIs.
- **UI:** PiP window.
- **Repo placement:** System PiP window.
- **Dependencies:** PXD-001.
- **Acceptance:**
  - [ ] Return behavior (manual device pass).
  - [ ] Position memory (unit test).
- **Test plan:** Manual; unit.
- **Sources:** Platform PiP knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior.

### PXD-003 PiP in focused contexts

- **Parent / sub-features:** Parent surface: Settings -> Media -> Picture in picture.
- **What it does:** focus mode and exam contexts end PiP: floating video never floats over a focus session or a proctored surface.
- **Rules and edge cases:**
  1. Entering focus mode (FCS rules) closes any open PiP with a one-line note, tested.
  2. Exam and proctored surfaces disable PiP engagement; the control hides, tested.
  3. The docs state the rule plainly: no floating video during focused work.
  4. Resuming the video after the session works from its remembered position (PXD-002), documented.
  5. The stricter context always wins over the PiP setting, enforced.
- **Data:** None.
- **API and events:** Platform PiP APIs.
- **UI:** PiP control states.
- **Repo placement:** Focus mode; exam surfaces.
- **Dependencies:** FCS-001, PXD-001.
- **Acceptance:**
  - [ ] Context override (UI tests).
  - [ ] Control hiding (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Note text localizes.

### PXD-004 PiP and locked content

- **Parent / sub-features:** Parent surface: Settings -> Media -> Picture in picture.
- **What it does:** video inside the locked section never enters PiP; protected content stays inside the app's protected surface.
- **Rules and edge cases:**
  1. The PiP control never renders on locked-section video, enforced (LCK rules).
  2. Navigating away from locked video pauses it; no floating window, tested.
  3. The docs state the reason plainly: PiP content renders outside the app's lock protection.
  4. Screen-recording protection flags on locked content extend to PiP attempts per platform capability, documented.
  5. The behaviors list in the locked-section help article.
- **Data:** None.
- **API and events:** Platform PiP APIs.
- **UI:** Player (locked).
- **Repo placement:** Locked section.
- **Dependencies:** LCK-001, PXD-001.
- **Acceptance:**
  - [ ] Control absence (UI test).
  - [ ] Pause behavior (UI test).
- **Test plan:** UI.
- **Sources:** Platform PiP and protection knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### PXD-005 PiP performance and battery notes

- **Parent / sub-features:** Parent surface: Settings -> Media -> Picture in picture.
- **What it does:** PiP playback follows the same data-saver and power rules as inline playback; long PiP sessions state their data use honestly.
- **Rules and edge cases:**
  1. Streaming quality in PiP follows the data-saver settings (DSV rules), tested.
  2. Low-power mode does not force-close PiP but lowers quality per the power rules (LMP), documented.
  3. The docs note PiP keeps the screen and network active, with battery impact marked as an estimate [unverified] where quantified.
  4. PiP never buffers far ahead; buffer policy matches inline playback, documented.
  5. Playback errors in PiP surface on return to the player, not in the floating window, tested.
- **Data:** None.
- **API and events:** Platform PiP APIs.
- **UI:** PiP window; player.
- **Repo placement:** Video surfaces.
- **Dependencies:** LMP-001, PXD-001, and the data-saver rules.
- **Acceptance:**
  - [ ] Quality behavior (manual device pass).
  - [ ] Error surfacing (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Platform media knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.
