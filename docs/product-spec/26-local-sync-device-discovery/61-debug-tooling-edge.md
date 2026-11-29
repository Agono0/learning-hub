# 26. Local sync: debug tooling edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per debug-tooling failure mode. Debug surfaces live in 31-debug-and-telemetry and folder 25, 37-developer-options; these entries cover leaks, security and misuse of the tooling itself.

### LSYN-171 Debug builds reaching users

- **Parent / sub-features:** 31-debug-and-telemetry.
- **What it does:** Preventing internal builds from leaking.
- **Rules and edge cases:**
  1. Internal builds are watermarked and expire after 90 days (proposal) (new rule).
  2. Internal builds never install over release builds without explicit data migration consent (new rule).
  3. Distribution of internal builds is limited to registered devices (unverified per store mechanism) (new rule).
  4. A leaked internal build is treated as an incident with a recorded response (new rule).
- **Data:** Build registration.
- **API and events:** None.
- **UI:** Watermark.
- **Repo placement:** Build tooling (`unknown`).
- **Dependencies:** 31-debug-and-telemetry entries.
- **Acceptance:**
  - [ ] Internal builds are identifiable and time-limited.
- **Test plan:** Build provenance audit.
- **Sources:** Mechanisms unverified per store.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Watermark localized.

### LSYN-172 Debug flags in production

- **Parent / sub-features:** LSYN-171, DISC-168.
- **What it does:** Runtime flags left on in release.
- **Rules and edge cases:**
  1. Release builds ignore debug flags even if present in configuration files (aligns with DISC-168) (new rule).
  2. A release that honored a debug flag is an incident (new rule).
  3. Flag parsing code is shared but gated by build type (new rule).
  4. The flag inventory is audited with DISC-168 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Build configuration (`unknown`).
- **Dependencies:** DISC-168, LSYN-171.
- **Acceptance:**
  - [ ] Release builds provably ignore debug flags.
- **Test plan:** Flag injection into release config.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-173 Remote debugging security

- **Parent / sub-features:** LSYN-171.
- **What it does:** Debug ports and bridges.
- **Rules and edge cases:**
  1. Remote debugging interfaces bind to loopback only, never to the LAN (new rule).
  2. Debugging bridges require the device unlock and explicit opt-in per session (new rule).
  3. Debug channels authenticate like pairing (06-pairing-trust) where they cross devices (new rule).
  4. Open debug ports log at startup in internal builds (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Debug tooling (`unknown`).
- **Dependencies:** LSYN-171.
- **Acceptance:**
  - [ ] No debug surface is LAN-reachable.
- **Test plan:** Port scan audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-174 Support session tooling

- **Parent / sub-features:** LSYN-173.
- **What it does:** Helping support debug a user's device.
- **Rules and edge cases:**
  1. Support sessions use the diagnostics export (PLAT-537); there is no remote-control backdoor (new rule).
  2. Live log sharing happens only by explicit user action per session (new rule).
  3. Shared logs follow redaction rules (LSYN-146) (new rule).
  4. Session tooling access is documented in the privacy policy (new rule).
- **Data:** Session records.
- **API and events:** None.
- **UI:** Share-diagnostics flow.
- **Repo placement:** Debug tooling (`unknown`).
- **Dependencies:** LSYN-146, LSYN-173, PLAT-537.
- **Acceptance:**
  - [ ] No covert support channel exists.
- **Test plan:** Support flow audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Flow localized.

### LSYN-175 Debug tooling performance impact

- **Parent / sub-features:** LSYN-172.
- **What it does:** Debug overhead escaping into measurements.
- **Rules and edge cases:**
  1. Performance numbers are only valid from release builds; debug-build numbers are marked invalid in reports (new rule).
  2. Verbose logging (LSYN-149) notes its own overhead in output (new rule).
  3. Benchmark harness runs with hooks compiled out, matching production (aligns with DISC-168) (new rule).
  4. Overhead measurements compare debug versus release once per release (new rule).
- **Data:** Overhead measurements.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Benchmark tooling (`unknown`).
- **Dependencies:** DISC-168, LSYN-149, LSYN-172.
- **Acceptance:**
  - [ ] Reported numbers are always release-build numbers.
- **Test plan:** Overhead comparison run.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-176 Debug data retention

- **Parent / sub-features:** 23-data-lifecycle.
- **What it does:** How long debug captures live.
- **Rules and edge cases:**
  1. Local debug captures follow the log rotation bounds (LSYN-145) (new rule).
  2. Exported diagnostics bundles are user-owned files; the app never re-reads them (new rule).
  3. Server-side support uploads retain per the privacy policy with deletion on request (new rule).
  4. Retention rules apply to crash dumps equally (aligns with PLAT-533) (new rule).
- **Data:** Retention records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Debug tooling (`unknown`).
- **Dependencies:** LSYN-145, PLAT-533.
- **Acceptance:**
  - [ ] Debug data ages out per policy.
- **Test plan:** Retention audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-177 Debug menu discoverability limits

- **Parent / sub-features:** folder 25, 37-developer-options.
- **What it does:** Keeping debug surfaces from confusing normal users.
- **Rules and edge cases:**
  1. Debug surfaces live behind the gated developer options entry (aligns with PLAT-410) (new rule).
  2. Debug screens are visually distinct (banner) so screenshots of them are recognizable (new rule).
  3. Nothing in debug menus is required for normal operation or support basics (new rule).
  4. Debug menu content lists in the audit (DISC-168) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Developer options.
- **Repo placement:** Shared UI (`unknown`).
- **Dependencies:** DISC-168, PLAT-410.
- **Acceptance:**
  - [ ] Debug screens are unmistakable.
- **Test plan:** Screenshot review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Banner localized.

### LSYN-178 Simulated failure misuse prevention

- **Parent / sub-features:** LSYN-177.
- **What it does:** Fault injection visible to users.
- **Rules and edge cases:**
  1. Fault injection toggles exist only in internal builds (aligns with DISC-168) (new rule).
  2. Injected faults never touch real vault data; they operate on a scratch vault (new rule).
  3. Leaving an injected fault on shows a persistent internal-build banner state (new rule).
  4. Fault state never syncs to other devices (new rule).
- **Data:** Fault state.
- **API and events:** None.
- **UI:** Banner.
- **Repo placement:** Debug tooling (`unknown`).
- **Dependencies:** DISC-168, LSYN-177.
- **Acceptance:**
  - [ ] Injected faults are impossible in release.
- **Test plan:** Build-type audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
