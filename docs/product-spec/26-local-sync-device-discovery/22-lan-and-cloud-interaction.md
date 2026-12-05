# 26. Local sync: interaction with cloud sync

**Status:** reachable - `packages/db/src/cloud-sync.ts` exists and the import graph reaches it; `packages/db/tests/cloud-sync-no-credentials.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per interaction rule between the local sync in this folder and the existing cloud sync (`packages/db/src/cloud-sync.ts`, read at baseline).

### LSYN-054 Independence of cursors and state

- **Parent / sub-features:** LSYN-007.
- **What it does:** Keeping LAN sync and cloud sync from corrupting each other.
- **Rules and edge cases:**
  1. LAN sync and cloud sync keep separate cursors and session state; a LAN merge never advances a cloud cursor (new rule).
  2. Both paths write through the same field-level merge (LSYN-007), so the database sees one merge discipline regardless of transport (new rule).
  3. Content that arrives over LAN is marked for cloud upload like locally created content; the cloud path learns about it through the ordinary outbox, never through the LAN session (new rule).
  4. A LAN session never reads or writes cloud-sync tables directly (LSYN-034 allowlist).
- **Data:** Separate cursor rows (existing cloud cursors; LAN cursors `new`).
- **API and events:** None new.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/` (`new`), `packages/db/src/cloud-sync.ts` (existing, untouched).
- **Dependencies:** LSYN-007, LSYN-034.
- **Acceptance:**
  - [ ] A LAN merge never moves a cloud cursor.
  - [ ] LAN-arrived content uploads through the ordinary outbox.
- **Test plan:** Cursor isolation test.
- **Sources:** Repo anchor `packages/db/src/cloud-sync.ts` (existing); rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-055 Precedence when both paths are available

- **Parent / sub-features:** LSYN-054.
- **What it does:** Deciding which path moves data when LAN and cloud are both up.
- **Rules and edge cases:**
  1. Both paths run independently; there is no election or lock between them (new rule).
  2. Duplicate delivery is normal and harmless: idempotent merge keys make a record arriving over both paths a no-op the second time (LSYN-007, LSYN-030).
  3. LAN does not pause cloud sync and cloud does not pause LAN sync; throttles apply per path only (new rule).
  4. Diagnostics record which path delivered a record first, for support only (LSYN-041).
- **Data:** Delivery-path tag on merge log lines.
- **API and events:** None new.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-054, LSYN-030.
- **Acceptance:**
  - [ ] Dual delivery is a verified no-op.
  - [ ] Neither path throttles the other.
- **Test plan:** Dual-path race tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-056 Offline LAN, later cloud reconciliation

- **Parent / sub-features:** LSYN-054.
- **What it does:** The offline-first story: LAN sync with no internet, then cloud catches up.
- **Rules and edge cases:**
  1. Two devices can fully sync over LAN with zero internet; nothing in pairing or session setup requires a server (DISC-045 rule 2).
  2. When internet returns, cloud sync uploads the LAN-merged state through the ordinary outbox; the user does nothing (new rule).
  3. A third device that only uses cloud sync receives the LAN-merged state normally (new rule).
  4. Conflicts between cloud-delivered and LAN-delivered versions resolve through the same field-level rules; transport confers no priority (LSYN-007).
- **Data:** None new.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/` (`new`).
- **Dependencies:** LSYN-054, LSYN-055.
- **Acceptance:**
  - [ ] Full LAN sync works with radios in airplane mode plus local Wi-Fi.
  - [ ] A cloud-only device converges afterward.
- **Test plan:** Airplane-mode walkthrough; three-device convergence.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-057 Migration when a device leaves local sync

- **Parent / sub-features:** DISC-043, LSYN-054.
- **What it does:** What happens when a device unpairs or loses its last peer.
- **Rules and edge cases:**
  1. Losing all peers changes nothing about cloud sync; the device keeps syncing through the cloud if configured (new rule).
  2. Unpairing (DISC-043) never deletes LAN-delivered content; it stops future transfers only (DISC-043 rule 2 restated here for the cloud interaction).
  3. A device re-pairing after a long gap resumes from cursors, not from scratch (LSYN-004).
  4. A device with zero peers shows the Nearby sheet in its ordinary empty state (LSYN-035); the absence of peers is never rendered as an error.
- **Data:** None new.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/` (`new`).
- **Dependencies:** DISC-043, LSYN-004, LSYN-054.
- **Acceptance:**
  - [ ] Unpairing never interrupts cloud sync.
  - [ ] Re-pairing resumes from cursors.
- **Test plan:** Unpair and re-pair walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
