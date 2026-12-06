# 13.118 Results display preferences (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CRT-001, CRT-002, CRT-003, CRT-004, CRT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CRT-001 Score display formats

- **Parent / sub-features:** ANL-001.
- **What it does:** learners pick how scores render across their own views: percentage, fraction, letter where a scale exists, or hidden.
- **Rules and edge cases:**
  1. The choice applies to the learner's own results views; teacher-set exam displays keep their stated format, marked.
  2. Hidden mode shows completion without numbers; the choice states streaks and stats still record.
  3. The picker previews each format with the same sample score.
  4. Normalized figures (ARE-510) always label as normalized beside any format.
  5. The choice syncs per account.
- **Data:** Display pref.
- **API and events:** Local render.
- **UI:** Score format picker.
- **Repo placement:** Settings; stats.
- **Dependencies:** ANL-001, ARE-510.
- **Acceptance:**
  - [ ] Formats render (UI test).
  - [ ] Hidden mode keeps recording (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Formats localize with numerals per RTL-003.

### CRT-002 Comparison display opt-ins

- **Parent / sub-features:** CRT-001.
- **What it does:** class-position and cohort-comparison displays are opt-in per workspace where the workspace allows them at all.
- **Rules and edge cases:**
  1. The opt-in states exactly what shows (position band, cohort size, as-of time).
  2. Workspaces that disable comparisons offer no toggle; the screen says the workspace disabled it (ARE-511).
  3. Opting out hides the displays immediately and keeps history views clean of them.
  4. The choice is per workspace, listed per workspace in settings.
  5. Copy avoids ranking pressure framing; wording reviewed.
- **Data:** Comparison opt-ins per workspace.
- **API and events:** Workspace routes.
- **UI:** Comparison settings.
- **Repo placement:** Settings; workspaces; stats.
- **Dependencies:** ARE-511, CRT-001.
- **Acceptance:**
  - [ ] Workspace disable honored (UI test).
  - [ ] Immediate hide (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### CRT-003 Certificate display preferences

- **Parent / sub-features:** CRT-001.
- **What it does:** the learner's certificate wall (ARE-332) orders and filters certificates, with revoked ones shown marked or hidden by choice.
- **Rules and edge cases:**
  1. Revoked certificates default to shown-with-marker; hiding is the learner's choice, stated.
  2. The wall states certificates are app records (ARE-486), with the link to verify.
  3. Ordering options (date, exam, workspace) list plainly.
  4. The wall exports as text listing with verification ids (ARE-491).
  5. Display prefs sync per account.
- **Data:** Wall prefs.
- **API and events:** Exam routes.
- **UI:** Certificate wall settings.
- **Repo placement:** Settings; results.
- **Dependencies:** ARE-332, ARE-486, ARE-491, CRT-001.
- **Acceptance:**
  - [ ] Revoked marker default (UI test).
  - [ ] Export with ids (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### CRT-004 Trend display smoothing

- **Parent / sub-features:** CRT-001.
- **What it does:** trend charts offer raw daily points or smoothed trends; the smoothing method and window state on the chart.
- **Rules and edge cases:**
  1. The method (moving average) and window (7 days default `proposal`) label on every smoothed chart.
  2. Raw and smoothed toggle without leaving the chart.
  3. Sparse data states point counts instead of fake-smooth lines, with the threshold documented.
  4. Export data carries raw points only; charts note this.
  5. The preference is per device.
- **Data:** Chart pref on device.
- **API and events:** Analytics render.
- **UI:** Chart controls.
- **Repo placement:** Stats.
- **Dependencies:** ANL-001, CRT-001, DBT-005.
- **Acceptance:**
  - [ ] Method labeled (UI test).
  - [ ] Sparse handling (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### CRT-005 Results sharing defaults

- **Parent / sub-features:** CRT-001.
- **What it does:** sharing a result (ARE-488) defaults to the learner's last-used scope with a per-share preview, never a silent wider share.
- **Rules and edge cases:**
  1. Scope options (score only, with exam name, with workspace name) list per share with the preview.
  2. The last-used default restates at each share; changing it is one tap.
  3. No share includes other learners' data ever.
  4. Share previews render in the recipient's expected format before sending.
  5. The setting screen shows the current default and resets it.
- **Data:** Share default pref.
- **API and events:** Share routes.
- **UI:** Share scope picker.
- **Repo placement:** Results; settings.
- **Dependencies:** ARE-488, CRT-001, SHS-001.
- **Acceptance:**
  - [ ] Preview accurate (UI test).
  - [ ] No other-learner data (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
