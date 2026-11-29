# 25. Platform: iOS deep edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per iOS failure mode beyond the basics. Basics live in 02-ios (PLAT-020..028); these entries cover capability envelopes, Lockdown Mode, background limits, share extension limits and update-path behavior.

### PLAT-874 Capability envelope honesty

- **Parent / sub-features:** 02-ios.
- **What it does:** What this iOS device and version support.
- **Rules and edge cases:**
  1. Capabilities detect at runtime per PLAT-020 (new rule).
  2. Unavailable features hide or explain per PLAT-727-class rules (new rule).
  3. Envelope records update per iOS release per PLAT-820 (new rule).
  4. Envelope assumptions never hardcode per-device lists (new rule).
- **Data:** Capability records.
- **API and events:** None.
- **UI:** Feature states.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-020, PLAT-820.
- **Acceptance:**
  - [ ] Envelope claims match the device.
- **Test plan:** Device matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** States localized.

### PLAT-875 Lockdown Mode behavior

- **Parent / sub-features:** PLAT-028.
- **What it does:** Running under Lockdown Mode.
- **Rules and edge cases:**
  1. Lockdown Mode detection adapts affected features per PLAT-028 (new rule).
  2. Local sync behavior under Lockdown documents and tests per folder 26 security rules (aligns with LSYN-134) (new rule).
  3. Degraded features explain without alarming (new rule).
  4. Lockdown state changes revalidate per PLAT-850-class sweeps (new rule).
- **Data:** Lockdown state.
- **API and events:** None.
- **UI:** Degradation notes.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-028, LSYN-134, PLAT-850.
- **Acceptance:**
  - [ ] Lockdown Mode degrades deliberately.
- **Test plan:** Lockdown matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notes localized.

### PLAT-876 iOS background limit realities

- **Parent / sub-features:** PLAT-026.
- **What it does:** What background execution really allows.
- **Rules and edge cases:**
  1. Background task strategies per feature document per PLAT-026 (new rule).
  2. Expiry handling follows DISC-276 in folder 26 (new rule).
  3. Background refresh education sets honest expectations (new rule).
  4. Background behavior tests cover real device conditions per PLAT-777 lab rules (new rule).
- **Data:** Task records.
- **API and events:** None.
- **UI:** Expectation copy.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-026, DISC-276, PLAT-777.
- **Acceptance:**
  - [ ] Background limits never surprise users.
- **Test plan:** Real-device background tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Copy localized.

### PLAT-877 Share extension memory limits

- **Parent / sub-features:** PLAT-025.
- **What it does:** Extensions dying under memory pressure.
- **Rules and edge cases:**
  1. Share processing stays within extension memory budgets (unverified current limits) (aligns with PLAT-025) (new rule).
  2. Large shares hand off to the host app per PLAT-547 rules (new rule).
  3. Extension crashes recover the share on next host launch (aligns with PLAT-749) (new rule).
  4. Memory usage profiles per share type (new rule).
- **Data:** Share records.
- **API and events:** None.
- **UI:** Share sheet.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-025, PLAT-547, PLAT-749.
- **Acceptance:**
  - [ ] Big shares never silently die.
- **Test plan:** Memory pressure tests.
- **Sources:** Limits unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Sheet localized.

### PLAT-878 iOS update path behavior

- **Parent / sub-features:** PLAT-024.
- **What it does:** App updates via the App Store.
- **Rules and edge cases:**
  1. Update prompts follow store rules per PLAT-024 (new rule).
  2. Mandatory update flows explain the reason (aligns with PLAT-103 honesty rules) (new rule).
  3. Update interruptions resume per PLAT-858-class rules (new rule).
  4. Post-update revalidation follows PLAT-498 and PLAT-850 (new rule).
- **Data:** Update records.
- **API and events:** None.
- **UI:** Update prompts.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-024, PLAT-103, PLAT-498, PLAT-850.
- **Acceptance:**
  - [ ] Updates never lose state.
- **Test plan:** Update matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompts localized.

### PLAT-879 iOS haptics per device class

- **Parent / sub-features:** PLAT-021.
- **What it does:** Haptic engines differing across devices.
- **Rules and edge cases:**
  1. Haptic patterns adapt to device capability per PLAT-021 (new rule).
  2. Missing haptic support degrades silently (new rule).
  3. Haptic accessibility settings are respected (aligns with PLAT-495 audit) (new rule).
  4. Patterns audit per release for consistency (aligns with PLAT-871) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Haptics.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-021, PLAT-495, PLAT-871.
- **Acceptance:**
  - [ ] Haptics degrade gracefully.
- **Test plan:** Device matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-880 Focus session behavior on iOS

- **Parent / sub-features:** PLAT-023.
- **What it does:** Focus modes filtering our notifications.
- **Rules and edge cases:**
  1. Focus filtering follows user configuration per PLAT-023 (new rule).
  2. Time-sensitive requests follow PLAT-729 rules (new rule).
  3. Focus-filtered notifications never log as delivered-and-ignored in metrics (aligns with PLAT-761) (new rule).
  4. Focus behavior documents for support (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-023, PLAT-729, PLAT-761.
- **Acceptance:**
  - [ ] Focus modes behave per user intent.
- **Test plan:** Focus matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-881 iPad and large-screen rules

- **Parent / sub-features:** PLAT-027.
- **What it does:** Layout and behavior on big iOS screens.
- **Rules and edge cases:**
  1. Size-class-driven layouts follow PLAT-027 and PLAT-821 rules (new rule).
  2. Multitasking (split view, stage manager) preserves state per PLAT-828-class rules (new rule).
  3. Pointer and keyboard rules follow PLAT-804 and PLAT-805 (new rule).
  4. Large-screen regressions test in the matrix per 33-large-screens (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Layouts.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-027, PLAT-804, PLAT-805, PLAT-821.
- **Acceptance:**
  - [ ] Big screens get deliberate layouts.
- **Test plan:** iPad matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Layouts mirror in RTL.
