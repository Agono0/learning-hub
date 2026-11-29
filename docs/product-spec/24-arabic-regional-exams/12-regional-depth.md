# 24.12 Regional depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-150+). Regional exam structures below are product proposals (`proposal`, `[unverified]`): no regional exam-board facts are asserted without a fetched source. Region and dialect are always user-chosen settings, never inferred from location or language (standing rule). Religious and practice-related scheduling features are opt-in only.

### ARE-150 Region and dialect setting

- **Parent / sub-features:** ARE-001.
- **What it does:** the learner picks their region and preferred dialect explicitly; the choice drives presets and defaults, never content filtering.
- **Rules and edge cases:**
  1. The picker lists regions as plain names; choosing one offers, never forces, the matching presets (calendar, weekend, exam templates).
  2. Dialect choice affects UI tone and examples only where a translation variant exists; otherwise the standard UI text shows.
  3. Neither choice is inferred from device locale, IP, or GPS; first-run asks once and can be skipped.
  4. Changing the region later re-offers presets as a diff, never a silent swap.
- **Data:** Region and dialect fields on the profile (ARE-001 area).
- **API and events:** Settings sync (existing).
- **UI:** Region and dialect pickers with skip.
- **Repo placement:** Settings; profile area.
- **Dependencies:** ARE-001, SET-007.
- **Acceptance:**
  - [ ] Skipping first-run leaves both unset and nothing else changes (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design (standing no-inference rule).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Region names render in the UI locale with native names alongside.

### ARE-151 School-year structure templates

- **Parent / sub-features:** ARE-150.
- **What it does:** each region offers a school-year template (term split, typical start month) as a starting point the learner edits freely.
- **Rules and edge cases:**
  1. Templates are proposals (`[unverified]`); each one is editable end to end and deletable.
  2. A template sets the default exam-season window suggestions only; real dates always come from the learner (ARE-037).
  3. Templates carry a source label: proposal until a fetched source exists.
  4. Switching templates archives the old structure; exams keep their entered dates.
- **Data:** School-year rows per profile. New migration, number assigned at implementation.
- **API and events:** Profile routes.
- **UI:** School-year editor with template picker.
- **Repo placement:** Exams area; profile settings.
- **Dependencies:** ARE-037, ARE-150.
- **Acceptance:**
  - [ ] Editing a template never moves an entered exam date (unit test).
- **Test plan:** Unit; UI.
- **Sources:** No fetched regional sources; marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Month names from CLDR per the date calendar setting (CAL-024).

### ARE-152 Opt-in religious observance scheduling

- **Parent / sub-features:** ARE-080.
- **What it does:** learners who opt in get observance-aware scheduling hints (for example lighter review suggestions during fasting days); off by default and never inferred.
- **Rules and edge cases:**
  1. The toggle is off by default, lives with calendar settings, and can be changed anytime.
  2. When on, the planner (ARE-134) lowers suggested per-day load on observance days the learner marked; it never auto-schedules around anything unmarked.
  3. The setting never changes streak rules, notifications, or content.
  4. Turning it off removes all observance adjustments without touching history.
- **Data:** Observance marks per calendar (opt-in). New migration, number assigned at implementation.
- **API and events:** Planner options (existing concept).
- **UI:** Toggle with plain description; day marking.
- **Repo placement:** Exam-prep module; calendar settings.
- **Dependencies:** ARE-080, ARE-134, CAL-024.
- **Acceptance:**
  - [ ] With the toggle off, no observance field exists in plan options (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design (opt-in rule).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Descriptions are catalog entries.

### ARE-153 Subject taxonomy per profile

- **Parent / sub-features:** ARE-002.
- **What it does:** exam profiles get a subject taxonomy the learner edits: names, groupings and typical weight hints.
- **Rules and edge cases:**
  1. Default taxonomies ship as proposals marked `[unverified]` until sourced; the learner can rename, merge and add subjects.
  2. Weights are display hints for the statistics page (ARE-143), never grading inputs, unless the profile's grading model uses them (ARE-040).
  3. Subject names are free text with bidi-safe rendering (ARB-003).
  4. Deleting a subject reassigns its questions to uncategorized, never deletes them.
- **Data:** Subject rows per profile. New migration, number assigned at implementation.
- **API and events:** Profile routes.
- **UI:** Subject editor.
- **Repo placement:** Exams area; stats page.
- **Dependencies:** ARE-002, ARE-040, ARE-143, ARB-003.
- **Acceptance:**
  - [ ] Deleting a subject keeps its questions reachable (unit test).
- **Test plan:** Unit; UI.
- **Sources:** No fetched taxonomies; marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Free-text subjects follow ARB-001 input rules.

### ARE-154 Grade-level naming

- **Parent / sub-features:** ARE-151.
- **What it does:** profiles carry an editable grade-level label (for example the local name of the school year) used in titles and exports.
- **Rules and edge cases:**
  1. The label is free text with a proposal suggestion list per region, all `[unverified]`.
  2. The label appears in exam titles, statistics exports (ARE-149) and share cards (ARE-008).
  3. It never drives content selection or difficulty.
  4. Renaming updates all displays from the next render.
- **Data:** Label field on the profile.
- **API and events:** Profile routes.
- **UI:** Label field with suggestions.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-008, ARE-149, ARE-151.
- **Acceptance:**
  - [ ] A renamed label shows on the stats export header (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design; suggestions marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels render bidi-safe.

### ARE-155 Regional print layout for results

- **Parent / sub-features:** ARE-149.
- **What it does:** result printouts follow a formal document layout (right-aligned header in RTL, signature line, date) suitable for handing to a school or tutor.
- **Rules and edge cases:**
  1. The print header carries exam name, profile version, learner name, date and the estimate disclaimer (ARE-137).
  2. Layout mirrors per LAN-002; numbers per FMT-001.
  3. A compact one-page variant and a full variant are offered.
  4. Print uses system print, never a paid service.
- **Data:** Print template only.
- **API and events:** None.
- **UI:** Print action with variant choice.
- **Repo placement:** Exam stats page; print stylesheet.
- **Dependencies:** ARE-149, FMT-001, LAN-002.
- **Acceptance:**
  - [ ] Print preview renders mirrored in RTL (visual check).
- **Test plan:** Visual; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Header strings are catalog entries.

### ARE-156 Multi-profile exam seasons

- **Parent / sub-features:** ARE-151.
- **What it does:** a learner with several exam profiles sees a combined season view: all exam dates on one calendar with per-profile colors.
- **Rules and edge cases:**
  1. The view merges exam dates from all profiles without merging their data.
  2. Collision hints show when two exams land within 3 days (`proposal`) and link the planner to rebalance.
  3. Colors have text labels everywhere (ACC-003).
  4. The view reads dates only; editing stays per profile.
- **Data:** Exam date rows (existing).
- **API and events:** Exams list route.
- **UI:** Season calendar view.
- **Repo placement:** Exams area; calendar views.
- **Dependencies:** ARE-037, ARE-134, ACC-003.
- **Acceptance:**
  - [ ] Two profiles with close dates show the hint (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Calendar rendering per CAL-024 and ARB-003.

### ARE-157 Parent or guardian read access

- **Parent / sub-features:** ARE-008.
- **What it does:** the learner grants a parent read-only access to exam dates, adherence and statistics, revocable anytime.
- **Rules and edge cases:**
  1. Access covers exam dates, plan adherence (ARE-138) and statistics pages; card contents and notes stay private.
  2. The grant names exactly what is shared in plain words and shows a live preview of the parent's view.
  3. Revoking takes effect immediately and is logged in the share list.
  4. The parent's view renders in their own locale and direction settings.
- **Data:** Share grant rows (ARE-008 mechanism).
- **API and events:** Share routes.
- **UI:** Grant sheet with preview; parent view.
- **Repo placement:** Share area; exams area.
- **Dependencies:** ARE-008, ARE-138, ARE-142.
- **Acceptance:**
  - [ ] Revoked access returns 403 on the next request (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Grant description strings are catalog entries.
