# 13.76 Journal settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JRN-001, JRN-002, JRN-003, JRN-004, JRN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JRN-001 Journal entry defaults

- **Parent / sub-features:** NTE-001.
- **What it does:** new journal entries default to a template (blank, three-line reflection, exam debrief) the learner picks.
- **Rules and edge cases:**
  1. Templates are learner-editable; built-ins reset individually.
  2. The exam debrief template links the attempt when created from a result page (ARE-327).
  3. The default applies to the plus action; long-press offers all templates.
  4. Template content supports Arabic fully with bidi fields.
  5. The choice syncs per account.
- **Data:** Template rows; default id in settings store.
- **API and events:** Journal module.
- **UI:** Template picker.
- **Repo placement:** Journal; settings.
- **Dependencies:** ARE-327, NTE-001.
- **Acceptance:**
  - [ ] Default applies on create (unit test).
  - [ ] Attempt link present when from results (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (journal verified).
- **Baseline:** [~] journal exists; [ ] templates.
- **Arabic and RTL:** Templates ship in both locales.

### JRN-002 Journal privacy layer

- **Parent / sub-features:** ARE-284.
- **What it does:** the journal locks behind the app lock (PRV rules in the security lane) when enabled, and never appears in shares or exports unless explicitly included.
- **Rules and edge cases:**
  1. Journal entries are excluded from global search (SRH-001) unless the learner opts in per entry.
  2. The exam-privacy dashboard (ARE-293) states teachers never see journal content (ARE-284).
  3. Export inclusion is an explicit checkbox per export, default off (DTA-004).
  4. Lock state follows the app lock setting; no separate journal PIN exists.
  5. The privacy statement lives on the journal settings screen.
- **Data:** Per-entry search flags.
- **API and events:** Journal module; settings routes.
- **UI:** Privacy screen.
- **Repo placement:** Journal; settings; privacy.
- **Dependencies:** ARE-284, ARE-293, DTA-004, NTE-001, SRH-001.
- **Acceptance:**
  - [ ] Excluded from search by default (handler test).
  - [ ] Export excludes by default (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (journal verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### JRN-003 Journal reminders

- **Parent / sub-features:** JRN-001.
- **What it does:** an optional daily journaling reminder schedules at a learner-set time through the reminder system (RMD block).
- **Rules and edge cases:**
  1. The reminder text is generic by default (NCH-003 privacy levels).
  2. Missing days never stack reminders or show streak guilt.
  3. The reminder links a new entry with the default template (JRN-001).
  4. Quiet hours apply normally (NCH-002).
  5. The toggle and time live in journal settings and notification settings, same values.
- **Data:** Reminder rows.
- **API and events:** Notification routes.
- **UI:** Reminder settings.
- **Repo placement:** Journal; settings; notifications.
- **Dependencies:** JRN-001, NCH-002, NCH-003, RMD-001.
- **Acceptance:**
  - [ ] Reminder opens new entry with template (UI test).
  - [ ] No stacking (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### JRN-004 Journal linking to study objects

- **Parent / sub-features:** JRN-001.
- **What it does:** entries link cards, decks, exams and attempts; linked objects show their journal references back.
- **Rules and edge cases:**
  1. Links create from the journal editor and from the object's menu, both directions.
  2. Deleting a linked object keeps the journal entry with a plain broken-link marker.
  3. The references list on an object shows entry dates and first lines only.
  4. Links never leak through shares (JRN-002 rules).
  5. Link counts appear in journal stats without content.
- **Data:** Link rows.
- **API and events:** Journal module; card and exam routes.
- **UI:** Link pickers; reference lists.
- **Repo placement:** Journal; cards; exams.
- **Dependencies:** ARE-327, JRN-001, JRN-002, NTE-001.
- **Acceptance:**
  - [ ] Broken-link marker on delete (handler test).
  - [ ] No journal content on object screens (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (journal, notes verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** First lines render bidi-safe.

### JRN-005 Journal view and density

- **Parent / sub-features:** JRN-001.
- **What it does:** the journal lists entries as cards or compact rows, with a calendar jump view.
- **Rules and edge cases:**
  1. The calendar view marks days with entries using dots, count on tap.
  2. Density choice matches the review density setting (RDS-001) by default and overrides separately.
  3. Search within the journal uses the same normalizers (SRH-002) when opted into search (JRN-002).
  4. The list paginates by month with jump-to-today always visible.
  5. The view renders offline completely.
- **Data:** View prefs in settings store.
- **API and events:** Journal module.
- **UI:** List views; calendar.
- **Repo placement:** Journal.
- **Dependencies:** JRN-001, JRN-002, RDS-001, SRH-002.
- **Acceptance:**
  - [ ] Calendar dots match entry days (unit test).
  - [ ] Offline render (manual check).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (journal verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Calendar follows the CAL block week start and calendar choice.
