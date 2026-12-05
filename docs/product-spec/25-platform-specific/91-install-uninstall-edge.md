# 25. Platform: install and uninstall edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per install failure mode. Basics live in 30-install-and-uninstall (PLAT-340..343); these entries cover partial installs, interrupted updates, uninstall residue and side-by-side conflicts.

### PLAT-858 Partial and interrupted installs

- **Parent / sub-features:** 30-install-and-uninstall.
- **What it does:** Installs dying midway.
- **Rules and edge cases:**
  1. Interrupted installs resume or roll back per platform installer rules (new rule).
  2. Partial states detect on next launch with a repair offer (new rule).
  3. Install size budgets per PLAT-340 include post-install footprint (new rule).
  4. Install failures report a typed reason, never a generic failure (new rule).
- **Data:** Install state.
- **API and events:** None.
- **UI:** Repair offer.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-340.
- **Acceptance:**
  - [ ] Interruption never leaves a broken app.
- **Test plan:** Interruption matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Offer localized.

### PLAT-859 First-run experience divergence

- **Parent / sub-features:** PLAT-341.
- **What it does:** First run differing per install path.
- **Rules and edge cases:**
  1. Store installs, sideloads and enterprise installs share one first-run contract per PLAT-341 (new rule).
  2. Path-specific steps (permissions, sign-in) adapt without changing the contract (new rule).
  3. First-run completion records per path for funnel analysis (aligns with PLAT-785 boundaries) (new rule).
  4. First-run regressions test per install path (new rule).
- **Data:** Funnel records.
- **API and events:** None.
- **UI:** First-run flow.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-341, PLAT-785.
- **Acceptance:**
  - [ ] Every path reaches the same working state.
- **Test plan:** Path matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Flow localized.

### PLAT-860 Uninstall residue policy

- **Parent / sub-features:** PLAT-342.
- **What it does:** What stays after uninstall.
- **Rules and edge cases:**
  1. Residue rules per platform document per PLAT-342 (new rule).
  2. User data retention choices present at uninstall where the platform allows (new rule).
  3. Credentials remove per PLAT-263 rules regardless of retention choice (new rule).
  4. Reinstall after full cleanup behaves as first install (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Retention choice.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-263, PLAT-342.
- **Acceptance:**
  - [ ] Residue matches the documented policy.
- **Test plan:** Uninstall audit per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Choice localized.

### PLAT-861 Side-by-side install conflicts

- **Parent / sub-features:** PLAT-343.
- **What it does:** Stable and beta on one machine.
- **Rules and edge cases:**
  1. Side-by-side installs isolate data per PLAT-343 (new rule).
  2. Shared resources (URL scheme, file associations) follow the documented owner rules (aligns with PLAT-048) (new rule).
  3. Sync between side-by-side installs of the same account is supported per folder 26 multi-instance rules (aligns with DISC-263) (new rule).
  4. Conflicts log with both install identities (new rule).
- **Data:** Install identities.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-048, PLAT-343, DISC-263.
- **Acceptance:**
  - [ ] Side-by-side never cross-contaminates.
- **Test plan:** Dual-install tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-862 Store review install constraints

- **Parent / sub-features:** PLAT-103.
- **What it does:** Store rules shaping the install.
- **Rules and edge cases:**
  1. Install-time behaviors comply with each store's rules per PLAT-103 (new rule).
  2. Downloadable code and self-updaters follow store policy per PLAT-657 compliance rules (new rule).
  3. Store-specific install variants document their differences (aligns with PLAT-812) (new rule).
  4. Policy changes track per PLAT-847-class watch rules (new rule).
- **Data:** Policy records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-103, PLAT-657, PLAT-812.
- **Acceptance:**
  - [ ] Installs never violate store policy.
- **Test plan:** Policy audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-863 Downgrade install handling

- **Parent / sub-features:** PLAT-504.
- **What it does:** Installing an older version over a newer one.
- **Rules and edge cases:**
  1. Downgrades detect and follow the PLAT-852 rollback rules (new rule).
  2. Incompatible-data warnings show before the downgrade completes where possible (new rule).
  3. Store-delivered downgrades are impossible; sideload downgrades warn (new rule).
  4. Downgrade events record for support (new rule).
- **Data:** Version records.
- **API and events:** None.
- **UI:** Warning.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-504, PLAT-852.
- **Acceptance:**
  - [ ] Downgrades never silently corrupt data.
- **Test plan:** Downgrade matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Warning localized.

### PLAT-864 Enterprise deployment installs

- **Parent / sub-features:** 23-enterprise-policy.
- **What it does:** MDM-pushed installs.
- **Rules and edge cases:**
  1. Managed installs skip consumer first-run steps per policy per PLAT-341 (new rule).
  2. Pre-configuration via managed settings documents per PLAT-625 (new rule).
  3. Install failure reporting reaches the admin channel (new rule).
  4. Managed uninstall follows policy per PLAT-860 rules (new rule).
- **Data:** Deployment records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-341, PLAT-625, PLAT-860.
- **Acceptance:**
  - [ ] Fleet installs behave predictably.
- **Test plan:** MDM test environment.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-865 Install integrity verification

- **Parent / sub-features:** 18-signing-and-distribution.
- **What it does:** Knowing the installed bits are ours.
- **Rules and edge cases:**
  1. Signature verification status surfaces in diagnostics (aligns with PLAT-650) (new rule).
  2. Tampered installs refuse to run with a typed error (new rule).
  3. Integrity failures report through the security channel per DISC-294 in folder 26 (new rule).
  4. Verification rules document per platform per 18-signing-and-distribution (new rule).
- **Data:** Integrity records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-650, DISC-294.
- **Acceptance:**
  - [ ] Tampered builds never run silently.
- **Test plan:** Tamper tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
