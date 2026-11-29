# 25. Platform-specific: gestures and input modalities

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per input modality.

### PLAT-380 Touch gestures

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** The touch gesture vocabulary on mobile.
- **Rules and edge cases:**
  1. Gesture set proposal: tap, long-press for context menus, swipe on list rows for secondary actions, pull-to-refresh where a refresh exists; no custom multi-finger gestures in v1 (proposal).
  2. Swipe actions mirror in RTL: leading and trailing swap (new rule).
  3. Every gesture action has a non-gesture path (menu or button); gestures are accelerators only (aligns with PLAT-170 rule 4).
  4. Destructive swipe actions require a confirm step (new rule).
  5. Gesture conflicts with the OS (edge swipes) use the platform's deferral APIs, never fight the system (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Gestures.
- **Repo placement:** UI layers (`unknown`: confirm locations).
- **Dependencies:** PLAT-170.
- **Acceptance:**
  - [ ] Every gesture has a non-gesture path.
  - [ ] Swipes mirror in RTL.
- **Test plan:** Gesture walkthroughs in both directions.
- **Sources:** Platform HIG conventions; set is our proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Core of rule 2.

### PLAT-381 Stylus input

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** Stylus support on tablets.
- **Rules and edge cases:**
  1. The stylus acts as a precise pointer everywhere; no special modes in v1 (scope rule).
  2. Handwriting input in text fields comes from the platform (Scribble on iPadOS, Android stylus handwriting where offered); the app opts in by using standard text fields (new rule).
  3. Hover states from stylus proximity show the same affordances as mouse hover (new rule).
  4. Palm rejection is the platform's job; the app adds no custom rejection logic (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Hover affordances.
- **Repo placement:** Platform UI layers (`unknown`).
- **Dependencies:** PLAT-370, PLAT-371.
- **Cross-references:** Overlapping but distinct: PLAT-613 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Acceptance:**
  - [ ] Handwriting works in every standard text field.
- **Test plan:** Stylus walkthrough per platform.
- **Sources:** Platform stylus conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic handwriting per platform support, unverified per version.

### PLAT-382 Trackpad and mouse gestures on desktop

- **Parent / sub-features:** PLAT-040, PLAT-060.
- **What it does:** Pointer gestures on desktop.
- **Rules and edge cases:**
  1. Two-finger scroll, pinch-to-zoom in media views only, and back-swipe navigation where the platform conventionally supports it (proposal set).
  2. Back-swipe never triggers during horizontal scrolling of content; the gesture disambiguates per platform APIs (new rule).
  3. Right-click shows the same context menu as long-press on touch (parity with PLAT-380) (new rule).
  4. Middle-click opens items in the same destination as a modified click, per platform convention (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Pointer interactions.
- **Repo placement:** `apps/web` interaction layer (`unknown`).
- **Dependencies:** PLAT-380.
- **Acceptance:**
  - [ ] Back-swipe never fights content scroll.
  - [ ] Right-click and long-press menus match.
- **Test plan:** Pointer walkthroughs per platform.
- **Sources:** Platform conventions; set is our proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Back-swipe direction mirrors in RTL.

### PLAT-383 External keyboards on tablets and phones

- **Parent / sub-features:** PLAT-170, PLAT-380.
- **What it does:** Hardware keyboard behavior on mobile devices.
- **Rules and edge cases:**
  1. The desktop shortcut table (PLAT-170) applies with the platform modifier (aligns with PLAT-020 rule 4 on iPad).
  2. A discoverable shortcut cheat sheet opens with the platform's hold-modifier convention where one exists (new rule).
  3. Focus follows keyboard navigation without a mouse: tab order is complete on mobile layouts too (aligns with PLAT-171 rule 1).
  4. The on-screen keyboard never appears while a hardware keyboard drives input, and returns when it disconnects (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Cheat sheet.
- **Repo placement:** Platform UI layers (`unknown`).
- **Dependencies:** PLAT-170, PLAT-171.
- **Acceptance:**
  - [ ] Full keyboard navigation works on mobile layouts.
- **Test plan:** Keyboard-only walkthroughs.
- **Sources:** Platform keyboard conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Cheat sheet localized.
