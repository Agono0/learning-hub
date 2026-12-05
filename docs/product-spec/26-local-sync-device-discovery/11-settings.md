# 26. Local sync: settings entries

**Status:** reachable - `packages/core/src/discovery/index.ts` exists and the import graph reaches it; `packages/core/tests/discovery-naming.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per user-facing setting for discovery and local sync. Each names its default, storage, validation and error behavior. Storage is the `user_settings` JSON column (`unknown`: confirm shape in `packages/db/src/schema.ts`; no new migration if it fits the existing JSON, else migration 040 or later).

### LSYN-021 Setting: discovery enabled

- **Parent / sub-features:** DISC-001.
- **What it does:** Master switch for scanning for nearby devices.
- **Rules and edge cases:**
  1. Default on; stored per device; applies within one second of toggling.
  2. Off stops continuous scanning and hides the Nearby sheet badge; manual pull-to-refresh in the sheet still runs a one-shot scan (DISC-037).
  3. Off never affects advertising: that is LSYN-022.
  4. Validation: boolean only; an invalid stored value falls back to default and is logged.
- **Data:** `user_settings.discovery_enabled` boolean (`new`).
- **API and events:** Settings patch route (`unknown`: confirm handler under `apps/web/src/server/handlers`).
- **UI:** Toggle in the Local sync settings group.
- **Repo placement:** `packages/core/src/discovery/scheduler.ts` (`new`), settings UI under `apps/web/app/settings` (`unknown`: confirm route).
- **Dependencies:** DISC-001, DISC-015.
- **Acceptance:**
  - [ ] Toggling off stops scanning within one second.
  - [ ] An invalid stored value falls back and logs.
- **Test plan:** Unit tests on validation; UI toggle test.
- **Sources:** Our design; lifecycle basis `../research/local-discovery-sync-08.md` section 5.2.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Label localized; toggle direction mirrors in RTL.

### LSYN-022 Setting: advertise this device

- **Parent / sub-features:** DISC-001.
- **What it does:** Master switch for making this device discoverable to others.
- **Rules and edge cases:**
  1. Default off (DISC-001 rule 3); turning it on shows a one-time explainer naming what is broadcast (DISC-008 fields) before the first advertisement.
  2. On starts the responder (probing, DISC-002); off sends a goodbye packet and stops (DISC-004).
  3. Validation: boolean; fallback to off on any invalid value (safe direction).
  4. The explainer shows once per device; a reset of settings shows it again.
- **Data:** `user_settings.discovery_advertise` boolean (`new`).
- **API and events:** As LSYN-021.
- **UI:** Toggle plus explainer sheet.
- **Repo placement:** `packages/core/src/discovery/index.ts` (`new`).
- **Dependencies:** DISC-002, DISC-004, LSYN-014.
- **Acceptance:**
  - [ ] First enable shows the explainer before any packet.
  - [ ] Disable sends the goodbye packet.
- **Test plan:** Packet-capture test on toggle; explainer display test.
- **Sources:** Our design; defaults from the privacy entry LSYN-014.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Explainer localized and reviewed.

### LSYN-023 Setting: instance display name

- **Parent / sub-features:** DISC-007.
- **What it does:** The editable instance name other devices see.
- **Rules and edge cases:**
  1. Default: short device label (DISC-007 rule 5), never a MAC or serial.
  2. Validation: 1 to 30 characters and at most 63 octets of NFC UTF-8 (DISC-007 rules 3 and 4); over-length input is rejected with the octet budget shown.
  3. ASCII control characters are rejected with a named error.
  4. A change re-probes and re-announces; a conflict renames per DISC-003 and the granted name replaces the setting with a notice.
  5. Empty input restores the default, never an empty advertisement.
- **Data:** `peer_identity.display_name` (DISC-003), mirrored into settings.
- **API and events:** `renamed` event (DISC-003).
- **UI:** Text field with live counters.
- **Repo placement:** `packages/core/src/discovery/naming.ts` (`new`).
- **Dependencies:** DISC-003, DISC-007.
- **Acceptance:**
  - [ ] A 30-character Arabic name saves and advertises intact.
  - [ ] Over-budget input is rejected with the budget shown.
- **Test plan:** Unit tests on validation; two-device display test.
- **Sources:** `../research/local-discovery-sync-08.md` sections 4.1 and 9 (verified limits).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic names fully supported; field direction follows content.

### LSYN-024 Setting: background scanning and screen-off advertising

- **Parent / sub-features:** DISC-015.
- **What it does:** Two power settings: duty-cycled background scanning, and advertising while the screen is off.
- **Rules and edge cases:**
  1. `background_scan` default on with the duty cycle 15 seconds on, 105 seconds off (DISC-015); off stops all scanning when the sheet is closed.
  2. `advertise_screen_off` default off (DISC-015 rule 3).
  3. Validation: booleans; the duty cycle numbers are constants in v1, not user-editable.
  4. Battery-saver mode overrides both to off until it clears (DISC-015 rule 4), and the settings show the override state.
- **Data:** `user_settings.discovery_background_scan`, `discovery_advertise_screen_off` (`new`).
- **API and events:** As LSYN-021.
- **UI:** Two toggles with the override note.
- **Repo placement:** `packages/core/src/discovery/scheduler.ts` (`new`).
- **Dependencies:** DISC-015, LSYN-013.
- **Acceptance:**
  - [ ] Battery saver forces both off while active.
  - [ ] Duty cycle timings hold within one second.
- **Test plan:** Scheduler unit tests; saver walkthrough.
- **Sources:** `../research/local-discovery-sync-08.md` sections 5.2 and 10 (verified basis); thresholds proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Labels localized.

### LSYN-025 Setting: stealth mode

- **Parent / sub-features:** LSYN-014.
- **What it does:** One toggle that disables advertising and trims the TXT record to the minimum, for shared or untrusted networks.
- **Rules and edge cases:**
  1. Default off; on forces `discovery_advertise` off and greys it with an explanation.
  2. Scanning still works in stealth (LSYN-014 rule 5).
  3. Pairing from stealth requires turning advertising on for the pairing window only, then it restores (new rule).
  4. Validation: boolean; turning stealth off restores the previous advertising value, not always on.
- **Data:** `user_settings.discovery_stealth` boolean plus the remembered advertising value (`new`).
- **API and events:** As LSYN-021.
- **UI:** Toggle with explanation.
- **Repo placement:** `packages/core/src/discovery/privacy.ts` (`new`).
- **Dependencies:** LSYN-014, LSYN-022.
- **Acceptance:**
  - [ ] Stealth on emits zero advertisements (capture test).
  - [ ] Stealth off restores the prior state.
- **Test plan:** Capture test; state restore test.
- **Sources:** LSYN-014 (this folder); design is ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Toggle and explanation localized.

### LSYN-026 Setting: per-peer sync mode

- **Parent / sub-features:** LSYN-005.
- **What it does:** Each trusted peer gets manual, on-meeting, or scheduled auto-sync.
- **Rules and edge cases:**
  1. Default `manual` for every new pair (safe default).
  2. Validation: one of `manual|on_meeting|scheduled`; invalid values fall back to manual.
  3. Changing the mode takes effect on the next discovery event, no restart.
  4. The gates in LSYN-005 rule 2 (battery, saver) apply regardless of mode.
- **Data:** `trusted_peers.sync_mode` (LSYN-005).
- **API and events:** As LSYN-005.
- **UI:** Per-peer picker on the trusted devices page.
- **Repo placement:** `packages/core/src/local-sync/auto-sync.ts` (`new`).
- **Dependencies:** LSYN-005, DISC-034.
- **Acceptance:**
  - [ ] Mode change applies on the next resolve.
  - [ ] Invalid stored values fall back to manual.
- **Test plan:** Unit tests on validation and application.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Mode names localized.

### LSYN-027 Setting: session byte budget

- **Parent / sub-features:** LSYN-012.
- **What it does:** The per-session transfer cap the user can raise or lower.
- **Rules and edge cases:**
  1. Default 2 GB (LSYN-012); allowed range proposal: 100 MB to 50 GB, in steps.
  2. Validation: numeric within range; out-of-range input clamps with a notice, never silently.
  3. A change applies to the next session, not a running one.
  4. Reaching the budget pauses the session with resume (LSYN-012 rule 3).
- **Data:** `user_settings.sync_session_budget_bytes` (`new`).
- **API and events:** `paused(budget)` (LSYN-012).
- **UI:** Stepper in the Local sync group.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-012.
- **Acceptance:**
  - [ ] Out-of-range input clamps with a notice.
  - [ ] A running session keeps its starting budget.
- **Test plan:** Unit tests on validation; pause-and-resume test.
- **Sources:** Our design; cap basis `packages/core/src/share-channels/bounded-body.ts` (existing).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Labels and byte formatting localized.

### LSYN-028 Setting: attachments on demand

- **Parent / sub-features:** LSYN-012.
- **What it does:** Whether binaries move automatically with metadata or only when opened or explicitly downloaded.
- **Rules and edge cases:**
  1. Default on-demand (LSYN-012 rule 2); the alternative downloads all attachments from a trusted peer.
  2. Validation: boolean.
  3. Download-all shows the estimated total size first (new rule).
  4. On-demand fetches are per-attachment and resumable (LSYN-004).
- **Data:** `user_settings.sync_attachments_on_demand` (`new`).
- **API and events:** None new.
- **UI:** Toggle plus download-all action with size estimate.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-012, LSYN-004.
- **Acceptance:**
  - [ ] Default sync moves no binaries.
  - [ ] Download-all shows the estimate first.
- **Test plan:** Transfer audit test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Toggle and estimate copy localized.
