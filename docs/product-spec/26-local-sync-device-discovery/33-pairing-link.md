# 26. Local sync: pairing links

**Status:** reachable - `packages/core/src/local-sync/pairing-qr.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-pairing-qr.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per pairing-link concern: starting pairing through a link sent over another channel.

### DISC-078 Pairing link format and security

- **Parent / sub-features:** DISC-011, PLAT-200.
- **What it does:** A link one user can send another that opens the app into pairing.
- **Rules and edge cases:**
  1. The link carries the same short commitment as the QR payload (DISC-033) and the same expiry; it is not the key and grants nothing after confirmation (aligns with DISC-032 rule 5).
  2. Links open through universal links or app links (PLAT-200); without the app they land on a web page that explains pairing and offers the install (new rule).
  3. A link received while the devices share no network starts pairing in waiting state; the session completes when they meet on a network, within the code expiry (new rule).
  4. Links are single use and revoked on success, expiry or cancellation (aligns with DISC-032 rule 4).
  5. A link never auto-pairs: both sides still confirm per DISC-041 (new rule).
- **Data:** Pairing session state per DISC-011.
- **API and events:** As DISC-011.
- **UI:** Landing page, waiting state.
- **Repo placement:** `packages/core/src/local-sync/pairing-qr.ts` (`new`, shared payload), web landing page (`unknown`: confirm route).
- **Dependencies:** DISC-011, DISC-032, DISC-033, DISC-041, PLAT-200.
- **Acceptance:**
  - [ ] A link never auto-pairs.
  - [ ] Links expire and are single use.
- **Test plan:** Link walkthroughs: installed, not installed, cross-network.
- **Sources:** Our design; link mechanics per PLAT-200.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Landing page localized.

### DISC-079 Pairing link abuse resistance

- **Parent / sub-features:** DISC-078, DISC-063.
- **What it does:** Keeping shared links from becoming an attack path.
- **Rules and edge cases:**
  1. A pairing link works only when the two devices reach each other on a local transport or a configured rendezvous; a link alone never opens an internet-relayed session (aligns with LSYN-042 rule 3).
  2. Links from unknown senders show the same two-side confirmation; the confirm screen names what pairing grants (DISC-041 rule 4).
  3. Attempt budgets (DISC-063) apply to link-based attempts identically.
  4. A user can invalidate their outstanding links by regenerating; the pairing sheet offers "revoke pending links" (new rule).
- **Data:** Pending link state per pairing session.
- **API and events:** As DISC-011.
- **UI:** Revoke action.
- **Repo placement:** `packages/core/src/discovery/pairing.ts` (`new`).
- **Dependencies:** DISC-063, DISC-078, LSYN-042.
- **Acceptance:**
  - [ ] Links never open internet-relayed sessions.
  - [ ] Pending links are revocable.
- **Test plan:** Abuse simulations.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Revoke copy localized.

### DISC-080 Pairing link failure states

- **Parent / sub-features:** DISC-078, DISC-036.
- **What it does:** How link-based pairing failures read.
- **Rules and edge cases:**
  1. Failures map onto the DISC-036 taxonomy; a consumed or revoked link reports `expired` with copy that says the link is no longer valid (new rule).
  2. Opening a link without the app shows the landing page; a broken or truncated link shows a plain invalid-link page, never a stack of technical detail (new rule).
  3. Cross-network waiting links surface their state in the pairing sheet with a cancel action (new rule).
  4. Waiting links appear in the pairing sheet with their age; expired waiting links clean up automatically and never pile up.
- **Data:** None new.
- **API and events:** As DISC-036.
- **UI:** Failure pages and states.
- **Repo placement:** Web landing plus pairing sheet (`unknown`).
- **Dependencies:** DISC-036, DISC-078.
- **Acceptance:**
  - [ ] Broken links show the plain invalid page.
- **Test plan:** Failure walkthroughs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Pages localized.
