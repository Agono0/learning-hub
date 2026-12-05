# 25. Platform specific: auth failure modes

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per auth failure mode. Auth flows live in 29-auth-flows-platform; passkeys in 35-passkeys-platform. These entries cover expiry, refresh failures, switching and races.

### PLAT-570 Session expiry mid-use

- **Parent / sub-features:** 29-auth-flows-platform.
- **What it does:** A session token expiring while the user works.
- **Rules and edge cases:**
  1. Expiry triggers silent refresh before any user-visible failure (new rule).
  2. If refresh fails, the app enters a read-only local mode: local data and local sync keep working (new rule).
  3. Re-authentication is a sheet over current work, never a data-losing redirect (new rule).
  4. Cloud-dependent features queue and resume after re-auth (new rule).
- **Data:** Auth state.
- **API and events:** Auth state events.
- **UI:** Re-auth sheet.
- **Repo placement:** Shared auth layer (`unknown`).
- **Dependencies:** 29-auth-flows-platform entries.
- **Acceptance:**
  - [ ] Expiry never loses work or local access.
- **Test plan:** Forced expiry mid-edit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Sheet localized.

### PLAT-571 Token refresh failure storms

- **Parent / sub-features:** PLAT-570.
- **What it does:** Refresh endpoints failing repeatedly.
- **Rules and edge cases:**
  1. Refresh retries back off per LSYN-083-style rules (30 s, 2 min, 10 min, cap 1 hour, proposal) (new rule).
  2. Failure storms never log out the user; only a definitive invalid-grant response signs out (new rule).
  3. Concurrent refreshes collapse to one in-flight request (new rule).
  4. Storm state shows in diagnostics counters only (new rule).
- **Data:** Refresh state.
- **API and events:** Refresh events.
- **UI:** None.
- **Repo placement:** Shared auth layer (`unknown`).
- **Dependencies:** PLAT-570.
- **Acceptance:**
  - [ ] Flaky networks never sign users out.
- **Test plan:** Flaky refresh endpoint simulation.
- **Sources:** Backoff is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-572 Multi-account switching

- **Parent / sub-features:** PLAT-570.
- **What it does:** More than one account on one device.
- **Rules and edge cases:**
  1. Accounts are fully separated: vaults, sync trust, settings (new rule).
  2. Switching ends sync sessions of the outgoing account per LSYN-113 (new rule).
  3. Notifications badge per account where the platform supports it (aligns with PLAT-517) (new rule).
  4. Fast account switching never shares in-memory state between accounts (new rule).
- **Data:** Per-account containers.
- **API and events:** Account switch events.
- **UI:** Account switcher.
- **Repo placement:** Shared auth layer (`unknown`).
- **Dependencies:** LSYN-113, PLAT-517, PLAT-570.
- **Acceptance:**
  - [ ] Switches never leak between accounts.
- **Test plan:** Switch storm with open vaults.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Switcher localized.

### PLAT-573 Auth server unreachable

- **Parent / sub-features:** PLAT-571.
- **What it does:** Long auth outages.
- **Rules and edge cases:**
  1. Local mode (PLAT-570) continues indefinitely; the vault is local-first (new rule).
  2. The status banner shows cloud features degraded, with plain wording (new rule).
  3. Local sync is unaffected because it never routes through the auth server (aligns with folder 26 design) (new rule).
  4. Recovery removes the banner automatically on first successful refresh (new rule).
- **Data:** Outage state.
- **API and events:** Connectivity events.
- **UI:** Status banner.
- **Repo placement:** Shared auth layer (`unknown`).
- **Dependencies:** PLAT-571.
- **Acceptance:**
  - [ ] Auth outage never blocks local work.
- **Test plan:** Auth endpoint blackhole.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Banner localized.

### PLAT-574 Clock skew versus auth tokens

- **Parent / sub-features:** PLAT-570.
- **What it does:** Device clock wrong versus token expiry.
- **Rules and edge cases:**
  1. Token validity uses server-issued expiry compared against a server-time-aware check, not raw local time (aligns with DISC-090 skew handling) (new rule).
  2. Skew beyond 5 minutes triggers the clock notice (LSYN-088) once (new rule).
  3. Skew never causes a sign-out by itself (new rule).
  4. Auth logs record both local and server time for support (new rule).
- **Data:** Server time offset.
- **API and events:** None.
- **UI:** Clock notice.
- **Repo placement:** Shared auth layer (`unknown`).
- **Dependencies:** DISC-090, LSYN-088, PLAT-570.
- **Acceptance:**
  - [ ] Skewed clocks never cause false sign-outs.
- **Test plan:** Clock offset simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-575 Sign-out races

- **Parent / sub-features:** PLAT-570.
- **What it does:** Sign-out while operations are in flight.
- **Rules and edge cases:**
  1. Sign-out queues behind in-flight writes to keep the vault consistent (new rule).
  2. Sync sessions end per LSYN-113 before account state clears (new rule).
  3. A second sign-out request during the first is idempotent (new rule).
  4. Sign-in during sign-out is rejected until sign-out completes (new rule).
- **Data:** Sign-out state machine.
- **API and events:** None.
- **UI:** Sign-out progress.
- **Repo placement:** Shared auth layer (`unknown`).
- **Dependencies:** LSYN-113, PLAT-570.
- **Acceptance:**
  - [ ] Races serialize safely.
- **Test plan:** Concurrent sign-out and write rig.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Progress strings localized.

### PLAT-576 Passkey fallback paths

- **Parent / sub-features:** 35-passkeys-platform.
- **What it does:** When passkey flows fail or are unavailable.
- **Rules and edge cases:**
  1. Passkey failure offers the other enrolled factors without dead-ending (aligns with PLAT-392) (new rule).
  2. Passkey-unavailable platforms fall back per the auth matrix in 29-auth-flows-platform (new rule).
  3. Fallback never weakens to a factor the user removed (new rule).
  4. Fallback reasons log for diagnostics (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Fallback chooser.
- **Repo placement:** Shared auth layer (`unknown`).
- **Dependencies:** PLAT-392.
- **Acceptance:**
  - [ ] Every passkey failure has a working next step.
- **Test plan:** Passkey failure matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Chooser localized.

### PLAT-577 Biometric changes after enrollment

- **Parent / sub-features:** 29-auth-flows-platform.
- **What it does:** Fingerprints or faces added or removed at the OS level.
- **Rules and edge cases:**
  1. Biometric set changes invalidate biometric unlock where the platform signals it (unverified per platform) (new rule).
  2. Invalidation falls back to the next factor with an explanation (new rule).
  3. Re-enrollment of biometric unlock is a one-tap flow after re-auth (new rule).
  4. The app never caches biometric data; it uses platform APIs only (new rule).
- **Data:** Biometric enrollment state.
- **API and events:** None.
- **UI:** Explanation and re-enroll.
- **Repo placement:** Platform auth layers (`unknown`).
- **Dependencies:** PLAT-576.
- **Acceptance:**
  - [ ] Biometric changes never lock users out permanently.
- **Test plan:** Biometric set change simulation.
- **Sources:** Platform signals unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Explanation localized.
