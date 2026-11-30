# 25. Platform specific: file handling edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per file-handling failure mode. File handling basics live in 20-file-handling and 11-storage-locations; these entries cover associations, watchers, links, network drives and name limits.

### PLAT-642 File association conflicts

- **Parent / sub-features:** 20-file-handling.
- **What it does:** When another app owns the file type.
- **Rules and edge cases:**
  1. The app registers associations without hijacking; it never makes itself default silently (new rule).
  2. Users choose default-app changes through the OS UI; the app deep-links there (new rule).
  3. Uninstall unregisters associations per 30-install-and-uninstall (new rule).
  4. Association state re-validates in the post-upgrade sweep (PLAT-502) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform layers (`unknown`).
- **Dependencies:** 20-file-handling entries, PLAT-502.
- **Acceptance:**
  - [ ] Associations never surprise or hijack.
- **Test plan:** Association audit per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-643 File watcher storms

- **Parent / sub-features:** PLAT-642.
- **What it does:** Vault folder watching under heavy change.
- **Rules and edge cases:**
  1. Watcher events debounce and coalesce (proposal 250 ms) so mass changes do not storm the app (new rule).
  2. Events caused by the app's own writes are recognized and ignored (new rule).
  3. Watcher overflow events (platform-specific) trigger a full rescan of the vault (unverified per platform) (new rule).
  4. Watching pauses during vault compaction and migration (LSYN-122, LSYN-182) (new rule).
- **Data:** Watcher state.
- **API and events:** File change events.
- **UI:** None.
- **Repo placement:** `packages/core/src/` watcher (`unknown`).
- **Dependencies:** LSYN-122, LSYN-182, PLAT-642.
- **Acceptance:**
  - [ ] Mass changes coalesce; overflow rescans.
- **Test plan:** Mass-change and overflow injection.
- **Sources:** Debounce is a proposal; overflow unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-644 Symlinks and junctions

- **Parent / sub-features:** PLAT-642.
- **What it does:** Linked files and folders in or near the vault.
- **Rules and edge cases:**
  1. The app resolves symlinks to their targets for identity; aliases never create duplicate items (new rule).
  2. Links pointing outside the vault follow the external-content rules of 20-file-handling (new rule).
  3. Link loops detect by path canonicalization and stop (new rule).
  4. Sync transfers content, not links; a synced link arrives as content (aligns with LSYN-092 platform-neutral data) (new rule).
- **Data:** Canonical path cache.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/` file layer (`unknown`).
- **Dependencies:** LSYN-092, PLAT-642.
- **Acceptance:**
  - [ ] Loops and duplicates never occur via links.
- **Test plan:** Link topology corpus.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-645 Filename limits and normalization

- **Parent / sub-features:** PLAT-642.
- **What it does:** Names that break filesystems.
- **Rules and edge cases:**
  1. Names are stored as Unicode and validated per target filesystem on write (new rule).
  2. Reserved names and characters per platform (Windows reserved names, trailing dots) are rejected or escaped at write (new rule).
  3. Normalization form for storage is NFC (aligns with PLAT-558) (new rule).
  4. Cross-platform sync never creates a name the receiver cannot store; invalid-for-receiver names transform deterministically and visibly (new rule).
- **Data:** Name records.
- **API and events:** None.
- **UI:** Rename validation.
- **Repo placement:** `packages/core/src/` file layer (`unknown`).
- **Dependencies:** PLAT-558, PLAT-642.
- **Acceptance:**
  - [ ] Synced names are writable on every platform.
- **Test plan:** Adversarial filename corpus.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic filenames fully supported.

### PLAT-646 Case sensitivity conflicts

- **Parent / sub-features:** PLAT-645.
- **What it does:** Filesystems disagreeing about case.
- **Rules and edge cases:**
  1. Item identity is case-insensitive for collision detection; storage preserves case (new rule).
  2. Two items differing only by case conflict visibly, never silently overwrite (new rule).
  3. Syncing between case-sensitive and case-insensitive filesystems resolves per the collision rule (new rule).
  4. Renames that change only case work atomically (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Conflict notice.
- **Repo placement:** `packages/core/src/` file layer (`unknown`).
- **Dependencies:** PLAT-645.
- **Acceptance:**
  - [ ] Case conflicts never lose data.
- **Test plan:** Cross-filesystem case matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic case rules verified (no case, but hamza variants documented).

### PLAT-647 Network and removable drives

- **Parent / sub-features:** PLAT-642.
- **What it does:** Vaults and imports on network or USB storage.
- **Rules and edge cases:**
  1. Vaults on network drives are unsupported; the app warns and offers relocation (new rule).
  2. Imports from network or removable drives copy fully before indexing; partial-copy reads never occur (new rule).
  3. A disappearing drive mid-import fails per PLAT-553 resume rules (new rule).
  4. Removable-drive vaults are unsupported the same way (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Warning and relocation offer.
- **Repo placement:** `packages/core/src/` file layer (`unknown`).
- **Dependencies:** PLAT-553, PLAT-642.
- **Acceptance:**
  - [ ] Network vaults warn; imports complete atomically.
- **Test plan:** Drive disconnect scenarios.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Warning localized.

### PLAT-648 Cloud-placeholder files

- **Parent / sub-features:** PLAT-647.
- **What it does:** OneDrive and iCloud placeholder files.
- **Rules and edge cases:**
  1. Placeholder files (not locally present) are detected and hydrated before reading, or reported as unavailable (unverified per provider) (new rule).
  2. The app never mass-hydrates; hydration is per file on demand (new rule).
  3. Vaults inside provider-synced folders warn about double-sync conflicts (new rule).
  4. Hydration failures surface as file-unavailable, not corruption (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Unavailable state and warning.
- **Repo placement:** `packages/core/src/` file layer (`unknown`).
- **Dependencies:** PLAT-647.
- **Acceptance:**
  - [ ] Placeholders never read as empty files.
- **Test plan:** Placeholder file matrix per provider.
- **Sources:** Provider behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** States localized.

### PLAT-649 File locking and concurrent local editors

- **Parent / sub-features:** PLAT-642.
- **What it does:** Another program editing vault files directly.
- **Rules and edge cases:**
  1. External edits are picked up via the watcher (PLAT-643) and merged per conflict rules (LSYN-103) (new rule).
  2. The app never takes exclusive locks on user files; locking would break external editors (new rule).
  3. Conflicts from simultaneous internal and external edits follow delete-versus-edit rules (LSYN-106) (new rule).
  4. Documentation explains that direct file editing is possible but sync merges apply (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/` file layer (`unknown`).
- **Dependencies:** LSYN-103, LSYN-106, PLAT-643.
- **Acceptance:**
  - [ ] External edits merge without loss.
- **Test plan:** External editor simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Documentation translated.
