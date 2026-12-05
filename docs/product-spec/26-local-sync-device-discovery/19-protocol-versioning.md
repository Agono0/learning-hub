# 26. Local sync: protocol versioning

**Status:** reachable - `packages/core/src/discovery/responder.ts` exists and the import graph reaches it; `packages/core/tests/discovery-browse-responder.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per versioning concern for the discovery and sync protocols.

### DISC-054 Protocol version negotiation

- **Parent / sub-features:** DISC-011, LSYN-003.
- **What it does:** How two app versions agree on a protocol for pairing and sessions.
- **Rules and edge cases:**
  1. Both sides advertise their supported protocol version range in discovery metadata (DISC-008) and in the pairing handshake; the session uses the highest common version (new rule).
  2. No common version means no session: a named "update required" error tells which side is too old, without version shaming copy (new rule).
  3. Negotiation results are logged to the diagnostics log with version numbers only, no identifiers (LSYN-039).
  4. A version field that fails to parse is treated as version zero: the session refuses to start (fail closed) (new rule).
- **Data:** Version range constant in code.
- **API and events:** Negotiation failure event.
- **UI:** Update-required error.
- **Repo placement:** `packages/core/src/local-sync/protocol.ts` (`new`).
- **Dependencies:** DISC-008, DISC-011.
- **Acceptance:**
  - [ ] Highest common version is selected.
  - [ ] Unparseable versions fail closed.
- **Test plan:** Negotiation matrix tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error localized.

### DISC-055 Version skew between app releases

- **Parent / sub-features:** DISC-054.
- **What it does:** Day-to-day behavior when paired devices run different app versions.
- **Rules and edge cases:**
  1. Within a common protocol version, sync is full-fidelity: newer fields a peer does not know are ignored on receipt and preserved on re-send (forward compatibility) (new rule).
  2. A peer repeatedly advertising a newer minor version surfaces a gentle update hint at most once per proposal 7 days (new rule).
  3. Chunk types introduced in newer versions are skipped by older receivers and logged, never fatal (aligns with LSYN-008 validation).
  4. The update hint never blocks syncing.
- **Data:** Hint state in settings (`new`).
- **API and events:** None new.
- **UI:** Update hint.
- **Repo placement:** `packages/core/src/local-sync/protocol.ts` (`new`).
- **Dependencies:** DISC-054, LSYN-008.
- **Acceptance:**
  - [ ] Unknown fields survive a round trip.
  - [ ] Hints respect the cadence cap.
- **Test plan:** Skew simulation tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Hint localized.

### DISC-056 Feature advertisement in discovery metadata

- **Parent / sub-features:** DISC-008, DISC-054.
- **What it does:** How devices declare optional capabilities.
- **Rules and edge cases:**
  1. The TXT record carries a feature bitfield separate from the protocol version: bulk transfer, attachments, BLE session support (bitfield design proposal).
  2. Bits a receiver does not know are ignored; a sender never requires acknowledgment of unknown bits (new rule).
  3. Features are re-advertised on app update; cached peer feature data expires with the discovery record (DISC-008).
  4. The bitfield has a fixed budget of proposal 16 bits in v1 to keep TXT records small; new features need a design note (new rule).
- **Data:** Bitfield in the TXT record.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/responder.ts` (`new`).
- **Dependencies:** DISC-008, DISC-007.
- **Acceptance:**
  - [ ] Unknown bits are ignored both ways.
  - [ ] TXT records stay within their size budget.
- **Test plan:** Bitfield interop tests.
- **Sources:** TXT size basis RFC 6763 via `../research/local-discovery-sync-08.md` section 4 (verified); bitfield design ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-057 Protocol deprecation

- **Parent / sub-features:** DISC-054.
- **What it does:** Retiring old protocol versions safely.
- **Rules and edge cases:**
  1. A protocol version is deprecated only after all supported app versions (PLAT-190 through PLAT-194) ship its replacement; deprecation is announced in release notes (new rule).
  2. The app keeps accepting one old protocol version behind its current one for proposal 12 months after deprecation (new rule).
  3. Removing acceptance of an old version turns affected pairings into update-required errors (DISC-054 rule 2), never silent failures (new rule).
  4. Protocol version history is documented in the spec with dates (new rule).
- **Data:** Version history document (`new`).
- **API and events:** None.
- **UI:** None.
- **Repo placement:** This folder plus `packages/core/src/local-sync/protocol.ts` (`new`).
- **Dependencies:** DISC-054, PLAT-190..194.
- **Acceptance:**
  - [ ] One old version is accepted during the window.
  - [ ] Removal never fails silently.
- **Test plan:** Deprecation simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
