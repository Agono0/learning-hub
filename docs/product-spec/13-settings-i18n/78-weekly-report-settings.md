# 13.78 Weekly report settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WKR-001, WKR-002, WKR-003, WKR-004, WKR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WKR-001 Report delivery and timing

- **Parent / sub-features:** INS-001.
- **What it does:** the weekly report generates on the learner's week-start day at a chosen time, in-app, with an optional notification.
- **Rules and edge cases:**
  1. Generation uses the timezone-aware week window (verified weekly.ts extended per CAL block).
  2. The notification is a channel member (NCH-001) with generic default content (NCH-003).
  3. A missed generation (device off) generates on next open, marked as late.
  4. The report exists in-app regardless of notification settings.
  5. Delivery time follows quiet hours (NCH-002).
- **Data:** Report rows; delivery prefs.
- **API and events:** Weekly module; notification routes.
- **UI:** Delivery settings.
- **Repo placement:** Settings; stats; notifications.
- **Dependencies:** CAL-001, INS-001, NCH-001, NCH-002, NCH-003.
- **Acceptance:**
  - [ ] Late report marked late (unit test).
  - [ ] Window equals CAL settings (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (weekly verified).
- **Baseline:** [~] report computes; [ ] delivery settings.
- **Arabic and RTL:** Report fully localized.

### WKR-002 Report content sections

- **Parent / sub-features:** WKR-001.
- **What it does:** the learner toggles report sections: review counts, retention, new cards, focus minutes, exam progress, streaks.
- **Rules and edge cases:**
  1. Disabled sections compute nothing and leave no blank space.
  2. At least one section stays on; the last toggle refuses with a message.
  3. Section order matches the INS block ordering setting.
  4. The report states its data window at the top.
  5. Section choices sync per account.
- **Data:** Section flags in settings store.
- **API and events:** Weekly module.
- **UI:** Section toggles.
- **Repo placement:** Settings; stats.
- **Dependencies:** INS-001, WKR-001.
- **Acceptance:**
  - [ ] Disabled section absent (unit test).
  - [ ] Last-section refusal (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (weekly verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Section names are catalog entries.

### WKR-003 Report comparison line

- **Parent / sub-features:** WKR-001.
- **What it does:** each metric compares against last week with a delta; the report states when last week is too sparse to compare.
- **Rules and edge cases:**
  1. Sparse weeks (under 10 reviews `proposal`) show a not-comparable note instead of a misleading delta.
  2. Deltas show absolute and relative values, never relative alone.
  3. The comparison uses the same window length always; holiday weeks compare normally.
  4. Negative deltas render neutrally, same styling as positive.
  5. The comparison respects the ANL-002 retention rollup for old data.
- **Data:** Computed from metric rows.
- **API and events:** Weekly module.
- **UI:** Delta lines.
- **Repo placement:** Stats.
- **Dependencies:** ANL-002, WKR-001, WKR-002.
- **Acceptance:**
  - [ ] Sparse note under threshold (unit test).
  - [ ] Delta math matches fixtures (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Delta signs and digits localize.

### WKR-004 Report sharing

- **Parent / sub-features:** WKR-001.
- **What it does:** the report shares as an image following SHS rules: self-reported note, alias optional, no identifying data by default.
- **Rules and edge cases:**
  1. The shared image contains only enabled sections (WKR-002).
  2. Numbers on the image match the report exactly.
  3. The share flow previews the image and its text (SHS-003).
  4. Workspace teachers never receive reports automatically; sharing is manual only (ARE-289 scope).
  5. The image renders in the learner's locale including RTL.
- **Data:** Local image render.
- **API and events:** Platform share sheet.
- **UI:** Share flow.
- **Repo placement:** Stats.
- **Dependencies:** ARE-289, SHS-003, SHS-005, WKR-001.
- **Acceptance:**
  - [ ] Image numbers equal report (unit test).
  - [ ] No auto-share path exists (code review).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Image renders RTL with localized digits.

### WKR-005 Report history archive

- **Parent / sub-features:** WKR-001.
- **What it does:** past reports stay browsable by week, back to the retention limit (ANL-002), with their original data snapshot.
- **Rules and edge cases:**
  1. Old reports render from rollup data when detail has aged out, marked as approximate.
  2. The archive lists weeks with their ranges; tapping opens the report as it was.
  3. Reports never recompute retroactively; corrections note on the report when a data fix applied.
  4. The archive is local-first and syncs as normal data.
  5. Deleting analytics data (ANL-005) deletes reports too, stated in that flow.
- **Data:** Report rows with snapshots.
- **API and events:** Weekly module.
- **UI:** Archive list.
- **Repo placement:** Stats.
- **Dependencies:** ANL-002, ANL-005, WKR-001.
- **Acceptance:**
  - [ ] Rollup report marked approximate (unit test).
  - [ ] ANL-005 deletion covers reports (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (weekly verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
