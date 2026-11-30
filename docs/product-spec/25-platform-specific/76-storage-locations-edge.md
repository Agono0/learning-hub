# 25. Platform: storage location edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per storage-location failure mode. Basics live in 11-storage-locations (PLAT-160..165); these entries cover moved folders, full disks, external storage, sandbox changes and cleanup behavior.

### PLAT-738 User-moved data directories

- **Parent / sub-features:** 11-storage-locations.
- **What it does:** Users relocating the data folder.
- **Rules and edge cases:**
  1. Relocation happens only through app settings with validation of the target (new rule).
  2. Moving outside the app breaks the install; detection offers a relink flow (new rule).
  3. Relocation mid-write is impossible; the move locks the store first (aligns with PLAT-649) (new rule).
  4. The new location records in settings and survives updates (new rule).
- **Data:** Location record.
- **API and events:** None.
- **UI:** Move flow and relink flow.
- **Repo placement:** `apps/native/src-tauri/src/` (`unknown`).
- **Dependencies:** PLAT-160, PLAT-162, PLAT-649.
- **Acceptance:**
  - [ ] Moves never lose data.
- **Test plan:** Move interruption tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Flows localized.

### PLAT-739 Disk full during writes

- **Parent / sub-features:** 11-storage-locations.
- **What it does:** Writes failing with ENOSPC.
- **Rules and edge cases:**
  1. Writes preflight free space for large operations (aligns with LSYN-093 in folder 26) (new rule).
  2. Mid-write full-disk errors roll back to the last consistent state (aligns with LSYN-094) (new rule).
  3. The error names the needed space and the current free space (new rule).
  4. Retries never loop on a full disk; the operation waits for user action (new rule).
- **Data:** Free-space checks.
- **API and events:** None.
- **UI:** Disk-full error.
- **Repo placement:** `apps/native/src-tauri/src/` (`unknown`).
- **Dependencies:** LSYN-093, LSYN-094.
- **Acceptance:**
  - [ ] Full disks never corrupt the store.
- **Test plan:** ENOSPC injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error localized.

### PLAT-740 External and removable storage

- **Parent / sub-features:** PLAT-160.
- **What it does:** SD cards and USB storage on Android.
- **Rules and edge cases:**
  1. Removable storage is never the primary data location (aligns with PLAT-160) (new rule).
  2. Media caches may live on removable storage with graceful loss handling (new rule).
  3. Removal mid-use degrades to internal storage with a notice (new rule).
  4. Adoptable storage behaves as internal per platform rules (unverified per OEM) (new rule).
- **Data:** Storage classification.
- **API and events:** Removal events.
- **UI:** Notice.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-160.
- **Acceptance:**
  - [ ] Removal never loses primary data.
- **Test plan:** Removal injection tests.
- **Sources:** Adoptable behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-741 Sandbox container migration

- **Parent / sub-features:** PLAT-161, PLAT-163.
- **What it does:** OS moving the sandbox between versions.
- **Rules and edge cases:**
  1. Container paths are never persisted; they resolve at launch (aligns with PLAT-161) (new rule).
  2. Bookmarks or security-scoped references persist per platform rules (unverified per version) (new rule).
  3. Migration failures fall back to a fresh container with a data-recovery path (new rule).
  4. Container moves during OS upgrades follow PLAT-498-style revalidation (new rule).
- **Data:** Resolved paths.
- **API and events:** None.
- **UI:** Recovery flow.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-161, PLAT-163, PLAT-498.
- **Acceptance:**
  - [ ] Container moves never strand data.
- **Test plan:** Simulated container migration.
- **Sources:** Bookmark behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Recovery localized.

### PLAT-742 Shared device storage separation

- **Parent / sub-features:** PLAT-165.
- **What it does:** Multiple users on one machine.
- **Rules and edge cases:**
  1. Data lives per OS user account; no cross-account visibility (aligns with PLAT-165) (new rule).
  2. Fast user switching keeps each session's data separate (new rule).
  3. Shared web or kiosk contexts use the PLAT-165 shared-device rules (new rule).
  4. Admin installs never merge per-user stores (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-165.
- **Acceptance:**
  - [ ] Accounts never see each other's data.
- **Test plan:** Multi-account tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-743 Cache and temp cleanup behavior

- **Parent / sub-features:** 11-storage-locations.
- **What it does:** OS or user clearing caches.
- **Rules and edge cases:**
  1. Caches are rebuildable; their loss never loses user data (aligns with PLAT-160..164 layout) (new rule).
  2. Temp files clean on exit and on a periodic sweep (proposal: daily) (new rule).
  3. OS cache purges under pressure are expected and silent (new rule).
  4. Cache size reports in settings with a clear-cache action (new rule).
- **Data:** Cache stats.
- **API and events:** None.
- **UI:** Cache settings.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-160.
- **Acceptance:**
  - [ ] Cache loss is always recoverable.
- **Test plan:** Purge simulation tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings localized.

### PLAT-744 Backup inclusion per platform

- **Parent / sub-features:** 11-storage-locations.
- **What it does:** What OS backups include.
- **Rules and edge cases:**
  1. Each storage class documents its backup inclusion per platform (new rule).
  2. Large derived data excludes from backup to keep backups small (new rule).
  3. Restore-from-backup detection triggers integrity checks on first launch (new rule).
  4. Backup restore across devices never mixes accounts (aligns with PLAT-742) (new rule).
- **Data:** Inclusion table.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-742.
- **Acceptance:**
  - [ ] Restores behave predictably.
- **Test plan:** Restore simulation per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-745 Storage location diagnostics

- **Parent / sub-features:** 11-storage-locations.
- **What it does:** Explaining where data lives.
- **Rules and edge cases:**
  1. Settings show the resolved data path per platform with an open-folder action (new rule).
  2. Diagnostics bundles include paths, not file contents, per privacy rules (aligns with PLAT-533) (new rule).
  3. Path display handles RTL and non-ASCII usernames correctly (aligns with PLAT-522) (new rule).
  4. The documented locations match 11-storage-locations exactly (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Location settings.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-522, PLAT-533.
- **Acceptance:**
  - [ ] Users can always find their data.
- **Test plan:** Path display tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Display handles RTL paths.
