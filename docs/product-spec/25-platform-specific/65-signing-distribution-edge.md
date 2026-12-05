# 25. Platform specific: signing and distribution edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per signing and distribution failure mode. Basics live in 18-signing-and-distribution; these entries cover certificate expiry, notarization, store review and sideloading.

### PLAT-650 Signing certificate expiry

- **Parent / sub-features:** 18-signing-and-distribution.
- **What it does:** Certificates approaching end of life.
- **Rules and edge cases:**
  1. Certificate expiry is tracked with alerts 90, 30 and 7 days out (proposal) (new rule).
  2. Renewal never changes app identity; update paths verify continuity (new rule).
  3. Expired certificates are an incident with a runbook (new rule).
  4. Multiple certificates (per platform, per channel) are inventoried in release docs (new rule).
- **Data:** Certificate inventory.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Release docs (`unknown`).
- **Dependencies:** 18-signing-and-distribution entries.
- **Acceptance:**
  - [ ] No certificate ever lapses silently.
- **Test plan:** Alert drill.
- **Sources:** Alert windows are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-651 Notarization failure handling

- **Parent / sub-features:** PLAT-650.
- **What it does:** Apple notarization rejecting a build.
- **Rules and edge cases:**
  1. Notarization failures block release until resolved; workarounds never skip notarization (new rule).
  2. Failure reasons from Apple are captured in the release log (new rule).
  3. Recurring causes (new SDK requirements) update the build checklist (new rule).
  4. Notarized artifacts are re-verified before distribution (new rule).
- **Data:** Failure records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Build tooling (`unknown`).
- **Dependencies:** PLAT-650.
- **Acceptance:**
  - [ ] No unnotarized build ships.
- **Test plan:** Notarization gate audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-652 Store review rejection

- **Parent / sub-features:** PLAT-650.
- **What it does:** App store rejections.
- **Rules and edge cases:**
  1. Rejections record the cited rule and resolution per release (new rule).
  2. Rejection fixes ship as normal releases; emergency escalation paths are documented (new rule).
  3. Recurring rejection themes feed the pre-submission checklist (new rule).
  4. Metadata rejections (screenshots, copy) fix without a build where the store allows (new rule).
- **Data:** Rejection records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Release docs (`unknown`).
- **Dependencies:** PLAT-650.
- **Acceptance:**
  - [ ] Rejection patterns shrink over time.
- **Test plan:** Checklist audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Store copy localized including Arabic.

### PLAT-653 Sideloading policy

- **Parent / sub-features:** PLAT-650.
- **What it does:** Non-store installs per platform.
- **Rules and edge cases:**
  1. Official sideload builds are signed and checksummed; checksums publish with releases (new rule).
  2. Sideload builds behave identically to store builds except the update channel (new rule).
  3. Platforms without supported sideloading state so plainly in docs (new rule).
  4. Support documentation covers verifying checksums (new rule).
- **Data:** Published checksums.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Release tooling (`unknown`).
- **Dependencies:** PLAT-650.
- **Acceptance:**
  - [ ] Sideload builds verify by checksum.
- **Test plan:** Checksum verification drill.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Docs translated on demand.

### PLAT-654 Signing key rotation

- **Parent / sub-features:** PLAT-650, PLAT-593.
- **What it does:** Planned key changes.
- **Rules and edge cases:**
  1. Key rotation follows the platform migration paths (Android app signing key upgrade, certificate renewal chains) (unverified per store) (new rule).
  2. Update-channel key changes follow the PLAT-593 runbook (new rule).
  3. Rotation is rehearsed in a staging channel first (new rule).
  4. Rotation events record in the release log (new rule).
- **Data:** Rotation records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Release docs (`unknown`).
- **Dependencies:** PLAT-593, PLAT-650.
- **Acceptance:**
  - [ ] Rotations rehearse before production.
- **Test plan:** Staging rotation drill.
- **Sources:** Store mechanisms unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-655 Beta channel management

- **Parent / sub-features:** PLAT-650.
- **What it does:** Beta distribution per platform.
- **Rules and edge cases:**
  1. Beta builds are versioned distinctly and report their channel in diagnostics (new rule).
  2. Beta-to-release upgrade paths are tested per release (new rule).
  3. Beta cohorts get targeted notes, not release notes (aligns with DISC-179) (new rule).
  4. Beta feedback channels are documented in the beta notes (new rule).
- **Data:** Beta channel state.
- **API and events:** None.
- **UI:** Beta notes.
- **Repo placement:** Release tooling (`unknown`).
- **Dependencies:** PLAT-650.
- **Acceptance:**
  - [ ] Beta builds never confuse channels.
- **Test plan:** Channel upgrade matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Beta notes localized where cohorts need it.

### PLAT-656 Enterprise distribution

- **Parent / sub-features:** PLAT-650, 61-enterprise-policy-edge.
- **What it does:** MDM and enterprise app distribution.
- **Rules and edge cases:**
  1. Enterprise distribution uses platform-sanctioned channels only (new rule).
  2. Enterprise builds match store builds except documented policy defaults (new rule).
  3. License terms for enterprise distribution are documented (aligns with 61-enterprise-policy-edge) (new rule).
  4. Enterprise update cadence follows the organization, documented in admin docs (PLAT-625) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Release docs (`unknown`).
- **Dependencies:** PLAT-625, PLAT-650.
- **Acceptance:**
  - [ ] Enterprise builds differ only in documented ways.
- **Test plan:** Build diff audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Admin docs in English.

### PLAT-657 License and notice compliance

- **Parent / sub-features:** PLAT-650.
- **What it does:** Third-party license obligations in distributed builds.
- **Rules and edge cases:**
  1. Every distributed build ships current third-party notices (new rule).
  2. Notices regenerate from the dependency manifest per release (new rule).
  3. AGPL obligations (source offer) are met per the project license terms (new rule).
  4. License audit runs per release (new rule).
- **Data:** Notices.
- **API and events:** None.
- **UI:** Notices page.
- **Repo placement:** Build tooling (`unknown`).
- **Dependencies:** PLAT-650.
- **Acceptance:**
  - [ ] Notices are complete and current per release.
- **Test plan:** License audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notices stay in original license language.
