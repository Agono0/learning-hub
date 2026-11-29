# 25. Platform-specific: large screens and layouts

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per large-screen surface.

### PLAT-370 Tablet and foldable layouts

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** How layouts adapt on tablets and foldables.
- **Rules and edge cases:**
  1. Widths above proposal 840 logical pixels switch list-detail views to two-pane; below it, single pane with navigation (proposal breakpoint).
  2. Foldable posture changes (fold, unfold) never lose state or scroll position (new rule).
  3. The two-pane layout mirrors fully in RTL: list and detail swap sides (new rule).
  4. No layout assumes a hinge or crease position; content avoids center-critical actions at the fold (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Responsive layouts.
- **Repo placement:** `apps/web` layout components (`unknown`: confirm locations).
- **Dependencies:** PLAT-322.
- **Acceptance:**
  - [ ] Posture changes preserve state.
  - [ ] Two-pane mirrors in RTL.
- **Test plan:** Breakpoint and posture walkthroughs.
- **Sources:** Our design; breakpoint proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Core of rule 3.

### PLAT-371 iPad multitasking

- **Parent / sub-features:** PLAT-020, PLAT-370.
- **What it does:** Split View, Slide Over and Stage Manager behavior.
- **Rules and edge cases:**
  1. The app supports Split View and Slide Over at every supported width; no fixed-size requirement (new rule).
  2. Narrow Slide Over widths fall back to single-pane layouts per PLAT-370 rule 1 (new rule).
  3. State restoration works per scene: two windows of the app restore independently (new rule).
  4. Drag between app windows uses the platform drag APIs and follows PLAT-174 rules (new rule).
- **Data:** Scene state per window.
- **API and events:** Scene lifecycle events.
- **UI:** None new.
- **Repo placement:** `apps/ios` (`unknown`: confirm module path).
- **Dependencies:** PLAT-370, PLAT-174.
- **Acceptance:**
  - [ ] Every multitasking width renders correctly.
  - [ ] Scenes restore independently.
- **Test plan:** Multitasking walkthrough.
- **Sources:** iPadOS conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** All layouts mirror.

### PLAT-372 Desktop responsive breakpoints

- **Parent / sub-features:** PLAT-322, PLAT-370.
- **What it does:** Window-size behavior on desktop.
- **Rules and edge cases:**
  1. Breakpoints: single pane below 840, two pane above, optional three-pane utility rail above proposal 1280 logical pixels (proposal numbers).
  2. The minimum window size (PLAT-322 rule 4) always yields a usable single-pane layout (new rule).
  3. Pane proportions are draggable within limits and persist per device (new rule).
  4. Breakpoint changes are instant; no animated layout thrash during window drags (new rule).
- **Data:** Pane proportions in per-device settings.
- **API and events:** None.
- **UI:** Layout.
- **Repo placement:** `apps/web` layout components (`unknown`).
- **Dependencies:** PLAT-322, PLAT-240.
- **Acceptance:**
  - [ ] Minimum size stays usable.
  - [ ] Proportions persist per device.
- **Test plan:** Resize walkthroughs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** All panes mirror.

### PLAT-373 Orientation rules on mobile

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** Which orientations the app supports.
- **Rules and edge cases:**
  1. Phones: portrait primary; landscape supported for media and wide content views, never forced (proposal).
  2. Tablets: all orientations supported (new rule).
  3. Rotation never loses state, scroll position or in-progress entry (new rule).
  4. The pairing QR screen (DISC-033) locks to portrait while showing, because scanning ergonomics break in landscape (new rule with reason).
- **Data:** None.
- **API and events:** None.
- **UI:** Orientation behavior.
- **Repo placement:** Platform manifests and view config (`unknown`).
- **Dependencies:** DISC-033, PLAT-370.
- **Acceptance:**
  - [ ] Rotation loses nothing.
  - [ ] QR screen locks portrait with reason.
- **Test plan:** Rotation walkthroughs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
