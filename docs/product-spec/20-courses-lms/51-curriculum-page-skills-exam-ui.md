# 20.51 Curriculum page: lessons, radar, skill tree and exam start

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/web/app/curriculum/page.tsx` lines 620 to 780 (lesson rows, study next list, weakness radar, skill tree, start of exam mode). Lines 780 onward and tests were not read or run. Findings: the skill tree places nodes by index on a four column grid and draws no prerequisite lines in the lines read; mastery is shown as a percent plus Elo for each skill, a number of a person's skill, so it stays private; the radar link text mentions cards marked sure but failed; the Cepeda note shows a gap range as 10 to 20 percent of the interval.

### LMS-395 Lesson row display

- **Parent / sub-features:** LMS-023
- **What it does:** A lesson row shows the title, the verb tag and the objective.
- **Rules and edge cases:**
  - 1. The checkbox change calls a complete lesson call with the lesson id and the checked value.
  - 2. A completed lesson has its title struck through in a faint colour.
  - 3. The Bloom verb shows as an uppercase tag when set.
  - 4. The objective shows under the title when set.
  - 5. The row has no saved state shown while the call runs, a finding.
  - 6. The proposal is an optimistic state with an error revert.
  - 7. Completion is a self report.
  - 8. A test asserts the strike through and the tag.
- **Data:** none.
- **API and events:** a complete lesson mutation.
- **UI:** A lesson row.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:617` to `:641`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:617` to `:641`
- **Baseline:** `[x]` exists, pending state `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-396 Study next list

- **Parent / sub-features:** PLN-322
- **What it does:** A short list tells the learner which skills to study next, with a reason.
- **Rules and edge cases:**
  - 1. The list shows only if the skill data has recommendations.
  - 2. Each row shows the skill name and a reason text.
  - 3. The name is cut with an ellipsis if long.
  - 4. The list has a reveal reference for motion.
  - 5. The order comes from the server, unverified.
  - 6. The reason is server text, so it may be English only, a finding.
  - 7. The list has no link to start a session, a finding.
  - 8. A test asserts an empty list hides the panel.
- **Data:** none.
- **API and events:** none.
- **UI:** A study next panel.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:644` to `:658`
- **Dependencies:** PLN-322
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:644` to `:658`
- **Baseline:** `[x]` exists, start link `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-397 Weakness radar panel

- **Parent / sub-features:** PLN-223
- **What it does:** The radar shows low mastery skills and leech cards.
- **Rules and edge cases:**
  - 1. The panel shows when the radar has skills or leeches.
  - 2. A summary line comes from the server.
  - 3. Each skill has a bar and a percent from the known probability.
  - 4. The percent is rounded.
  - 5. Each leech shows a preview or a card number and the lapse count.
  - 6. A count of overconfident cards links to the analytics page.
  - 7. The text uses quote marks around sure, and the link says drill them.
  - 8. A test asserts the percent rounding and the link.
- **Data:** none.
- **API and events:** none.
- **UI:** A radar panel.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:660` to `:722`
- **Dependencies:** PLN-223
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:660` to `:722`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-398 Skill tree layout

- **Parent / sub-features:** PLN-122
- **What it does:** Skills are drawn as cards on a fixed grid with lock icons.
- **Rules and edge cases:**
  - 1. The empty state says skills appear when courses generate them.
  - 2. Each skill card sits at a column from the index modulo four and a row from the index divided by four.
  - 3. The card border uses an accent colour when unlocked.
  - 4. A lock or unlock icon shows the state.
  - 5. A bar shows the known probability, with the label and percent and an Elo value.
  - 6. No lines between prerequisites are drawn in the lines read, a finding for the title that says unlock when prerequisites reach mastery.
  - 7. The container height is automatic with a minimum, while cards are absolutely placed, so many skills may overlap or overflow, a finding.
  - 8. A test asserts position for index five and the icon for locked.
- **Data:** none.
- **API and events:** none.
- **UI:** A skill grid.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:724` to `:772`
- **Dependencies:** PLN-122
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:724` to `:772`
- **Baseline:** `[x]` exists, edges `[ ]`, overflow `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-399 Skill Elo display

- **Parent / sub-features:** PLN-122
- **What it does:** Each skill card shows an Elo number of the learner.
- **Rules and edge cases:**
  - 1. The Elo is rounded.
  - 2. It sits beside the mastery label and percent.
  - 3. It is a number about the learner, not about other people.
  - 4. It is shown with no explanation in the lines read, a finding.
  - 5. The proposal is a short hint that explains what the number means.
  - 6. It must never be compared across learners.
  - 7. It uses a number that is a rating, so the copy must avoid rank wording.
  - 8. A test asserts rounding of 1203.6 to 1204.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:760` to `:768`
- **Dependencies:** PLN-122
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:760` to `:768`
- **Baseline:** `[x]` exists, hint `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-400 Exam mode panel start

- **Parent / sub-features:** PLN-163
- **What it does:** The exam panel shows a cram warning and a countdown.
- **Rules and edge cases:**
  - 1. The panel has a title with a calendar icon.
  - 2. A cram warning shows when the plan flags it, with the plan warning or a default text.
  - 3. The warning keeps line breaks.
  - 4. With a plan the countdown shows the days left.
  - 5. The optimal gap note shows the minimum and maximum days of the spacing window.
  - 6. The note says the window is ten to twenty percent of the interval, per the text.
  - 7. With no plan the rest of the panel was not read.
  - 8. A test asserts the cram warning and the countdown text.
- **Data:** none.
- **API and events:** none.
- **UI:** An exam panel.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:774` to `:780`
- **Dependencies:** PLN-163
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:774` to `:780`
- **Baseline:** `[x]` start seen, rest `[ ]` not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
