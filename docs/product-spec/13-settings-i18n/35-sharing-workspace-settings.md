# 13.35 Sharing and workspace settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WSH-001, WSH-002, WSH-003, WSH-004, WSH-005, WSH-006. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WSH-001 Default share role

- **Parent / sub-features:** ARE-008.
- **What it does:** the user sets the default role offered when sharing: viewer (default), editor, or remember-last-per-workspace.
- **Rules and edge cases:**
  1. The default preselects in the share sheet; changing per share is one step.
  2. Remember-last stores per workspace, never globally.
  3. The share sheet always states what the role can do in plain words before sending.
  4. Defaults never widen an existing member's role.
- **Data:** Role preference values.
- **API and events:** Share routes (existing).
- **UI:** Share sheet defaults.
- **Repo placement:** Share area; settings.
- **Dependencies:** ARE-008.
- **Acceptance:**
  - [ ] A shared item uses the preselected role unless changed (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (share modules verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Role descriptions are catalog entries.

### WSH-002 Link expiry defaults

- **Parent / sub-features:** ARE-191.
- **What it does:** the user sets the default expiry for share links: 7 days (default), 30 days, or no expiry with a warning.
- **Rules and edge cases:**
  1. No-expiry links show the standing warning and count in the privacy dashboard (PER-006).
  2. The default preselects in link creation; per-link override stays.
  3. Expiring a link early is one action from the link list.
  4. The link list shows all active links with their expiry and use counts.
- **Data:** Link preference; link rows (ARE-191).
- **API and events:** Share routes.
- **UI:** Link defaults; link list.
- **Repo placement:** Share area; settings.
- **Dependencies:** ARE-191, PER-006, WSH-001.
- **Acceptance:**
  - [ ] The list shows every active link with its expiry (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (share modules verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates per FMT-004.

### WSH-003 Incoming share handling

- **Parent / sub-features:** WSH-001.
- **What it does:** the user sets how incoming shares behave: ask each time (default), auto-accept from chosen contacts, or auto-decline from unknown accounts.
- **Rules and edge cases:**
  1. Auto-accept lists the trusted contacts explicitly; the list edits here.
  2. Auto-decline never tells the sender more than a plain declined state.
  3. Every incoming share, accepted or not, lists in a history with its decision.
  4. Ask-each-time shares wait as pending with a 14-day expiry (`proposal`).
- **Data:** Handling preferences; share history rows.
- **API and events:** Share routes.
- **UI:** Handling picker; trusted list; history.
- **Repo placement:** Share area; settings.
- **Dependencies:** ARE-008, WSH-001.
- **Acceptance:**
  - [ ] A pending share expires after the window (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (share modules verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### WSH-004 Workspace notification preferences

- **Parent / sub-features:** NTF-057.
- **What it does:** per workspace, the user tunes which share events notify: new shares, updates (ARE-192), member joins.
- **Rules and edge cases:**
  1. Each event type toggles per workspace; the global channel settings (NTF block) still apply on top.
  2. The defaults screen sets the starting state for future workspaces.
  3. Digest choice per workspace: real-time or daily digest (ARE-161 mechanics).
  4. Muted workspaces still show badges in-app.
- **Data:** Per-workspace notification rows.
- **API and events:** Notification-center (existing).
- **UI:** Workspace notification matrix.
- **Repo placement:** Share area; notification-center; settings.
- **Dependencies:** ARE-161, ARE-192, NTF-052, NTF-057.
- **Acceptance:**
  - [ ] A muted event type sends nothing (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (notification-center verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Event names are catalog entries.

### WSH-005 Leaving and archiving workspaces

- **Parent / sub-features:** WSH-001.
- **What it does:** the user leaves a workspace with a clear statement of what happens to their copies, or archives it to hide without leaving.
- **Rules and edge cases:**
  1. Leaving states per content type: tracked exam copies freeze per ARE-194, own content stays owned, workspace content access ends.
  2. Archiving hides the workspace from lists and notifications; unarchiving restores.
  3. The owner cannot leave without transferring ownership or closing the workspace; the flow names this.
  4. The action logs in the user's share history (WSH-003).
- **Data:** Membership state rows.
- **API and events:** Workspace routes.
- **UI:** Leave and archive flows.
- **Repo placement:** Share area; workspaces.
- **Dependencies:** ARE-194, WSH-001, WSH-003.
- **Acceptance:**
  - [ ] An owner leave attempt without transfer refuses with the named reason (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Flow strings are catalog entries.

### WSH-006 Share surface privacy sweep

- **Parent / sub-features:** PER-006.
- **What it does:** one screen lists everything currently shared by the user, grouped by workspace, with bulk revoke.
- **Rules and edge cases:**
  1. The list covers links, exam shares (ARE-191), blueprint shares (ARE-223) and workspace memberships.
  2. Bulk revoke asks once and lists what each item's revocation does (ARE-194 rules).
  3. The screen sorts by last activity so stale shares surface.
  4. The privacy dashboard (PER-006) links here.
- **Data:** Share rows across types.
- **API and events:** Share routes.
- **UI:** Share sweep screen.
- **Repo placement:** Share area; settings.
- **Dependencies:** ARE-191, ARE-194, ARE-223, PER-006, WSH-002.
- **Acceptance:**
  - [ ] Bulk revoke applies per-item rules (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (share modules verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
