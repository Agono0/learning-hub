# 25. Platform: iOS version edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per iOS-version failure mode. Basics live in 41-ios-version-deep-dive (PLAT-450..453); these entries cover baseline drift, per-version permission changes, iPadOS deltas and upgrade timing.

### PLAT-818 Baseline version drift

- **Parent / sub-features:** 41-ios-version-deep-dive.
- **What it does:** Users below the baseline iOS.
- **Rules and edge cases:**
  1. Below-baseline devices get the documented last-supported version per PLAT-191 (new rule).
  2. Baseline bump announcements include the affected version list (new rule).
  3. Baseline behavior assumptions record per version (aligns with PLAT-450) (new rule).
  4. Old-version crash fixes route to the last-supported branch only (new rule).
- **Data:** Version records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-191, PLAT-450.
- **Acceptance:**
  - [ ] Below-baseline users get honest support.
- **Test plan:** Version matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-819 iOS 17 local network changes

- **Parent / sub-features:** PLAT-451.
- **What it does:** Local network permission behavior shifts.
- **Rules and edge cases:**
  1. Permission detection and education follow DISC-204 in folder 26 (aligns with PLAT-451) (new rule).
  2. Behavior changes per point release record in 44-platform-version-records (new rule).
  3. Upgrade-induced permission loss follows PLAT-498 (new rule).
  4. Education copy updates when Apple changes prompt behavior (new rule).
- **Data:** Behavior records.
- **API and events:** None.
- **UI:** Education.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-451, PLAT-498, DISC-204.
- **Cross-references:** Overlapping but distinct: PLAT-451 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] Permission shifts never silently break sync.
- **Test plan:** Point-release matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Education localized.

### PLAT-820 iOS 18 behavior adoption

- **Parent / sub-features:** PLAT-452.
- **What it does:** New platform behaviors to adopt or avoid.
- **Rules and edge cases:**
  1. New capabilities evaluate for adoption with a recorded decision (aligns with PLAT-452) (new rule).
  2. Behavior changes affecting sync or permissions follow PLAT-819 handling (new rule).
  3. Adoption ships gated per rollout rules (aligns with LSYN-167 in folder 26) (new rule).
  4. Regressions on new versions triage within a bound (proposal: 2 weeks) (new rule).
- **Data:** Decision records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-452, LSYN-167, PLAT-819.
- **Acceptance:**
  - [ ] New versions never surprise users.
- **Test plan:** Beta-cycle testing.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-821 iPadOS versus iOS deltas

- **Parent / sub-features:** PLAT-453.
- **What it does:** iPad behaving differently.
- **Rules and edge cases:**
  1. Delta areas (multitasking, pointer, stage manager) record per PLAT-453 (new rule).
  2. Window-size classes drive layout, not device idiom checks (aligns with 33-large-screens) (new rule).
  3. iPad-specific bugs test on iPad hardware in the lab (aligns with PLAT-777) (new rule).
  4. Shared code paths never branch on idiom without a recorded reason (new rule).
- **Data:** Delta records.
- **API and events:** None.
- **UI:** Adaptive layouts.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-453, PLAT-777.
- **Cross-references:** Overlapping but distinct: PLAT-453 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] iPad behavior is deliberate, not accidental.
- **Test plan:** iPad matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Layouts mirror in RTL.

### PLAT-822 Upgrade timing and rollout waves

- **Parent / sub-features:** 46-os-upgrades.
- **What it does:** Users upgrading at different times.
- **Rules and edge cases:**
  1. Mixed-version households sync across the compatibility window per DISC-286 in folder 26 (new rule).
  2. New-OS issues monitor via beta testing and early-adopter feedback (aligns with PLAT-412) (new rule).
  3. Upgrade-related permission resets follow PLAT-498 (new rule).
  4. Support docs update per OS release (new rule).
- **Data:** Version distribution.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-412, PLAT-498, DISC-286.
- **Acceptance:**
  - [ ] Upgrade waves never fragment sync.
- **Test plan:** Mixed-version matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-823 Beta iOS testing protocol

- **Parent / sub-features:** 46-os-upgrades.
- **What it does:** Catching breakage during Apple betas.
- **Rules and edge cases:**
  1. Beta testing starts at the first developer beta on reference devices (new rule).
  2. Findings record with beta build numbers (aligns with PLAT-452) (new rule).
  3. Ship-blocking findings escalate to the release owner (new rule).
  4. GM verification runs before the public release day (new rule).
- **Data:** Beta findings.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-452.
- **Acceptance:**
  - [ ] Public releases never break day one.
- **Test plan:** Beta cycle runs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-824 Deprecated API removal

- **Parent / sub-features:** 41-ios-version-deep-dive.
- **What it does:** Apple removing APIs we use.
- **Rules and edge cases:**
  1. Deprecation warnings in builds triage per release (new rule).
  2. Removals affecting sync or discovery get migration plans (aligns with PLAT-682-style records) (new rule).
  3. Usage of private APIs is forbidden and checked in review (aligns with PLAT-687 store rules) (new rule).
  4. Migration plans test on the oldest supported version (new rule).
- **Data:** Migration records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-687.
- **Acceptance:**
  - [ ] No deprecated API ships unplanned.
- **Test plan:** Deprecation audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-825 Region and regulatory feature variance

- **Parent / sub-features:** 41-ios-version-deep-dive.
- **What it does:** Features differing by region rules.
- **Rules and edge cases:**
  1. Region-dependent iOS behaviors (store rules, default apps) record per region (unverified current rules) (new rule).
  2. The app detects region capabilities at runtime, never by assumption (new rule).
  3. Compliance requirements route to the legal review checklist (aligns with PLAT-657) (new rule).
  4. Region-specific test cases join the matrix (new rule).
- **Data:** Region records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-657.
- **Acceptance:**
  - [ ] Region variance never breaks compliance.
- **Test plan:** Region matrix.
- **Sources:** Rules unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
