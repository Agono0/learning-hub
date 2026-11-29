# 24.75 Exam content localization workflow depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-558+). Anchors: bilingual ARE-480/485, regional depth ARE-081, i18n I18N block, catalog ARE-341.

### ARE-558 Region adaptation fields

- **Parent / sub-features:** ARE-485.
- **What it does:** beyond language, exams tag region-specific content (currency examples, measurement units, local references) for review when sharing across regions.
- **Rules and edge cases:**
  1. Authors tag region-bound fields with the region they assume.
  2. The tags list in the exam's info for importing teachers.
  3. Untagged content is assumed region-neutral; the assumption states in the docs.
  4. Tags are authoring metadata; the player never enforces them.
  5. The tag set is fixed and extensible only by schema change (new migration, number assigned at implementation).
- **Data:** Region tags on content fields.
- **API and events:** Exam routes.
- **UI:** Region tagging.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-081, ARE-485.
- **Acceptance:**
  - [ ] Tags stored and listed (unit test).
  - [ ] Neutral assumption stated (copy check).
- **Test plan:** Unit; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-559 Import-time adaptation checklist

- **Parent / sub-features:** ARE-558.
- **What it does:** importing an exam from another region generates a checklist of its tagged region-bound fields and dated references.
- **Rules and edge cases:**
  1. The checklist groups by tag with per-field previews.
  2. Importing teachers mark each item kept, adapted or removed; the marks record.
  3. The checklist never blocks import; it tracks follow-up, stated.
  4. Untracked fields note the exam may still contain unmarked regional content, stated honestly.
  5. The checklist exports as text for department review.
- **Data:** Checklist rows per import.
- **API and events:** Exam routes.
- **UI:** Adaptation checklist.
- **Repo placement:** Exam editor; sharing.
- **Dependencies:** ARE-379, ARE-558.
- **Acceptance:**
  - [ ] Checklist generation (unit test).
  - [ ] Marks recorded (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-560 Measurement and unit conventions

- **Parent / sub-features:** ARE-558.
- **What it does:** exams state their unit conventions (metric assumed); questions with other units tag for attention.
- **Rules and edge cases:**
  1. The exam's unit statement shows on the info screen.
  2. Unit-tagged questions list in the adaptation checklist (ARE-559).
  3. The app never converts units automatically; conversion is an authoring decision, stated.
  4. The docs note regional conventions differ and cite no unverified regional facts.
  5. Authoring help (HLP block) includes unit-tagging guidance.
- **Data:** Unit tags on questions.
- **API and events:** Exam routes.
- **UI:** Unit statements.
- **Repo placement:** Exam editor; exam info.
- **Dependencies:** ARE-558, ARE-559, HLP-003.
- **Acceptance:**
  - [ ] No auto-conversion (code review check).
  - [ ] Statement present (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Unit names localize per CLDR.

### ARE-561 Calendar-sensitive content flagging

- **Parent / sub-features:** ARE-558.
- **What it does:** content referencing dates, seasons or holidays flags for review when shared, with the references listed.
- **Rules and edge cases:**
  1. The flag list generates from authoring tags plus a text scan for date patterns, labeled as heuristic.
  2. Heuristic hits mark as candidates, never as confirmed issues.
  3. Regional calendar facts (Ramadan timing, exam seasons) remain workspace knowledge marked [unverified] (ARE-506 rules).
  4. The review flow matches ARE-559 marks.
  5. The docs state the scan's limits plainly.
- **Data:** Flag rows per import.
- **API and events:** Exam routes.
- **UI:** Calendar flag review.
- **Repo placement:** Exam editor; sharing.
- **Dependencies:** ARE-506, ARE-558, ARE-559.
- **Acceptance:**
  - [ ] Heuristic labeled (UI test).
  - [ ] Candidate not confirmed (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design; regional facts [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-562 Dialect notes for shared exams

- **Parent / sub-features:** ARE-558.
- **What it does:** Arabic exams note their dialect or register assumptions (MSA, regional colloquial) so importing teachers can judge fit.
- **Rules and edge cases:**
  1. The note is a fixed-choice field plus free text, author-chosen, never inferred from text.
  2. The note shows on the exam's info screen and in channel listings (ARE-441).
  3. The field states dialect labels are the author's own description.
  4. No dialect auto-detection exists anywhere; the docs say so (lane rule).
  5. Import checklists (ARE-559) include the note.
- **Data:** Dialect note fields per exam.
- **API and events:** Exam routes.
- **UI:** Dialect note field.
- **Repo placement:** Exam editor; sharing.
- **Dependencies:** ARE-441, ARE-558, ARE-559.
- **Acceptance:**
  - [ ] Field author-set only (unit test).
  - [ ] Listing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design; dialect facts [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### ARE-563 Localization quality signals

- **Parent / sub-features:** ARE-558.
- **What it does:** the exam info shows localization completeness: translated field counts per language, adapted-field marks, and open checklist items.
- **Rules and edge cases:**
  1. Counts compute from the translation workflow (ARE-485) and adaptation marks (ARE-559).
  2. The display avoids quality scores; it shows counts and states, stated.
  3. Teachers filtering the channel (ARE-441) see completeness states.
  4. The signals never judge content quality, only workflow state, stated.
  5. The display renders in both locales.
- **Data:** Computed completeness values.
- **API and events:** Exam routes.
- **UI:** Localization signals.
- **Repo placement:** Exam editor; sharing.
- **Dependencies:** ARE-441, ARE-485, ARE-558, ARE-559.
- **Acceptance:**
  - [ ] Counts correct (unit test).
  - [ ] No quality scoring (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.
