# 13.123 Workspace presence display settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PRS-001, PRS-002, PRS-003, PRS-004, PRS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PRS-001 Presence scope and defaults

- **Parent / sub-features:** PFL-001.
- **What it does:** presence (online, editing-this) shows only inside workspaces the learner belongs to, default on for teachers, opt-in for members.
- **Rules and edge cases:**
  1. The scope statement lists exactly where presence appears (editor cursors, co-teacher list).
  2. Member default is off; the toggle states what others see when on (name and area, never activity detail).
  3. The setting is per workspace.
  4. Presence never shows outside workspaces, stated.
  5. The choice syncs per account per workspace.
- **Data:** Presence prefs per workspace.
- **API and events:** Workspace routes; sync presence.
- **UI:** Presence settings.
- **Repo placement:** Settings; workspaces.
- **Dependencies:** ARE-289, ARE-422, PFL-001.
- **Acceptance:**
  - [ ] Defaults correct (unit test).
  - [ ] Scope honored (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PRS-002 Presence freshness honesty

- **Parent / sub-features:** PRS-001.
- **What it does:** presence states show their freshness (active now, active recently) with the timing buckets documented.
- **Rules and edge cases:**
  1. Buckets (now under 2 minutes, recently under 15, else hidden) list in the docs.
  2. Stale presence clears; no surface shows frozen presence as live.
  3. Offline periods show as absent, never as last-seen timestamps, stated.
  4. The sync heartbeat source of presence (verified crypto-sync) names in the technical note.
  5. Presence across devices of the same account merges, stated.
- **Data:** Presence state from sync.
- **API and events:** Sync engine.
- **UI:** Presence indicators.
- **Repo placement:** Workspaces.
- **Dependencies:** PRS-001, SYN-001.
- **Acceptance:**
  - [ ] Buckets honored (unit test).
  - [ ] Stale clearing (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PRS-003 Invisible mode

- **Parent / sub-features:** PRS-001.
- **What it does:** a per-workspace invisible mode hides the learner's presence while keeping read access; the mode states what it cannot hide.
- **Rules and edge cases:**
  1. The cannot-hide list (edits attributed in history, comments) shows in the toggle copy.
  2. Invisible mode never affects audit trails (ARE-170); stated plainly.
  3. The mode toggles instantly and notes propagation delay honestly (next heartbeat).
  4. Teachers cannot require member presence; the workspace settings lack the control, stated.
  5. The mode is per workspace.
- **Data:** Invisible flag per workspace.
- **API and events:** Workspace routes.
- **UI:** Invisible toggle.
- **Repo placement:** Settings; workspaces.
- **Dependencies:** ARE-170, PRS-001, PRS-002.
- **Acceptance:**
  - [ ] Immediate effect (handler test).
  - [ ] Cannot-hide list present (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PRS-004 Editing collision notices

- **Parent / sub-features:** PRS-001.
- **What it does:** where two editors open the same item, both see a notice with the other's name and the conflict policy (SYN rules) linked.
- **Rules and edge cases:**
  1. The notice names the item and the other editor's display name.
  2. The notice never locks editing; it informs, per the sync conflict model.
  3. Dismissing the notice is per session per item.
  4. The notice exists in both locales.
  5. The collision log entries help support explain later conflicts (CFL block).
- **Data:** Collision notice state.
- **API and events:** Sync engine; workspace routes.
- **UI:** Collision notice.
- **Repo placement:** Editors; workspaces.
- **Dependencies:** ARE-422, CFL-001, PRS-001, SYN-001.
- **Acceptance:**
  - [ ] Notice renders for both editors (integration test).
  - [ ] No locking (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### PRS-005 Presence in diagnostics and exports

- **Parent / sub-features:** PRS-001.
- **What it does:** presence configuration appears in diagnostics; presence history never exists, stated, since presence is ephemeral by design.
- **Rules and edge cases:**
  1. Diagnostics include the per-workspace presence settings only (STG-005 scrub for identifiers).
  2. No presence log is kept or exportable; the design note says why (ephemerality).
  3. Workspace exports (ARE-370) never contain presence data.
  4. The settings screen links this entry's documentation for the common question.
  5. Copy states presence requires sync connectivity, not constant internet.
- **Data:** None beyond prefs.
- **API and events:** Diagnostics; export paths.
- **UI:** Docs links.
- **Repo placement:** Settings; advanced.
- **Dependencies:** ARE-370, PRS-001, STG-005.
- **Acceptance:**
  - [ ] No presence in exports (unit test).
  - [ ] Diagnostics scoped (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
