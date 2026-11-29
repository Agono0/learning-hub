# 26. Local sync: release test matrix

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per release-testing concern. These entries make the folder's acceptance criteria executable at release time.

### DISC-088 Platform and transport test matrix

- **Parent / sub-features:** LSYN-074.
- **What it does:** The combinations that must pass before local sync ships on a platform.
- **Rules and edge cases:**
  1. Matrix rows per platform: Android to Android, Android to iOS, Android to desktop, iOS to iOS, iOS to desktop, desktop to desktop; each row runs on LAN, and on Android also Wi-Fi Direct and BLE pairing (proposal matrix).
  2. Each row must pass: discovery, code pairing, QR pairing, one sync session, one resume after drop, one revocation (new rule).
  3. Matrix results record app versions, OS versions and network type; a row without recorded results is a failed gate, not a skipped one (new rule).
  4. The matrix runs per release candidate, not once per feature (new rule).
- **Data:** Recorded matrix results in test evidence.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Test evidence docs (`new`).
- **Dependencies:** LSYN-074, DISC-011, LSYN-011.
- **Acceptance:**
  - [ ] Every matrix row has recorded results per release candidate.
- **Test plan:** The matrix is the plan.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** One matrix row runs fully in Arabic locale (new rule).

### LSYN-075 Soak testing requirements

- **Parent / sub-features:** DISC-088.
- **What it does:** Long-running stability proof before release.
- **Rules and edge cases:**
  1. Soak proposal: 24 hours of continuous discovery plus hourly auto-sync sessions between two reference devices per platform pair in the matrix (proposal).
  2. Pass criteria: no crash, no memory growth beyond proposal 10 percent over the soak, no battery budget breach (LSYN-065), zero divergence anomalies (LSYN-051) (new rule).
  3. A failed soak blocks the release for that platform pair (new rule).
  4. Soak results attach to the release notes (new rule).
- **Data:** Soak reports in test evidence.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Test harness automation (LSYN-046).
- **Dependencies:** LSYN-046, LSYN-065, LSYN-051, DISC-088.
- **Acceptance:**
  - [ ] Soak pass criteria are met per pair.
- **Test plan:** The soak is the plan.
- **Sources:** Numbers are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-089 Security review checklist for release

- **Parent / sub-features:** DISC-088, DISC-012.
- **What it does:** The security gates local sync must pass per release.
- **Rules and edge cases:**
  1. Checklist: no plaintext content on the wire (capture audit), pairing keys never logged (log audit), allowlist rejection works (LSYN-034 fuzz), rate limits hold (DISC-063 flood test), downgrade attempts fail (DISC-012) (new rule list).
  2. Each item has a recorded tester and date per release candidate (new rule).
  3. Any failed item blocks release until fixed or explicitly accepted with a documented reason (new rule).
  4. The checklist runs on release candidates even when no sync code changed, because platform updates change behavior (new rule).
- **Data:** Checklist results in test evidence.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Test evidence docs (`new`).
- **Dependencies:** DISC-012, DISC-063, LSYN-034.
- **Acceptance:**
  - [ ] Every checklist item is recorded per candidate.
- **Test plan:** The checklist is the plan.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
