# 25. Platform specific: enterprise policy edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per policy failure mode. Policy basics live in 23-enterprise-policy; these entries cover malformed policy, conflicts, mid-session changes and removal.

### PLAT-618 Malformed policy values

- **Parent / sub-features:** 23-enterprise-policy.
- **What it does:** MDM pushing broken policy.
- **Rules and edge cases:**
  1. Malformed policy values are ignored with a log line; the last good value stays (aligns with PLAT-271 rule) (new rule).
  2. Type mismatches (string where a number belongs) count as malformed (new rule).
  3. Unknown policy keys are ignored silently (new rule).
  4. A diagnostics entry lists the rejected keys and values, redacted per LSYN-146 (new rule).
- **Data:** Policy rejection log.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared policy layer (`unknown`).
- **Dependencies:** PLAT-271.
- **Acceptance:**
  - [ ] Bad policy never applies or crashes.
- **Test plan:** Malformed policy corpus.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-619 Conflicting policy sources

- **Parent / sub-features:** PLAT-618.
- **What it does:** Multiple MDM layers disagreeing.
- **Rules and edge cases:**
  1. Platform precedence rules apply (user versus device versus cloud policy); the app does not invent its own (unverified per platform) (new rule).
  2. Conflicts resolve to the more restrictive value when precedence is ambiguous (new rule).
  3. Conflict state logs for diagnostics (new rule).
  4. Admins get documentation listing effective-value resolution (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared policy layer (`unknown`).
- **Dependencies:** PLAT-618.
- **Acceptance:**
  - [ ] Ambiguity always resolves restrictive.
- **Test plan:** Conflicting profile matrix.
- **Sources:** Platform precedence unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Admin docs translated on demand.

### PLAT-620 Policy changes mid-session

- **Parent / sub-features:** PLAT-618.
- **What it does:** Policy arriving while the app runs.
- **Rules and edge cases:**
  1. Policy changes apply live where safe; session-disrupting policies (sign-out enforcement) apply at the next safe boundary (new rule).
  2. Users see a managed-setting notice when a visible setting locks (aligns with LSYN-139) (new rule).
  3. Sync policy changes (for example disabling local sync) drain sessions per LSYN-142 semantics (new rule).
  4. Policy application events log with policy keys only (new rule).
- **Data:** Policy state.
- **API and events:** Policy change events.
- **UI:** Managed-setting notice.
- **Repo placement:** Shared policy layer (`unknown`).
- **Dependencies:** LSYN-139, LSYN-142, PLAT-618.
- **Acceptance:**
  - [ ] Mid-session changes never strand work.
- **Test plan:** Live policy push simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-621 Policy on personal devices

- **Parent / sub-features:** PLAT-618.
- **What it does:** BYOD work-profile scenarios.
- **Rules and edge cases:**
  1. Work-profile policy applies only inside the profile; personal app instances are untouched (aligns with 40-android-oem-variants work-profile rules) (new rule).
  2. The app never reads personal-area data to satisfy policy (new rule).
  3. Cross-profile sharing follows the OS share rules; the app adds none (new rule).
  4. Profile removal wipes only the work instance's data (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform policy layers (`unknown`).
- **Dependencies:** PLAT-618.
- **Acceptance:**
  - [ ] Personal data never enters policy scope.
- **Test plan:** Work profile test rigs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-622 Policy audit logging

- **Parent / sub-features:** PLAT-618.
- **What it does:** Recording what policy did.
- **Rules and edge cases:**
  1. Policy reads, applications and rejections log locally with timestamps (new rule).
  2. Audit logs are exportable per the diagnostics rules (26-crash-and-diagnostics-platform) (new rule).
  3. Audit retention follows 23-data-lifecycle in folder 26 (new rule).
  4. Audit entries redact per LSYN-146 (new rule).
- **Data:** Audit log.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared policy layer (`unknown`).
- **Dependencies:** LSYN-146, PLAT-618.
- **Acceptance:**
  - [ ] Every policy application is traceable.
- **Test plan:** Audit log review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-623 Policy removal and unenrollment

- **Parent / sub-features:** PLAT-618.
- **What it does:** Device leaving management.
- **Rules and edge cases:**
  1. Unenrollment removes policy locks without changing user-set values (aligns with LSYN-139 rule 3) (new rule).
  2. Policy-forced settings revert to defaults only where policy had set them and the user never chose (aligns with LSYN-138) (new rule).
  3. Wipe-on-unenroll policy follows the platform and is documented (unverified per platform) (new rule).
  4. Post-unenrollment state verifies in the revalidation sweep (PLAT-502) (new rule).
- **Data:** Policy state.
- **API and events:** Unenrollment events.
- **UI:** None.
- **Repo placement:** Shared policy layer (`unknown`).
- **Dependencies:** LSYN-138, LSYN-139, PLAT-502, PLAT-618.
- **Acceptance:**
  - [ ] Unenrollment leaves a coherent settings state.
- **Test plan:** Unenroll simulation.
- **Sources:** Wipe behavior unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-624 Policy for local sync specifically

- **Parent / sub-features:** PLAT-620.
- **What it does:** The local-sync-specific policy surface.
- **Rules and edge cases:**
  1. Policies can disable local sync, restrict it to managed networks, or require it off on metered links (new rule).
  2. Disabling local sync drains sessions per LSYN-142 and disables discovery (new rule).
  3. Network restriction policies name their matching rules in admin documentation (new rule).
  4. Policy-disabled sync shows the managed-setting notice per PLAT-620 (new rule).
- **Data:** Sync policy state.
- **API and events:** None.
- **UI:** Managed notice.
- **Repo placement:** Shared policy layer (`unknown`).
- **Dependencies:** LSYN-142, PLAT-620.
- **Acceptance:**
  - [ ] Sync policies enforce and explain.
- **Test plan:** Policy matrix for sync.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-625 Policy documentation for admins

- **Parent / sub-features:** PLAT-618.
- **What it does:** The admin-facing policy reference.
- **Rules and edge cases:**
  1. Every policy key is documented with type, default, platform availability and behavior (new rule).
  2. Documentation versions with the app; removed keys list as removed (new rule).
  3. Example profiles for major MDM systems ship in docs (new rule).
  4. Documentation review is part of the release checklist (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Documentation (`unknown`).
- **Dependencies:** PLAT-618.
- **Acceptance:**
  - [ ] Every shipped key is documented.
- **Test plan:** Doc audit per release.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Admin docs in English; UI notices localized.
