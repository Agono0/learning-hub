# 26. Local sync: rollout and adoption

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per rollout concern.

### LSYN-074 Feature flag and staged rollout

- **Parent / sub-features:** DISC-001.
- **What it does:** How local sync ships to users without a big-bang release.
- **Rules and edge cases:**
  1. The whole feature ships behind one build-time flag per platform plus a per-device setting (LSYN-021); the flag defaults off in the first release that contains the code (new rule).
  2. Rollout stages proposal: internal builds, then beta channel (PLAT-343), then stable; each stage runs at least one full week with diagnostics review (proposal).
  3. The flag is per platform: a platform that fails its stage gates does not block the others (new rule).
  4. Turning the flag off after release disables advertising, scanning and sessions cleanly; paired data stays intact for re-enable (new rule).
- **Data:** Flag state per build and device.
- **API and events:** None.
- **UI:** None new.
- **Repo placement:** Build config plus settings (LSYN-021).
- **Dependencies:** DISC-001, LSYN-021, PLAT-343.
- **Acceptance:**
  - [ ] Flag-off removes all discovery traffic (capture test).
  - [ ] Paired state survives a flag toggle.
- **Test plan:** Staged rollout checklist; flag-off capture test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-086 Upgrade notes for existing users

- **Parent / sub-features:** LSYN-074.
- **What it does:** What users of a pre-local-sync version see when the feature arrives.
- **Rules and edge cases:**
  1. The feature announcement appears once, in-app, after update; it explains local sync in one screen and links to settings (aligns with DISC-050) (new rule).
  2. Advertising stays off until the user opts in (LSYN-022 default); the upgrade itself changes no network behavior (new rule).
  3. Existing cloud-sync users keep their setup untouched; local sync is additive (aligns with LSYN-054).
  4. The announcement never reappears after dismissal, including across updates (new rule).
- **Data:** Announcement-dismissed flag per device (`new`).
- **API and events:** None.
- **UI:** Announcement card.
- **Repo placement:** UI layer (`unknown`: confirm location).
- **Dependencies:** DISC-050, LSYN-022, LSYN-054.
- **Acceptance:**
  - [ ] Upgrade changes no network behavior by default.
  - [ ] The announcement shows once ever.
- **Test plan:** Upgrade walkthrough from the previous version.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Announcement localized and reviewed.

### DISC-087 Rollback plan for the feature

- **Parent / sub-features:** LSYN-074.
- **What it does:** How the feature is withdrawn if a stage gate fails.
- **Rules and edge cases:**
  1. Rollback is the per-platform flag (LSYN-074); no data migration is needed to disable the feature because all pairing data is device-local and inert when off (aligns with LSYN-058) (new rule).
  2. A rollback leaves paired devices listed but inactive, with copy explaining the feature is temporarily unavailable (new rule).
  3. Re-enable after rollback resumes pairings without re-pairing (aligns with LSYN-074 rule 4).
  4. The decision and reason for any rollback are recorded in the spec history (new rule).
- **Data:** None new.
- **API and events:** None.
- **UI:** Unavailable state.
- **Repo placement:** As LSYN-074.
- **Dependencies:** LSYN-074, LSYN-058.
- **Acceptance:**
  - [ ] Rollback needs no migration.
  - [ ] Re-enable resumes pairings.
- **Test plan:** Rollback drill per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Unavailable copy localized.
