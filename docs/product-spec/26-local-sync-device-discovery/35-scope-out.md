# 26. Local sync: explicitly out of scope

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per tempting feature this folder rejects for v1, each with the reason and the conditions that would reopen it. Scope-out entries are checkable: the named capability must not exist in v1 code.

### DISC-084 NFC tap pairing (out of scope for v1)

- **Parent / sub-features:** DISC-011.
- **What it does:** Pairing by tapping two phones.
- **Rules and edge cases:**
  1. v1 ships no NFC pairing; code, QR (DISC-032, DISC-033) and link (DISC-078) cover the pairing paths (scope rule).
  2. Reason: NFC adds a third commitment channel to secure and audit for a convenience the existing paths already provide; platform NFC APIs differ widely (unverified per device).
  3. Reopen condition: user research shows code and QR friction is a top pairing failure cause, and a security review of the NFC channel is scheduled (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** None.
- **Dependencies:** DISC-032, DISC-033, DISC-078.
- **Acceptance:**
  - [ ] No NFC code exists in v1.
- **Test plan:** Code audit.
- **Sources:** Our scope decision.
- **Baseline:** [ ] Not started by design.
- **Arabic and RTL:** None.

### DISC-085 Internet rendezvous relay (out of scope for v1)

- **Parent / sub-features:** DISC-079, LSYN-042.
- **What it does:** Relaying discovery or sync through a server when devices share no network.
- **Rules and edge cases:**
  1. v1 ships no rendezvous relay; devices that never share a local network use cloud sync (LSYN-056) (scope rule).
  2. Reason: a relay reintroduces the server trust and cost this folder exists to avoid; pairing links degrade to waiting state instead (DISC-078 rule 3) (new rule).
  3. Reopen condition: a relay design that keeps the server blind (encrypted rendezvous only, no content) passes review (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** None.
- **Dependencies:** LSYN-042, LSYN-056, DISC-078.
- **Acceptance:**
  - [ ] No relay endpoint exists in v1 code or config.
- **Test plan:** Code and config audit.
- **Sources:** Our scope decision.
- **Baseline:** [ ] Not started by design.
- **Arabic and RTL:** None.

### LSYN-073 Continuous real-time collaboration (out of scope for v1)

- **Parent / sub-features:** LSYN-006.
- **What it does:** Live multi-cursor editing over the local link.
- **Rules and edge cases:**
  1. v1 sync is batch-oriented: sessions move chunks and merge; there is no live presence, cursor sharing or operational-transform layer (scope rule).
  2. Reason: the merge discipline (LSYN-007) is designed for batch sync; live collaboration needs a different consistency protocol and its own spec (new rule).
  3. Reopen condition: a collaboration lane exists with its own protocol design; local sync then becomes one of its transports (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** None.
- **Dependencies:** LSYN-006, LSYN-007.
- **Acceptance:**
  - [ ] No presence or cursor code exists in v1.
- **Test plan:** Code audit.
- **Sources:** Our scope decision.
- **Baseline:** [ ] Not started by design.
- **Arabic and RTL:** None.
