# 26. Local sync: release testing edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per release-testing failure mode. Basics live in 37-release-testing (DISC-088, LSYN-075, DISC-089); these entries cover matrix coverage, soak scenarios, security checklist depth and sign-off rules.

### DISC-292 Test matrix coverage gaps

- **Parent / sub-features:** 37-release-testing.
- **What it does:** Platform-transport cells nobody tests.
- **Rules and edge cases:**
  1. The matrix enumerates platform, transport and network class cells (aligns with DISC-088) (new rule).
  2. Every cell records its last test date and result (new rule).
  3. Cells untested beyond a bound (proposal: 2 releases) flag in release review (new rule).
  4. Coverage reports attach to the release record (new rule).
- **Data:** Matrix records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/testing.ts` (`new`).
- **Dependencies:** DISC-088.
- **Acceptance:**
  - [ ] No cell silently rots.
- **Test plan:** Matrix audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-293 Soak scenario realism

- **Parent / sub-features:** LSYN-075.
- **What it does:** Soak tests that miss real usage.
- **Rules and edge cases:**
  1. Soak scenarios include idle, bursty and adversarial phases (aligns with LSYN-075) (new rule).
  2. Soak runs on real hardware, not only simulators (aligns with PLAT-777 in folder 25) (new rule).
  3. Soak metrics (memory, battery, error rates) compare against baselines per DISC-255 (new rule).
  4. Soak failures block release or record a waiver per LSYN-167 (new rule).
- **Data:** Soak records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/testing.ts` (`new`).
- **Dependencies:** LSYN-075, LSYN-167, DISC-255, PLAT-777.
- **Acceptance:**
  - [ ] Soaks catch real-world decay.
- **Test plan:** Soak protocol runs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-294 Security checklist depth

- **Parent / sub-features:** DISC-089.
- **What it does:** A checklist that rubber-stamps.
- **Rules and edge cases:**
  1. Every checklist item names its verification method and evidence (aligns with DISC-089) (new rule).
  2. Items covering pairing and transport reference the threat notes in 50-security-edge (new rule).
  3. Checklist completion requires named sign-off per item (new rule).
  4. Checklist content reviews against new attack classes per release (new rule).
- **Data:** Sign-off records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `docs/` security review (`unknown`).
- **Dependencies:** DISC-089.
- **Acceptance:**
  - [ ] Checklists verify, not perform.
- **Test plan:** Checklist audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-295 Upgrade-path testing

- **Parent / sub-features:** 40-device-migration.
- **What it does:** Old versions syncing to new versions post-upgrade.
- **Rules and edge cases:**
  1. Upgrade tests cover the supported version window per DISC-286 (new rule).
  2. Data migration paths test forward and rollback per PLAT-503, PLAT-504 in folder 25 (new rule).
  3. Post-upgrade revalidation follows PLAT-502 (new rule).
  4. Upgrade failures during the window are release blockers (new rule).
- **Data:** Upgrade records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/testing.ts` (`new`).
- **Dependencies:** DISC-286, PLAT-502, PLAT-503, PLAT-504.
- **Acceptance:**
  - [ ] Upgrades never strand data.
- **Test plan:** Version-pair upgrade matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-296 Field telemetry review before rollout

- **Parent / sub-features:** LSYN-167.
- **What it does:** Deciding from incomplete data.
- **Rules and edge cases:**
  1. Rollout gates name their metrics and thresholds per LSYN-167 (new rule).
  2. Missing telemetry pauses rollout expansion, never waves it through (new rule).
  3. Telemetry review includes opt-out-adjusted confidence notes (aligns with LSYN-144) (new rule).
  4. Gate decisions record with the data snapshot (new rule).
- **Data:** Gate records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/testing.ts` (`new`).
- **Dependencies:** LSYN-144, LSYN-167.
- **Acceptance:**
  - [ ] Rollouts never expand on blind spots.
- **Test plan:** Gate simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-297 Regression reproduction library

- **Parent / sub-features:** 20-testing-hooks.
- **What it does:** Remembering how past bugs happened.
- **Rules and edge cases:**
  1. Every fixed sync bug gets a repro in the library (aligns with 20-testing-hooks) (new rule).
  2. Repros run in CI, not only on demand (new rule).
  3. Repros document the network and device conditions needed (new rule).
  4. Flaky repros quarantine with an owner until fixed (new rule).
- **Data:** Repro library.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/testing.ts` (`new`).
- **Dependencies:** DISC-088.
- **Acceptance:**
  - [ ] Old bugs stay dead.
- **Test plan:** Library CI runs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-298 Beta cohort for local sync

- **Parent / sub-features:** 36-rollout.
- **What it does:** Early exposure of sync changes.
- **Rules and edge cases:**
  1. Sync-affecting changes route to the beta cohort first per 36-rollout (new rule).
  2. Beta pairing compatibility spans beta and stable within the window per DISC-286 (new rule).
  3. Beta feedback for sync issues routes per PLAT-796 in folder 25 (new rule).
  4. Beta metrics compare against stable baselines per DISC-296 (new rule).
- **Data:** Cohort records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/testing.ts` (`new`).
- **Dependencies:** DISC-286, DISC-296, PLAT-796.
- **Acceptance:**
  - [ ] Sync changes prove out in beta.
- **Test plan:** Cohort protocol.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-299 Release sign-off completeness

- **Parent / sub-features:** 37-release-testing.
- **What it does:** Knowing a release is actually ready.
- **Rules and edge cases:**
  1. Sign-off requires matrix, soak, security and upgrade sections complete (aligns with DISC-088, LSYN-075, DISC-089, DISC-295) (new rule).
  2. Waivers record with owner, reason and expiry (aligns with LSYN-167) (new rule).
  3. The sign-off record links from the release notes (new rule).
  4. Incomplete sign-off blocks the release mechanically (new rule).
- **Data:** Sign-off record.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `docs/` release process (`unknown`).
- **Dependencies:** DISC-088, DISC-089, LSYN-075, LSYN-167, DISC-295.
- **Acceptance:**
  - [ ] Releases never ship on vibes.
- **Test plan:** Sign-off audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
