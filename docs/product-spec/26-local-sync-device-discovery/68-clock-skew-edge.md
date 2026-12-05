# 26. Local sync: clock skew edge cases

**Status:** reachable - `packages/core/src/local-sync/trust.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-trust.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per clock-skew failure mode. Basics live in 39-clock-skew (DISC-090..092, LSYN-084..088); these entries cover skew sources, drift during sync, certificate edge cases and user messaging.

### DISC-212 Skew from manual date changes

- **Parent / sub-features:** 39-clock-skew.
- **What it does:** Users setting the device clock by hand.
- **Rules and edge cases:**
  1. Manual clock changes are detected as step changes and logged distinctly from drift (aligns with DISC-090) (new rule).
  2. A step change mid-session ends the session per LSYN-078-style survival rules and revalidates tokens (aligns with DISC-092) (new rule).
  3. Durations computed across a step change use monotonic clocks per LSYN-085 (new rule).
  4. Repeated manual changes never loop revalidation; one revalidation per step (new rule).
- **Data:** Step-change log.
- **API and events:** Clock-change events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/clock.ts` (`new`).
- **Dependencies:** DISC-090, DISC-092, LSYN-085.
- **Acceptance:**
  - [ ] Manual changes never corrupt durations or tokens.
- **Test plan:** Step-change injection mid-session.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-213 Skew from NTP failure

- **Parent / sub-features:** DISC-212.
- **What it does:** Devices with broken time sync.
- **Rules and edge cases:**
  1. Absolute skew beyond the tolerance (proposal: 2 minutes) triggers the skew messaging per LSYN-088 (new rule).
  2. Peers compare clocks during the handshake and record the offset (aligns with DISC-090) (new rule).
  3. Sync ordering never depends on absolute time; conflict resolution uses LSYN-084 rules (new rule).
  4. NTP failure on one peer never blocks sync; it only changes messaging (new rule).
- **Data:** Measured offsets.
- **API and events:** Handshake offset field.
- **UI:** Skew messaging.
- **Repo placement:** `packages/core/src/local-sync/clock.ts` (`new`).
- **Dependencies:** DISC-090, LSYN-084, LSYN-088.
- **Acceptance:**
  - [ ] NTP-broken devices still merge correctly.
- **Test plan:** Offset simulation across peers.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Messaging localized.

### DISC-214 Certificate expiry near skew tolerance

- **Parent / sub-features:** DISC-091.
- **What it does:** Certificates close to their validity window under skew.
- **Rules and edge cases:**
  1. Certificates expiring within the skew tolerance plus session length renew before the session starts (aligns with DISC-091) (new rule).
  2. Renewal mid-session follows the rotation rules of the pairing trust layer (06-pairing-trust) (new rule).
  3. A peer presenting an expired certificate under skew gets one revalidation attempt, then fails closed (new rule).
  4. Expiry decisions always use the stricter of local and offset-adjusted time (new rule).
- **Data:** Validity windows.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/trust.ts` (`new`).
- **Dependencies:** DISC-091.
- **Acceptance:**
  - [ ] Skew never extends certificate validity.
- **Test plan:** Boundary certificate tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-215 Token expiry races under skew

- **Parent / sub-features:** DISC-092.
- **What it does:** Tokens expiring mid-exchange.
- **Rules and edge cases:**
  1. Tokens carry issue and expiry times; receivers validate against offset-adjusted time (aligns with DISC-092) (new rule).
  2. A token expiring mid-exchange fails with a typed expiry error, never a generic auth failure (new rule).
  3. Retry with a fresh token is automatic once per exchange (new rule).
  4. Expiry skew beyond tolerance shows the LSYN-088 messaging with the offending device named (new rule).
- **Data:** Token timestamps.
- **API and events:** Typed expiry error.
- **UI:** Skew messaging.
- **Repo placement:** `packages/core/src/local-sync/trust.ts` (`new`).
- **Dependencies:** DISC-092, LSYN-088.
- **Acceptance:**
  - [ ] Expiry races resolve with one automatic retry.
- **Test plan:** Expiry race injection.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Messaging localized.

### DISC-216 Timezone travel mid-session

- **Parent / sub-features:** LSYN-086.
- **What it does:** Crossing timezones while syncing.
- **Rules and edge cases:**
  1. Timezone changes are not skew; no revalidation triggers on timezone change alone (aligns with LSYN-086) (new rule).
  2. All protocol timestamps are UTC instants; display converts at the edge (new rule).
  3. DST transitions follow LSYN-087 and never shift UTC instants (new rule).
  4. A timezone change during a long session logs for diagnostics (new rule).
- **Data:** None.
- **API and events:** Timezone events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/clock.ts` (`new`).
- **Dependencies:** LSYN-086, LSYN-087.
- **Acceptance:**
  - [ ] Travel never disrupts sessions.
- **Test plan:** Timezone-change simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-217 Drift during long sessions

- **Parent / sub-features:** DISC-213.
- **What it does:** Clocks drifting apart over hours.
- **Rules and edge cases:**
  1. Offsets re-measure at session milestones (proposal: every 30 minutes) (new rule).
  2. Drift beyond tolerance mid-session revalidates per DISC-215 rules (new rule).
  3. Duration and rate calculations use monotonic clocks per LSYN-085 and are immune to drift (new rule).
  4. Drift measurements feed LSYN-133 transport metrics (new rule).
- **Data:** Offset samples.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/clock.ts` (`new`).
- **Dependencies:** DISC-213, DISC-215, LSYN-085, LSYN-133.
- **Acceptance:**
  - [ ] Long sessions tolerate realistic drift.
- **Test plan:** Accelerated drift simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-218 Skew in conflict timestamps

- **Parent / sub-features:** LSYN-084.
- **What it does:** Skewed clocks writing conflicting changes.
- **Rules and edge cases:**
  1. Conflict resolution never trusts wall-clock ordering alone (aligns with LSYN-084) (new rule).
  2. Version vectors or equivalent causal metadata decide ordering; wall clock is a tiebreaker only (aligns with LSYN-008) (new rule).
  3. Tiebroken conflicts surface per LSYN-033 when the loser was later in wall time by more than the tolerance (new rule).
  4. Skew-affected conflicts count in LSYN-108 telemetry limits (new rule).
- **Data:** Causal metadata.
- **API and events:** None.
- **UI:** Conflict surface.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-008, LSYN-033, LSYN-084, LSYN-108.
- **Acceptance:**
  - [ ] Skew never picks the wrong winner silently.
- **Test plan:** Skewed-writer merge tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Conflict UI localized.

### DISC-219 Skew messaging content and frequency

- **Parent / sub-features:** LSYN-088.
- **What it does:** When and how skew is explained.
- **Rules and edge cases:**
  1. Messaging appears once per device pair per day, never per session (aligns with LSYN-088) (new rule).
  2. Copy names the device, the observed offset and the fix (enable automatic time) (new rule).
  3. Messaging never blocks sync when merge correctness holds (aligns with DISC-213 rule 4) (new rule).
  4. Dismissal remembers per pair until the offset changes materially (new rule).
- **Data:** Dismissal state.
- **API and events:** None.
- **UI:** Skew banner.
- **Repo placement:** `apps/native/` sync status UI (`unknown`).
- **Dependencies:** LSYN-088, DISC-213.
- **Acceptance:**
  - [ ] Messaging is rare, specific and actionable.
- **Test plan:** Messaging frequency tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Banner localized.
