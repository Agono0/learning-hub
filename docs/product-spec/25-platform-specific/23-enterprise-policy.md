# 25. Platform-specific: enterprise and managed devices

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per managed-device concern. Update pausing under enterprise policy is PLAT-122; these entries cover the rest.

### PLAT-270 Managed device detection

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** Detecting and reacting to mobile device management.
- **Rules and edge cases:**
  1. The app reads managed configuration where the platform provides it (Android managed config, iOS managed app config; exact keys defined at implementation, unverified) (new rule).
  2. Detection never blocks the app; it only enables the policy-controlled behaviors in PLAT-272 (new rule).
  3. A managed device shows a small "managed by your organization" line in settings (new rule).
  4. The app never attempts to detect or evade specific MDM vendors (new rule).
- **Data:** Managed flag in memory.
- **API and events:** None.
- **UI:** Settings line.
- **Repo placement:** `apps/android`, `apps/ios` (`unknown`: confirm module paths).
- **Dependencies:** PLAT-272.
- **Acceptance:**
  - [ ] Managed devices show the settings line.
  - [ ] Detection never blocks usage.
- **Test plan:** Managed-config simulation.
- **Sources:** Platform managed-config conventions; keys unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings line localized.

### PLAT-271 Managed update policy on desktop

- **Parent / sub-features:** PLAT-122, PLAT-120.
- **What it does:** Enterprise control of desktop updates beyond the pause flag.
- **Rules and edge cases:**
  1. A managed deployment can pin the update channel (stable only) and pause updates entirely (PLAT-122); both states are visible in the updater UI with the policy named (aligns with PLAT-156 rule 4).
  2. Policy changes apply at the next update check; no app restart needed (new rule).
  3. A pinned channel never receives beta builds even if the user opts in (new rule).
  4. Policy values are read at startup and on change; malformed policy values are ignored with a log line and never applied (new rule).
- **Data:** Policy state in the store.
- **API and events:** Updater events.
- **UI:** Updater status.
- **Repo placement:** `apps/native/src-tauri/src/update.rs` (existing, extend).
- **Dependencies:** PLAT-120, PLAT-122.
- **Acceptance:**
  - [ ] Pinned channels refuse beta builds.
  - [ ] Policy applies without restart.
- **Test plan:** Policy simulation tests.
- **Sources:** Repo anchor `update.rs` (existing); rules ours.
- **Baseline:** [x] Pause flag exists; [ ] channel pinning new.
- **Arabic and RTL:** Status copy localized.

### PLAT-272 Policy-controlled features

- **Parent / sub-features:** PLAT-270.
- **What it does:** Features an organization can turn off.
- **Rules and edge cases:**
  1. v1 policy switches: local discovery and sync (folder 26), export (PLAT-245), diagnostics export (LSYN-040); each is independently controllable (proposal set).
  2. A disabled feature hides its UI entry points and refuses its code paths; hiding alone is not enforcement (new rule).
  3. Existing data created with a feature stays readable when the feature is disabled; disabling never deletes (new rule).
  4. The settings show each disabled feature with "disabled by your organization" copy (new rule).
- **Data:** Policy flags per device (`new`).
- **API and events:** None.
- **UI:** Settings states.
- **Repo placement:** Policy evaluation layer (`new`), settings UI (`unknown`: confirm route).
- **Dependencies:** PLAT-270, LSYN-040, PLAT-245.
- **Acceptance:**
  - [ ] Disabled features refuse code paths, not just UI.
  - [ ] Existing data stays readable.
- **Test plan:** Policy matrix tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Policy copy localized.

### PLAT-273 Enterprise audit expectations

- **Parent / sub-features:** PLAT-270, LSYN-039.
- **What it does:** What the app provides for organizational audit needs.
- **Rules and edge cases:**
  1. v1 provides the local diagnostics export (LSYN-040) and nothing else: no remote audit feed, no telemetry to the organization (scope rule).
  2. The app never sends data to an organization-controlled endpoint in v1 (new rule).
  3. Managed devices get the same redaction rules as personal devices; management never weakens DISC-016 (new rule).
  4. When an organization asks for more than the export, the documented answer is the same as for any user: the diagnostics export is the boundary (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** None new.
- **Dependencies:** LSYN-039, LSYN-040, DISC-016.
- **Acceptance:**
  - [ ] No organization-bound network call exists in v1.
- **Test plan:** Network audit on a managed-config build.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
