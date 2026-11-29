# 25. Platform: mobile automation edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per mobile automation failure mode. Basics live in 25-home-screen-widgets and 26-ios-shortcuts; these entries cover widget refresh, deep link abuse, share-sheet variance and intent collisions.

### PLAT-706 Widget refresh staleness

- **Parent / sub-features:** 25-home-screen-widgets.
- **What it does:** Widgets showing stale data.
- **Rules and edge cases:**
  1. Widgets show the data timestamp when data is older than a threshold (proposal: 1 hour) (new rule).
  2. Widget refresh failures retry per platform budgets, never aggressively (aligns with DISC-015 power rules) (new rule).
  3. Tapping a stale widget opens the app at the right destination (aligns with PLAT-212) (new rule).
  4. Widget refresh policy documents per platform with budget constraints (unverified per version) (new rule).
- **Data:** Refresh stats.
- **API and events:** None.
- **UI:** Widget timestamp.
- **Repo placement:** `apps/native/` widget layers (`unknown`).
- **Dependencies:** PLAT-212.
- **Acceptance:**
  - [ ] Staleness is visible, never misleading.
- **Test plan:** Refresh budget tests.
- **Sources:** Budget constraints unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Widget text localized.

### PLAT-707 Mobile deep link abuse surface

- **Parent / sub-features:** PLAT-211, PLAT-212.
- **What it does:** Malicious universal links and intents.
- **Rules and edge cases:**
  1. Deep link parameters sanitize per the PLAT-699 rules (same contract) (new rule).
  2. Destructive actions via deep link confirm in-app (aligns with PLAT-313) (new rule).
  3. Referrer information, where available, logs for security review (new rule).
  4. Unknown deep link targets fall back to the home screen (aligns with PLAT-212) (new rule).
- **Data:** None.
- **API and events:** Deep link events.
- **UI:** Confirmation dialogs.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-211, PLAT-212, PLAT-313, PLAT-699.
- **Acceptance:**
  - [ ] Crafted links cannot trigger unintended actions.
- **Test plan:** Deep link fuzzing.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Dialogs localized.

### PLAT-708 Share sheet target variance

- **Parent / sub-features:** 26-ios-shortcuts, 21-android-quick-capture.
- **What it does:** Share sheets differing per OEM and version.
- **Rules and edge cases:**
  1. Share target ranking is the OS's; the app never promises position (new rule).
  2. Direct-share targets register conservatively to avoid stale shortcuts (unverified API stability) (new rule).
  3. Missing share targets after updates follow the PLAT-498 reset pattern (new rule).
  4. OEM share sheet quirks document in 40-android-oem-variants (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-498.
- **Acceptance:**
  - [ ] Share behavior degrades without breakage per OEM.
- **Test plan:** OEM share matrix.
- **Sources:** API stability unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-709 Android intent collisions

- **Parent / sub-features:** 21-android-quick-capture.
- **What it does:** Other apps claiming the same intents.
- **Rules and edge cases:**
  1. Intent filter conflicts resolve by the OS chooser; the app never forces defaults (new rule).
  2. The app detects when it is no longer the default and notes it in settings (new rule).
  3. Malicious intent senders are filtered by permission checks on exported components (aligns with PLAT-707 sanitization) (new rule).
  4. Exported surface is minimal and reviewed per release (aligns with PLAT-559) (new rule).
- **Data:** Default-app state.
- **API and events:** None.
- **UI:** Settings note.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-559, PLAT-707.
- **Acceptance:**
  - [ ] Collisions never hijack flows.
- **Test plan:** Malicious intent tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Note localized.

### PLAT-710 iOS Shortcuts app integration limits

- **Parent / sub-features:** 26-ios-shortcuts.
- **What it does:** App intents constraints.
- **Rules and edge cases:**
  1. App intent parameters stay within platform size limits (unverified current limits) (new rule).
  2. Long-running intents report progress or time out cleanly (new rule).
  3. Intent failures return typed errors per the PLAT-698 contract (new rule).
  4. Intent availability per iOS version records in 44-platform-version-records (new rule).
- **Data:** None.
- **API and events:** Intent events.
- **UI:** None.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-698.
- **Acceptance:**
  - [ ] Intent limits degrade with typed errors.
- **Test plan:** Limit boundary tests.
- **Sources:** Limits unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Errors localized.

### PLAT-711 Quick capture from killed app

- **Parent / sub-features:** 21-android-quick-capture, 24-ios-quick-capture.
- **What it does:** Capturing when the app process is dead.
- **Rules and edge cases:**
  1. Quick capture launches cold within budget (proposal: <3s) (aligns with PLAT-125) (new rule).
  2. Capture completes even if the app is killed immediately after (aligns with PLAT-180) (new rule).
  3. Cold capture queues sync per offline rules (PLAT-399) (new rule).
  4. Cold-start capture tests run per platform in CI (aligns with PLAT-627) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Capture UI.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-125, PLAT-180, PLAT-399, PLAT-627.
- **Acceptance:**
  - [ ] Cold capture never loses input.
- **Test plan:** Cold-start capture tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Capture UI localized.

### PLAT-712 Mobile automation battery impact

- **Parent / sub-features:** 27-power-and-thermal.
- **What it does:** Widgets and shortcuts draining battery.
- **Rules and edge cases:**
  1. Automation features respect the battery budget rules of DISC-015 (new rule).
  2. Widget refresh frequency adapts to battery state per DISC-090 (new rule).
  3. Battery attribution for automation features is measured and recorded per platform (new rule).
  4. Heavy automation settings warn about battery impact (new rule).
- **Data:** Attribution records.
- **API and events:** None.
- **UI:** Warning copy.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** DISC-015, DISC-090.
- **Acceptance:**
  - [ ] Automation stays within battery budgets.
- **Test plan:** Battery profiling runs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Warning localized.

### PLAT-713 Mobile automation across locales

- **Parent / sub-features:** PLAT-274.
- **What it does:** Automation text in Arabic and RTL contexts.
- **Rules and edge cases:**
  1. Shortcut and widget text localize per PLAT-274 (new rule).
  2. Intent parameter templates handle RTL strings correctly (new rule).
  3. Date and number formatting in automation output follows locale (aligns with PLAT-268) (new rule).
  4. Automation tests include RTL string cases (aligns with PLAT-278) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Automation text.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-268, PLAT-274, PLAT-278.
- **Acceptance:**
  - [ ] Automation works in Arabic and RTL.
- **Test plan:** RTL automation tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Full coverage.
