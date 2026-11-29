# 25. Platform-specific: install, uninstall and footprint

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per lifecycle surface.

### PLAT-340 Install size budgets

- **Parent / sub-features:** PLAT-001, PLAT-020, PLAT-040.
- **What it does:** How big each install may be.
- **Rules and edge cases:**
  1. Budgets proposal: Android and iOS app bundles under 50 MB; desktop installers under 120 MB; web initial load under 2 MB compressed for the shell route (proposal numbers).
  2. Size is measured in CI per release and a regression over proposal 10 percent fails the release pipeline (new rule).
  3. Fonts, translations and media are audited in every size report; growth must be attributed, never silent (new rule).
  4. CI reports both download size and installed size per platform; both are budgeted, since they diverge widely on mobile (new rule).
- **Data:** CI size report per release.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** CI workflow files (`unknown`: confirm layout).
- **Dependencies:** PLAT-230..234.
- **Acceptance:**
  - [ ] Size regressions fail CI.
  - [ ] Growth is attributed in the report.
- **Test plan:** Pipeline audit.
- **Sources:** Budgets are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-341 First-run experience per platform

- **Parent / sub-features:** PLAT-340.
- **What it does:** The first minutes after install on each platform.
- **Rules and edge cases:**
  1. No permission is requested at first launch (aligns with PLAT-181 rule 1 and LSYN-022); each permission ask waits for its feature (new rule).
  2. Sign-in is skippable where the app works locally; the skip path is one tap and never a dark pattern (new rule).
  3. First-run never shows a carousel of feature slides; the app opens into a working empty state (new rule).
  4. Time-to-first-interaction target proposal: under 3 seconds on reference devices (proposal).
- **Data:** None.
- **API and events:** None.
- **UI:** First-run screens.
- **Repo placement:** App entry points (`unknown`: confirm per platform).
- **Dependencies:** PLAT-181, PLAT-330.
- **Acceptance:**
  - [ ] No first-launch permission dialogs.
  - [ ] Sign-in skip is one tap.
- **Test plan:** Fresh-install walkthroughs per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** First run fully localized.

### PLAT-342 Uninstall cleanup per platform

- **Parent / sub-features:** PLAT-340, PLAT-203.
- **What it does:** What uninstall leaves behind.
- **Rules and edge cases:**
  1. Uninstall removes app data, caches, registrations and scheduled tasks per platform (aligns with PLAT-203 rule 2 and DISC-070 rule 4) (new rule).
  2. User-exported files outside app storage are never touched (aligns with PLAT-245).
  3. Platform secret-store entries are removed where the platform API allows; where it does not (some keychain cases), the leftover is documented per platform (unverified per platform) (new rule).
  4. An uninstall survey or feedback page never opens automatically (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Installers and manifests (existing).
- **Dependencies:** PLAT-203, PLAT-263.
- **Acceptance:**
  - [ ] Post-uninstall audit finds no registrations or tasks.
- **Test plan:** Install-uninstall audit per platform.
- **Sources:** Platform uninstall conventions; keychain leftover behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-343 Side-by-side installs

- **Parent / sub-features:** PLAT-340, DISC-067.
- **What it does:** Stable and beta installs coexisting.
- **Rules and edge cases:**
  1. Beta builds use a distinct application ID and data root so they never share databases with stable (new rule; aligns with DISC-067 identity separation).
  2. Both installs may run simultaneously; the discovery layer treats them as two devices (DISC-067).
  3. Beta builds show their channel in the window title and About screen (new rule).
  4. The updater of each channel only offers its own channel's builds (aligns with PLAT-271 rule 3).
- **Data:** Channel in build config.
- **API and events:** None.
- **UI:** Channel labeling.
- **Repo placement:** Build configs (`unknown`: confirm per platform).
- **Dependencies:** DISC-067, PLAT-271.
- **Acceptance:**
  - [ ] Data roots never mix between channels.
  - [ ] Channel is visible in the UI.
- **Test plan:** Dual-install walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Channel labels localized.
