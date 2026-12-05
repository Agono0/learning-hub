# 26. Local sync: Wi-Fi Direct edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per Wi-Fi Direct failure mode. Basics live in 03-wifi-direct; these entries cover negotiation, group management, OEM quirks and fallbacks.

### DISC-196 Wi-Fi Direct negotiation failure

- **Parent / sub-features:** 03-wifi-direct.
- **What it does:** Devices that cannot form a direct group.
- **Rules and edge cases:**
  1. Negotiation failure retries once, then falls back per 16-transport-selection (new rule).
  2. Failure reasons (busy, unsupported, denied) map to distinct log classes (new rule).
  3. The user never sees raw Wi-Fi Direct errors; failures look like ordinary transport fallback (new rule).
  4. Persistent failure on a device pair is remembered per network session to avoid retry loops (new rule).
- **Data:** Failure memory per pair.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` Android Wi-Fi Direct layer (`unknown`).
- **Dependencies:** 03-wifi-direct entries.
- **Acceptance:**
  - [ ] Negotiation failure degrades invisibly.
- **Test plan:** Negotiation failure injection.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-197 Group owner selection

- **Parent / sub-features:** DISC-196.
- **What it does:** Which device runs the group.
- **Rules and edge cases:**
  1. Group-owner intent is negotiated per platform APIs; the app accepts either role (unverified per OEM) (new rule).
  2. Group owner changes mid-transfer end the session per LSYN-078 and resume per checkpoints (new rule).
  3. The owner role never grants extra trust; authentication is unchanged (aligns with LSYN-134) (new rule).
  4. Owner selection is logged for diagnostics (new rule).
- **Data:** Role state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` Android Wi-Fi Direct layer (`unknown`).
- **Dependencies:** DISC-196, LSYN-078, LSYN-134.
- **Acceptance:**
  - [ ] Either role works identically.
- **Test plan:** Both-role transfer matrix.
- **Sources:** OEM behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-198 Concurrent Wi-Fi and Wi-Fi Direct

- **Parent / sub-features:** DISC-196.
- **What it does:** Direct connections disrupting normal Wi-Fi.
- **Rules and edge cases:**
  1. Joining a direct group may drop the infrastructure Wi-Fi on some devices; the app warns only when the user asked for the transfer (new rule).
  2. Transfers over Direct prefer speed; the session moves back to LAN when Direct ends (aligns with LSYN-128) (new rule).
  3. Internet-dependent features pausing during Direct are expected; no error copy (new rule).
  4. Devices that share radios poorly are noted in the OEM matrix (40-android-oem-variants in folder 25) (new rule).
- **Data:** None.
- **API and events:** Connectivity events.
- **UI:** None.
- **Repo placement:** `apps/native/` Android Wi-Fi Direct layer (`unknown`).
- **Dependencies:** DISC-196, LSYN-128.
- **Acceptance:**
  - [ ] Radio contention never loses data.
- **Test plan:** Concurrent Wi-Fi testing on matrix devices.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-199 Wi-Fi Direct discovery flakiness

- **Parent / sub-features:** DISC-196.
- **What it does:** Peers not appearing in Direct scans.
- **Rules and edge cases:**
  1. Direct scans run in bounded bursts with backoff (aligns with DISC-015 duty cycling) (new rule).
  2. A peer missing from scans retries across three bursts before the transport is skipped (new rule).
  3. User-initiated Direct discovery runs an immediate burst (new rule).
  4. Flakiness rates log per device model for the OEM matrix (new rule).
- **Data:** Scan state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` Android Wi-Fi Direct layer (`unknown`).
- **Dependencies:** DISC-015, DISC-196.
- **Acceptance:**
  - [ ] Flaky discovery resolves within bounded retries.
- **Test plan:** Flakiness simulation per OEM.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-200 Wi-Fi Direct OEM differences

- **Parent / sub-features:** DISC-199.
- **What it does:** Samsung, Xiaomi and others behaving differently.
- **Rules and edge cases:**
  1. OEM-specific behaviors document in 40-android-oem-variants in folder 25 (new rule).
  2. Workarounds are per-OEM and recorded with evidence (new rule).
  3. A missing workaround means fallback, never a broken promise (aligns with DISC-196) (new rule).
  4. OEM matrix devices run Direct tests per release (new rule).
- **Data:** Workaround records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` Android Wi-Fi Direct layer (`unknown`).
- **Dependencies:** DISC-199.
- **Acceptance:**
  - [ ] OEM quirks have recorded workarounds or fallbacks.
- **Test plan:** OEM matrix runs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-201 Wi-Fi Direct permission prompts

- **Parent / sub-features:** DISC-193, DISC-196.
- **What it does:** Permissions needed for Direct.
- **Rules and edge cases:**
  1. Direct needs the nearby-devices or location permission per Android version (aligns with DISC-193) (new rule).
  2. Permission denial skips the Direct transport silently per fallback rules (new rule).
  3. Education for the permission appears only when Direct would help (new rule).
  4. Runtime revocation follows DISC-110-style handling (new rule).
- **Data:** Permission state.
- **API and events:** None.
- **UI:** Education state.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** DISC-110, DISC-193, DISC-196.
- **Acceptance:**
  - [ ] Denials degrade silently to other transports.
- **Test plan:** Permission matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Education localized.

### DISC-202 Wi-Fi Direct transfer interruption

- **Parent / sub-features:** DISC-197.
- **What it does:** Groups dissolving mid-transfer.
- **Rules and edge cases:**
  1. Group loss ends the session per LSYN-078 with checkpoints (LSYN-081) (new rule).
  2. Resume attempts prefer reforming the group once, then fall back (new rule).
  3. Partial transfers never appear as complete items (aligns with DISC-161) (new rule).
  4. Interruption rates feed the transport-selection memory (LSYN-127) (new rule).
- **Data:** Checkpoint state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` Android Wi-Fi Direct layer (`unknown`).
- **Dependencies:** DISC-197, LSYN-078, LSYN-081, LSYN-127.
- **Acceptance:**
  - [ ] Group loss never loses acknowledged data.
- **Test plan:** Group dissolution mid-transfer.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-203 Wi-Fi Direct security properties

- **Parent / sub-features:** LSYN-134.
- **What it does:** What Direct adds and does not add to security.
- **Rules and edge cases:**
  1. Direct group encryption (WPA-style) supplements, never replaces, app-layer TLS (aligns with LSYN-134 rule 2) (new rule).
  2. Group passphrase handling is the OS's; the app never logs or stores it (new rule).
  3. Strangers cannot join app sessions by joining the group; authentication is app-layer (new rule).
  4. Direct security assumptions are documented in the threat notes (aligns with 50-security-edge) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` Android Wi-Fi Direct layer (`unknown`).
- **Dependencies:** LSYN-134.
- **Acceptance:**
  - [ ] Group membership alone grants nothing.
- **Test plan:** Rogue group member rig.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
