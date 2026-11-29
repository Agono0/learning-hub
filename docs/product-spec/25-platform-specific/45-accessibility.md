# 25. Platform specific: accessibility per platform

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per accessibility surface. Keyboard map lives in 12-keyboard-and-input; this file owns screen readers, contrast, motion, text scaling and audits per platform.

### PLAT-484 macOS VoiceOver coverage

- **Parent / sub-features:** None.
- **What it does:** VoiceOver support across the macOS app.
- **Rules and edge cases:**
  1. Every interactive element exposes label, role and state to the accessibility API; custom controls implement the platform accessibility protocol (new rule).
  2. The sync status indicator announces state changes as accessibility notifications (new rule).
  3. Rotor navigation reaches all sidebar, list and editor landmarks (new rule).
  4. The accessibility audit (PLAT-495) runs VoiceOver over the top-20 user flows (proposal count) (new rule).
- **Data:** None.
- **API and events:** Accessibility notifications.
- **UI:** All surfaces.
- **Repo placement:** `apps/native/src-tauri` macOS layer and shared views (`unknown`).
- **Dependencies:** PLAT-495.
- **Acceptance:**
  - [ ] Top-20 flows complete under VoiceOver.
- **Test plan:** VoiceOver audit run per release.
- **Sources:** Our design; audit count is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Announced strings localized; RTL traversal order verified.

### PLAT-485 iOS VoiceOver coverage

- **Parent / sub-features:** PLAT-484.
- **What it does:** VoiceOver support across the iOS app.
- **Rules and edge cases:**
  1. All screens are navigable by swipe order matching visual order (new rule).
  2. Sync progress announces via accessibility announcements, throttled to state transitions only (new rule).
  3. Gesture-only actions (swipe actions) have accessibility custom actions (new rule).
  4. VoiceOver labels never expose vault content beyond what the screen shows (new rule).
- **Data:** None.
- **API and events:** Accessibility announcements.
- **UI:** All screens.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-484.
- **Acceptance:**
  - [ ] Swipe order matches visual order on every screen.
- **Test plan:** VoiceOver pass per release on the matrix devices.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Announced strings localized; RTL swipe order verified.

### PLAT-486 Android TalkBack coverage

- **Parent / sub-features:** PLAT-484.
- **What it does:** TalkBack support across the Android app.
- **Rules and edge cases:**
  1. Content descriptions exist for every icon-only control (new rule).
  2. TalkBack traversal order matches visual hierarchy; list grouping avoids per-element noise (new rule).
  3. Live regions announce sync state changes once per transition (new rule).
  4. OEM screen-reader variants (Samsung Voice Assistant) are smoke-tested on the OEM matrix devices (aligns with 40-android-oem-variants) (new rule).
- **Data:** None.
- **API and events:** Live region events.
- **UI:** All screens.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-484.
- **Acceptance:**
  - [ ] Icon-only controls all have descriptions.
- **Test plan:** TalkBack pass plus one OEM variant pass per release.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Descriptions localized; RTL traversal verified.

### PLAT-487 Windows Narrator and UI Automation

- **Parent / sub-features:** PLAT-484.
- **What it does:** Narrator support through UI Automation.
- **Rules and edge cases:**
  1. All controls implement UIA patterns for name, role and state; framework defaults are verified, not assumed (unverified per control set) (new rule).
  2. Narrator announces sync status changes through UIA live regions (new rule).
  3. Scan mode reaches all content in reading order (new rule).
  4. High-contrast themes pair with the PLAT-491 rules (new rule).
- **Data:** None.
- **API and events:** UIA events.
- **UI:** All surfaces.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** PLAT-484, PLAT-491.
- **Acceptance:**
  - [ ] UIA tree exposes name, role, state for every control.
- **Test plan:** UIA tree inspection plus Narrator pass.
- **Sources:** Control-set behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Announced strings localized; RTL reading order verified.

### PLAT-488 Linux AT-SPI and Orca

- **Parent / sub-features:** PLAT-484.
- **What it does:** Screen-reader support on Linux through AT-SPI.
- **Rules and edge cases:**
  1. Toolkit controls expose AT-SPI roles by default; custom widgets implement the accessible interface (unverified per toolkit version) (new rule).
  2. Orca reads the main flows end to end on the reference distro (new rule).
  3. Screen-reader support varies by display server; Wayland gaps are documented honestly in help (unverified per compositor) (new rule).
  4. Accessibility regressions on Linux ship as known issues, never as silent breakage (new rule).
- **Data:** None.
- **API and events:** AT-SPI events.
- **UI:** All surfaces.
- **Repo placement:** `apps/native/src-tauri` Linux layer (`unknown`).
- **Dependencies:** PLAT-484.
- **Acceptance:**
  - [ ] Orca completes the main flows on the reference distro.
- **Test plan:** Orca pass on the reference distro per release.
- **Sources:** Toolkit and compositor behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Announced strings localized.

### PLAT-489 Web ARIA and screen readers

- **Parent / sub-features:** PLAT-484.
- **What it does:** Screen-reader support in the web app and PWA.
- **Rules and edge cases:**
  1. Semantic HTML first; ARIA fills gaps, never replaces native elements (new rule).
  2. Landmark roles structure the app shell: banner, navigation, main, complementary (new rule).
  3. Focus is visible at all times with a 2-pixel minimum indicator (proposal) (new rule).
  4. NVDA and VoiceOver-over-Safari smoke tests run per release on the browser matrix (44-browsers-deep-dive) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All web surfaces.
