# 26. Local sync: manual connect edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per manual-connect failure mode. Manual connect basics live in 32-manual-connect; these entries cover wrong addresses, staleness and abuse.

### DISC-152 Wrong address entry

- **Parent / sub-features:** 32-manual-connect.
- **What it does:** Typos and bad addresses in manual connect.
- **Rules and edge cases:**
  1. Address input validates format before any connection attempt; typos fail fast (new rule).
  2. A well-formed but unreachable address fails with a plain unreachable message after one timeout (new rule).
  3. Suggestions from recent successful manual entries autocomplete (new rule).
  4. Error messages never echo the full address back in shared-screen contexts (privacy) (new rule).
- **Data:** Recent entry list.
- **API and events:** None.
- **UI:** Entry field, validation, errors.
- **Repo placement:** `packages/core/src/local-sync/manual.ts` (`new`).
- **Dependencies:** 32-manual-connect entries.
- **Acceptance:**
  - [ ] Typos fail before networking starts.
- **Test plan:** Malformed address corpus.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Errors localized; addresses stay Latin.

### DISC-153 Stale manual entries

- **Parent / sub-features:** DISC-152.
- **What it does:** Saved manual addresses that no longer work.
- **Rules and edge cases:**
  1. Manual entries that fail 3 times (proposal) are marked stale in the list (new rule).
  2. Stale entries are one tap to retry or remove (new rule).
  3. Dynamic addresses (DHCP churn) are expected to go stale; the UI explains why (new rule).
  4. Stale entries never auto-delete; user data (new rule).
- **Data:** Entry staleness state.
- **API and events:** None.
- **UI:** Manual entry list.
- **Repo placement:** `packages/core/src/local-sync/manual.ts` (`new`).
- **Dependencies:** DISC-152.
- **Acceptance:**
  - [ ] Stale entries mark and explain, never vanish.
- **Test plan:** Address churn simulation.
- **Sources:** Threshold is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** List strings localized.

### DISC-154 Manual connect security

- **Parent / sub-features:** DISC-152.
- **What it does:** Trust when discovery was bypassed.
- **Rules and edge cases:**
  1. Manual connections use the same mutual authentication as discovered ones; address knowledge grants nothing (aligns with DISC-136) (new rule).
  2. First connection to a manual address requires the same pairing ceremony (new rule).
  3. The certificate identity displays for verification on manual first-connect (new rule).
  4. Manual connect never accepts unauthenticated fallbacks (aligns with LSYN-134) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Identity display.
- **Repo placement:** `packages/core/src/local-sync/tls.ts` (`new`).
- **Dependencies:** DISC-136, LSYN-134.
- **Acceptance:**
  - [ ] Manual paths enforce full trust.
- **Test plan:** Rogue manual address rig.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Identity display localized.

### DISC-155 Manual connect on captive or segmented networks

- **Parent / sub-features:** DISC-114, DISC-152.
- **What it does:** Manual connect as the escape hatch, and when even it fails.
- **Rules and edge cases:**
  1. Manual connect works across VLANs (DISC-115) where routing allows (new rule).
  2. Client isolation (DISC-114) blocks manual connect too; the education state explains (new rule).
  3. Port-blocked networks get a hint naming the likely port issue (new rule).
  4. Failed manual attempts log the failure class only (new rule).
- **Data:** Failure classes.
- **API and events:** None.
- **UI:** Education state and hints.
- **Repo placement:** `packages/core/src/local-sync/manual.ts` (`new`).
- **Dependencies:** DISC-114, DISC-115, DISC-152.
- **Acceptance:**
  - [ ] Failures explain the probable cause.
- **Test plan:** Segmented network matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Hints localized.

### DISC-156 QR-assisted manual connect

- **Parent / sub-features:** DISC-152.
- **What it does:** QR codes carrying manual connect details.
- **Rules and edge cases:**
  1. The manual connect screen can show a QR encoding address and port for the other device to scan (new rule).
  2. QR payloads contain no secrets; they carry addressing only (new rule).
  3. Scanned QR addresses validate like typed ones (DISC-152) (new rule).
  4. QR generation works offline (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** QR show and scan.
- **Repo placement:** `packages/core/src/local-sync/manual.ts` (`new`).
- **Dependencies:** DISC-152.
- **Acceptance:**
  - [ ] QR round-trip connects.
- **Test plan:** QR scan flow.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Screen strings localized.

### DISC-157 Manual entry persistence and sync

- **Parent / sub-features:** DISC-153.
- **What it does:** Whether manual entries roam.
- **Rules and edge cases:**
  1. Manual entries are per device by default; syncing them is a marked setting (aligns with LSYN-136) (new rule).
  2. Synced entries resolve conflicts per LSYN-136 (new rule).
  3. Entries for unreachable networks roam harmlessly; reachability is evaluated per network (new rule).
  4. Removing a synced entry propagates per deletion rules (LSYN-123) (new rule).
- **Data:** Manual entry records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/manual.ts` (`new`).
- **Dependencies:** DISC-153, LSYN-123, LSYN-136.
- **Acceptance:**
  - [ ] Synced entries converge per settings rules.
- **Test plan:** Multi-device entry sync.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-158 Manual connect rate limiting

- **Parent / sub-features:** DISC-152.
- **What it does:** Preventing scanning abuse through manual connect.
- **Rules and edge cases:**
  1. Manual connection attempts rate-limit to 10 per minute (proposal) per target subnet (new rule).
  2. Rate limits block port-scanning use of the feature (new rule).
  3. Legitimate retries after success reset the counter (new rule).
  4. Rate limiting logs counts only (new rule).
- **Data:** Attempt counters.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/manual.ts` (`new`).
- **Dependencies:** DISC-152.
- **Acceptance:**
  - [ ] Scan-style use hits the limit.
- **Test plan:** Scripted rapid attempts.
- **Sources:** Rate is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-159 Manual connect diagnostics

- **Parent / sub-features:** DISC-152.
- **What it does:** Helping support debug manual connections.
- **Rules and edge cases:**
  1. Verbose mode (LSYN-149) logs resolution, connection and handshake stages for manual attempts (new rule).
  2. Logs redact full addresses per LSYN-146 (new rule).
  3. A copy-debug-info action per manual entry collects the relevant slice (new rule).
  4. Diagnostics never include credentials or keys (aligns with PLAT-533) (new rule).
- **Data:** Debug slices.
- **API and events:** None.
- **UI:** Copy debug info action.
- **Repo placement:** `packages/core/src/local-sync/manual.ts` (`new`).
- **Dependencies:** DISC-152, LSYN-146, LSYN-149, PLAT-533.
- **Acceptance:**
  - [ ] Debug slices are complete and redacted.
- **Test plan:** Debug output review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Action strings localized.
