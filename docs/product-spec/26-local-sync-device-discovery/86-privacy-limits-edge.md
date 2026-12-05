# 26. Local sync: discovery privacy edge cases

**Status:** reachable - `packages/core/src/local-sync/trust.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-trust.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per discovery-privacy failure mode. Basics live in 08-limits-privacy-failures (LSYN-014..016); these entries cover on-air metadata minimization, fallback honesty, coverage claims and fingerprinting resistance.

### DISC-308 On-air metadata minimization

- **Parent / sub-features:** 08-limits-privacy-failures.
- **What it does:** What strangers can learn from our broadcasts.
- **Rules and edge cases:**
  1. Advertisements carry only the minimum fields per LSYN-014 (new rule).
  2. Instance ids rotate per network where the protocol allows (proposal) (new rule).
  3. No user names, content hashes or counts appear on the air (aligns with DISC-075) (new rule).
  4. Advertisement content audits per release (new rule).
- **Data:** Advertisement schema.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** LSYN-014, DISC-075.
- **Acceptance:**
  - [ ] Broadcasts reveal nothing personal.
- **Test plan:** Packet capture audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-309 Device fingerprinting resistance

- **Parent / sub-features:** DISC-308.
- **What it does:** Persistent identifiers enabling tracking.
- **Rules and edge cases:**
  1. Advertised identifiers avoid cross-network stability where possible (aligns with DISC-308 rule 2) (new rule).
  2. Timing and shape patterns that fingerprint the app document and minimize (new rule).
  3. Pairing exchanges happen only after local proof, limiting probing value (aligns with LSYN-134) (new rule).
  4. Fingerprinting review joins the security checklist per DISC-294 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-308, LSYN-134, DISC-294.
- **Acceptance:**
  - [ ] Tracking surface is minimal and documented.
- **Test plan:** Fingerprint analysis.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-310 Fallback matrix honesty

- **Parent / sub-features:** LSYN-015.
- **What it does:** Claiming fallbacks that do not exist.
- **Rules and edge cases:**
  1. The fallback matrix lists tested paths only (aligns with LSYN-015) (new rule).
  2. Untested fallback cells mark as such per DISC-292 (new rule).
  3. User-facing copy never promises a fallback the matrix lacks (new rule).
  4. Matrix changes ship with the tests that prove them (new rule).
- **Data:** Fallback matrix.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** LSYN-015, DISC-292.
- **Acceptance:**
  - [ ] Promises match the matrix.
- **Test plan:** Matrix audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-311 Coverage claims per platform

- **Parent / sub-features:** LSYN-016.
- **What it does:** Honest platform support statements.
- **Rules and edge cases:**
  1. Coverage claims cite the tested versions per LSYN-016 (new rule).
  2. Known gaps list publicly in the docs (new rule).
  3. Marketing copy reviews against the coverage records (new rule).
  4. Gap closures record with the release that fixed them (new rule).
- **Data:** Coverage records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `docs/` platform coverage (`unknown`).
- **Dependencies:** LSYN-016.
- **Acceptance:**
  - [ ] Claims match tested reality.
- **Test plan:** Claims audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Docs localized as needed.

### DISC-312 Pairing link privacy

- **Parent / sub-features:** 33-pairing-link.
- **What it does:** Links leaking in logs and screenshots.
- **Rules and edge cases:**
  1. Pairing links redact in logs and diagnostics per DISC-075 rules (new rule).
  2. Screen protection applies to pairing screens (aligns with DISC-183 and PLAT-658 in folder 25) (new rule).
  3. Links expire per DISC-092 rules (new rule).
  4. Link sharing warnings show once per pairing flow (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Pairing screens.
- **Repo placement:** `packages/core/src/local-sync/trust.ts` (`new`).
- **Dependencies:** DISC-075, DISC-092, DISC-183, PLAT-658.
- **Acceptance:**
  - [ ] Links never leak via our own surfaces.
- **Test plan:** Leak surface audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Warnings localized.

### DISC-313 Analytics boundaries for discovery

- **Parent / sub-features:** DISC-075.
- **What it does:** What telemetry may exist about discovery.
- **Rules and edge cases:**
  1. Discovery telemetry is aggregate counts only, no device identifiers (aligns with DISC-075) (new rule).
  2. Opt-out stops even aggregate discovery events per LSYN-144 (new rule).
  3. No third-party analytics on discovery data (aligns with PLAT-552 in folder 25) (new rule).
  4. Telemetry schema reviews per release per DISC-294 (new rule).
- **Data:** Aggregate counters.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/observability.ts` (`new`).
- **Dependencies:** DISC-075, LSYN-144, PLAT-552, DISC-294.
- **Acceptance:**
  - [ ] Discovery telemetry is anonymous by construction.
- **Test plan:** Telemetry schema audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-314 Lawful interception and audit requests

- **Parent / sub-features:** 08-limits-privacy-failures.
- **What it does:** External requests for discovery data.
- **Rules and edge cases:**
  1. The answer is defined by what exists: discovery data is minimal per DISC-308 (new rule).
  2. Request handling routes through the documented legal process (new rule).
  3. Any disclosure documents what was possible to provide (new rule).
  4. Design changes consider their effect on this surface per DISC-294 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `docs/` legal process (`unknown`).
- **Dependencies:** DISC-308, DISC-294.
- **Acceptance:**
  - [ ] The data surface stays minimal by design.
- **Test plan:** Process review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-315 Privacy regression testing

- **Parent / sub-features:** 08-limits-privacy-failures.
- **What it does:** Catching privacy drift.
- **Rules and edge cases:**
  1. Packet-capture tests assert the advertisement schema per DISC-308 (new rule).
  2. Log-content tests assert redaction per PLAT-533 in folder 25 (new rule).
  3. Privacy tests join the release checklist per DISC-294 (new rule).
  4. Findings get owners and target releases per PLAT-769-style tracking (new rule).
- **Data:** Test records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/testing.ts` (`new`).
- **Dependencies:** DISC-308, DISC-294, PLAT-533, PLAT-769.
- **Acceptance:**
  - [ ] Privacy regressions catch before release.
- **Test plan:** Privacy test runs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
