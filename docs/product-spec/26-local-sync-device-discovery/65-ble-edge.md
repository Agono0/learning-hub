# 26. Local sync: Bluetooth LE edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per BLE failure mode. BLE basics live in 04-bluetooth-le; these entries cover range, throughput, coexistence and permissions.

### DISC-188 BLE range and obstruction limits

- **Parent / sub-features:** 04-bluetooth-le.
- **What it does:** What BLE can and cannot reach.
- **Rules and edge cases:**
  1. BLE is a proximity hint and trickle transport, never the bulk channel (aligns with 04-bluetooth-le).
  2. Devices out of BLE range but on the same LAN use LAN transports (16-transport-selection) (new rule).
  3. Range failure never errors; it silently prefers other transports (new rule).
  4. UX copy never implies BLE is required for sync (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` Bluetooth layer (`unknown`).
- **Dependencies:** 04-bluetooth-le entries.
- **Acceptance:**
  - [ ] Out-of-range devices sync over LAN without user action.
- **Test plan:** Range boundary testing.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-189 BLE throughput collapse

- **Parent / sub-features:** DISC-188.
- **What it does:** BLE links too slow to be useful.
- **Rules and edge cases:**
  1. BLE transfer uses small MTUs and adapts downward under errors (aligns with LSYN-129 chunking) (new rule).
  2. Payloads above a small threshold (proposal 100 KB) never attempt BLE; they wait for a faster transport (new rule).
  3. BLE progress is honest in the indicator; a BLE trickle shows as slow, not stuck (new rule).
  4. BLE sessions checkpoint aggressively per LSYN-081 because drops are common (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Indicator state.
- **Repo placement:** `apps/native/` Bluetooth layer (`unknown`).
- **Dependencies:** DISC-188, LSYN-081, LSYN-129.
- **Acceptance:**
  - [ ] Large payloads never strand on BLE.
- **Test plan:** BLE-only transfer matrix.
- **Sources:** Threshold is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator text localized.

### DISC-190 BLE pairing versus app pairing

- **Parent / sub-features:** 06-pairing-trust.
- **What it does:** OS-level Bluetooth pairing prompts interfering.
- **Rules and edge cases:**
  1. The app never requires OS Bluetooth bonding; app pairing is its own ceremony (new rule).
  2. If the OS shows a Bluetooth pairing dialog, education copy explains it can be dismissed (new rule).
  3. Bonded and unbonded devices behave identically to the app (new rule).
  4. Platform quirks (Android bonding dialogs) document per version in the matrix (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Education copy.
- **Repo placement:** `apps/native/` Bluetooth layer (`unknown`).
- **Dependencies:** 06-pairing-trust entries.
- **Acceptance:**
  - [ ] App pairing never depends on OS bonding.
- **Test plan:** Bonding dialog scenario per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Copy localized.

### DISC-191 BLE coexistence with other devices

- **Parent / sub-features:** DISC-188.
- **What it does:** Sharing the radio with headsets, watches and trackers.
- **Rules and edge cases:**
  1. BLE scanning shares the radio politely; duty cycling (DISC-015) accounts for coexistence (new rule).
  2. Active audio or watch connections never drop because of app scanning (new rule).
  3. Connection-interval requests stay within platform politeness rules (unverified per platform) (new rule).
  4. Congested RF environments lengthen the duty cycle (aligns with LSYN-077 loss rules) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` Bluetooth layer (`unknown`).
- **Dependencies:** DISC-015, DISC-188, LSYN-077.
- **Acceptance:**
  - [ ] Scanning never disrupts other BLE devices.
- **Test plan:** Congested BLE environment rig.
- **Sources:** Platform rules unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-192 BLE advertising collision and limits

- **Parent / sub-features:** DISC-188.
- **What it does:** Advertising constraints on mobile platforms.
- **Rules and edge cases:**
  1. Advertising payload stays within legacy limits where extended advertising is unavailable (unverified per chipset) (new rule).
  2. Multiple advertised services rotate within platform advertisement slots (new rule).
  3. Advertising stops when the app backgrounds per platform rules (aligns with DISC-098, DISC-099) (new rule).
  4. Advertising identity is rotatable to limit tracking (privacy, aligns with 08-limits-privacy-failures) (new rule).
- **Data:** Advertisement state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` Bluetooth layer (`unknown`).
- **Dependencies:** DISC-098, DISC-099, DISC-188.
- **Acceptance:**
  - [ ] Advertising fits platform slot limits.
- **Test plan:** Advertisement capture audit.
- **Sources:** Chipset support unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-193 BLE permission changes per platform

- **Parent / sub-features:** DISC-111.
- **What it does:** Bluetooth permission models shifting.
- **Rules and edge cases:**
  1. Android 12-plus nearby-devices permission versus older location permission are handled per version (aligns with 41 family version rules) (new rule).
  2. iOS Bluetooth permission denial produces education, not errors (aligns with DISC-110 style) (new rule).
  3. Desktop platforms without permission models work silently (new rule).
  4. Permission changes at runtime follow DISC-110 and DISC-111 rules (new rule).
- **Data:** Permission state.
- **API and events:** Permission events.
- **UI:** Education states.
- **Repo placement:** `apps/native/` Bluetooth layer (`unknown`).
- **Dependencies:** DISC-110, DISC-111.
- **Acceptance:**
  - [ ] Every permission model degrades to education.
- **Test plan:** Permission matrix per platform version.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Education localized.

### DISC-194 BLE-only device scenarios

- **Parent / sub-features:** DISC-188.
- **What it does:** Devices with no Wi-Fi, BLE only.
- **Rules and edge cases:**
  1. BLE-only pairing completes over BLE; ceremony messages fit BLE constraints (new rule).
  2. BLE-only sync transfers small changes; bulk sync waits for a better transport per DISC-189 (new rule).
  3. The indicator explains BLE-only slowness in plain words (new rule).
  4. BLE-only scenarios are in the test matrix with realistic MTUs (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Indicator explanation.
- **Repo placement:** `apps/native/` Bluetooth layer (`unknown`).
- **Dependencies:** DISC-188, DISC-189.
- **Acceptance:**
  - [ ] BLE-only pairing completes.
- **Test plan:** BLE-only end-to-end run.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Explanation localized.

### DISC-195 BLE power measurement

- **Parent / sub-features:** LSYN-065, DISC-188.
- **What it does:** Proving BLE costs what we claim.
- **Rules and edge cases:**
  1. BLE scanning cost is measured per platform in the power budget work (LSYN-065) (new rule).
  2. Duty-cycle settings derive from measurements, not guesses (aligns with DISC-015) (new rule).
  3. Measurements record per chipset class where available (new rule).
  4. Regressions in measured cost block release (new rule).
- **Data:** Measurement records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Test harness (`unknown`).
- **Dependencies:** DISC-015, LSYN-065.
- **Acceptance:**
  - [ ] BLE cost stays within the measured budget.
- **Test plan:** Power profiling per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
