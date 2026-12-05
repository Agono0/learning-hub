# 26. Local sync: device migration and replacement

**Status:** reachable - `packages/core/src/local-sync/first-sync.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-pairing-qr.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per migration failure mode. Pairing trust rules live in 06-pairing-trust; device records live in the sync-state store. These entries cover moving to a new device, revoking the old one, and every way that goes wrong.

### DISC-093 New-device pairing after device replacement

- **Parent / sub-features:** 06-pairing-trust.
- **What it does:** Pairing a replacement device.
- **Rules and edge cases:**
  1. A replacement device pairs as a new identity; identities never transfer between hardware.
  2. The pairing flow offers a replaces-another-device path that links the old record for revocation (DISC-094) (new rule).
  3. Until the old device is revoked, both devices may sync; the vault treats them as ordinary peers (new rule).
  4. Replacement pairing uses the same trust ceremony as first pairing; no shortened path (aligns with 06-pairing-trust).
- **Data:** Device record link.
- **API and events:** None.
- **UI:** Replacement option in pairing flow.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-094.
- **Acceptance:**
  - [ ] Replacement pairing offers and completes the revocation link.
- **Test plan:** Replace-device flow end to end.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Pairing flow strings localized.

### DISC-094 Old device revocation on migration

- **Parent / sub-features:** DISC-093.
- **What it does:** Removing the replaced device from the trust set.
- **Rules and edge cases:**
  1. Revoking the old device deletes its keys from every paired peer at the next session with each peer (new rule).
  2. Revocation propagates lazily; peers that never sync again keep a tombstoned record, not live trust (new rule).
  3. A revoked device attempting sync gets a clear device-removed error, never a generic failure (new rule).
  4. Revocation is recorded in the device list with a timestamp for audit (new migration, number assigned at implementation) (new rule).
- **Data:** Revocation record persisted.
- **API and events:** None.
- **UI:** Device list removal with undo window.
- **Repo placement:** `packages/core/src/local-sync/devices.ts` (`new`).
- **Dependencies:** DISC-093.
- **Acceptance:**
  - [ ] Revoked devices get the specific error everywhere.
- **Test plan:** Revoke, then attempt sync from the old device.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error and list strings localized.

### DISC-095 Duplicate identity detection

- **Parent / sub-features:** 06-pairing-trust.
- **What it does:** Handling two devices presenting the same identity keys.
- **Rules and edge cases:**
  1. Two devices presenting the same identity keys indicate a cloned vault; the second presenter is rejected (new rule).
  2. The vault-owning device can reassert identity by re-pairing; rejection is never permanent by default (new rule).
  3. Duplicate-detection events feed observability with device names, never key material (aligns with the LSYN-040 privacy rules) (new rule).
  4. Restoring a vault backup onto two devices is the expected duplicate case; the UX explains the fix (new rule).
- **Data:** Detection events.
- **API and events:** Observability event.
- **UI:** Explanation screen with re-pair action.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** 06-pairing-trust entries.
- **Acceptance:**
  - [ ] Duplicate identities reject cleanly with a recovery path.
- **Test plan:** Clone a vault to a second device and pair.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Explanation strings localized.

### DISC-096 Partial migration resume

- **Parent / sub-features:** DISC-093.
- **What it does:** What survives when migration is interrupted.
- **Rules and edge cases:**
  1. A migration interrupted mid-pairing leaves the new device unpaired; no half-paired state exists (new rule).
  2. Pairing state is transactional: keys write before the device record, and a crash between the two rolls back (new rule).
  3. Resumed migration restarts the ceremony from the beginning; ceremonies are cheap and idempotent (new rule).
  4. The old device stays fully functional throughout; migration never degrades it (new rule).
- **Data:** Transactional pairing write.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-093.
- **Acceptance:**
  - [ ] A crash at every step leaves a clean, resumable state.
- **Test plan:** Kill-point testing at each ceremony step.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-097 Pairing state backup exclusion

- **Parent / sub-features:** DISC-093.
- **What it does:** Keeping pairing keys out of OS backups.
- **Rules and edge cases:**
  1. Pairing keys are excluded from OS backups and from vault sync payloads (new rule).
  2. A restored OS backup never resurrects a device identity; re-pairing is required (new rule).
  3. The exclusion is verified per platform backup mechanism: iOS keychain attributes, Android backup rules, Windows credential storage (unverified per OS version) (new rule).
  4. Support documentation states plainly: a new phone always means re-pairing (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform key stores (folder 25, 22-security-hardening).
- **Dependencies:** DISC-093.
- **Acceptance:**
  - [ ] Restored backups contain no pairing keys on any platform.
- **Test plan:** Backup and restore per platform.
- **Sources:** Backup APIs unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Documentation translated.

### LSYN-089 Vault restore before first sync

- **Parent / sub-features:** LSYN-090.
- **What it does:** Protecting peers from an empty new device.
- **Rules and edge cases:**
  1. A new device with an empty vault never sync-deletes peer data; empty-state protection requires an explicit restore or an explicit empty start (new rule).
  2. Restore sources are cloud backup, export file, or peer sync; all three converge on the same post-restore state (new rule).
  3. Until a restore choice is made, the device advertises no sync capability to peers (new rule).
  4. Choosing empty start on a device whose peers hold data prompts a second confirmation naming the risk (new rule).
- **Data:** Restore choice flag.
- **API and events:** None.
- **UI:** Restore chooser and confirmation.
- **Repo placement:** `packages/core/src/local-sync/first-sync.ts` (`new`).
- **Dependencies:** LSYN-090.
- **Acceptance:**
  - [ ] An unrestored empty device can never delete peer data.
- **Test plan:** Pair empty device against a populated peer.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Chooser and confirmation localized.

### LSYN-090 Sync state rebuild after migration

- **Parent / sub-features:** LSYN-012.
- **What it does:** Rebuilding sync cursors on a migrated device.
- **Rules and edge cases:**
  1. After migration, the new device rebuilds sync cursors from peer state, not from transferred local cursors (new rule).
  2. The first post-migration session is a full reconciliation, not an incremental sync (new rule).
  3. Reconciliation reuses existing chunking and budgets (LSYN-012, LSYN-081); no special large-transfer mode (new rule).
  4. Rebuild progress shows in the indicator as a first sync, with the same UI as initial setup (new rule).
- **Data:** Rebuilt cursors persisted.
- **API and events:** None.
- **UI:** Indicator first-sync state.
- **Repo placement:** `packages/core/src/local-sync/first-sync.ts` (`new`).
- **Dependencies:** LSYN-012, LSYN-081.
- **Acceptance:**
  - [ ] Post-migration first sync reconciles fully.
- **Test plan:** Migrate, then verify reconciliation completeness.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator text localized.

### LSYN-091 Orphaned device records

- **Parent / sub-features:** DISC-094.
- **What it does:** Device records for hardware that never comes back.
- **Rules and edge cases:**
  1. A device record with no successful session for 90 days (proposal) is flagged stale in the device list (new rule).
  2. Stale records are never auto-deleted; deletion is a user action with the revocation semantics of DISC-094 (new rule).
  3. Stale devices are excluded from active discovery responses after the flag (new rule).
  4. The device list shows last-seen dates so staleness is inspectable (new rule).
- **Data:** Stale flag and last-seen date.
- **API and events:** None.
- **UI:** Device list staleness marker.
- **Repo placement:** `packages/core/src/local-sync/devices.ts` (`new`).
- **Dependencies:** DISC-094.
- **Acceptance:**
  - [ ] Staleness flags at the threshold and never auto-deletes.
- **Test plan:** Clock-advance past 90 days.
- **Sources:** Threshold is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** List strings localized.

### LSYN-092 Migration across different platforms

- **Parent / sub-features:** DISC-093.
- **What it does:** Moving between platforms, for example Android to iOS.
- **Rules and edge cases:**
  1. Cross-platform migration uses the same pairing ceremony; no platform-specific trust path (new rule).
  2. Platform-specific data (notification tokens, keychain items) never migrates; each platform rebuilds its own (new rule).
  3. Vault data is platform-neutral by design; the merge rules in 12-merge-rules apply unchanged (new rule).
  4. The test matrix includes one cross-platform migration per supported pair (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/first-sync.ts` (`new`).
- **Dependencies:** DISC-093, LSYN-090.
- **Acceptance:**
  - [ ] Cross-platform migration converges to identical state.
- **Test plan:** Android-to-iOS and iOS-to-Android migration runs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
