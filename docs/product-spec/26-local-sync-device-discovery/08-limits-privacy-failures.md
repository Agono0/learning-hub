# 26. Local sync: limits, privacy and failure fallbacks

**Status:** reachable - `packages/core/src/local-sync/payload.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-payload-guard.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Sources: `../research/local-discovery-sync-08.md` (verified and proposal parts marked), `../research/obsidian-inventory-05-sync.md` (comparison only), `packages/db/src/backup.ts` (existing code). Privacy rule from the lane brief: discovery never broadcasts personal data.

### LSYN-011 What local sync never moves

- **Parent / sub-features:** LSYN-001.
- **What it does:** A documented set of data never crosses a local sync link, even between trusted devices.
- **Rules and edge cases:**
  1. Device-local tables never move: `sync_configs`, `focus_bridge`, `online_identity`, `push_subscriptions` (existing DEVICE_LOCAL_TABLES), plus the new `trusted_peers` and `local_sync_log` (DISC-034, LSYN-010).
  2. AI endpoint settings and secrets never move: `ai_provider`, `ai_model`, `ai_base_url`, `ai_api_key`, `ai_headers` are overwritten with local values or defaults on any incoming snapshot (existing `aiSettingsOverlay`); a synced device keeps its own key or the no-provider default.
  3. Push subscriptions never move: restoring a foreign row would send this user's reminders to an endpoint someone else chose (existing comment, adopted as a rule).
  4. The pairing key and session keys never appear in any payload, log or export.
  5. Discovery advertisements carry only the fields in DISC-008; a packet-capture test proves it per release.
- **Data:** Exclusion enforced by table allowlist in the export path (`new` check beside `backupAll` in `packages/db/src/backup.ts`, existing).
- **API and events:** None.
- **UI:** A privacy note on the trusted devices page lists these exclusions in plain words.
- **Repo placement:** `packages/db/src/backup.ts` (existing, extend the device-local set), export guard `packages/core/src/local-sync/payload.ts` (`new`).
- **Dependencies:** DISC-034, LSYN-010.
- **Acceptance:**
  - [ ] A full sync payload contains none of the listed tables or columns (schema test).
  - [ ] A fresh device after sync has no AI key and no push subscription.
- **Test plan:** Schema-level test on the payload builder; packet capture per release.
- **Sources:** `packages/db/src/backup.ts` (existing code, verified).
- **Baseline:** [x] Exclusions exist for backup; [ ] applied to local sync payloads.
- **Arabic and RTL:** Privacy note localized.

### LSYN-012 Bandwidth and transfer limits

- **Parent / sub-features:** LSYN-001.
- **What it does:** Local sync bounds transfer size and rate so a phone hotspot or weak Wi-Fi does not stall.
- **Rules and edge cases:**
  1. Single manifest bodies cap at 16 MB (existing `MAX_MANIFEST_BODY_BYTES`); larger sets chunk (LSYN-004).
  2. Attachments sync on demand in v1: metadata moves in the manifest, binaries move only when opened or when the user taps download-all for a peer (proposal).
  3. A per-session byte budget (proposal: 2 GB) pauses the session at the cap with a resume affordance, so a runaway diff cannot drain a metered link.
  4. BLE sessions cap at the DISC-024 threshold and escalate transports.
  5. Transfer rate shows in the progress UI as bytes per second with a rolling average.
- **Data:** `sync_sessions.bytes_in`, `bytes_out` (LSYN-001).
- **API and events:** `paused(budget)` session event.
- **UI:** Progress with rate and a paused-at-budget state.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-004, DISC-024.
- **Acceptance:**
  - [ ] A session hitting the byte budget pauses and resumes cleanly.
  - [ ] Attachment binaries never move unless requested.
- **Test plan:** Unit tests on the budget gate; manual large-payload run.
- **Sources:** `packages/core/src/share-channels/bounded-body.ts` (existing cap); budgets are proposals.
- **Baseline:** [~] Body cap exists; session budgets are [ ].
- **Arabic and RTL:** Byte and rate formatting localized.

### LSYN-013 Battery and thermal rules for sessions

- **Parent / sub-features:** LSYN-005.
- **What it does:** Long sessions respect device health: they throttle or pause on battery and thermal pressure instead of cooking a phone in a bag.
- **Rules and edge cases:**
  1. Sessions pause at 10 percent battery (proposal) unless the user overrides; auto-sync already gates at 20 percent (LSYN-005).
  2. OS thermal or battery-saver signals pause discovery first, then sessions; content merges are atomic so a pause never leaves a half-merge (LSYN-006 rule 6).
  3. BLE sessions get the strictest budgets (DISC-024) because radio time dominates their cost.
  4. A paused session resumes automatically when the condition clears, or fails as `abandoned` after the stale window (LSYN-004).
- **Data:** Pause reasons recorded on the session row.
- **API and events:** `paused(reason)` and `resumed` events.
- **UI:** Pause banner naming the reason.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`), OS signals via platform bridges (`new`).
- **Dependencies:** LSYN-005, DISC-015.
- **Acceptance:**
  - [ ] Battery-saver activation pauses discovery within one second.
  - [ ] A paused session resumes after the condition clears.
- **Test plan:** Unit tests with mocked OS signals; manual battery-saver walkthrough.
- **Sources:** `../research/local-discovery-sync-08.md` sections 5.2 and 10 (verified basis); thresholds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Pause copy localized.

### LSYN-014 Discovery privacy: no personal data on the air

