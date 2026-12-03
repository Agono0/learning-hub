# 24.122 Exam question essay outline guidance depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-840+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744, and the question type rules.

### ARE-840 Essay outline scaffold model

- **Parent / sub-features:** The question type rules.
- **What it does:** essay questions can attach an outline scaffold: labeled sections the learner writes into, guiding structure without supplying content.
- **Rules and edge cases:**
  1. The author defines two to six labeled sections (for example: introduction, argument, example, conclusion) with a one-line hint each.
  2. Sections render as labeled text areas in the player; the learner writes per section, tested.
  3. The scaffold guides structure only; hints never contain content answers, checked in copy review for bundled examples.
  4. The scaffold versions with the question (ARE-378).
  5. Authors can mark the scaffold optional, letting advanced learners write free-form, documented.
- **Data:** Scaffold config per question version.
- **API and events:** Exam routes.
- **UI:** Scaffold editor; player sections.
- **Repo placement:** Exam editor; exam player.
- **Dependencies:** ARE-378, ARE-419, and the question type rules.
- **Acceptance:**
  - [ ] Section rendering (UI test).
  - [ ] Versioning (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Scaffold sections render RTL; labels localize.

### ARE-841 Section word targets

- **Parent / sub-features:** ARE-840.
- **What it does:** each section can carry a soft word target shown as a counter; targets guide but never block submission.
- **Rules and edge cases:**
  1. Word targets are advisory: the counter shows progress and never blocks submit, enforced.
  2. The counter follows the locale's word-counting rules for Arabic and Latin scripts, documented.
  3. Targets display per section and for the whole essay, tested.
  4. The author sets targets per section or none; the info screen shows whether targets exist.
  5. Targets version with the question (ARE-378).
- **Data:** Target values per section.
- **API and events:** Exam routes.
- **UI:** Word counters.
- **Repo placement:** Exam player; exam info.
- **Dependencies:** ARE-378, ARE-840.
- **Acceptance:**
  - [ ] Advisory-only (unit test).
  - [ ] Counter math (unit tests with Arabic fixtures).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic word counting verified with fixtures; numerals follow locale choice (FRM rules).

### ARE-842 Scaffold in grading

- **Parent / sub-features:** ARE-840.
- **What it does:** the grading view shows the essay per section so the teacher grades structure and content together; section-level notes are supported.
- **Rules and edge cases:**
  1. The grading view renders the learner's text grouped by section with the scaffold labels, tested.
  2. The teacher can attach a note per section in addition to the overall feedback, documented.
  3. Rubric attachment (ARE-822 rules) applies to the whole essay; per-section rubrics are out of scope, stated.
  4. Optional scaffolds: free-form answers render as one section labeled plainly, tested.
  5. Grading never reveals other learners' sections, enforced.
- **Data:** Attempt answer rows per section.
- **API and events:** Exam routes.
- **UI:** Grading queue.
- **Repo placement:** Teacher board.
- **Dependencies:** ARE-822, ARE-840.
- **Acceptance:**
  - [ ] Section grouping (UI test).
  - [ ] Section notes (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Grading view renders RTL; note input handles Arabic (FRM rules).

### ARE-843 Scaffold in review

- **Parent / sub-features:** ARE-840.
- **What it does:** review shows the learner's essay with its sections, per-section notes and any targets, exactly as graded.
- **Rules and edge cases:**
  1. Review renders sections in order with the learner's text and the teacher's per-section notes (ARE-744 rules), tested.
  2. Word counts from the attempt show beside the advisory targets where the author set them.
  3. Review hides scaffold hints when the exam hides answers, enforced.
  4. Review exports include the section structure (ARE-810 export rules), documented.
  5. The learner can copy their own text from review; scaffold labels copy too, tested.
- **Data:** Derived from attempt rows.
- **API and events:** Exam routes.
- **UI:** Review surface.
- **Repo placement:** Review; exports.
- **Dependencies:** ARE-744, ARE-810, ARE-840.
- **Acceptance:**
  - [ ] Section rendering (UI test).
  - [ ] Hidden-answer enforcement (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Review renders RTL; copy preserves Arabic text.

### ARE-844 Outline guidance honesty

- **Parent / sub-features:** ARE-840.
- **What it does:** scaffold hints teach structure, not content; bundled example scaffolds state they are generic teaching aids.
- **Rules and edge cases:**
  1. Bundled example scaffolds (essay, report, letter) mark as generic teaching aids in the picker, tested.
  2. Hints never name facts, dates or regional curriculum points; copy review enforces.
  3. The docs state scaffolds are the teacher's tool; the app supplies structure patterns only.
  4. Regional writing conventions in examples carry [unverified] marks where unsourced, per the regional-facts rule.
  5. The scaffold picker previews the learner view before attaching, tested.
- **Data:** Bundled scaffold catalog.
- **API and events:** None.
- **UI:** Scaffold picker.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-840.
- **Acceptance:**
  - [ ] Generic marking (UI test).
  - [ ] Copy review (release process check).
- **Test plan:** UI; release process.
- **Sources:** Our design; regional facts marked [unverified] where unsourced.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Example scaffolds ship in both locales.

### ARE-845 Scaffold accessibility

- **Parent / sub-features:** ARE-840.
- **What it does:** scaffold sections are fully operable by keyboard and assistive tech: labels announce, sections navigate, and counters speak on request.
- **Rules and edge cases:**
  1. Each section's label and hint announce with its text area, tested.
  2. Section navigation follows the editor's object-navigation contract (KBD rules), tested.
  3. Word counter changes announce politely at thresholds, not on every keystroke (ACC rules), tested.
  4. The scaffold adds no gestures beyond standard editing, documented.
  5. The behaviors list in the accessibility help article.
- **Data:** None.
- **API and events:** None.
- **UI:** Player sections.
- **Repo placement:** Exam player.
- **Dependencies:** ACC-002, ARE-840, KBD-001.
- **Acceptance:**
  - [ ] Announcements (manual scripted pass).
  - [ ] Keyboard navigation (UI test).
- **Test plan:** Manual; UI.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize; RTL focus order correct.
