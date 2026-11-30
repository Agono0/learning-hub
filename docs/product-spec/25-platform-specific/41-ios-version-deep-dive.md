# 25. Platform-specific: iOS version deep dive

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per iOS-version-specific behavior. Base iOS rules are file 02 of this folder.

### PLAT-450 iOS 16 baseline behaviors

- **Parent / sub-features:** PLAT-020, PLAT-191.
- **What it does:** What the iOS 16 floor means for feature behavior.
- **Rules and edge cases:**
  1. iOS 16 is the proposal floor (PLAT-191); every feature degrades by capability check, never by version check alone (aligns with PLAT-191 rule 2).
  2. Local network permission behavior on iOS 16 follows the classic model: one prompt, persistent per network privacy rules of that era (research section 3.1; verified basis).
  3. Background task scheduling on iOS 16 uses BGTaskScheduler with system-chosen timing; the app never assumes run times (aligns with PLAT-021).
  4. Failure case: a capability probe that crashes on older OS builds is wrapped and returns unavailable (new rule).
- **Data:** Capability probes at runtime.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/ios` (`unknown`: confirm module path).
- **Dependencies:** PLAT-020, PLAT-191, PLAT-021.
- **Test plan:** iOS 16 simulator and device matrix for every capability probe.
- **Acceptance:**
  - [ ] No version-number gates exist where capability probes work.
- **Sources:** `../research/local-discovery-sync-08.md` section 3.1 (verified basis).
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-451 iOS 17 local network changes

- **Parent / sub-features:** PLAT-020, PLAT-450.
- **What it does:** The iOS 17-era local network permission shifts.
- **Rules and edge cases:**
  1. iOS 17.4 introduced temporary local network toggling: permission can lapse per network change; the app handles lapse per PLAT-151 rule 3 (research section 3.1; verified basis).
  2. Network change events re-check permission state; a lapse pauses discovery with the banner, a restore resumes it, both without user action (new rule).
  3. Failure case: rapid permission flapping (proposal more than 5 changes in 2 minutes) holds discovery paused for proposal 10 minutes with explanatory copy, to avoid churn (new rule).
  4. The lapse banner dismisses per network; joining a different network re-evaluates permission state fresh instead of reusing the dismissal (new rule).
- **Data:** Permission state history in memory.
- **API and events:** Permission-change events.
- **UI:** Banner per PLAT-151.
- **Repo placement:** `apps/ios` (`unknown`).
- **Dependencies:** PLAT-151, PLAT-450, DISC-015.
- **Cross-references:** Overlapping but distinct: PLAT-819 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Test plan:** Simulated toggling walkthrough on 17.4-plus builds.
- **Acceptance:**
  - [ ] Lapse and restore both work without user action.
  - [ ] Flapping holds with copy.
- **Sources:** `../research/local-discovery-sync-08.md` section 3.1 (verified basis); thresholds proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Banner localized.

### PLAT-452 iOS 18 behaviors

- **Parent / sub-features:** PLAT-450.
- **What it does:** iOS 18-era changes the app must handle.
- **Rules and edge cases:**
  1. iOS 18 changes are verified per capability at implementation time; this entry is the register where each verified 18-specific behavior is recorded before release (process rule).
  2. Known areas to verify: local network permission flow text, background task budgets, widget timeline budgets (unverified until tested).
  3. Failure case: an unverified iOS 18 area defaults to the iOS 17 behavior with a log line, never an assumption of compatibility (new rule).
  4. Register entry format: area, tested build, result, date; an area without all four fields counts as unverified (new rule).
- **Data:** Verification register in this entry.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/ios` (`unknown`).
- **Dependencies:** PLAT-450.
- **Test plan:** iOS 18 device matrix during the release cycle.
- **Acceptance:**
  - [ ] Every listed area is verified or falls back logged.
- **Sources:** Our process rule; specifics unverified until tested.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-453 iPadOS versus iOS deltas

- **Parent / sub-features:** PLAT-020, PLAT-371.
- **What it does:** Where iPadOS genuinely differs from iOS for this app.
- **Rules and edge cases:**
  1. Multitasking and scene rules follow PLAT-371; nothing in this file overrides them (cross-reference rule).
  2. Local network permission and discovery behavior is identical to iOS of the same version (research section 3.1; verified basis).
  3. Pointer and keyboard support follows PLAT-170 and PLAT-383; trackpad hover shows the same affordances as desktop (new rule).
  4. Failure case: a layout that assumes phone width breaks Slide Over; the breakpoint rules (PLAT-370) are the only width logic allowed (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None new.
- **Repo placement:** `apps/ios` (`unknown`).
- **Dependencies:** PLAT-370, PLAT-371, PLAT-383.
- **Cross-references:** Overlapping but distinct: PLAT-821 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Test plan:** iPad matrix including Slide Over widths.
- **Acceptance:**
  - [ ] No phone-width assumptions exist.
- **Sources:** `../research/local-discovery-sync-08.md` (verified basis); rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** All layouts mirror.
