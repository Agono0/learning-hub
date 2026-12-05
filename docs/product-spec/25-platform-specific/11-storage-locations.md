# 25. Platform-specific: storage locations

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per platform for where the database, logs, backups and caches live, with the rules that keep them safe. Migration numbers are placeholders: new migration, number assigned at implementation.

### PLAT-160 Android storage locations

- **Parent / sub-features:** PLAT-001.
- **What it does:** Places the Android database, logs, backups and caches.
- **Rules and edge cases:**
  1. Database in the app-private internal storage via Room default path; never on external storage.
  2. Logs in the internal files directory under a `logs` folder, rotated and capped (PLAT-002).
  3. Local backups default to the internal backups folder; user-picked locations go through the storage access framework and keep no broad storage permission (PLAT-004).
  4. Caches go in the system cache directory so the OS can reclaim them; nothing user-authored lives in cache.
  5. App-private data is excluded from ad-hoc backups only when the user opts out; auto-backup follows the manifest rules file (unverified: confirm `fullBackupContent` rules file exists in the Android app manifest).
- **Data:** Paths only; no schema change.
- **API and events:** None.
- **UI:** Backup location picker.
- **Repo placement:** `apps/android` (`unknown`: confirm Android app module path in the repo).
- **Dependencies:** PLAT-002, PLAT-004.
- **Acceptance:**
  - [ ] No user-authored file sits in the cache directory.
  - [ ] Backup picker never requests broad storage permission.
- **Test plan:** File audit on a debug build.
- **Sources:** Android storage conventions (platform docs; treat per-path details as unverified until the module is read).
- **Baseline:** [ ] New documentation of existing behavior.
- **Arabic and RTL:** None.

### PLAT-161 iOS storage locations

- **Parent / sub-features:** PLAT-020.
- **What it does:** Places the iOS database, logs, backups and caches.
- **Rules and edge cases:**
  1. Database in the app container Application Support directory; excluded from iCloud backup only for derived data, never for user content.
  2. Logs under Application Support `logs`, rotated and capped (PLAT-022).
  3. Caches in the Caches directory; purge-safe.
  4. Files the user exports land in the Files app via the document picker; the app never writes outside its container.
  5. Keychain holds secrets only; no tokens in plist or user defaults (PLAT-023 rule 2).
- **Data:** Paths only.
- **API and events:** None.
- **UI:** Export share sheet.
- **Repo placement:** `apps/ios` (`unknown`: confirm iOS app module path).
- **Dependencies:** PLAT-022, PLAT-023.
- **Acceptance:**
  - [ ] User content survives a cache purge.
  - [ ] No token in user defaults.
- **Test plan:** File audit on a device.
- **Sources:** iOS container conventions (per-path details unverified until the module is read).
- **Baseline:** [ ] New documentation.
- **Arabic and RTL:** None.

### PLAT-162 Windows storage locations

- **Parent / sub-features:** PLAT-040.
- **What it does:** Places the Windows desktop database, logs, backups and caches.
- **Rules and edge cases:**
  1. Database under the per-user roaming or local app data folder chosen by the Tauri path API; the choice is recorded so a move migrates existing files (new rule).
  2. Logs under the same root in `logs`, rotated and capped (PLAT-042).
  3. Local backups default to a `backups` sibling folder; user-picked folders keep write access checked at backup time with a named error on denial.
  4. Temp files in the system temp dir and cleaned on exit.
  5. Nothing user-authored in the install directory; the install dir is treated as read-only at runtime.
- **Data:** Recorded root choice in settings (`new`, fits user_settings JSON; else new migration, number assigned at implementation).
- **API and events:** None.
- **UI:** Backup folder picker.
- **Repo placement:** `apps/native/src-tauri` (existing path handling; extend).
- **Dependencies:** PLAT-042.
- **Acceptance:**
  - [ ] Moving the data root migrates existing files.
  - [ ] Denied backup folder yields a named error, not a crash.