- **Parent / sub-features:** DISC-001.
- **What it does:** The discovery layer is designed so a passive listener on the network learns as little as possible.
- **Rules and edge cases:**
  1. Advertisements carry the instance name, service type, port and the TXT keys `v`, `caps`, `did` only (DISC-008); no email, no account id, no content.
  2. The default instance name never embeds a MAC address, serial number or hex string (RFC 6763 guidance, verified).
  3. `did` is an opaque hash rotated on app reinstall (proposal), so long-term tracking across networks is limited.
  4. Advertising is opt-in (DISC-001 rule 3); scanning alone announces nothing.
  5. A stealth mode (proposal) disables advertising while keeping scanning, for users on shared networks.
  6. mDNS names are link-local and never leak to unicast DNS.
- **Data:** `peer_identity.did` rotation recorded locally.
- **API and events:** None new.
- **UI:** Stealth toggle on the Nearby sheet settings.
- **Repo placement:** `packages/core/src/discovery/privacy.ts` (`new`).
- **Dependencies:** DISC-007, DISC-008.
- **Acceptance:**
  - [ ] Packet capture shows only the allowed fields.
  - [ ] Stealth mode produces zero advertisements while scanning still works.
  - [ ] Reinstall rotates `did`.
- **Test plan:** Capture-based tests; unit tests on rotation.
- **Sources:** `../research/local-discovery-sync-08.md` sections 4.1 and 12 (verified guidance plus proposal).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Instance names may be Arabic (DISC-007); the privacy note is localized.

### LSYN-015 Failure fallback matrix

- **Parent / sub-features:** LSYN-009.
- **What it does:** When a transport fails, the product falls back in a documented order instead of dead-ending.
- **Rules and edge cases:**
  1. Fallback order (proposal): LAN, then Wi-Fi Direct (Android only), then BLE, then manual export and import through a file (existing backup path).
  2. Each hop is offered, never silent: the UI says which transport failed, why, and what it will try next.
  3. The manual file fallback always works offline: `backupAll` and `mergeBackup` (existing) move a full snapshot with the same merge rules as a live session.
  4. A peer reachable only by BLE gets the small-payload rules (DISC-024); the UI warns before a large BLE transfer starts.
  5. If every transport fails, the session record names each attempted transport and its error code for support.
- **Data:** `sync_sessions.attempts` JSON (`new`): ordered list of `{transport, code}`.
- **API and events:** `fallback(from, to, reason)` event.
- **UI:** Fallback chain display in the failure screen.
- **Repo placement:** `packages/core/src/local-sync/transport-picker.ts` (`new`).
- **Dependencies:** DISC-020, LSYN-009, LSYN-004.
- **Acceptance:**
  - [ ] A failed LAN session offers Wi-Fi Direct or BLE next.
  - [ ] The file fallback merges with the same rules as a live session.
  - [ ] The attempts list is recorded in order.
- **Test plan:** Unit tests on the picker; manual kill-each-transport run.
- **Sources:** `packages/db/src/backup.ts` and `sync.ts` (existing fallback base); order is our proposal.
- **Baseline:** [~] File export and merge exist; transport fallback is [ ].
- **Arabic and RTL:** Fallback copy localized.

### LSYN-016 Cross-platform discovery coverage and honest gaps

- **Parent / sub-features:** DISC-001.
- **What it does:** The spec states plainly which platforms get which discovery and transport features, and which are not yet designed, so nobody promises parity that does not exist.
- **Rules and edge cases:**
  1. Android: mDNS and DNS-SD through NSD (DISC-011 to DISC-015), Wi-Fi Direct (DISC-016 to DISC-020), BLE (DISC-021 to DISC-025). Min SDK 26 (existing `tauri.conf.json`).
  2. iOS, iPadOS, macOS: Bonjour and Multipeer path (DISC-026 to DISC-030); no Wi-Fi Direct equivalent; BLE path `unverified` until Apple Core Bluetooth docs are read.
  3. Windows and Linux desktop: mDNS responder and browser through a cross-platform library choice (`new` dependency decision, `unknown` which library); no platform-native discovery designed yet.
  4. Windows Wi-Fi Direct documentation was not used (Microsoft Learn terms restrict copying; research section 11); any Windows-specific Wi-Fi Direct entry waits for a cleared source.
  5. Web (browser) cannot do mDNS advertising; the web app joins local sync only as a client of a native shell on the same device (`new` loopback bridge, related to `apps/native/src-tauri/src/loopback_http.rs`, existing) or through manual file fallback.
  6. Every gap above is a named limitation in the docs, not a silent absence.
- **Data:** None.
- **API and events:** None.
- **UI:** Platform support matrix on the trusted devices page.
- **Repo placement:** `docs/product-spec/26-local-sync-device-discovery/` (this folder), support doc `docs/support/local-sync-matrix.md` (`new`).
- **Dependencies:** All DISC and LSYN entries.
- **Acceptance:**
  - [ ] The matrix lists every platform with its real state.
  - [ ] Each `unverified` and `unknown` mark has an owner and a next step in the doc.
- **Test plan:** Doc review; matrix verified against the code at each release.
- **Sources:** `../research/local-discovery-sync-08.md` sections 8, 10 and 11 (verified gaps); `apps/native/src-tauri/src/loopback_http.rs` (existing).
- **Baseline:** [~] Loopback HTTP exists for the native shell; discovery is [ ] everywhere.
- **Arabic and RTL:** Matrix doc ships in English and Arabic.
