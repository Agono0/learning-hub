# 26. Local sync: manual connect fallback

**Status:** reachable - `packages/core/src/local-sync/session.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per manual-connect concern: the last-resort path when discovery cannot work.

### DISC-076 Manual address entry

- **Parent / sub-features:** DISC-047, DISC-022.
- **What it does:** Letting a user connect to a peer by entering its address directly.
- **Rules and edge cases:**
  1. The Nearby sheet offers manual entry behind an advanced action; the hosting device shows its own addresses in its pairing sheet for this purpose (new rule).
  2. Entry accepts IPv4, IPv6 (with brackets) and hostnames; malformed input gets a format error before any network traffic (aligns with DISC-040 normalization).
  3. A manually entered address starts the same pairing flow (DISC-011); manual entry never skips pairing or trust (aligns with DISC-073 rule 3).
  4. Entered addresses are remembered per device as recents, proposal last 5, and are clearable (new rule).
- **Data:** Recent addresses list (`new`, device-local).
- **API and events:** None new.
- **UI:** Advanced entry field; address display on the host.
- **Repo placement:** `packages/core/src/discovery/manual.ts` (`new`).
- **Dependencies:** DISC-011, DISC-040, DISC-047.
- **Acceptance:**
  - [ ] Manual entry never bypasses pairing.
  - [ ] Malformed input fails before network traffic.
- **Test plan:** Entry validation tests; two-device manual walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Field and copy localized; addresses render LTR.

### DISC-077 Manual connect failure states

- **Parent / sub-features:** DISC-076, DISC-036.
- **What it does:** How manual connect failures read to the user.
- **Rules and edge cases:**
  1. Failures use the DISC-036 taxonomy where they map (`peer_left`, `unsupported_version`); a new `unreachable` code covers no-route and refused connections (new code, added to the DISC-036 set).
  2. `unreachable` copy suggests checking the address and the network, and offers the discovery path again (new rule).
  3. Manual connect attempts obey the same rate limits as discovery-driven pairing (DISC-063) (new rule).
  4. A failed manual connect never marks the address as bad permanently; recents stay until the user clears them (new rule).
- **Data:** As DISC-076.
- **API and events:** `failed(unreachable)` event.
- **UI:** Error states.
- **Repo placement:** `packages/core/src/discovery/manual.ts` (`new`).
- **Dependencies:** DISC-036, DISC-063, DISC-076.
- **Acceptance:**
  - [ ] `unreachable` joins the code set with copy and tests.
- **Test plan:** Failure injection per code.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error copy localized.

### LSYN-072 Manual-connect session rules

- **Parent / sub-features:** LSYN-003, DISC-076.
- **What it does:** How sessions behave when they started from a manual address.
- **Rules and edge cases:**
  1. A manual-connect session is identical to a discovered one after pairing: same security, chunking, budgets and resume (new rule).
  2. Manual addresses get no special trust; a revoked peer stays refused however it connects (aligns with DISC-043).
  3. The diagnostics log marks sessions as manual-started for support (LSYN-039), with no address content (aligns with DISC-016).
  4. Manual connect works with discovery fully disabled (LSYN-021 off); it is the escape hatch for locked-down networks (new rule).
- **Data:** Session origin flag.
- **API and events:** None new.
- **UI:** None new.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-003, DISC-043, DISC-076, LSYN-021.
- **Acceptance:**
  - [ ] Sessions behave identically regardless of origin.
  - [ ] Manual connect works with discovery off.
- **Test plan:** Origin-parity tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