- **Test plan:** Move-root test; denied-folder test.
- **Sources:** Tauri path API conventions; repo anchor `apps/native/src-tauri` (existing).
- **Baseline:** [ ] New documentation plus the recorded-root rule.
- **Arabic and RTL:** None.

### PLAT-163 macOS storage locations

- **Parent / sub-features:** PLAT-060.
- **What it does:** Places the macOS database, logs, backups and caches.
- **Rules and edge cases:**
  1. Database under `~/Library/Application Support/<app>`; logs under `~/Library/Logs/<app>`; caches under `~/Library/Caches/<app>` (platform conventions; confirm the app identifier string, unverified).
  2. User content is never excluded from Time Machine except derived data.
  3. Sandboxed builds use container paths; direct-download builds use home-relative paths; the app resolves both through one path layer so rules stay identical.
  4. Exported files go through the save panel; no writes outside entitled locations.
- **Data:** Paths only.
- **API and events:** None.
- **UI:** Save panel.
- **Repo placement:** `apps/native/src-tauri` (existing).
- **Dependencies:** PLAT-060.
- **Acceptance:**
  - [ ] One path layer serves sandboxed and direct builds.
  - [ ] Cache purge loses no user content.
- **Test plan:** Both build variants audited.
- **Sources:** macOS directory conventions; repo anchor `apps/native/src-tauri`.
- **Baseline:** [ ] New documentation.
- **Arabic and RTL:** None.

### PLAT-164 Linux storage locations

- **Parent / sub-features:** PLAT-060.
- **What it does:** Places the Linux database, logs, backups and caches per the XDG spec.
- **Rules and edge cases:**
  1. Database under `$XDG_DATA_HOME` (default `~/.local/share/<app>`); logs and state under `$XDG_STATE_HOME`; caches under `$XDG_CACHE_HOME`; config under `$XDG_CONFIG_HOME` (XDG base directory spec; treat as the rule source).
  2. XDG environment overrides are honored exactly; a malformed value falls back to the default with a log line.
  3. Flatpak or Snap builds resolve to their sandboxed equivalents through the same path layer (PLAT-163 rule 3).
  4. Nothing writes to the install prefix at runtime.
- **Data:** Paths only.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` (existing).
- **Dependencies:** PLAT-060.
- **Acceptance:**
  - [ ] XDG overrides honored; malformed values fall back safely.
- **Test plan:** Path resolution unit tests.
- **Sources:** XDG base directory specification (freedesktop.org; concept verified, exact app folder names unverified).
- **Baseline:** [ ] New documentation.
- **Arabic and RTL:** None.

### PLAT-165 Web, extension and shared device storage

- **Parent / sub-features:** PLAT-080, PLAT-100.
- **What it does:** Places browser-side data and handles shared-device cleanup.
- **Rules and edge cases:**
  1. Web app data lives in IndexedDB and Cache Storage per origin (PLAT-080); private mode keeps the session in memory (PLAT-085).
  2. Extension data lives in extension storage, capped (PLAT-103); no page-visible storage for tokens.
  3. Signing out on a shared device clears IndexedDB, Cache Storage and local storage for the origin (PLAT-085 rule 3); the service worker is unregistered on full reset.
  4. A quota-exceeded error surfaces a named message with the used and needed amounts; sync pauses instead of corrupting data (new rule).
- **Data:** None new.
- **API and events:** Quota error event (`new`).
- **UI:** Sign-out, quota notice.
- **Repo placement:** `apps/web/src/platform/storage.ts` (existing, extend), `apps/extension/src/` (existing).
- **Dependencies:** PLAT-080, PLAT-085, PLAT-103.
- **Acceptance:**
  - [ ] Shared-device sign-out clears all origin storage.
  - [ ] Quota errors pause sync with a named message.
- **Test plan:** Storage audit after sign-out; quota injection test.
- **Sources:** Repo anchors `apps/web/src/platform/` (existing); quota rule is ours.
- **Baseline:** [ ] New documentation plus the quota rule.
- **Arabic and RTL:** Quota message localized.
