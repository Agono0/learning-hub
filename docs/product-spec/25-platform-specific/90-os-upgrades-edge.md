# 25. Platform: OS upgrade edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per OS-upgrade failure mode. Basics live in 46-os-upgrades (PLAT-496..505); these entries cover revalidation scope, data format drift, rollback reality and beta watch operations.

### PLAT-850 Revalidation sweep scope

- **Parent / sub-features:** 46-os-upgrades.
- **What it does:** What the post-upgrade sweep checks.
- **Rules and edge cases:**
  1. The sweep covers permissions, integrations, background tasks and data integrity (aligns with PLAT-502) (new rule).
  2. Each check names its fix path (new rule).
  3. Sweep results record per upgrade (new rule).
  4. Sweep failures surface one consolidated notice, not many (aligns with DISC-304 in folder 26) (new rule).
- **Data:** Sweep records.
- **API and events:** None.
- **UI:** Consolidated notice.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-502, DISC-304.
- **Acceptance:**
  - [ ] Upgrades never silently break features.
- **Test plan:** Upgrade simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-851 Data format compatibility windows

- **Parent / sub-features:** PLAT-503.
- **What it does:** How far back and forward data reads.
- **Rules and edge cases:**
  1. Read compatibility spans the supported version window per PLAT-503 (new rule).
  2. Write compatibility never exceeds what the oldest supported peer reads (aligns with LSYN-202 in folder 26) (new rule).
  3. Format changes ship with migration tests per DISC-295 in folder 26 (new rule).
  4. Window edges document in the upgrade policy (new rule).
- **Data:** Format records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-503, LSYN-202, DISC-295.
- **Acceptance:**
  - [ ] Data never strands between versions.
- **Test plan:** Format matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-852 Rollback reality per platform

- **Parent / sub-features:** PLAT-504.
- **What it does:** What rolling back actually means.
- **Rules and edge cases:**
  1. Rollback support per platform documents honestly per PLAT-504 (new rule).
  2. Data written by a newer version marks its minimum reader version (aligns with PLAT-851) (new rule).
  3. Rollback with incompatible data offers export-first guidance (new rule).
  4. Rollback tests join the upgrade matrix per DISC-295 (new rule).
- **Data:** Version marks.
- **API and events:** None.
- **UI:** Guidance.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-504, PLAT-851, DISC-295.
- **Acceptance:**
  - [ ] Rollback never corrupts data.
- **Test plan:** Rollback matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### PLAT-853 Beta watch operations

- **Parent / sub-features:** PLAT-505.
- **What it does:** Running the OS beta watch.
- **Rules and edge cases:**
  1. Beta findings triage weekly during beta seasons per PLAT-505 (new rule).
  2. Findings affecting sync escalate per DISC-298 in folder 26 (new rule).
  3. GM verification checklists run per platform (aligns with PLAT-823) (new rule).
  4. Watch ownership assigns per release (new rule).
- **Data:** Watch records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `docs/` beta watch (`unknown`).
- **Dependencies:** PLAT-505, PLAT-823, DISC-298.
- **Acceptance:**
  - [ ] Beta seasons never catch us asleep.
- **Test plan:** Watch protocol review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-854 Upgrade communication to users

- **Parent / sub-features:** 46-os-upgrades.
- **What it does:** What we tell users around OS upgrades.
- **Rules and edge cases:**
  1. Known-issue notes publish per OS release (new rule).
  2. Compatibility statements cite tested versions per DISC-311 in folder 26 (new rule).
  3. In-app notices for breaking OS changes follow PLAT-149-style fatigue rules (new rule).
  4. Communication reviews per OS release cycle (new rule).
- **Data:** Notice records.
- **API and events:** None.
- **UI:** Notices.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-149, DISC-311.
- **Acceptance:**
  - [ ] Users hear about real issues, not noise.
- **Test plan:** Notice review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notices localized.

### PLAT-855 Upgrade-induced permission resets

- **Parent / sub-features:** PLAT-498, PLAT-499.
- **What it does:** Permissions resetting on OS upgrade.
- **Rules and edge cases:**
  1. Reset detection follows PLAT-498 and PLAT-499 per platform (new rule).
  2. Re-grant flows follow DISC-302 in folder 26 (new rule).
  3. Reset patterns record per OS version for prediction (new rule).
  4. Expected resets pre-announce where known (aligns with PLAT-854) (new rule).
- **Data:** Reset records.
- **API and events:** None.
- **UI:** Re-grant flow.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-498, PLAT-499, DISC-302, PLAT-854.
- **Acceptance:**
  - [ ] Resets restore with minimal friction.
- **Test plan:** Reset simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Flow localized.

### PLAT-856 Feature update survival on Windows

- **Parent / sub-features:** PLAT-496.
- **What it does:** Semiannual feature updates.
- **Rules and edge cases:**
  1. Survival checks follow PLAT-496 with the PLAT-850 sweep (new rule).
  2. Known per-update issues record per update id (new rule).
  3. Deferral guidance for managed devices documents per PLAT-625 (new rule).
  4. Update-day monitoring watches support channels (new rule).
- **Data:** Update records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** PLAT-496, PLAT-625, PLAT-850.
- **Acceptance:**
  - [ ] Feature updates never silently break sync.
- **Test plan:** Update simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-857 Upgrade metrics and learning

- **Parent / sub-features:** 46-os-upgrades.
- **What it does:** Getting better at upgrades over time.
- **Rules and edge cases:**
  1. Post-upgrade failure rates track per OS version (aligns with PLAT-591 honesty rules) (new rule).
  2. Repeat failure classes feed the test matrix per DISC-297 in folder 26 (new rule).
  3. Upgrade retrospectives record per OS release (new rule).
  4. Metrics follow opt-out rules per LSYN-144 in folder 26 (new rule).
- **Data:** Upgrade metrics.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `docs/` upgrade records (`unknown`).
- **Dependencies:** PLAT-591, LSYN-144, DISC-297.
- **Acceptance:**
  - [ ] Each upgrade season goes better than the last.
- **Test plan:** Metrics review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
