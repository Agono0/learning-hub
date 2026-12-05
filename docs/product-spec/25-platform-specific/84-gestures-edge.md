# 25. Platform: gesture and input edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per gesture and input failure mode. Basics live in 34-gestures-and-input-modalities (PLAT-380..383); these entries cover gesture conflicts, stylus quirks, trackpad variance and external keyboard handling.

### PLAT-802 Gesture conflicts with the OS

- **Parent / sub-features:** 34-gestures-and-input-modalities.
- **What it does:** App gestures colliding with system gestures.
- **Rules and edge cases:**
  1. Edge gestures defer to the OS; app actions never require screen edges (aligns with PLAT-380) (new rule).
  2. Conflict-prone gestures have non-gesture alternatives (aligns with PLAT-493) (new rule).
  3. Conflicts record per platform version (new rule).
  4. Gesture hints teach the non-conflicting form (new rule).
- **Data:** Conflict records.
- **API and events:** None.
- **UI:** Gesture hints.
- **Repo placement:** `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-380, PLAT-493.
- **Acceptance:**
  - [ ] No core action is gesture-only.
- **Test plan:** Conflict matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Swipe directions mirror in RTL per PLAT-522.

### PLAT-803 Stylus input edge cases

- **Parent / sub-features:** PLAT-381.
- **What it does:** Palm rejection, hover and latency.
- **Rules and edge cases:**
  1. Palm rejection uses platform facilities; custom rejection is a last resort (aligns with PLAT-381) (new rule).
  2. Hover states degrade gracefully on non-hover devices (new rule).
  3. Latency-critical ink paths document their budgets (proposal: <25ms) (new rule).
  4. Stylus-only features have touch alternatives (aligns with PLAT-493) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Ink surfaces.
- **Repo placement:** `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-381, PLAT-493.
- **Acceptance:**
  - [ ] Stylus features degrade without breaking.
- **Test plan:** Stylus matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-804 Trackpad gesture variance

- **Parent / sub-features:** PLAT-382.
- **What it does:** Desktop trackpads differing per OS.
- **Rules and edge cases:**
  1. Pinch, swipe and scroll behaviors follow platform conventions per PLAT-382 (new rule).
  2. Momentum and direction settings respect OS natural-scrolling (new rule).
  3. High-resolution scroll events never double-apply (new rule).
  4. Variance records per platform in 44-platform-version-records (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Scroll behavior.
- **Repo placement:** `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-382.
- **Acceptance:**
  - [ ] Trackpads behave natively per OS.
- **Test plan:** Trackpad matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Horizontal gestures mirror in RTL.

### PLAT-805 External keyboard on mobile

- **Parent / sub-features:** PLAT-383.
- **What it does:** Hardware keyboards on phones and tablets.
- **Rules and edge cases:**
  1. Full keyboard navigation works with external keyboards (aligns with PLAT-383, PLAT-493) (new rule).
  2. Shortcuts match desktop conventions where the platform allows (aligns with PLAT-170) (new rule).
  3. On-screen keyboard suppression follows platform norms (new rule).
  4. Keyboard attach and detach never lose input state (new rule).
- **Data:** None.
- **API and events:** Keyboard events.
- **UI:** None.
- **Repo placement:** `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-170, PLAT-383, PLAT-493.
- **Acceptance:**
  - [ ] External keyboards feel first-class.
- **Test plan:** Keyboard attach tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Shortcuts work in Arabic layouts.

### PLAT-806 Gesture discoverability

- **Parent / sub-features:** PLAT-380.
- **What it does:** Users not finding gestures.
- **Rules and edge cases:**
  1. Gestures are accelerators; every gesture action has a visible control (aligns with PLAT-493) (new rule).
  2. Gesture hints appear once per context per PLAT-149-style fatigue rules (new rule).
  3. Hints localize and mirror per PLAT-522 (new rule).
  4. Hint effectiveness reviews per release (new rule).
- **Data:** Hint state.
- **API and events:** None.
- **UI:** Hints.
- **Repo placement:** `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-380, PLAT-493, PLAT-522.
- **Acceptance:**
  - [ ] Gestures are never the only path.
- **Test plan:** Hint review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Hints localized and mirrored.

### PLAT-807 Accidental gesture triggers

- **Parent / sub-features:** PLAT-380.
- **What it does:** Destructive gestures firing by accident.
- **Rules and edge cases:**
  1. Destructive gestures require confirmation or are undoable (new rule).
  2. Swipe-to-delete thresholds tune against accidental activation (proposal: 60 percent travel) (new rule).
  3. Accidental-trigger rates review from telemetry where permitted (aligns with PLAT-300) (new rule).
  4. Undo affordances appear immediately and persist per undo rules (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Undo affordance.
- **Repo placement:** `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-300, PLAT-380.
- **Acceptance:**
  - [ ] Accidents are always recoverable.
- **Test plan:** Threshold tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Undo localized.

### PLAT-808 Input modality switching

- **Parent / sub-features:** 34-gestures-and-input-modalities.
- **What it does:** Touch to mouse to keyboard mid-task.
- **Rules and edge cases:**
  1. Modality switches adapt hit targets and focus rings live (aligns with PLAT-380..383) (new rule).
  2. In-progress edits survive modality switches (new rule).
  3. Hover affordances appear only for pointer modalities (new rule).
  4. Modality state never persists across launches (new rule).
- **Data:** None.
- **API and events:** Modality events.
- **UI:** Adaptive chrome.
- **Repo placement:** `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-380.
- **Acceptance:**
  - [ ] Switching never breaks a task.
- **Test plan:** Modality switch tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-809 Assistive input devices

- **Parent / sub-features:** 34-gestures-and-input-modalities.
- **What it does:** Switch control, voice control, eye tracking.
- **Rules and edge cases:**
  1. Assistive input devices use platform accessibility APIs (aligns with PLAT-484..489) (new rule).
  2. Gesture-only interactions expose accessibility actions (aligns with PLAT-806 rule 1) (new rule).
  3. Timing-sensitive gestures have alternatives without time limits (new rule).
  4. Assistive input coverage joins the PLAT-495 audit (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Accessibility actions.
- **Repo placement:** `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-495, PLAT-806.
- **Acceptance:**
  - [ ] Assistive devices reach every action.
- **Test plan:** Assistive input pass.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Actions localized.
