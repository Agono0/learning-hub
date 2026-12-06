# 13.17 Sync and device settings (detailed entries)

**Status:** reachable - `packages/core/src/crypto-sync.ts` exists and the import graph reaches it; `packages/core/tests/crypto-sync.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry from earlier folder 13 files (SYN block). Anchors: `packages/db/src/backup.ts` (verified: `DEVICE_LOCAL_TABLES` = sync_configs, focus_bridge, online_identity, push_subscriptions; AI endpoint settings are device-local and never restored from snapshots, verified comment), `packages/db/src/cloud-sync.ts`, `packages/db/src/sync.ts`, `packages/core/src/crypto-sync.ts` (verified: sha256, hmacSha256, canonicalJson, constantTimeEqual helpers). Folder 26 owns sync mechanics; this file covers the user-facing settings surface only.

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### SYN-001 Sync on or off per account

- **Parent / sub-features:** 13/01 general account area.
- **What it does:** the user turns cloud sync on or off for the account; off keeps everything local without deleting anything.
- **Rules and edge cases:**
  1. Turning sync off stops all sync traffic and shows what stays local; nothing is deleted from the server by this action.
  2. Turning sync back on resumes from the local state and shows the first-sync summary (items up, items down).
  3. The toggle never affects device-local tables (verified `DEVICE_LOCAL_TABLES`); those stay local either way.
  4. Sync state shows as on, off, or paused-by-error with the plain reason.
- **Data:** Sync config row (device-local per verified table set).
- **API and events:** Sync control endpoint.
- **UI:** Sync toggle with state line.
- **Repo placement:** Settings; `packages/db/src/cloud-sync.ts` (existing).
- **Dependencies:** SET-007.
- **Acceptance:**
  - [ ] Toggling off produces zero sync requests (test with a network spy).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (verified modules).
- **Baseline:** [~] at 68a0b66a `packages/db/src/cloud-sync.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** State strings are catalog entries.

### SYN-002 Device list and sign-out

- **Parent / sub-features:** SYN-001.
- **What it does:** the user sees the devices on the account with names and last-sync times, and can sign any device out.
- **Rules and edge cases:**
  1. Each row shows device name (editable), platform, and last sync time in the user's zone (CAL-024).
  2. Signing a device out revokes its sync access; the device shows a signed-out state on next launch, no data is wiped remotely.
  3. The current device is marked and cannot sign itself out from this list.
  4. An unknown device offers a rename-or-remove choice with a plain security note.
- **Data:** Device registry rows. New migration, number assigned at implementation.
- **API and events:** Device list and revoke endpoints.
- **UI:** Device list with rename and sign-out.
- **Repo placement:** Settings; cloud-sync (existing).
- **Dependencies:** SYN-001, CAL-024.
- **Acceptance:**
  - [ ] A revoked device's next sync request fails (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (sync modules).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Device names render bidi-safe (ARB-003).

### SYN-003 Conflict resolution policy

- **Parent / sub-features:** SYN-001.
- **What it does:** when the same item changed on two devices, the user picks the standing policy: ask me (default), newest wins, or keep both.
- **Rules and edge cases:**
  1. Ask-me shows a conflict screen per item with both versions side by side and their device names and times.
  2. Newest-wins applies automatically and lists what was overwritten in a reviewable log for 30 days (`proposal`).
  3. Keep-both duplicates the item with a suffix on the losing copy, never merges content silently.
  4. Settings conflicts always ask; the policy covers content only.
- **Data:** Conflict log rows. New migration, number assigned at implementation.
- **API and events:** Sync conflict endpoints.
- **UI:** Policy picker; conflict screen; conflict log.
- **Repo placement:** `packages/db/src/sync.ts` (existing); settings.
- **Dependencies:** SYN-001.
- **Acceptance:**
  - [ ] Each policy resolves a fixture conflict as specified (unit tests).
