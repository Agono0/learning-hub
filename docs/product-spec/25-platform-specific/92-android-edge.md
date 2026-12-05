# 25. Platform: Android deep edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per Android failure mode beyond the basics. Basics live in 01-android (PLAT-001..012); these entries cover capability gating, process death, back semantics, file pickers and sideload consent.

### PLAT-866 Capability gating accuracy

- **Parent / sub-features:** 01-android.
- **What it does:** Deciding what this device can do.
- **Rules and edge cases:**
  1. Capability checks use runtime APIs, never device lists (aligns with PLAT-001) (new rule).
  2. Gated features hide or explain per PLAT-727-class rules (new rule).
  3. Gating decisions cache per session and revalidate on OS update (aligns with PLAT-499) (new rule).
  4. Wrong gating reports feed the OEM records in 40-android-oem-variants (new rule).
- **Data:** Capability records.
- **API and events:** None.
- **UI:** Gated states.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-001, PLAT-499.
- **Acceptance:**
  - [ ] Gating reflects the real device.
- **Test plan:** Capability matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** States localized.

### PLAT-867 Process death state guarantees

- **Parent / sub-features:** PLAT-011.
- **What it does:** Android killing the process aggressively.
- **Rules and edge cases:**
  1. All user input checkpoints within a bound (proposal: 2s) (aligns with PLAT-011) (new rule).
  2. Restoration after death returns to the exact screen state (new rule).
  3. Death during capture follows PLAT-711 rules (new rule).
  4. Death rates per device class feed PLAT-776 records (new rule).
- **Data:** Checkpoint state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-011, PLAT-711, PLAT-776.
- **Acceptance:**
  - [ ] Death never loses input.
- **Test plan:** Forced-death tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-868 Back button contract

- **Parent / sub-features:** PLAT-008.
- **What it does:** Back behaving predictably.
- **Rules and edge cases:**
  1. Back semantics follow the navigation contract per PLAT-008, including predictive back (unverified per version) (new rule).
  2. Back during destructive flows confirms or cancels per the flow's rules (new rule).
  3. Back from deep links lands on a sensible parent screen per PLAT-542-class rules (new rule).
  4. Back behavior tests cover gesture and button navigation (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Navigation.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-008, PLAT-542.
- **Acceptance:**
  - [ ] Back never surprises.
- **Test plan:** Navigation matrix.
- **Sources:** Predictive back unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Back direction mirrors in RTL.

### PLAT-869 Document picker edge cases

- **Parent / sub-features:** PLAT-012.
- **What it does:** SAF pickers and their limits.
- **Rules and edge cases:**
  1. Picker cancellations leave no partial state (aligns with PLAT-546 rules) (new rule).
  2. Persisted URI permissions revalidate per PLAT-732 rules (new rule).
  3. Cloud-backed documents stream with progress, never block (aligns with PLAT-362) (new rule).
  4. Oversized picks follow PLAT-547 rules (new rule).
- **Data:** URI grants.
- **API and events:** None.
- **UI:** Picker flow.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-012, PLAT-362, PLAT-546, PLAT-547, PLAT-732.
- **Acceptance:**
  - [ ] Picker failures never lose selections.
- **Test plan:** Picker matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Flow localized.

### PLAT-870 Sideload update consent

- **Parent / sub-features:** PLAT-007.
- **What it does:** Updating outside the store.
- **Rules and edge cases:**
  1. Sideload updates show staged consent per PLAT-007 (new rule).
  2. Update packages verify per PLAT-865 rules (new rule).
  3. Consent steps never dark-pattern the user (aligns with PLAT-103 honesty rules) (new rule).
  4. Failed updates roll back per PLAT-858 rules (new rule).
- **Data:** Update state.
- **API and events:** None.
- **UI:** Consent flow.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-007, PLAT-103, PLAT-858, PLAT-865.
- **Acceptance:**
  - [ ] Sideload updates are safe and honest.
- **Test plan:** Update flow tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Consent localized.

### PLAT-871 Android haptics consistency

- **Parent / sub-features:** PLAT-002.
- **What it does:** Haptic feedback varying per device.
- **Rules and edge cases:**
  1. Haptic effects degrade to available primitives per PLAT-002 (new rule).
  2. Haptic-off system settings are always respected (new rule).
  3. Custom haptics audit per release for consistency (new rule).
  4. Haptic feedback never fires for passive states (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Haptics.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-002.
- **Acceptance:**
  - [ ] Haptics feel deliberate per device.
- **Test plan:** Device matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-872 Focus mode tiers on Android

- **Parent / sub-features:** PLAT-004, PLAT-005, PLAT-006.
- **What it does:** Lock task and watcher modes.
- **Rules and edge cases:**
  1. Tier availability detects per device and policy per PLAT-004..006 (new rule).
  2. Tier degradation (owner to watcher) explains the difference honestly (new rule).
  3. Watcher false positives tune per OEM records in 40-android-oem-variants (new rule).
  4. Tier transitions log for support (new rule).
- **Data:** Tier state.
- **API and events:** None.
- **UI:** Tier explanation.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-004, PLAT-005, PLAT-006.
- **Acceptance:**
  - [ ] Tiers degrade honestly.
- **Test plan:** Tier matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Explanation localized.

### PLAT-873 Android widget lifecycle edge cases

- **Parent / sub-features:** PLAT-010.
- **What it does:** Widgets dying, resizing, misbehaving.
- **Rules and edge cases:**
  1. Widget provider death recovers on next update tick (aligns with PLAT-706) (new rule).
  2. Resize re-renders within layout rules per PLAT-599 (new rule).
  3. Removed-and-readded widgets restore configuration per PLAT-598 (new rule).
  4. Timeline errors fall back per PLAT-600 (new rule).
- **Data:** Widget state.
- **API and events:** None.
- **UI:** Widget.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-010, PLAT-598, PLAT-599, PLAT-600, PLAT-706.
- **Acceptance:**
  - [ ] Widgets recover without user action.
- **Test plan:** Widget lifecycle matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Widget localized.
