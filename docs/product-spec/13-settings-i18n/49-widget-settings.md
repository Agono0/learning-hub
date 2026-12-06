# 13.49 Widget and quick-glance settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WID-001, WID-002, WID-003, WID-004, WID-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WID-001 Home screen widget content choice

- **Parent / sub-features:** SET-001.
- **What it does:** platform widgets show one of: due count, streak, or today's progress; the learner picks which.
- **Rules and edge cases:**
  1. The widget shows exactly one metric, chosen in settings, no cycling.
  2. Counts respect per-deck limits (DEK-001) in the aggregate number.
  3. The widget updates on sync completion and on app foreground, not on a timer.
  4. Tapping the widget opens the review queue directly.
- **Data:** Widget preference in settings store.
- **API and events:** Platform widget bridge.
- **UI:** Widget picker.
- **Repo placement:** Settings; OS widget.
- **Dependencies:** DEK-001, SET-001.
- **Acceptance:**
  - [ ] Widget number equals queue count on fixtures (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits in the widget follow the digit-shape setting (ARB block).

### WID-002 Lock screen and glanceable privacy

- **Parent / sub-features:** WID-001.
- **What it does:** glanceable surfaces never show card content, only counts and streaks.
- **Rules and edge cases:**
  1. No card text, deck names or exam names appear on lock screen or widget surfaces.
  2. The privacy dashboard (PER-006) states this guarantee in its widget row.
  3. A privacy mode toggle reduces the widget to a generic icon with no numbers.
  4. The guarantee holds for notification previews too (NTF block deep-link previews excluded).
- **Data:** Privacy mode flag in settings store.
- **API and events:** Platform bridge.
- **UI:** Privacy toggle.
- **Repo placement:** Settings; privacy dashboard.
- **Dependencies:** NTF-001, PER-006, WID-001.
- **Acceptance:**
  - [ ] Privacy mode widget renders no numbers (manual check).
- **Test plan:** Manual; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Applies in both directions.

### WID-003 Widget offline behavior

- **Parent / sub-features:** WID-001.
- **What it does:** widgets show last-synced values offline with a small stale marker after 24 hours.
- **Rules and edge cases:**
  1. The marker is a dot or label, not a blocking error.
  2. Values never zero out when offline; they hold the last known numbers.
  3. First sync after reconnect refreshes the widget immediately.
  4. The widget never shows a login wall when the app session expired; it shows the generic icon (WID-002 pattern).
- **Data:** Last-synced snapshot rows.
- **API and events:** Platform bridge.
- **UI:** Stale marker.
- **Repo placement:** OS widget.
- **Dependencies:** SYN-001, WID-001, WID-002.
- **Acceptance:**
  - [ ] Offline widget holds last values (manual check).
- **Test plan:** Manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker label is a catalog entry.

### WID-004 Complication and watch surfaces

- **Parent / sub-features:** WID-001.
- **What it does:** where the platform supports watch complications, the same single-metric rule applies with the same picker.
- **Rules and edge cases:**
  1. The complication reuses the WID-001 choice; no separate setting.
  2. Update cadence follows the platform budget; the app never pushes faster than allowed.
  3. Watch surfaces follow the WID-002 privacy guarantee.
  4. Absence of a paired watch hides nothing in settings; the picker stays for the widget.
- **Data:** As WID-001.
- **API and events:** Platform bridge.
- **UI:** None extra.
- **Repo placement:** OS watch.
- **Dependencies:** WID-001, WID-002.
- **Acceptance:**
  - [ ] Complication metric matches widget setting (manual check).
- **Test plan:** Manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow ARB rules where the face allows.

### WID-005 Widget accessibility

- **Parent / sub-features:** ACC-001.
- **What it does:** widgets expose their values through platform accessibility APIs with full spoken labels.
- **Rules and edge cases:**
  1. The spoken label includes the metric name and value, not just a number.
  2. Dynamic type scaling follows the platform default on the widget.
  3. Contrast follows the theme tokens (verified `design-tokens.ts`) on custom-colored widgets.
  4. The tap target announced is open review queue, matching behavior.
- **Data:** None.
- **API and events:** Platform accessibility APIs.
- **UI:** Widget.
- **Repo placement:** OS widget.
- **Dependencies:** ACC-001, THM-001, WID-001.
- **Acceptance:**
  - [ ] Screen reader announces label and value (manual check).
- **Test plan:** Manual.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Spoken labels follow locale.
