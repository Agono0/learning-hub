# 26. Local sync: one-shot receive edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per one-shot receive failure mode. One-shot receive basics live in 34-one-shot-receive; these entries cover expiry, interruption, abuse and privacy.

### DISC-160 One-shot link expiry

- **Parent / sub-features:** 34-one-shot-receive.
- **What it does:** Time limits on one-shot shares.
- **Rules and edge cases:**
  1. One-shot links expire after 24 hours (proposal) or first successful receipt, whichever first (new rule).
  2. Expired links show the expired state per PLAT-544 (new rule).
  3. The sender sees expiry state in the share UI (new rule).
  4. Expiry enforcement is sender-side; client clocks are not trusted (aligns with LSYN-085) (new rule).
- **Data:** Expiry metadata.
- **API and events:** None.
- **UI:** Share UI expiry state.
- **Repo placement:** `packages/core/src/local-sync/oneshot.ts` (`new`).
- **Dependencies:** LSYN-085, PLAT-544.
- **Acceptance:**
  - [ ] Expiry holds regardless of receiver clock.
- **Test plan:** Expiry boundary tests.
- **Sources:** Lifetime is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Expiry copy localized.

### DISC-161 Interrupted one-shot transfer

- **Parent / sub-features:** DISC-160.
- **What it does:** Receiver dropping mid-transfer.
- **Rules and edge cases:**
  1. Interrupted one-shot transfers resume with checkpoints (LSYN-081) within the expiry window (new rule).
  2. A completed transfer invalidates the link immediately (aligns with DISC-160) (new rule).
  3. Partial receipts never appear as received items; they hold in temp until complete (new rule).
  4. The sender sees transfer progress state honestly (new rule).
- **Data:** Transfer checkpoints.
- **API and events:** None.
- **UI:** Progress states.
- **Repo placement:** `packages/core/src/local-sync/oneshot.ts` (`new`).
- **Dependencies:** DISC-160, LSYN-081.
- **Acceptance:**
  - [ ] Interruption resumes inside the window.
- **Test plan:** Kill receiver mid-transfer.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Progress strings localized.

### DISC-162 Duplicate one-shot receipts

- **Parent / sub-features:** DISC-161.
- **What it does:** The same link opened twice.
- **Rules and edge cases:**
  1. A used link shows already-received state instead of re-delivering (new rule).
  2. The same receiver re-opening before completion resumes the in-flight transfer (aligns with DISC-161) (new rule).
  3. Duplicate detection uses the link token, not content (new rule).
  4. A receiver who received and deleted the item gets already-received, not a fresh copy (new rule).
- **Data:** Receipt records.
- **API and events:** None.
- **UI:** Already-received state.
- **Repo placement:** `packages/core/src/local-sync/oneshot.ts` (`new`).
- **Dependencies:** DISC-161.
- **Acceptance:**
  - [ ] Links deliver exactly once.
- **Test plan:** Double-open scenarios.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** State copy localized.

### DISC-163 One-shot abuse prevention

- **Parent / sub-features:** DISC-160.
- **What it does:** Strangers hammering one-shot links.
- **Rules and edge cases:**
  1. Failed token attempts rate-limit per source address (proposal 5 per minute) (new rule).
  2. Tokens are high-entropy; guessing is out of scope by construction (new rule).
  3. Flooded senders see honest delivery-state, never attacker detail (new rule).
  4. Abuse events log counts per source class only (aligns with LSYN-040) (new rule).
- **Data:** Attempt counters.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/oneshot.ts` (`new`).
- **Dependencies:** DISC-160.
- **Acceptance:**
  - [ ] Guessing floods rate-limit without user impact.
- **Test plan:** Token guessing rig.
- **Sources:** Rate is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-159 Oversized one-shot payloads

- **Parent / sub-features:** DISC-160.
- **What it does:** One-shot shares bigger than practical.
- **Rules and edge cases:**
  1. One-shot payloads cap at 2 GB (proposal); larger content routes to normal sync or export (new rule).
  2. The cap is communicated before the share starts, not after failure (new rule).
  3. Transfer adapts to poor networks per LSYN-076 through LSYN-082 (new rule).
  4. Sender storage rules (LSYN-093) apply to the staging copy (new rule).
- **Data:** Staging copy.
- **API and events:** None.
- **UI:** Cap notice.
- **Repo placement:** `packages/core/src/local-sync/oneshot.ts` (`new`).
- **Dependencies:** DISC-160, LSYN-076, LSYN-093.
- **Acceptance:**
  - [ ] Over-cap content routes to alternatives.
- **Test plan:** Boundary-size shares.
- **Sources:** Cap is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Cap notice localized.

### LSYN-160 One-shot on metered networks

- **Parent / sub-features:** LSYN-080.
- **What it does:** One-shot transfers over metered links.
- **Rules and edge cases:**
  1. One-shot transfers initiated by the user run on metered networks; explicit intent overrides (aligns with LSYN-080 rule 2) (new rule).
  2. The size shows before the transfer starts on metered links (new rule).
  3. Receiver-side metered warnings mirror the sender side (new rule).
  4. Auto-retry of interrupted transfers respects metered deferral (LSYN-080) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Size and metered notices.
- **Repo placement:** `packages/core/src/local-sync/oneshot.ts` (`new`).
- **Dependencies:** LSYN-080, DISC-161.
- **Acceptance:**
  - [ ] Metered transfers always show size first.
- **Test plan:** Metered simulation both sides.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notices localized.

### LSYN-161 One-shot privacy

- **Parent / sub-features:** DISC-160.
- **What it does:** What one-shot shares reveal.
- **Rules and edge cases:**
  1. One-shot payloads encrypt end to end with link-derived keys; relays never see content (new rule).
  2. Link tokens live in the URL fragment where the platform allows, keeping them out of server logs (new rule).
  3. Sender and receiver names show as device names only (aligns with LSYN-040) (new rule).
  4. One-shot content is excluded from telemetry entirely (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/oneshot.ts` (`new`).
- **Dependencies:** DISC-160.
- **Acceptance:**
  - [ ] Relays and logs never see content or tokens.
- **Test plan:** Traffic inspection review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-162 One-shot revocation

- **Parent / sub-features:** DISC-160.
- **What it does:** Sender changing their mind.
- **Rules and edge cases:**
  1. Senders can revoke an unexpired, uncompleted one-shot link (new rule).
  2. Revocation propagates like device revocation (DISC-094): lazily but surely (new rule).
  3. Revoked links show the expired state per PLAT-544 (new rule).
  4. Completed receipts are unaffected; revocation is not deletion (new rule).
- **Data:** Revocation records.
- **API and events:** None.
- **UI:** Revoke action.
- **Repo placement:** `packages/core/src/local-sync/oneshot.ts` (`new`).
- **Dependencies:** DISC-094, DISC-160, PLAT-544.
- **Acceptance:**
  - [ ] Revoked links stop working after propagation.
- **Test plan:** Revoke before and after receipt.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Revoke action localized.
