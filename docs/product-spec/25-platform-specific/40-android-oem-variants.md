# 25. Platform-specific: Android OEM variants

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per OEM family whose Android build changes behavior. Base Android rules are file 01 of this folder.

### PLAT-440 Pixel and near-stock Android

- **Parent / sub-features:** PLAT-001.
- **What it does:** The reference behavior baseline.
- **Rules and edge cases:**
  1. Pixel devices are the reference implementation target: all features are verified there first (new rule).
  2. Stock behavior for battery, background execution and permissions per files 01 and 03 of this folder applies without modification (new rule).
  3. Failure case: a feature that works on Pixel but fails elsewhere is an OEM problem to document in this file, never a reason to weaken the Pixel baseline (new rule).
  4. Pixel reference results are recorded per release in the matrix evidence (DISC-088); a missing record fails the gate (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Test matrix evidence (`new`).
- **Dependencies:** PLAT-001, PLAT-003, DISC-088.
- **Test plan:** Reference runs per release.
- **Acceptance:**
  - [ ] Reference behaviors pass on Pixel per release.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-441 Samsung One UI

- **Parent / sub-features:** PLAT-001, PLAT-003.
- **What it does:** Samsung-specific behaviors: aggressive battery management and permission extras.
- **Rules and edge cases:**
  1. Samsung's battery management can kill background work even when platform rules are followed; the app detects missed background windows (PLAT-303) and its notice names Samsung settings paths where known (paths change per One UI version; unverified per version) (new rule).
  2. Samsung adds a separate "nearby devices" permission prompt on some versions; the rationale sheet (PLAT-150) names it when detected (new rule).
  3. Edge cases: Dual Messenger and Secure Folder installs are separate app instances with separate data (aligns with PLAT-343); the app never tries to bridge them (new rule).
  4. When the Samsung-specific settings path is unknown for a device generation, the notice falls back to the generic battery-exemption path rather than a wrong deep link (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Notices with Samsung-specific paths.
- **Repo placement:** `apps/android` (`unknown`: confirm module path).
- **Dependencies:** PLAT-003, PLAT-150, PLAT-303.
- **Test plan:** Samsung device walkthrough: battery defaults, nearby permission, folder installs.
- **Acceptance:**
  - [ ] Samsung-killed background work surfaces the named notice.
- **Sources:** One UI behavior reports (unverified per version); detection design ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notices localized.

### PLAT-442 Xiaomi, Oppo, Vivo and aggressive OEM battery managers

- **Parent / sub-features:** PLAT-001, PLAT-003.
- **What it does:** OEMs whose builds require explicit autostart and battery exemptions.
- **Rules and edge cases:**
  1. These OEMs gate background work behind an autostart permission outside normal Android permissions; the app detects the OEM and shows a one-time guided card naming the setting path per OEM where known (paths unverified per OEM version) (new rule).
  2. The guided card appears only when a feature needing background work is enabled, never at install (aligns with PLAT-181 rule 1).
  3. Failure case: missed background windows with the OEM unmatched fall back to the generic PLAT-303 notice; the app never claims certainty about an OEM it does not recognize (new rule).
  4. The app never instructs disabling security features; it points only at autostart and battery exemption settings (new rule).
- **Data:** OEM detection at runtime; card-shown flags per install.
- **API and events:** None.
- **UI:** Guided cards.
- **Repo placement:** `apps/android` (`unknown`).
- **Dependencies:** PLAT-003, PLAT-181, PLAT-303.
- **Test plan:** Per-OEM walkthroughs on devices or emulators where possible.
- **Acceptance:**
  - [ ] Known OEMs get the guided card; unknown ones get the generic notice.
- **Sources:** OEM battery-manager behavior reports (unverified per version).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Cards localized.

### PLAT-443 Huawei without Google services

- **Parent / sub-features:** PLAT-001, PLAT-150.
- **What it does:** Huawei devices lacking Google Mobile Services.
- **Rules and edge cases:**
  1. GMS absence disables Google-backed features only (per PLAT-150 rule 2); local sync over LAN and Wi-Fi Direct continues (aligns with LSYN-042) (new rule).
  2. Push notifications degrade per the push lane; this app never silently falls back to polling that drains battery (new rule).
  3. Huawei's AppGallery distribution is out of scope for v1 (scope rule).
  4. Failure case: a GMS-dependent call is checked at runtime and skipped with a log line, never crashed (aligns with PLAT-150 rule 2).
- **Data:** GMS detection at runtime.
- **API and events:** None.
- **UI:** GMS-absent banner (PLAT-150).
- **Repo placement:** `apps/android` (`unknown`).
- **Dependencies:** PLAT-150, LSYN-042.
- **Test plan:** GMS-less emulator or device walkthrough.
- **Acceptance:**
  - [ ] Local sync works without GMS.
- **Sources:** Huawei platform reports (unverified per version).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Banner localized.
