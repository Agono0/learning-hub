# 25. Platform: ChromeOS edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per ChromeOS failure mode. Basics live in 42-chromeos (PLAT-460..462); these entries cover form-factor switching, ARC and Linux container interplay, networking quirks and windowing.

### PLAT-826 Form-factor switching mid-session

- **Parent / sub-features:** 42-chromeos.
- **What it does:** Convertibles flipping between laptop and tablet.
- **Rules and edge cases:**
  1. Mode switches adapt input modality per PLAT-808 rules (aligns with PLAT-460) (new rule).
  2. In-progress work survives flips without state loss (new rule).
  3. Touch targets resize per mode (new rule).
  4. Flip events never interrupt sync sessions (new rule).
- **Data:** None.
- **API and events:** Mode events.
- **UI:** Adaptive layout.
- **Repo placement:** `apps/native/` ChromeOS layer (`unknown`).
- **Dependencies:** PLAT-460, PLAT-808.
- **Acceptance:**
  - [ ] Flips never lose work.
- **Test plan:** Flip tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Layouts mirror in RTL.

### PLAT-827 Android container networking

- **Parent / sub-features:** PLAT-461.
- **What it does:** ARC networking versus the host.
- **Rules and edge cases:**
  1. mDNS behavior inside the Android container records per version (aligns with PLAT-461) (unverified per version) (new rule).
  2. Discovery failures inside containers fall back per DISC-114-style detection in folder 26 (new rule).
  3. Container versus Linux (Crostini) installs document their discovery differences (new rule).
  4. Preferred install target per device class records in the support docs (new rule).
- **Data:** Network records.
- **API and events:** None.
- **UI:** Guidance.
- **Repo placement:** `apps/native/` ChromeOS layer (`unknown`).
- **Dependencies:** PLAT-461, DISC-114.
- **Acceptance:**
  - [ ] Container networking never silently fails.
- **Test plan:** Container matrix.
- **Sources:** mDNS behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### PLAT-828 Windowing and lifecycle on ChromeOS

- **Parent / sub-features:** PLAT-462.
- **What it does:** Freeform windows and backgrounding.
- **Rules and edge cases:**
  1. Window states (freeform, maximized, tablet) follow PLAT-462 handling (new rule).
  2. Backgrounding rules differ from Android phones and document per version (new rule).
  3. Multi-window instances share state per single-instance rules (aligns with PLAT-241) (new rule).
  4. Minimum window size enforces per PLAT-617 adaptive rules (new rule).
- **Data:** None.
- **API and events:** Window events.
- **UI:** Window behavior.
- **Repo placement:** `apps/native/` ChromeOS layer (`unknown`).
- **Dependencies:** PLAT-241, PLAT-462, PLAT-617.
- **Acceptance:**
  - [ ] Windows behave natively on ChromeOS.
- **Test plan:** Window state matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-829 ChromeOS keyboard and stylus

- **Parent / sub-features:** 34-gestures-and-input-modalities.
- **What it does:** Keyboard-first and stylus input on Chromebooks.
- **Rules and edge cases:**
  1. Keyboard shortcuts follow desktop conventions per PLAT-170 (new rule).
  2. Stylus support follows PLAT-803 rules (new rule).
  3. Keyboard attach changes input modality per PLAT-808 (new rule).
  4. ChromeOS-specific keys (search key) document their mappings (new rule).
- **Data:** Key mappings.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` ChromeOS layer (`unknown`).
- **Dependencies:** PLAT-170, PLAT-803, PLAT-808.
- **Acceptance:**
  - [ ] Input feels native on Chromebooks.
- **Test plan:** Input matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Shortcuts work in Arabic layouts.

### PLAT-830 ChromeOS managed devices

- **Parent / sub-features:** 23-enterprise-policy.
- **What it does:** School and enterprise fleets.
- **Rules and edge cases:**
  1. Managed-device policy restrictions detect and degrade per 61-enterprise-policy-edge (new rule).
  2. Local sync on managed networks follows DISC-245 guidance in folder 26 (new rule).
  3. Admin configuration options document per PLAT-625 (new rule).
  4. Managed-device test coverage includes an enrolled test device (new rule).
- **Data:** Policy records.
- **API and events:** None.
- **UI:** Guidance.
- **Repo placement:** `apps/native/` ChromeOS layer (`unknown`).
- **Dependencies:** PLAT-625, DISC-245.
- **Acceptance:**
  - [ ] Managed fleets have a supported path.
- **Test plan:** Enrolled device tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### PLAT-831 ChromeOS update channel behavior

- **Parent / sub-features:** 42-chromeos.
- **What it does:** OS auto-updates changing behavior.
- **Rules and edge cases:**
  1. Channel (stable, beta) of test devices records per PLAT-452-style records (new rule).
  2. Auto-update regressions triage per PLAT-820 rules (new rule).
  3. End-of-life Chromebooks document support expectations (unverified per model) (new rule).
  4. Update cadence assumptions never block the app from running (new rule).
- **Data:** Channel records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` ChromeOS layer (`unknown`).
- **Dependencies:** PLAT-820.
- **Acceptance:**
  - [ ] OS updates never strand users.
- **Test plan:** Channel matrix.
- **Sources:** EOL data unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-832 ChromeOS storage and file access

- **Parent / sub-features:** 42-chromeos.
- **What it does:** File system access across containers.
- **Rules and edge cases:**
  1. File access across Android, Linux and Chrome contexts documents per context (unverified per version) (new rule).
  2. Storage locations follow PLAT-160-class rules per context (new rule).
  3. Shared folders between contexts handle revocation per PLAT-732 rules (new rule).
  4. External storage follows PLAT-740 rules (new rule).
- **Data:** Context records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` ChromeOS layer (`unknown`).
- **Dependencies:** PLAT-732, PLAT-740.
- **Acceptance:**
  - [ ] File access never loses data across contexts.
- **Test plan:** Context matrix.
- **Sources:** Access rules unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-833 ChromeOS power and standby

- **Parent / sub-features:** 42-chromeos.
- **What it does:** Sleep behavior on Chromebooks.
- **Rules and edge cases:**
  1. Sleep and resume follow DISC-283-class handling in folder 26 (new rule).
  2. Lid-close behavior documents per device class (new rule).
  3. Background sync expectations follow DISC-278-class rules in folder 26 (new rule).
  4. Power behaviors record per model in the lab per PLAT-777 (new rule).
- **Data:** Power records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` ChromeOS layer (`unknown`).
- **Dependencies:** PLAT-777.
- **Acceptance:**
  - [ ] Sleep never loses acknowledged data.
- **Test plan:** Lid-close tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
