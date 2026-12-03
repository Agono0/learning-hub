# 25. Platform-specific: signing and distribution

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per distribution channel. Credentials never live in the repo; every signing secret is a CI secret (standing rule).

### PLAT-230 Android signing and distribution

- **Parent / sub-features:** PLAT-001.
- **What it does:** How Android builds are signed and shipped.
- **Rules and edge cases:**
  1. Release builds are signed with the release keystore held in CI secrets; debug keystores never ship and are never committed (new rule).
  2. Play distribution uses app bundles; direct distribution, if offered, ships an APK signed with the same key so updates cross over cleanly (new rule).
  3. The version code increases monotonically across every release channel; no channel reuses or resets it (new rule).
  4. Signing key loss is a documented incident: the runbook names who holds backups (new rule; the document, not the key, lives in the repo).
- **Data:** Version code policy.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** CI workflow files (`.github/workflows`, `unknown`: confirm CI layout).
- **Dependencies:** PLAT-190.
- **Acceptance:**
  - [x] No keystore or password exists in the repo.
  - [ ] Version codes are monotonic across channels.
- **Test plan:** Release pipeline audit. Partly run: `npm run check:platform-mobile` (scripts/check-platform-mobile.mjs) checks signing hygiene, keystore ignore rules, tracked signing files and the release-signing guard. The CI release pipeline audit is not built.
- **Sources:** Android signing conventions; rules are ours.
- **Baseline:** [~] Signing guard and keystore hygiene checked by scripts/check-platform-mobile.mjs (H16). Version-code policy, CI audit and Play signing need a device or CI secrets.
- **Arabic and RTL:** None.

### PLAT-231 iOS signing and distribution

- **Parent / sub-features:** PLAT-020.
- **What it does:** How iOS builds are signed and shipped.
- **Rules and edge cases:**
  1. Distribution certificates and profiles live in CI secrets or the platform signing service; nothing signing-related is committed (new rule).
  2. Every release build is notarized-equivalent through App Store review or TestFlight; ad-hoc distribution is not a channel (new rule).
  3. Build numbers increase monotonically per version (new rule).
  4. Entitlements are minimal: each entitlement in the profile is justified in a comment in the project file (new rule).
- **Data:** Build number policy.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/ios` project files (`unknown`: confirm module path).
- **Dependencies:** PLAT-191.
- **Acceptance:**
  - [ ] Every entitlement has a justification comment.
- **Test plan:** Profile audit.
- **Sources:** Apple signing conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-232 Windows signing and distribution

- **Parent / sub-features:** PLAT-040, PLAT-120.
- **What it does:** How Windows builds are signed and shipped.
- **Rules and edge cases:**
  1. Installers and update packages are code-signed; unsigned builds never reach users, including betas (aligns with PLAT-123).
  2. The signing certificate lives in CI secrets; the updater trusts only the pinned publisher identity (PLAT-123 rule 4).
  3. Distribution is direct download plus the updater (PLAT-120); store distribution is out of scope for v1 (scope rule).
  4. SmartScreen reputation is acknowledged in the release runbook for new certificates, with the expected warning window (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** CI workflow files plus `apps/native/src-tauri` config (existing).
- **Dependencies:** PLAT-120, PLAT-123.
- **Acceptance:**
  - [ ] No unsigned artifact ships.
- **Test plan:** Pipeline audit; updater pin test.
- **Sources:** Repo anchors `update.rs`, `tauri.conf.json` (existing); rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-233 macOS signing and notarization

- **Parent / sub-features:** PLAT-060, PLAT-120.
- **What it does:** How macOS builds are signed, notarized and shipped.
- **Rules and edge cases:**
  1. Every distributed build is signed with the Developer ID certificate and notarized; Gatekeeper never warns on a supported install path (new rule).
  2. The staple step is part of the release pipeline; an unstapled build is a failed release (new rule).
  3. The updater verifies signature and notarization state before install (aligns with PLAT-123).
  4. Hardened runtime is enabled with the minimal entitlement set, each justified in a comment (mirrors PLAT-231 rule 4).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** CI workflow files plus `apps/native/src-tauri` config (existing).
- **Dependencies:** PLAT-120, PLAT-123.
- **Acceptance:**
  - [ ] Gatekeeper shows no warning on install.
  - [ ] Unstapled builds fail the pipeline.
- **Test plan:** Clean-machine install test.
- **Sources:** Apple notarization conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-234 Linux packaging and distribution

- **Parent / sub-features:** PLAT-060.
- **What it does:** How Linux builds are packaged and shipped.
- **Rules and edge cases:**
  1. v1 ships the formats the Tauri bundler produces (proposal: AppImage plus deb); rpm and Flatpak are later candidates, not v1 (proposal).
  2. Packages are checksummed and the checksums are published with the release notes (new rule).
  3. The updater story on Linux is documented per format: AppImage updates through the updater; distro packages update through the package manager (aligns with PLAT-120; per-format behavior unverified until implemented).
  4. No post-install script ever requires root beyond what the package format itself needs (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** CI workflow files plus `apps/native/src-tauri` config (existing).
- **Dependencies:** PLAT-120, PLAT-193.
- **Acceptance:**
  - [ ] Checksums publish with every release.
- **Test plan:** Package install walkthroughs.
- **Sources:** Tauri bundler conventions; per-format updater behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
