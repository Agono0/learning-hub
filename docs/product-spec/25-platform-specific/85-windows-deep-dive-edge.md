# 25. Platform: Windows deep-dive edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per Windows-specific failure mode. Basics live in 39-windows-deep-dive (PLAT-430..433); these entries cover WebView2 runtime problems, Modern Standby, packaging channels and version deltas.

### PLAT-810 WebView2 runtime missing or broken

- **Parent / sub-features:** 39-windows-deep-dive.
- **What it does:** The runtime absent, old or corrupted.
- **Rules and edge cases:**
  1. Missing runtime triggers the documented install or repair flow (aligns with PLAT-431) (new rule).
  2. Runtime version below minimum shows a targeted update prompt (new rule).
  3. Corrupted runtime detection suggests the repair path, not a reinstall of the app (new rule).
  4. Runtime channel choice (fixed versus evergreen) records in the install record (new rule).
- **Data:** Runtime state.
- **API and events:** None.
- **UI:** Repair flow.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** PLAT-431.
- **Acceptance:**
  - [ ] Runtime problems self-repair with guidance.
- **Test plan:** Runtime state matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Flow localized.

### PLAT-811 Modern Standby surprises

- **Parent / sub-features:** PLAT-432.
- **What it does:** Network dropping in connected standby.
- **Rules and edge cases:**
  1. Modern Standby network loss resumes sessions per LSYN-078 in folder 26 (aligns with PLAT-432) (new rule).
  2. Background sync expectations lower on Modern Standby systems (aligns with DISC-278) (new rule).
  3. Resume-from-standby revalidates network state per DISC-112 in folder 26 (new rule).
  4. Standby behavior records per device model in diagnostics (new rule).
- **Data:** Standby records.
- **API and events:** Power events.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** PLAT-432, LSYN-078, DISC-112, DISC-278.
- **Acceptance:**
  - [ ] Standby never loses acknowledged data.
- **Test plan:** Standby cycle tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-812 MSIX versus classic installer drift

- **Parent / sub-features:** PLAT-433.
- **What it does:** Two install shapes behaving differently.
- **Rules and edge cases:**
  1. Feature parity between packaging channels is the default; differences document per PLAT-433 (new rule).
  2. Update mechanisms differ per channel and document their cadence (new rule).
  3. Data locations differ per channel and follow PLAT-162 (new rule).
  4. Migration between channels preserves data with a verified path (new rule).
- **Data:** Channel record.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** PLAT-162, PLAT-433.
- **Acceptance:**
  - [ ] Channel choice never loses data.
- **Test plan:** Channel migration tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-813 Windows 10 versus 11 behavior

- **Parent / sub-features:** PLAT-430.
- **What it does:** OS version deltas in behavior.
- **Rules and edge cases:**
  1. Behavioral deltas record per feature in 44-platform-version-records (aligns with PLAT-430) (new rule).
  2. Windows 10 end-of-support planning documents with dates (unverified current dates) (new rule).
  3. UI follows each version's conventions where they diverge (new rule).
  4. Test matrices cover both versions while supported (new rule).
- **Data:** Delta records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** PLAT-430.
- **Acceptance:**
  - [ ] Version deltas never surprise.
- **Test plan:** Dual-version matrix.
- **Sources:** Support dates unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-814 Windows notification and Focus Assist

- **Parent / sub-features:** PLAT-182.
- **What it does:** Focus Assist swallowing notifications.
- **Rules and edge cases:**
  1. Focus Assist rules are the user's; the app never overrides them (aligns with PLAT-182) (new rule).
  2. Priority classification requests only qualifying classes per PLAT-729 (new rule).
  3. Notification delivery state reflects Focus Assist where the API reports it (unverified per version) (new rule).
  4. Troubleshooting copy mentions Focus Assist checks (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Troubleshooting copy.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** PLAT-182, PLAT-729.
- **Acceptance:**
  - [ ] Focus Assist behavior is explainable.
- **Test plan:** Focus Assist matrix.
- **Sources:** API reporting unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Copy localized.

### PLAT-815 Windows firewall and LAN sync

- **Parent / sub-features:** 46-nat-and-firewall in folder 26.
- **What it does:** Defender Firewall blocking discovery.
- **Rules and edge cases:**
  1. First-run firewall prompts are expected and educated per 58-first-run-education-edge in folder 26 (new rule).
  2. Denied firewall rules degrade to manual connect per 32-manual-connect in folder 26 (new rule).
  3. Network profile (public versus private) effects document for users and admins (aligns with PLAT-625) (new rule).
  4. Firewall state detection guides the troubleshooting flow (unverified API per version) (new rule).
- **Data:** Firewall state.
- **API and events:** None.
- **UI:** Troubleshooting.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** PLAT-625.
- **Acceptance:**
  - [ ] Firewall issues have a clear path.
- **Test plan:** Firewall matrix.
- **Sources:** Detection API unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Copy localized.

### PLAT-816 Windows update interaction

- **Parent / sub-features:** PLAT-125.
- **What it does:** OS updates disrupting the app.
- **Rules and edge cases:**
  1. OS update reboots checkpoint work per LSYN-081 patterns in folder 26 (new rule).
  2. Post-update first launch revalidates permissions per PLAT-498-style rules (new rule).
  3. Update readiness notification follows PLAT-126 (new rule).
  4. Broken-after-update reports feed the version delta records (aligns with PLAT-813) (new rule).
- **Data:** Update records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** PLAT-125, PLAT-126, PLAT-813.
- **Acceptance:**
  - [ ] OS updates never lose work.
- **Test plan:** Update cycle tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-817 Windows ARM support

- **Parent / sub-features:** PLAT-192.
- **What it does:** ARM64 Windows devices.
- **Rules and edge cases:**
  1. Native ARM64 builds ship per PLAT-125 selection rules (new rule).
  2. Emulation fallback behavior documents where native is unavailable (new rule).
  3. ARM-specific driver or runtime issues record in 44-platform-version-records (new rule).
  4. ARM performance baselines join the low-resource lab per PLAT-777 (new rule).
- **Data:** Build records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** PLAT-125, PLAT-192, PLAT-777.
- **Acceptance:**
  - [ ] ARM devices get a supported path.
- **Test plan:** ARM device tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