- **Repo placement:** `apps/web/src/` (`unknown`).
- **Dependencies:** PLAT-484.
- **Acceptance:**
  - [ ] Landmarks exist; focus is always visible.
- **Test plan:** NVDA and Safari-VoiceOver smoke runs per release.
- **Sources:** Focus indicator size is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Landmarks and labels localized; RTL reading order verified.

### PLAT-490 Reduced motion

- **Parent / sub-features:** PLAT-484.
- **What it does:** Honoring reduced-motion settings on every platform.
- **Rules and edge cases:**
  1. The reduced-motion OS setting disables non-essential animation on every platform (new rule).
  2. Essential motion (progress indication) remains but simplifies to fades (new rule).
  3. Web respects prefers-reduced-motion; native reads the platform setting (new rule).
  4. No information is ever conveyed by animation alone (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All animated surfaces.
- **Repo placement:** Shared view layer (`unknown`).
- **Dependencies:** None.
- **Acceptance:**
  - [ ] Reduced motion removes non-essential animation everywhere.
- **Test plan:** Toggle per platform, sweep animated surfaces.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-491 High contrast and forced colors

- **Parent / sub-features:** PLAT-484.
- **What it does:** High-contrast and forced-colors rendering.
- **Rules and edge cases:**
  1. Windows high-contrast themes and web forced-colors mode render all content with system colors (new rule).
  2. Custom focus and selection indicators remain visible in forced colors (new rule).
  3. Icons relying on color alone gain shape or text alternatives in contrast modes (new rule).
  4. macOS and iOS increase-contrast settings raise border and divider contrast (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All surfaces.
- **Repo placement:** Shared theme layer (`unknown`).
- **Dependencies:** None.
- **Acceptance:**
  - [ ] Forced-colors mode keeps every control identifiable.
- **Test plan:** Contrast-mode sweep per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-492 Text scaling and Dynamic Type

- **Parent / sub-features:** PLAT-484.
- **What it does:** Text scaling behavior per platform.
- **Rules and edge cases:**
  1. iOS Dynamic Type scales all text up to accessibility sizes without truncating critical actions (new rule).
  2. Android font scale up to 1.3x (proposal) keeps layouts intact; the matrix includes the largest scale (new rule).
  3. Web text zooms to 200 percent without loss of content or function (WCAG target; current conformance unverified) (new rule).
  4. Fixed-height rows that would clip scaled text switch to variable height (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All text surfaces.
- **Repo placement:** Shared view layer (`unknown`).
- **Dependencies:** None.
- **Cross-references:** Overlapping but distinct: PLAT-291 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] Largest text scale keeps every flow usable.
- **Test plan:** Max-scale sweep per platform.
- **Sources:** Scale bounds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic script scaling verified (taller glyphs).

### PLAT-493 Keyboard-only navigation

- **Parent / sub-features:** 12-keyboard-and-input.
- **What it does:** Full keyboard operability on desktop and web.
- **Rules and edge cases:**
  1. Every flow is completable by keyboard alone on desktop and web (new rule).
  2. Focus order follows reading order; no keyboard traps exist anywhere (new rule).
  3. App shortcuts never override platform screen-reader keys (new rule).
  4. The keyboard map in 12-keyboard-and-input is the source of truth; this entry audits it (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All desktop and web surfaces.
- **Repo placement:** Shared view layer (`unknown`).
- **Dependencies:** 12-keyboard-and-input entries.
- **Acceptance:**
  - [ ] Top-20 flows complete with no pointing device.
- **Test plan:** Keyboard-only pass per release.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** RTL focus order verified.

### PLAT-494 Sync status announcements

- **Parent / sub-features:** PLAT-484.
- **What it does:** Screen-reader announcements for sync state.
- **Rules and edge cases:**
  1. Screen readers announce sync state transitions: started, paused, failed, completed (new rule).
  2. Announcements throttle to transitions; progress percentages never announce per step (new rule).
  3. Announcement wording matches the indicator text exactly (aligns with folder 26, 14-sync-status-ui) (new rule).
  4. Announcement strings are localized with the same keys as visible text (new rule).
- **Data:** None.
- **API and events:** Announcement events.
- **UI:** Sync indicator.
- **Repo placement:** Shared sync indicator (`unknown`).
- **Dependencies:** PLAT-484.
- **Acceptance:**
  - [ ] Every transition announces once, matching visible text.
- **Test plan:** Screen-reader run through sync states.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Announcements localized; Arabic wording reviewed.

### PLAT-495 Accessibility regression audit

- **Parent / sub-features:** PLAT-484.
- **What it does:** The recurring audit that keeps accessibility from regressing.
- **Rules and edge cases:**
  1. A per-release audit covers the top-20 flows (proposal) on one screen reader per platform (new rule).
  2. Audit findings file as bugs with severity; no known severe issue ships without a documented decision (new rule).
  3. Automated checks (axe or platform equivalents) run in CI for web and desktop shells (tooling per platform unverified) (new rule).
  4. The audit record lives with release evidence alongside folder 26, 37-release-testing documentation (new rule).
- **Data:** Audit records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** CI and release docs (`unknown`).
- **Dependencies:** PLAT-484.
- **Acceptance:**
  - [ ] Audit runs and records per release.
- **Test plan:** This entry is the test plan.
- **Sources:** Flow count is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Audit includes an RTL pass.
