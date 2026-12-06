# 13.72 Device and session settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DEV-001, DEV-002, DEV-003, DEV-004, DEV-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DEV-001 Linked device list

- **Parent / sub-features:** SET-001.
- **What it does:** settings list devices linked to the account: name, platform, last sync, with rename and unlink.
- **Rules and edge cases:**
  1. Device names are learner-set; defaults come from the platform model name.
  2. Unlinking revokes the device's sync keys (verified crypto-sync) and says the device's local data stays on it.
  3. The list shows the current device marked clearly.
  4. Last-sync times render relative with absolute on tap (FMT block).
  5. A device unseen for 90 days (`proposal`) shows a stale marker, never auto-unlinks.
- **Data:** Device rows from sync registry.
- **API and events:** Sync engine; identity module.
- **UI:** Device list.
- **Repo placement:** Settings; account.
- **Dependencies:** FMT-001, SET-001, SYN-001.
- **Acceptance:**
  - [ ] Unlink revokes keys (handler test).
  - [ ] Stale marker at threshold (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (crypto-sync, identity verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DEV-002 New device linking flow

- **Parent / sub-features:** DEV-001.
- **What it does:** linking a new device shows a short code on one device to approve on the other; codes expire in 10 minutes (`proposal`).
- **Rules and edge cases:**
  1. The code is 8 characters, unambiguous alphabet, read aloud friendly.
  2. Approval on the existing device lists the new device's platform and approximate location (coarse, with privacy note).
  3. Expired or wrong codes show plain retry states without lockout lectures.
  4. The flow uses the identity crypto handshake (verified identity-crypto) and never transmits the account key in plaintext.
  5. Both devices confirm success with the same device name shown.
- **Data:** Link session rows.
- **API and events:** Identity module; sync engine.
- **UI:** Code screens.
- **Repo placement:** Settings; account.
- **Dependencies:** DEV-001, PER-006.
- **Acceptance:**
  - [ ] Expired code refused (handler test).
  - [ ] Handshake completes on fixture pair (integration test).
- **Test plan:** Handler; integration.
- **Sources:** Repo code (identity-crypto verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Code screens are locale-neutral; copy localizes.

### DEV-003 Per-device settings exceptions

- **Parent / sub-features:** DEV-001.
- **What it does:** a small set of settings is per-device by design: startup screen, text size, download policy; the settings screen marks these.
- **Rules and edge cases:**
  1. Per-device settings carry a device icon and a line explaining they do not sync.
  2. The list of per-device settings is fixed in code; a new one requires a spec change, not just a code change.
  3. Everything not marked per-device syncs; the guarantee is stated on the sync screen.
  4. Exporting settings (DTA block) includes per-device values with their device name.
  5. Unlinking a device never changes another device's values.
- **Data:** Per-device flag in settings schema.
- **API and events:** Settings routes.
- **UI:** Per-device markers.
- **Repo placement:** Settings.
- **Dependencies:** DEV-001, DTA-001, SYN-001.
- **Acceptance:**
  - [ ] Marked settings absent from sync payloads (unit test).
  - [ ] Schema list enforced in CI (CI test).
- **Test plan:** Unit; CI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker strings are catalog entries.

### DEV-004 Session security and sign-out

- **Parent / sub-features:** DEV-001.
- **What it does:** the account screen offers sign-out of this device, sign-out everywhere, and a view of active sessions with ages.
- **Rules and edge cases:**
  1. Sign-out everywhere keeps this device signed in and revokes others, stated explicitly before confirming.
  2. Session ages show from the identity module's records.
  3. Sign-out leaves local data intact with a clear option to also wipe (DTA-005 link).
  4. Revoked sessions die at their next sync attempt (verified window rules).
  5. The screen warns once that a shared device should wipe, not just sign out.
- **Data:** Session rows.
- **API and events:** Identity module.
- **UI:** Session list; sign-out flows.
- **Repo placement:** Settings; account.
- **Dependencies:** DEV-001, DTA-005.
- **Acceptance:**
  - [ ] Revoked session fails next sync (handler test).
  - [ ] Local data intact after sign-out (handler test).
- **Test plan:** Handler.
- **Sources:** Repo code (identity-crypto verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DEV-005 Platform capability matrix

- **Parent / sub-features:** DEV-001.
- **What it does:** an advanced screen lists platform capabilities (widgets, watch, background refresh, speech) with this device's state for each.
- **Rules and edge cases:**
  1. The matrix comes from the capability registry (OFF-001) so it cannot drift.
  2. Each row links the relevant settings section or help page.
  3. Unsupported rows show as unsupported, never hidden; the learner sees what the platform lacks.
  4. The matrix copies as text for support.
  5. The screen exists in both locales.
- **Data:** Capability registry.
- **API and events:** Platform bridge.
- **UI:** Capability matrix.
- **Repo placement:** Settings; advanced.
- **Dependencies:** DVO-001, OFF-001, WID-004.
- **Acceptance:**
  - [ ] Matrix matches registry (unit test).
  - [ ] Copy produces the text report (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Screen fully localized.
