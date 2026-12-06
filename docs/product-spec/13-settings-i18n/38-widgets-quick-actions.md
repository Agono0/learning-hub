# 13.38 Widgets and quick actions (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WGT-001, WGT-002, WGT-003, WGT-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WGT-001 Home screen widget content

- **Parent / sub-features:** ARE-204.
- **What it does:** the user picks what the platform widget shows: today's review count (default), streak, next exam countdown, or a combination.
- **Rules and edge cases:**
  1. Content choices list per widget size the platform offers; each shows a preview.
  2. Counts refresh at most hourly and on app open; the widget never runs live queries.
  3. Tapping the widget opens the matching screen (ARE-205 links).
  4. Exam countdowns follow ARE-158's zone rules.
- **Data:** Widget preferences per device.
- **API and events:** Platform widget channel.
- **UI:** Widget content picker.
- **Repo placement:** App shell; platform widget layer.
- **Dependencies:** ARE-158, ARE-204, ARE-205.
- **Acceptance:**
  - [ ] Each content choice renders its preview (UI test).
- **Test plan:** UI; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Widget strings are catalog entries; digits per FMT-001.

### WGT-002 Widget privacy on the lock screen

- **Parent / sub-features:** PER-005.
- **What it does:** the user decides whether widget content shows on the lock screen or hides behind unlock.
- **Rules and edge cases:**
  1. When app lock (PER-005) is on, lock screen widgets default to a generic state.
  2. The user can allow specific content (for example streak only) on the lock screen.
  3. The setting names what each choice exposes.
  4. Changes apply at the next widget refresh.
- **Data:** Widget privacy values per device.
- **API and events:** Platform widget channel.
- **UI:** Lock screen widget settings.
- **Repo placement:** App shell; platform widget layer.
- **Dependencies:** PER-005, WGT-001.
- **Acceptance:**
  - [ ] Locked state renders the generic widget (manual check).
- **Test plan:** Manual; unit (state).
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Generic strings are catalog entries.

### WGT-003 Quick actions on the app icon

- **Parent / sub-features:** WGT-001.
- **What it does:** long-press quick actions are user-ordered: start review, start simulation (ARE-020), add card, search.
- **Rules and edge cases:**
  1. Up to 4 actions show; the user orders and toggles them here.
  2. Start-simulation offers the exam picker when several profiles exist.
  3. Actions land on the exact screen (ARE-205), cold start included.
  4. The list previews how the menu will look.
- **Data:** Action order per device.
- **API and events:** Platform shortcut channel.
- **UI:** Quick action editor.
- **Repo placement:** App shell.
- **Dependencies:** ARE-020, ARE-205, WGT-001.
- **Acceptance:**
  - [ ] Each action cold-starts to its screen (manual check).
- **Test plan:** Manual; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Action labels are catalog entries.

### WGT-004 Dashboard widget ordering

- **Parent / sub-features:** ARE-204.
- **What it does:** the in-app dashboard's widgets reorder and hide here: reviews due, exams (ARE-204), streak, focus, weekly summary.
- **Rules and edge cases:**
  1. Each widget toggles and reorders by drag with keyboard alternatives (ACC-025).
  2. Hidden widgets keep their settings for when reshown.
  3. The exams widget follows ARE-204's hide-when-empty rule regardless of order.
  4. Layout is per device.
- **Data:** Dashboard layout per device.
- **API and events:** Local store.
- **UI:** Widget order editor.
- **Repo placement:** Dashboard; settings.
- **Dependencies:** ACC-025, ARE-204.
- **Acceptance:**
  - [ ] Order persists across restarts (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Widget names are catalog entries.
