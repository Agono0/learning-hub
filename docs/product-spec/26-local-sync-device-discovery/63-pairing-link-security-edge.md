# 26. Local sync: pairing link security edge cases

**Status:** reachable - `packages/core/src/local-sync/pairing.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-pairing-qr.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per pairing-link threat. Link mechanics live in 33-pairing-link; ceremony trust in 06-pairing-trust. These entries cover interception, forwarding, social engineering and entropy.

### DISC-180 Pairing link interception

- **Parent / sub-features:** 33-pairing-link.
- **What it does:** A pairing link read by someone it was not meant for.
- **Rules and edge cases:**
  1. Links are single-use and short-lived (aligns with DISC-092); a used or expired link is worthless (new rule).
  2. Completing the ceremony requires possession of the initiating device's response; a passive reader cannot complete it (new rule).
  3. A link used from an unexpected source can be revoked mid-ceremony by the initiator canceling (new rule).
  4. Completed ceremonies show the peer's identity for out-of-band comparison (aligns with DISC-141) (new rule).
- **Data:** Link state.
- **API and events:** None.
- **UI:** Identity comparison.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-092, DISC-141.
- **Acceptance:**
  - [ ] Passive link readers can never complete pairing.
- **Test plan:** Interception simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-181 Pairing link forwarding by mistake

- **Parent / sub-features:** DISC-180.
- **What it does:** Users forwarding links to the wrong person.
- **Rules and edge cases:**
  1. The share sheet for pairing links warns that the link grants device access (new rule).
  2. The initiator sees when the link was consumed and by which device name (new rule).
  3. A wrongly consumed link is undone by device revocation (DISC-094) (new rule).
  4. Copy text accompanying the link explains its power in one sentence (new rule).
- **Data:** Consumption records.
- **API and events:** None.
- **UI:** Warning and copy.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-094, DISC-180.
- **Acceptance:**
  - [ ] Forwarded links are revocable and visible.
- **Test plan:** Forwarding scenario UX review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Warning localized.

### DISC-182 Social engineering resistance

- **Parent / sub-features:** DISC-181.
- **What it does:** Attackers asking users to pair.
- **Rules and edge cases:**
  1. The pairing screen states plainly what pairing grants before any code is shown (new rule).
  2. The ceremony confirmation names the other device by its self-reported name, labeled as self-reported (new rule).
  3. Pairing is never initiated by receiving a link alone; the user must be on the pairing screen (aligns with DISC-140) (new rule).
  4. Education copy (18-first-run-education) covers never pairing on someone else's request (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Pairing screens.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-140, DISC-181.
- **Acceptance:**
  - [ ] No flow pairs without the user seeking it.
- **Test plan:** Social-engineering scenario review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** All copy localized.

### DISC-183 Pairing links in screenshots and recordings

- **Parent / sub-features:** DISC-180.
- **What it does:** Links leaking through screen captures.
- **Rules and edge cases:**
  1. The pairing screen requests capture protection per PLAT-658 (new rule).
  2. On platforms without protection, the screen notes the sensitivity (aligns with PLAT-658 rule 2) (new rule).
  3. QR codes on screen rotate per DISC-092 lifetimes so captured codes age out (new rule).
  4. Share-sheet screenshots of pairing content are never required for support (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Pairing screen.
- **Repo placement:** Platform layers (`unknown`).
- **Dependencies:** DISC-092, DISC-180, PLAT-658.
- **Acceptance:**
  - [ ] Captured codes age out fast.
- **Test plan:** Capture scenario review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-184 Pairing link entropy requirements

- **Parent / sub-features:** 33-pairing-link.
- **What it does:** How guessable links must not be.
- **Rules and edge cases:**
  1. Link tokens carry at least 128 bits of entropy (proposal) (new rule).
  2. Manual-entry codes balance entropy against typability per DISC-121 (new rule).
  3. Token generation uses the platform CSPRNG, never ad hoc randomness (new rule).
  4. Entropy parameters are recorded in the spec for audit (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-121.
- **Acceptance:**
  - [ ] Tokens meet the entropy floor.
- **Test plan:** Token generation audit.
- **Sources:** Entropy floor is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-185 Pairing in public places

- **Parent / sub-features:** DISC-141.
- **What it does:** Shoulder-surfing during ceremonies.
- **Rules and edge cases:**
  1. Codes display long enough to use, short enough to limit exposure (aligns with DISC-092) (new rule).
  2. A hide-code toggle masks the on-screen code (new rule).
  3. QR presentation is optimized for quick scans to reduce exposure time (new rule).
  4. The ceremony never speaks codes aloud or broadcasts them via accessibility by default (aligns with DISC-127; screen readers read on demand) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Code display with mask toggle.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-092, DISC-127, DISC-141.
- **Acceptance:**
  - [ ] Codes mask on demand.
- **Test plan:** UX review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Toggle localized.

### DISC-186 Pairing link transport channels

- **Parent / sub-features:** DISC-180.
- **What it does:** How links travel between devices.
- **Rules and edge cases:**
  1. In-person QR is the preferred channel; remote channels (messaging apps) are supported with the DISC-181 warning (new rule).
  2. Links sent over insecure channels work identically; security comes from the ceremony, not the channel (new rule).
  3. The app never transmits links itself outside user-chosen share actions (new rule).
  4. Channel choice is recorded nowhere; it is invisible to the app (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Share sheet.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-180, DISC-181.
- **Acceptance:**
  - [ ] Channel choice never weakens the ceremony.
- **Test plan:** Multi-channel ceremony runs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-187 Pairing link revocation before use

- **Parent / sub-features:** DISC-181.
- **What it does:** Canceling a link before anyone uses it.
- **Rules and edge cases:**
  1. Leaving the pairing screen invalidates the unstarted link (new rule).
  2. An explicit cancel action exists while the link is live (new rule).
  3. Invalidated links fail with the expired messaging (PLAT-544) (new rule).
  4. Revocation is instant and local; no propagation needed since links are single-ceremony (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Cancel action.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-181, PLAT-544.
- **Acceptance:**
  - [ ] Canceled links never complete.
- **Test plan:** Cancel-before-use scenario.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Action localized.
