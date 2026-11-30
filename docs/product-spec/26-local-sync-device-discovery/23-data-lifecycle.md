# 26. Local sync: data lifecycle

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per lifecycle event that touches discovery, pairing or local sync data.

### LSYN-058 App reset and sign-out

- **Parent / sub-features:** DISC-034, DISC-043.
- **What it does:** What a local data reset or sign-out does to pairing state.
- **Rules and edge cases:**
  1. A full local reset clears the trust store, device identity keys, session keys and all settings in files 11 and 17 of this folder; paired peers see the device as gone on their next discovery pass (new rule).
  2. Signing out keeps local pairings only when the pairings belong to the device rather than the account; v1 rule: pairings are per device and survive sign-out, and the reset flow is the only way to clear them (new rule).
  3. The reset confirm dialog names what is cleared, including pairings, before proceeding (new rule).
  4. A reset never signals peers retroactively; peers learn through expiry and failed sessions, and their stale entries show the not-recently-seen note (DISC-044 rule 2).
- **Data:** Trust store and identity tables (DISC-034).
- **API and events:** None new.
- **UI:** Reset dialog.
- **Repo placement:** `packages/core/src/discovery/trust-store.ts` (`new`).
- **Dependencies:** DISC-034, DISC-044.
- **Acceptance:**
  - [ ] Reset clears all pairing state.
  - [ ] Sign-out alone keeps device pairings.
- **Test plan:** Reset walkthrough; peer-side staleness check.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Dialog localized.

### LSYN-059 Account deletion

- **Parent / sub-features:** LSYN-058.
- **What it does:** What deleting the account means for local sync.
- **Rules and edge cases:**
  1. Account deletion does not by itself clear device pairings, because pairings are device-local (LSYN-058 rule 2); the deletion flow offers device reset as a separate explicit step per device (new rule).
  2. Content already synced to peer devices is governed by the sharing lane's deletion rules, not this folder (cross-reference only).
  3. The account-deletion copy states plainly that local pairings on each device are separate (new rule).
  4. Account deletion during an active session tears the session down per LSYN-020 teardown rules before the account flow completes.
  5. Peer devices receive no account-deletion signal; they observe only ordinary unpairing or silence (aligns with LSYN-058 rule 4).
- **Data:** None new.
- **API and events:** None.
- **UI:** Deletion flow copy.
- **Repo placement:** Account flow (`unknown`: confirm location).
- **Dependencies:** LSYN-058.
- **Acceptance:**
  - [ ] Deletion copy states the device-local nature of pairings.
- **Test plan:** Copy review; flow walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Copy localized and reviewed.

### LSYN-060 New device from backup or transfer

- **Parent / sub-features:** DISC-034, LSYN-058.
- **What it does:** What happens when a user moves to a new device via an OS backup or transfer.
- **Rules and edge cases:**
  1. Device identity keys never survive a transfer: a restored backup yields a new device identity, so two devices never share one identity (new rule; prevents a cloned device impersonating the original).
  2. Pairings do not survive a transfer; the new device pairs fresh (new rule).
  3. Settings (files 11 and 17 of this folder) may carry over; secrets and identity never do (new rule).
  4. The first launch after a restore shows a notice that local sync pairing needs to be set up again, with a link to the Nearby sheet (new rule).
- **Data:** Identity regeneration on first launch after restore.
- **API and events:** Identity-regenerated log line.
- **UI:** Post-restore notice.
- **Repo placement:** `packages/core/src/discovery/identity.ts` (`new`).
- **Dependencies:** DISC-003, DISC-034.
- **Acceptance:**
  - [ ] A restored device has a fresh identity and no pairings.
  - [ ] The post-restore notice appears once.
- **Test plan:** Simulated restore walkthrough.
- **Sources:** Our design; identity exclusivity mirrors platform keychain conventions.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.
