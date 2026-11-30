# 25. Platform specific: large screen and foldable edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per large-screen failure mode. Large-screen basics live in 33-large-screens; these entries cover foldables, rotation, external displays and adaptive layouts.

### PLAT-610 Foldable state transitions

- **Parent / sub-features:** 33-large-screens.
- **What it does:** Folding and unfolding mid-use.
- **Rules and edge cases:**
  1. Fold transitions preserve editing state, scroll and selection (unverified per OEM behavior) (new rule).
  2. Layout switches between folded and unfolded breakpoints without content jumps (new rule).
  3. Hinge-aware layouts (dual pane across the fold) are opt-in per surface, never forced (new rule).
  4. Fold events during modal dialogs keep the dialog usable (new rule).
- **Data:** None.
- **API and events:** Fold state events.
- **UI:** Adaptive layouts.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** 33-large-screens entries.
- **Acceptance:**
  - [ ] Fold mid-edit loses nothing.
- **Test plan:** Foldable emulator transitions.
- **Sources:** OEM behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** RTL adaptive layouts verified.

### PLAT-611 Rotation handling on tablets

- **Parent / sub-features:** PLAT-610.
- **What it does:** Orientation changes on large devices.
- **Rules and edge cases:**
  1. Rotation preserves full editing state (aligns with PLAT-610) (new rule).
  2. Both orientations are fully supported; no orientation-locked surfaces except media capture (new rule).
  3. Rotation during sync or upload never interrupts the operation (new rule).
  4. Rapid repeated rotation debounces layout work (new rule).
- **Data:** None.
- **API and events:** Orientation events.
- **UI:** All surfaces.
- **Repo placement:** `apps/native/` layers (`unknown`).
- **Dependencies:** PLAT-610.
- **Acceptance:**
  - [ ] Rotation storms never corrupt layout.
- **Test plan:** Rotation stress test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** RTL rotation verified.

### PLAT-612 Multi-column breakpoint behavior

- **Parent / sub-features:** 33-large-screens.
- **What it does:** Column layout breakpoints.
- **Rules and edge cases:**
  1. Breakpoints are content-width-based, not device-name-based (aligns with PLAT-194 rule) (new rule).
  2. Resizing across breakpoints animates per reduced-motion rules (PLAT-490) (new rule).
  3. Content priority defines what collapses first: secondary panels hide before primary content shrinks (new rule).
  4. Breakpoint boundaries are tested at plus and minus 1 pixel (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All surfaces.
- **Repo placement:** Shared view layer (`unknown`).
- **Dependencies:** PLAT-490, 33-large-screens entries.
- **Acceptance:**
  - [ ] Boundary pixels render correctly.
- **Test plan:** Boundary sweep.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Column order mirrors in RTL.

### PLAT-613 Stylus input

- **Parent / sub-features:** 34-gestures-and-input-modalities.
- **What it does:** Pen input on tablets and foldables.
- **Rules and edge cases:**
  1. Stylus works as a first-class pointer everywhere; palm rejection follows the platform (unverified per platform) (new rule).
  2. Pressure and tilt apply only in surfaces designed for them (new rule).
  3. Stylus hover states match pointer hover behavior (new rule).
  4. Barrel buttons map per platform convention, never custom-captured (new rule).
- **Data:** None.
- **API and events:** Stylus events.
- **UI:** Drawing and editing surfaces.
- **Repo placement:** Shared input layer (`unknown`).
- **Dependencies:** 34-gestures-and-input-modalities entries.
- **Cross-references:** Overlapping but distinct: PLAT-381 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] Stylus never produces stray touches.
- **Test plan:** Stylus matrix on reference devices.
- **Sources:** Palm rejection unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-614 External display on mobile

- **Parent / sub-features:** PLAT-610.
- **What it does:** Phones and tablets driving external displays.
- **Rules and edge cases:**
  1. External display modes (mirroring, extended, Stage-Manager-like) follow the platform; the app adds no custom display mode (unverified per platform) (new rule).
  2. Extended-display layouts use the large-screen breakpoints (PLAT-612) (new rule).
  3. Disconnecting the external display folds state back per PLAT-562 rules (new rule).
  4. DRM or capture-restricted surfaces follow 22-security-hardening flags (new rule).
- **Data:** None.
- **API and events:** Display events.
- **UI:** Adaptive layouts.
- **Repo placement:** `apps/native/` layers (`unknown`).
- **Dependencies:** PLAT-562, PLAT-610, PLAT-612.
- **Acceptance:**
  - [ ] Display attach and detach never lose state.
- **Test plan:** External display rig.
- **Sources:** Platform modes unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-615 Hover and pointer on tablets

- **Parent / sub-features:** PLAT-613.
- **What it does:** Pointer devices attached to tablets.
- **Rules and edge cases:**
  1. Pointer attach enables hover states and pointer-fine interactions (new rule).
  2. Pointer detach returns to touch-first targets (44-point minimum, per 33-large-screens) (new rule).
  3. Hybrid use (touch and pointer mixed) never sticks in the wrong mode (new rule).
  4. Cursor appearance follows platform convention (new rule).
- **Data:** None.
- **API and events:** Pointer events.
- **UI:** All surfaces.
- **Repo placement:** Shared input layer (`unknown`).
- **Dependencies:** PLAT-613.
- **Acceptance:**
  - [ ] Mode switches follow the active input.
- **Test plan:** Pointer attach and detach.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-616 TV and console form factors

- **Parent / sub-features:** 33-large-screens.
- **What it does:** Whether TVs are supported.
- **Rules and edge cases:**
  1. TV platforms (Android TV, tvOS) are out of scope for the app (scope-out, aligns with 35-scope-out in folder 26) (new rule).
  2. If sideloaded, no support is implied; the UI is not remote-control navigable (new rule).
  3. Casting content to TVs uses the platform's cast mechanisms, not a dedicated app surface (new rule).
  4. This scope-out is reviewed if a future product decision changes it (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** None.
- **Dependencies:** None.
- **Acceptance:**
  - [ ] No TV-specific code paths exist.
- **Test plan:** Scope-out statement verified in audits.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-617 Adaptive layout performance

- **Parent / sub-features:** PLAT-612.
- **What it does:** Keeping adaptive layouts fast.
- **Rules and edge cases:**
  1. Layout switches complete within one frame budget on reference devices (new rule).
  2. Column recalculation is incremental; full re-layout only on breakpoint crossings (new rule).
  3. Resize storms debounce layout work (aligns with PLAT-611 rule 4) (new rule).
  4. Layout performance is benchmarked per release on reference devices (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared view layer (`unknown`).
- **Dependencies:** PLAT-611, PLAT-612.
- **Acceptance:**
  - [ ] Resizes stay within frame budgets.
- **Test plan:** Resize benchmark.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
