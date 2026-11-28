# 26. Local sync: pairing user experience

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per pairing interaction. Cryptography lives in DISC-011; these entries cover the user-facing flow and its failure states.

### DISC-040 Pairing code entry

- **Parent / sub-features:** DISC-011.
- **What it does:** How a user enters a pairing code on the joining device.
- **Rules and edge cases:**
  1. Codes display as six digits in two groups of three; entry accepts spaces, dashes and pasted whitespace, normalized before validation (new rule).
  2. Entry validates format locally before any network call; format errors name the problem ("six digits") without touching the network.
  3. The field accepts leading zeros; a code is a string, never a number.
  4. Paste of a longer string that contains exactly six digits offers the extracted code; anything else is a format error (new rule).
- **Data:** None beyond the session (DISC-011).
- **API and events:** None new.
- **UI:** Code field with grouping.
- **Repo placement:** Pairing UI under `apps/web` (`unknown`: confirm route) and native sheets.
- **Dependencies:** DISC-011.
- **Acceptance:**
  - [ ] Whitespace and dashes normalize.
  - [ ] Leading-zero codes work.
- **Test plan:** Input normalization unit tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Digits render in the user's locale; grouping stays left-to-right inside the RTL layout.

### DISC-041 Pairing approval on both sides

- **Parent / sub-features:** DISC-011, DISC-012.
- **What it does:** The confirmation step both users see before trust is established.
- **Rules and edge cases:**
  1. Both devices show the peer's instance name and the short verification string (DISC-012) before either side finishes pairing (new rule).
  2. Either side can cancel at any point before completion; cancellation aborts the session and clears the pending peer on both sides.
  3. Completion writes the trusted-peer row (DISC-034) only after both sides confirm; a one-sided confirm times out with the session (DISC-011 rule 4).
  4. The confirmation screen names what pairing grants: sync of shared content over local networks, revocable any time.
- **Data:** `trusted_peers` (DISC-034).
- **API and events:** Pairing session events (DISC-011).
- **UI:** Confirmation sheet on both devices.
- **Repo placement:** `packages/core/src/discovery/pairing.ts` (`new`).
- **Dependencies:** DISC-011, DISC-012, DISC-034.
- **Acceptance:**
  - [ ] One-sided confirm never writes a peer row.
  - [ ] Cancel clears pending state on both devices.
- **Test plan:** Two-device walkthroughs of confirm, cancel, timeout.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Sheet localized; permission copy reviewed.

### DISC-042 Pairing failure states

- **Parent / sub-features:** DISC-011.
- **What it does:** Every way pairing can fail and what the user sees.
- **Rules and edge cases:**
  1. Wrong code: named error, the attempt counter increments, five failed attempts lock the code entry for proposal 5 minutes (DISC-011 rule 5 sets the attempt budget; lockout duration is our proposal).
  2. Expired code (five minutes, DISC-011 rule 4): named error with a "get a new code" action; the hosting device is offered a fresh code in one tap.
  3. Peer went offline mid-pairing: named error distinguishing it from a wrong code; retry keeps the same code if still valid (new rule).
  4. Crypto failure or downgrade attempt (DISC-012 rule 3): generic failure message to the user, detailed log line, no retry hint that would help an attacker (new rule).
  5. No failure state writes a partial trusted-peer row (DISC-041 rule 3).
- **Data:** Attempt counters in the pairing session only; nothing persisted.
- **API and events:** As DISC-011.
- **UI:** Error states on the pairing sheet.
- **Repo placement:** `packages/core/src/discovery/pairing.ts` (`new`).
- **Dependencies:** DISC-011, DISC-012.
- **Acceptance:**
  - [ ] Five wrong attempts lock entry for the window.
  - [ ] Offline-peer and wrong-code errors read differently.
- **Test plan:** Failure injection for each state.
- **Sources:** Our design; session limits from DISC-011.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error copy localized.

### DISC-043 Unpairing and revocation

- **Parent / sub-features:** DISC-034.
- **What it does:** Removing a trusted device and what happens to shared state.
- **Rules and edge cases:**
  1. Unpairing removes the peer row locally and notifies the peer on its next contact, which removes its row too; an unreachable peer's row is removed locally immediately and the notification retries (new rule).
  2. Unpairing never deletes synced content that already arrived; it stops future sync with that peer (new rule).
  3. Outstanding sessions with the peer are torn down within one second of revocation.
  4. The confirm dialog names the peer and states rules 2 and 3 plainly.
- **Data:** `trusted_peers` (DISC-034); revocation notice in the pairing protocol (DISC-011).
- **API and events:** Revocation event (`new`).
- **UI:** Trusted devices page action with confirm.
- **Repo placement:** `packages/core/src/discovery/trust-store.ts` (`new`).
- **Dependencies:** DISC-034, LSYN-003.
- **Acceptance:**
  - [ ] Revoked peer cannot open a session.
  - [ ] Existing synced content survives unpairing.
- **Test plan:** Revocation test including the unreachable-peer path.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Dialog localized.

### DISC-044 Trusted devices page

- **Parent / sub-features:** DISC-034.
- **What it does:** The page listing paired devices and their per-peer controls.
- **Rules and edge cases:**
  1. Each row shows the instance name, platform icon, first-paired date, last successful sync, and the per-peer sync mode picker (LSYN-026).
  2. Rows for peers not seen in proposal 30 days show a "not seen recently" note; the pairing stays valid.
  3. The page works offline: all data is local.
  4. Unpair (DISC-043) is one tap behind a confirm, never hidden in a menu deeper than one level.
- **Data:** `trusted_peers` read model.
- **API and events:** None new.
- **UI:** Trusted devices page.
- **Repo placement:** Settings UI under `apps/web/app/settings` (`unknown`: confirm route).
- **Dependencies:** DISC-034, LSYN-026, DISC-043.
- **Acceptance:**
  - [ ] Page renders fully offline.
  - [ ] Stale peers show the note but stay paired.
- **Test plan:** Offline render test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Full page localized and RTL-checked.
