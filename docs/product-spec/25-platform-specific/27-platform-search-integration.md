# 25. Platform-specific: system search integration

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per system search surface. In-app search belongs to its own lane; these entries cover OS-level integration only.

### PLAT-310 iOS Spotlight integration

- **Parent / sub-features:** PLAT-020.
- **What it does:** Surfacing app content in iOS system search.
- **Rules and edge cases:**
  1. v1 scope decision: no Spotlight indexing; the data review needed to index user content into a system index is not done, and indexing is off until it is (scope rule).
  2. The app still registers its activity types so handoff-style "continue" suggestions can be added later without a permission change (new rule).
  3. When indexing is adopted later: only titles and due dates index, never bodies; deletion removes the index entry in the same transaction (new rule for the future toggle).
  4. Upgrading from a version that never indexed needs no cleanup step: there is nothing to remove, and no migration runs (new rule).
- **Data:** None in v1.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/ios` (`unknown`: confirm module path).
- **Dependencies:** PLAT-204.
- **Acceptance:**
  - [ ] No user content enters any system index in v1.
- **Test plan:** System search audit on a device.
- **Sources:** Our scope decision.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-311 Windows Search integration

- **Parent / sub-features:** PLAT-040.
- **What it does:** Surfacing app content in Windows Search.
- **Rules and edge cases:**
  1. v1: no Windows Search protocol handler; user content stays out of the system index (scope rule, mirrors PLAT-310).
  2. The app registers for its own file types for export double-click only (none in v1 per PLAT-203 rule 1).
  3. A future integration follows the same minimization rules as PLAT-310 rule 3 (new rule).
  4. Upgrading from a version without the handler needs no registry cleanup; nothing was ever registered (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` (existing).
- **Dependencies:** PLAT-203.
- **Acceptance:**
  - [ ] No protocol handler ships in v1.
- **Test plan:** System index audit.
- **Sources:** Our scope decision.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-312 Android App Search and system search

- **Parent / sub-features:** PLAT-001.
- **What it does:** Surfacing app content in Android system surfaces.
- **Rules and edge cases:**
  1. v1: no App Search indexing and no slice providers; same scope rule as PLAT-310 (scope rule).
  2. App shortcuts (PLAT-212) are the only system surface; they carry static labels only (PLAT-212 rule 3).
  3. A future integration follows PLAT-310 rule 3 minimization (new rule).
  4. Upgrading from a version without indexing needs no index cleanup; nothing was ever indexed (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/android` (`unknown`: confirm module path).
- **Dependencies:** PLAT-212.
- **Acceptance:**
  - [ ] No user content enters system surfaces in v1.
- **Test plan:** System surface audit.
- **Sources:** Our scope decision.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-313 macOS Spotlight integration

- **Parent / sub-features:** PLAT-060.
- **What it does:** Surfacing app content in macOS system search.
- **Rules and edge cases:**
  1. v1: no Spotlight importer or Core Spotlight indexing; same scope rule as PLAT-310 (scope rule).
  2. Exported files are ordinary files and index naturally by the OS with no app involvement; the app neither helps nor hinders that (new rule).
  3. A future integration follows PLAT-310 rule 3 minimization (new rule).
  4. Upgrading from a version without an importer needs no importer cleanup; nothing was ever registered (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` (existing).
- **Dependencies:** PLAT-245.
- **Acceptance:**
  - [ ] No app-driven indexing ships in v1.
- **Test plan:** System search audit.
- **Sources:** Our scope decision.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
