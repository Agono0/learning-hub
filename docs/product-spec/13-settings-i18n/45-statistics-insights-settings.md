# 13.45 Statistics and insights settings (detailed entries)

**Status:** reachable - `packages/core/src/insights.ts` exists and the import graph reaches it; `packages/core/tests/learning-insights.test.ts` imports it; not driven in a browser.

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: INS-001, INS-002, INS-003, INS-004, INS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### INS-001 Statistics date range default

- **Parent / sub-features:** CAL-003.
- **What it does:** the user sets the default range for statistics screens: 30 days (default), 90 days, year, or all time.
- **Rules and edge cases:**
  1. Every stats screen opens at the default and offers the full range switcher.
  2. The active range labels itself with exact dates (FMT-004).
  3. Per-screen overrides remember per device.
  4. Exam statistics keep their own attempt-scoped views (ARE-142) and ignore this default.
- **Data:** Range preference.
- **API and events:** Stats routes.
- **UI:** Range picker.
- **Repo placement:** Stats area; settings.
- **Dependencies:** ARE-142, CAL-003, FMT-004.
- **Acceptance:**
  - [ ] Each stats screen opens at the configured range (UI test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (metrics module verified to exist).
- **Baseline:** [ ] settings surface not built.
- **Arabic and RTL:** Range labels are catalog entries.

### INS-002 Retention display mode

- **Parent / sub-features:** SET-039.
- **What it does:** the user picks how retention shows: true retention (verified `WeeklyTrueRetention` concept), predicted recall, or both side by side.
- **Rules and edge cases:**
  1. Both mode labels each figure with its definition link to the help article (HLP-001).
  2. Predicted recall carries the estimate label (ARE-137 wording) everywhere.
  3. Figures use the user's digit and percent settings (FMT-001).
  4. The choice syncs per account.
- **Data:** Display preference.
- **API and events:** Stats routes.
- **UI:** Retention display picker.
- **Repo placement:** Stats area; settings.
- **Dependencies:** ARE-137, FMT-001, HLP-001, SET-039.
- **Acceptance:**
  - [ ] Both mode renders both labeled figures (UI test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (verified report rows).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels are catalog entries.

### INS-003 Insights cards

- **Parent / sub-features:** INS-001.
- **What it does:** the insights module (verified to exist) surfaces suggestion cards; the user tunes which kinds appear and how often.
- **Rules and edge cases:**
  1. Card kinds toggle individually (workload, retention, streak risk, exam readiness per ARE-137).
  2. Frequency: daily, weekly (default), or only on the insights screen.
  3. Cards follow NTF-056 tone: observations with options, never scolding.
  4. Dismissed cards stay dismissed for their kind for 14 days (`proposal`).
- **Data:** Insight preferences; dismissal rows.
- **API and events:** Insights routes (existing module).
- **UI:** Insight settings; cards.
- **Repo placement:** `insights.ts` (existing); settings.
- **Dependencies:** ARE-137, INS-001, NTF-056.
- **Acceptance:**
  - [ ] A disabled kind never renders (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (module verified to exist).
- **Baseline:** [~] insights exist; [ ] settings surface.
- **Arabic and RTL:** Card strings are catalog entries.

### INS-004 Chart accessibility tables

- **Parent / sub-features:** ACC-003.
- **What it does:** every chart offers its data table twin; the user can make tables the default rendering.
- **Rules and edge cases:**
  1. Table-default mode renders tables first with the chart one tap away.
  2. Tables render fully in the UI locale and direction (LAN-002).
  3. The setting applies to all stats surfaces including exam analytics (ARE-248 block).
  4. Chart colors always pass ACC-022 and pair with labels regardless of this setting.
- **Data:** Rendering preference.
- **API and events:** None.
- **UI:** Chart or table default picker.
- **Repo placement:** Stats area; settings.
- **Dependencies:** ACC-003, ACC-022, ARE-248, LAN-002.
- **Acceptance:**
  - [ ] Table-default renders tables first on a fixture screen (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Table direction is the Arabic-specific rule.

### INS-005 Statistics data export

- **Parent / sub-features:** BAK-002.
- **What it does:** general statistics export as CSV per area (reviews, retention, focus) with the same encoding rules as ARE-149.
- **Rules and edge cases:**
  1. Each area exports separately with a date range from INS-001.
  2. Files name their area, range and generation time in the header.
  3. Exports contain the learner's own data only.
  4. The export list shows in the backup section (BAK-002).
- **Data:** Export files.
- **API and events:** Export route.
- **UI:** Stats export list.
- **Repo placement:** Stats area; export route.
- **Dependencies:** ARE-149, BAK-002, I18N-001, INS-001.
- **Acceptance:**
  - [ ] CSV opens with correct Arabic in a spreadsheet (fixture check).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** UTF-8 BOM rule per I18N-001.
