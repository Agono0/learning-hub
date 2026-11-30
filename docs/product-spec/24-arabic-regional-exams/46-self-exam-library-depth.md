# 24.46 Self-exam library depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-380+). Anchors: self exams ARE-203 block, prep plan (verified `plan.ts`, PREP_DEFAULTS), practice ARE-314 block, stats ARE-226 block.

### ARE-380 Past-paper organization

- **Parent / sub-features:** ARE-203.
- **What it does:** self exams organize by year, subject and paper number with a consistent naming scheme the learner controls.
- **Rules and edge cases:**
  1. The scheme is a template (year, subject, paper) applied across the library; renaming re-templates in one action.
  2. Missing metadata fields show as unset, never guessed.
  3. The library groups by any of the three fields with counts per group.
  4. Bulk edit applies field changes to selected exams with a preview.
  5. The library renders offline and respects the DSH-005 budget.
- **Data:** Metadata fields on exam rows.
- **API and events:** Exam routes.
- **UI:** Library grouping; bulk edit.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-203, DSH-005.
- **Acceptance:**
  - [ ] Re-template renames consistently (unit test).
  - [ ] Group counts match data (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Naming templates support Arabic subject names.

### ARE-381 Syllabus topic mapping

- **Parent / sub-features:** ARE-380.
- **What it does:** the learner maps exam questions to syllabus topics so weakness radar (ARE-310) and practice (ARE-316) scope correctly.
- **Rules and edge cases:**
  1. Topics are learner-created lists per subject; presets ship as [unverified] proposals (ARE-334 rules).
  2. Mapping one question takes one action from its review screen.
  3. Unmapped questions count as unmapped in analytics, never silently assigned.
  4. Bulk mapping by section or page range exists with a preview.
  5. Topic lists export with exams (ARE-373).
- **Data:** Topic rows and mapping links.
- **API and events:** Exam routes; weakness module.
- **UI:** Mapping screens.
- **Repo placement:** Exams area; stats.
- **Dependencies:** ARE-310, ARE-316, ARE-334, ARE-373, ARE-380.
- **Acceptance:**
  - [ ] Unmapped stay unmapped (unit test).
  - [ ] Bulk mapping preview accurate (UI test).
- **Test plan:** Unit; UI.
- **Sources:** No fetched sources for presets; marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Topic names are user data, bidi-safe.

### ARE-382 Mock exam scheduling plan

- **Parent / sub-features:** ARE-203.
- **What it does:** the learner plans a mock series (one paper per week, for example) and the plan tracks completion against the real exam date.
- **Rules and edge cases:**
  1. The plan respects prep limits (verified plan.ts: maxHorizonDays 366).
  2. Completing a mock marks it in the plan with its score; the plan view shows done versus planned.
  3. Rescheduling a mock keeps the series order and shifts the rest, previewed before applying.
  4. The plan never guilt-trips; missed mocks show as reschedulable, not failed.
  5. Reminders follow the RMD rules and quiet hours (NCH block).
- **Data:** Plan rows linked to exams.
- **API and events:** Planning module; exam routes.
- **UI:** Plan view.
- **Repo placement:** Exams area; planning.
- **Dependencies:** ARE-203, ARE-380, NCH-001, RMD-001.
- **Acceptance:**
  - [ ] Horizon cap enforced (unit test).
  - [ ] Reschedule preview accurate (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (plan verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-383 Score target tracking

- **Parent / sub-features:** ARE-382.
- **What it does:** the learner sets a target score per subject; mocks show distance to target with an honest trend, not predictions.
- **Rules and edge cases:**
  1. The trend shows the last 5 mock scores (`proposal`) as a line with the target marked.
  2. Copy never predicts a future score; it reports the trend only.
  3. Targets edit freely; history of target changes shows on the screen.
  4. The widget (WID-001) can show distance-to-target as its metric only when one mock exists.
  5. All numbers localize (FMT block).
- **Data:** Target rows with history.
- **API and events:** Stats routes.
- **UI:** Target view; trend.
- **Repo placement:** Exams area; stats.
- **Dependencies:** ARE-382, FMT-001, WID-001.
- **Acceptance:**
  - [ ] No predictive copy exists (UI test).
  - [ ] Trend uses last 5 only (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers localize.

### ARE-384 Self-exam creation from decks

- **Parent / sub-features:** ARE-314.
- **What it does:** the inverse of ARE-314: a deck generates a self exam from its cards, with the same caps and stale-link rules.
- **Rules and edge cases:**
  1. The learner picks cards by filter (tag, state, deck section) with a live count before generating.
  2. Generated questions link their cards; card edits flag the questions as stale.
  3. The exam lands as a draft with generated defaults the learner reviews.
  4. Generation states that card-to-question conversion is mechanical and needs review.
  5. The flow respects archive limits when reading deck data (verified openBoundedZip).
- **Data:** Exam and question rows with card links.
- **API and events:** Exam routes; card routes.
- **UI:** Generate flow.
- **Repo placement:** Exams area; decks.
- **Dependencies:** ARE-190, ARE-314, DEK-001.
- **Acceptance:**
  - [ ] Stale flags propagate (unit test).
  - [ ] Draft-only creation (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (cards, archive limits verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Generated questions keep card directionality.

### ARE-385 Library health checks

- **Parent / sub-features:** ARE-380.
- **What it does:** a health view lists library problems: exams without dates, unscored attempts, unmapped questions, stale generated content.
- **Rules and edge cases:**
  1. Each problem class shows counts and links a filtered fix list.
  2. The view recomputes on open, never cached (ARE-312 pattern).
  3. Problems never block library use; the view is informational.
  4. Fixed items disappear immediately on recompute.
  5. The view respects the privacy rules: it shows the learner's own library only.
- **Data:** Computed from exam rows.
- **API and events:** Exam routes.
- **UI:** Health view.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-312, ARE-380, ARE-381, ARE-384.
- **Acceptance:**
  - [ ] Counts match fixtures (unit test).
  - [ ] Fix lists filter correctly (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-386 Cross-subject exam dashboard

- **Parent / sub-features:** ARE-380.
- **What it does:** one dashboard aggregates self-exam state across subjects: recent scores, upcoming mocks, weakest topics per subject.
- **Rules and edge cases:**
  1. Each subject section links its filtered library and radar views.
  2. The dashboard orders subjects by nearest exam date, not by activity.
  3. Weak topics come from the radar (verified weaknessRadar) with their source mix (ARE-310).
  4. The dashboard respects DSH section ordering when embedded in home.
  5. All content renders offline.
- **Data:** Computed from exam and stats rows.
- **API and events:** Stats routes; exam routes.
- **UI:** Dashboard.
- **Repo placement:** Exams area; home.
- **Dependencies:** ARE-310, ARE-380, ARE-382, DSH-001.
- **Acceptance:**
  - [ ] Subject order by nearest date (unit test).
  - [ ] Offline render (manual check).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (weakness verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings and dates localize.
