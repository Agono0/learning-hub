# 24.62 Bilingual exams depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-480+). Anchors: Arabic input/display ARE-076, content authoring ARE-134, RTL block (13-settings), language module (verified `language.ts`).

### ARE-480 Per-question language tagging

- **Parent / sub-features:** ARE-076.
- **What it does:** each question declares its language (Arabic, English, or mixed); the tag drives direction, fonts and speech.
- **Rules and edge cases:**
  1. The tag is an authoring field, never inferred from characters alone.
  2. Mixed questions tag per block (stem, option, explanation) with block-level direction.
  3. The player applies the tag to rendering immediately, with no locale switch needed.
  4. Export and import (ARE-379) carry tags; untagged imports default to the exam's stated language.
  5. The editor flags untagged questions at publish (ARE-341 checks).
- **Data:** Language tags on question rows and blocks.
- **API and events:** Exam routes; language module.
- **UI:** Language tag field.
- **Repo placement:** Exam editor; exam player.
- **Dependencies:** ARE-076, ARE-134, ARE-341, ARE-379, RTL-001.
- **Acceptance:**
  - [ ] Block-level direction correct (UI test).
  - [ ] Import default applied (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (language verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### ARE-481 Side-by-side bilingual display

- **Parent / sub-features:** ARE-480.
- **What it does:** where the exam provides two language versions of a question, the learner picks side-by-side or single-language view.
- **Rules and edge cases:**
  1. The choice is per attempt, switchable mid-exam without losing answers.
  2. Side-by-side renders both versions synchronized by scroll position.
  3. The exam declares which version is authoritative for grading; the pre-start screen (ARE-248) states it.
  4. Answers accept either language where the exam allows, stated per section.
  5. Both versions come from the author; the app never machine-translates exam content.
- **Data:** Version refs per question.
- **API and events:** Exam routes.
- **UI:** Bilingual view toggle.
- **Repo placement:** Exam player; exam editor.
- **Dependencies:** ARE-248, ARE-480.
- **Acceptance:**
  - [ ] Mid-exam switch keeps answers (integration test).
  - [ ] Authoritative version stated (UI test).
- **Test plan:** Integration; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### ARE-482 Interface language during exams

- **Parent / sub-features:** ARE-480.
- **What it does:** the exam player chrome follows the learner's app locale, independent of question language; per-exam chrome lock is an exam option.
- **Rules and edge cases:**
  1. The default is learner locale; a locked-chrome exam states the lock on the pre-start screen.
  2. Direction of chrome follows the chrome language (RTL-001 rules).
  3. Switching app locale mid-exam applies to chrome at the next question, never mid-answer.
  4. Mixed direction (Arabic chrome, English question) composes per the documented decision table.
  5. The lock never changes answer-language rules (ARE-481).
- **Data:** Chrome lock flag per exam.
- **API and events:** Exam routes; language module.
- **UI:** Chrome rendering.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-248, ARE-480, ARE-481, RTL-001.
- **Acceptance:**
  - [ ] Locale switch safe (UI test).
  - [ ] Lock honored (handler test).
- **Test plan:** UI; handler.
- **Sources:** Repo code (language verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### ARE-483 Cross-language grading rules

- **Parent / sub-features:** ARE-076.
- **What it does:** where an exam accepts answers in two languages, the grading rules state per question type how equivalence is judged.
- **Rules and edge cases:**
  1. Auto-graded types define their accepted-answer sets per language explicitly at authoring.
  2. Normalization (ARE-076) applies per the answer's language, never cross-applied.
  3. The editor blocks publish when an accepted-answer set is empty for an allowed language (ARE-341).
  4. Open answers in either language route to teacher grading with the language tagged.
  5. The grading screen shows the answer's tagged language to the grader.
- **Data:** Accepted-answer sets per language.
- **API and events:** Exam routes; grading.
- **UI:** Authoring fields; grading view.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-076, ARE-341, ARE-360, ARE-481.
- **Acceptance:**
  - [ ] Per-language normalization (unit test).
  - [ ] Empty set blocked (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (language verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.

### ARE-484 Bilingual exam analytics

- **Parent / sub-features:** ARE-308.
- **What it does:** teacher analytics can split results by question language to spot language-driven difficulty differences.
- **Rules and edge cases:**
  1. The split view labels differences as observations, never as ability claims.
  2. Small cohorts suppress the split (ARE-308 privacy rules).
  3. The view states the question counts per language.
  4. Exports mark the language dimension (ARE-311).
  5. Learner-facing analytics never show cross-language comparisons of other learners.
- **Data:** Computed from attempt rows with question tags.
- **API and events:** Analytics routes.
- **UI:** Split view.
- **Repo placement:** Workspaces; analytics.
- **Dependencies:** ARE-308, ARE-311, ARE-480.
- **Acceptance:**
  - [ ] Split math correct (unit test).
  - [ ] Cohort suppression (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-485 Translation workflow for authors

- **Parent / sub-features:** ARE-480.
- **What it does:** the editor supports authoring the second-language version: duplicate-for-translation with field-by-field tracking of translated state.
- **Rules and edge cases:**
  1. Duplication links fields so untranslated ones list in a checklist.
  2. The checklist blocks publish when required fields lack translations (exam-configurable, stated).
  3. The app provides no machine translation; the checklist is a manual workflow tool, copy says so.
  4. Translation state shows in the outline (ARE-419).
  5. AI-assist settings (AIF block) govern any drafting help where enabled, with the same disclosure rules.
- **Data:** Translation state per field.
- **API and events:** Exam routes.
- **UI:** Translation checklist.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-341, ARE-419, ARE-480, AIF-001.
- **Acceptance:**
  - [ ] Checklist completeness (unit test).
  - [ ] Publish gate honored (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** This entry is Arabic-relevant.
