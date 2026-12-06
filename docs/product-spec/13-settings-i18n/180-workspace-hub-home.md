# 13.180 Workspace hub home composition (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HUB-001, HUB-002, HUB-003, HUB-004, HUB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HUB block: the workspace home surface composition (which widgets render: next window, announcements, grading queue for teachers) per learner choices. Workspace mechanics live in the exams lane; this file covers home composition preferences. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HUB-001 Workspace home widget model

- **Parent / sub-features:** Parent surface: Settings -> Workspaces -> Home.
- **What it does:** the workspace home composes from widgets (next window, recent announcements, my results, group activity); the learner toggles and orders them per workspace.
- **Rules and edge cases:**
  1. The widget catalog lists per role (member, teacher) with documented contents.
  2. Ordering and visibility persist per workspace per device.
  3. Widgets render workspace metadata only; content opens in the workspace surfaces, stated.
  4. Hidden widgets keep their notification routing (WSP-003), unaffected.
  5. Reset-to-default exists per workspace.
- **Data:** Per-device per-workspace widget rows.
- **API and events:** Workspace routes.
- **UI:** Home editor.
- **Repo placement:** Settings -> Workspaces -> Home; workspace home.
- **Dependencies:** ARE-612, WSP-001, WSP-003.
- **Acceptance:**
  - [ ] Metadata-only rendering (code review check).
  - [ ] Reset behavior (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Widget titles localize.

### HUB-002 Next-window widget rules

- **Parent / sub-features:** Parent surface: Settings -> Workspaces -> Home.
- **What it does:** the next-window widget shows the learner's nearest upcoming window with countdown; its content rules are fixed for honesty.
- **Rules and edge cases:**
  1. The countdown renders in the learner's timezone with the home zone alongside (ARE-606).
  2. The widget shows check-in state where the window requires it (ARE-588).
  3. Postponed or rescheduled windows mark with the change badge (ARE-614).
  4. With no upcoming windows, the widget collapses, never showing filler, stated.
  5. The widget links to the window detail, one tap.
- **Data:** Read from window rows.
- **API and events:** Exam routes.
- **UI:** Next-window widget.
- **Repo placement:** Workspace home.
- **Dependencies:** ARE-226, ARE-588, ARE-606, ARE-614, HUB-001.
- **Acceptance:**
  - [ ] Change badge (UI test).
  - [ ] Empty collapse (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Countdown numerals follow SET-013.

### HUB-003 Teacher widget set

- **Parent / sub-features:** Parent surface: Settings -> Workspaces -> Home.
- **What it does:** teachers get workflow widgets (grading queue, open appeals, window setup gaps) per the teacher-digest content rules; each widget toggles.
- **Rules and edge cases:**
  1. Teacher widgets render counts and links only, per ARE-742 workflow-only rules.
  2. Counts compute under workspace permissions; suppression applies where relevant (ARE-585).
  3. The widget set persists per workspace per device.
  4. Widgets state their freshness (computed-at time, CTX-004 pattern).
  5. The docs state teacher widgets are task lists, not learner monitoring.
- **Data:** Widget state rows.
- **API and events:** Workspace routes.
- **UI:** Teacher widgets.
- **Repo placement:** Workspace home.
- **Dependencies:** ARE-585, ARE-742, CTX-004, HUB-001.
- **Acceptance:**
  - [ ] Workflow-only content (code review check).
  - [ ] Freshness labeling (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HUB-004 Workspace home freshness and caching

- **Parent / sub-features:** Parent surface: Settings -> Workspaces -> Home.
- **What it does:** the home caches workspace data with labeled freshness; refresh is pull-down or automatic on open per the learner's choice.
- **Rules and edge cases:**
  1. Refresh choice: on open, or manual only; default on open.
  2. Cached widgets mark past the documented staleness threshold with a refresh affordance.
  3. The choice is per workspace per device.
  4. Background refresh respects data saver (BND rules).
  5. The docs state cached views can lag announcements; critical items also arrive by notification (ARE-613).
- **Data:** Per-device per-workspace refresh flag.
- **API and events:** Workspace routes.
- **UI:** Refresh chooser.
- **Repo placement:** Settings -> Workspaces -> Home.
- **Dependencies:** ARE-613, BND-003, CTX-004, HUB-001.
- **Acceptance:**
  - [ ] Staleness marking (UI test).
  - [ ] Data-saver honoring (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HUB-005 Workspace home accessibility order

- **Parent / sub-features:** Parent surface: Settings -> Workspaces -> Home.
- **What it does:** the home's accessibility reading order follows a fixed contract: workspace identity, next window, then widgets in the learner's order; the contract documents.
- **Rules and edge cases:**
  1. The reading order is invariant regardless of visual arrangement choices, tested.
  2. Widget titles announce with their counts (ACC-002).
  3. Focus moves predictably between widgets; a skip-to-content path exists per surface rules.
  4. The contract lists in help.
  5. The home renders correctly at maximum type scaling (TYP rules), tested.
- **Data:** None.
- **API and events:** Workspace routes.
- **UI:** Home surfaces.
- **Repo placement:** Workspace home.
- **Dependencies:** ACC-002, HUB-001, TYP-002.
- **Acceptance:**
  - [ ] Reading order (manual scripted pass).
  - [ ] Max-scale rendering (UI test).
- **Test plan:** Manual; UI.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize; RTL reading order correct.