- **Test plan:** Unit; handler; UI.
- **Sources:** Repo code (sync module).
- **Baseline:** [~] at 68a0b66a `packages/db/src/sync.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Conflict screen follows LAN-002 direction.

### SYN-004 Sync over metered connections

- **Parent / sub-features:** SYN-001.
- **What it does:** the user chooses whether sync runs on metered connections: always, wifi only (default), or manual.
- **Rules and edge cases:**
  1. Manual mode shows a sync-now action with the pending counts.
  2. The setting never blocks a user-initiated action (export, share); it governs background sync only.
  3. A banner appears when pending changes are older than 7 days (`proposal`) with a sync-now action.
  4. Media attachments follow ARE-094 wifi-only rules independently.
- **Data:** Setting value; pending counters (computed).
- **API and events:** Sync control endpoint.
- **UI:** Metered policy picker; pending line.
- **Repo placement:** Settings; cloud-sync.
- **Dependencies:** ARE-094, SYN-001.
- **Acceptance:**
  - [ ] Wifi-only mode issues no requests on a simulated metered connection (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (sync modules).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Strings are catalog entries.

### SYN-005 Device-local settings are labeled

- **Parent / sub-features:** SYN-001.
- **What it does:** settings that never sync (per the verified device-local set and the AI endpoint rule) carry a this-device-only label.
- **Rules and edge cases:**
  1. AI endpoint settings (key, headers, provider, model, base URL) are device-local and never come from a backup or sync snapshot (verified comment in `backup.ts`); their section states this.
  2. Push subscription and focus bridge settings show the label too (verified table set).
  3. Restoring a backup never overwrites an existing local row; a device with no row gets defaults (verified rule).
  4. The label is a small caption, not a warning.
- **Data:** None new; labels only.
- **API and events:** None.
- **UI:** Caption on the affected sections.
- **Repo placement:** Settings screens; `backup.ts` rules (verified).
- **Dependencies:** BAK-004, SYN-001.
- **Acceptance:**
  - [ ] A restore fixture keeps the local AI endpoint row unchanged (unit test, verified behavior).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (verified comment and rule).
- **Baseline:** [x] at 68a0b66a no path is cited exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Captions are catalog entries.

### SYN-006 Sync status and diagnostics

- **Parent / sub-features:** SYN-001.
- **What it does:** a status line shows last successful sync, pending changes, and any error in plain words with a copy-details action.
- **Rules and edge cases:**
  1. Errors map to plain descriptions (network, auth, conflict backlog) with the next step.
  2. Copy-details includes technical detail for support, never card contents.
  3. An auth error links straight to re-authentication (ACC-018 area).
  4. The line polls at most every 30 seconds while the screen is open.
- **Data:** Sync status (computed).
- **API and events:** Sync status endpoint.
- **UI:** Status line; details sheet.
- **Repo placement:** Settings; cloud-sync.
- **Dependencies:** ACC-018, SYN-001.
- **Acceptance:**
  - [ ] Each error class renders its mapped description (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (sync modules).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Error strings are catalog entries.

### SYN-007 End-to-end encryption indicator

- **Parent / sub-features:** SYN-001.
- **What it does:** when encrypted sync is active, settings show what is protected in plain words, using the verified crypto primitives.
- **Rules and edge cases:**
  1. The indicator states that content is encrypted on the device before sync; it never claims more than the implementation does.
  2. Key verification shows a comparison code derived through the verified helpers (sha256Hex, canonicalJson) for pairing devices.
  3. Losing the key means the server copy is unreadable; the screen says so before any reset.
  4. Resetting creates a new key and re-encrypts from the local device; other devices re-pair.
- **Data:** Key metadata (never key material in the UI).
- **API and events:** Crypto-sync routes.
- **UI:** Encryption section; pairing screen.
- **Repo placement:** `packages/core/src/crypto-sync.ts` (existing); settings.
- **Dependencies:** SYN-002.
- **Acceptance:**
  - [ ] Pairing codes match across two devices with the same key (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (verified helpers).
- **Baseline:** [x] at 68a0b66a `packages/core/src/crypto-sync.ts` exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Strings are catalog entries.
