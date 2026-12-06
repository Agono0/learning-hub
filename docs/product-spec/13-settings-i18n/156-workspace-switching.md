# 13.156 Workspace switching (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WSP-001, WSP-002, WSP-003, WSP-004, WSP-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WSP block: how the learner moves between workspaces (classes, study groups) and per-workspace display memory. Workspace mechanics live in the exams lane; this file covers settings-surface behavior. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WSP-001 Workspace switcher surface

- **Parent / sub-features:** Parent surface: Settings -> Workspaces.
- **What it does:** the workspace switcher lists the learner's workspaces with activity summaries; the learner chooses the sort order and what the summary shows.
- **Rules and edge cases:**
  1. Sort choices: recent activity, alphabetical, manual; default recent activity.
  2. Summary choices toggle: unread counts, next window time, both or none; default both.
  3. The switcher marks the active workspace and shows its role for the learner (member, teacher, owner).
  4. Sort and summary choices persist per device.
  5. The switcher never shows workspace content previews, only metadata, stated.
- **Data:** Per-device switcher flags.
- **API and events:** Workspace routes.
- **UI:** Switcher surface.
- **Repo placement:** Settings -> Workspaces; app menu.
- **Dependencies:** MDE-001, SBR-002.
- **Acceptance:**
  - [ ] Metadata-only summaries (code review check).
  - [ ] Persisted choices (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Workspace names render per their own locale; chrome localizes.

### WSP-002 Per-workspace display memory

- **Parent / sub-features:** Parent surface: Settings -> Workspaces.
- **What it does:** each workspace remembers the learner's last view within it (section, filter state) and restores on switch; the memory toggles per workspace.
- **Rules and edge cases:**
  1. The default remembers; toggling off per workspace returns to that workspace's home each time.
  2. Memory is per device, never synced.
  3. Memory clears on workspace policy changes that invalidate the view (removed section), falling back silently.
  4. The toggle lists on the workspace's own settings row, not buried globally.
  5. The docs state memory is convenience data, safe to lose.
- **Data:** Per-device per-workspace memory flags.
- **API and events:** Local persistence.
- **UI:** Memory toggles.
- **Repo placement:** Settings -> Workspaces.
- **Dependencies:** WSP-001, WND-002.
- **Acceptance:**
  - [ ] Per-workspace scoping (unit test).
  - [ ] Silent fallback (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### WSP-003 Workspace notification routing

- **Parent / sub-features:** Parent surface: Settings -> Workspaces.
- **What it does:** notification settings override per workspace: the learner mutes or customizes channels per workspace on top of global rules.
- **Rules and edge cases:**
  1. Per-workspace overrides list on the workspace's settings row with a clear inheritance note (what the global setting is).
  2. Overrides never exceed what the global rules allow for critical types (ARE-613): critical delivery can be narrowed only where the global setting permits.
  3. Resetting to global is one action per workspace.
  4. Overrides persist per device with a sync opt-in under Sync settings.
  5. The override state shows in the switcher summary when muted.
- **Data:** Per-workspace override rows.
- **API and events:** Workspace routes; notification routes.
- **UI:** Override editor.
- **Repo placement:** Settings -> Workspaces; Settings -> Notifications.
- **Dependencies:** ARE-613, NCH-001, SYN-001.
- **Acceptance:**
  - [ ] Inheritance note accuracy (UI test).
  - [ ] Critical-type floor (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### WSP-004 Leaving and archiving workspaces

- **Parent / sub-features:** Parent surface: Settings -> Workspaces.
- **What it does:** the learner leaves or archives workspaces from settings; both actions state their consequences with the export option offered first.
- **Rules and edge cases:**
  1. Leaving states what is lost (access, future notifications) and what stays (own exportable records), per ARE-476 rules.
  2. Archiving keeps membership but removes the workspace from the active switcher list; archived workspaces list under their own section.
  3. The export prompt (ARE-640) renders before the leave confirm.
  4. Both actions confirm with the workspace name typed or an explicit checkbox, per DLG rules.
  5. Rejoining an archived workspace is one action; rejoining after leaving requires a new invite, stated.
- **Data:** Membership state rows.
- **API and events:** Workspace routes.
- **UI:** Leave and archive flows.
- **Repo placement:** Settings -> Workspaces.
- **Dependencies:** ARE-476, ARE-640, DLG-002.
- **Acceptance:**
  - [ ] Export-before-leave (UI test).
  - [ ] Archive reversibility (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### WSP-005 Cross-workspace search scope

- **Parent / sub-features:** Parent surface: Settings -> Workspaces.
- **What it does:** search can scope to the active workspace or all workspaces; the learner sets the default and the scope control's position.
- **Rules and edge cases:**
  1. The default is active-workspace only; all-workspaces is opt-in per session or as the saved default.
  2. Results from other workspaces mark with the workspace name, always.
  3. The scope control renders in the search surface header, never buried in settings only.
  4. Locked or permission-limited records never appear regardless of scope (LCK rules).
  5. The choice persists per device.
- **Data:** Per-device scope default.
- **API and events:** Search routes under workspace permissions.
- **UI:** Scope control.
- **Repo placement:** Settings -> Workspaces; search surfaces.
- **Dependencies:** LCK-001, SRH-001, WSP-001.
- **Acceptance:**
  - [ ] Permission enforcement (handler test).
  - [ ] Workspace marking (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
