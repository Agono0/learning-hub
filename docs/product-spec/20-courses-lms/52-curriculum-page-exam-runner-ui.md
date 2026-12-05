# 20.52 Curriculum page: exam plan and mock runner

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/web/app/curriculum/page.tsx` lines 774 to 928 (exam plan days, set exam form, mock exam start, worry dump, timer, questions, submit and result). The server mutations behind the buttons and tests were not read or run. Findings: the timer shows minutes from a remaining value and seconds from the clock on each render, so it only updates when something else rerenders; the exam plan shows only seven days; the mock questions show only the first line of the prompt; the answer for a multiple choice is typed as a letter in a text box; the worry dump needs forty characters; the page never saves the worry dump text in the lines read.

### LMS-401 Exam plan day rows

- **Parent / sub-features:** PLN-163
- **What it does:** The plan lists the next seven days of study.
- **Rules and edge cases:**
  - 1. Only the first seven days are shown.
  - 2. Each row shows the date, an optional mock exam tag and an optional worry dump tag.
  - 3. The focus skills show as name and minutes joined by a dot, or rest if none.
  - 4. A long list is cut with an ellipsis, so minutes can be hidden, a finding.
  - 5. The recommended gap shows in the note above.
  - 6. Dates are text from the plan.
  - 7. The list has no link to start the day, a finding.
  - 8. A test asserts the seven day cap and the rest label.
- **Data:** none.
- **API and events:** none.
- **UI:** A plan list.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:774` to `:806`
- **Dependencies:** PLN-163
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:774` to `:806`
- **Baseline:** `[x]` exists, start link `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-402 Set exam date form

- **Parent / sub-features:** PLN-163
- **What it does:** Without a plan the form takes a title and a date.
- **Rules and edge cases:**
  - 1. The form has a title input, a date input and a button.
  - 2. The button is disabled until both are set.
  - 3. The date is a native date input, so local date rules apply.
  - 4. A past date is not blocked in the markup, a finding.
  - 5. The set call reads the title and date from page state.
  - 6. One exam plan is shown at a time, a limit of this view.
  - 7. There is no way to remove the plan in the lines read, a finding.
  - 8. A test asserts the disabled rule.
- **Data:** none.
- **API and events:** a set exam mutation.
- **UI:** An exam form.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:808` to `:828`
- **Dependencies:** PLN-163
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:808` to `:828`
- **Baseline:** `[x]` exists, past date `[ ]`, remove `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-403 Mock exam start

- **Parent / sub-features:** PLN-163
- **What it does:** A button starts a twenty minute mock exam.
- **Rules and edge cases:**
  - 1. The button shows when no mock is loaded.
  - 2. It is disabled while the start call runs.
  - 3. The label says twenty minutes as a fixed text.
  - 4. The length is not an input, so it cannot change, a finding.
  - 5. A loaded mock moves the panel to the worry dump step.
  - 6. The mock comes from the learner's own cards, unverified here.
  - 7. A failed start has no message in the lines read, a finding.
  - 8. A test asserts the button hides once a mock is loaded.
- **Data:** none.
- **API and events:** a start mock mutation.
- **UI:** none.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:830` to `:838`
- **Dependencies:** PLN-163
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:830` to `:838`
- **Baseline:** `[x]` exists, error text `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-404 Worry dump step

- **Parent / sub-features:** PLN-163
- **What it does:** A short writing step comes before the timer.
- **Rules and edge cases:**
  - 1. The step shows when a mock is loaded and the timer has not started.
  - 2. It shows a prompt text and a text area.
  - 3. The start button stays disabled until the trimmed text has forty characters.
  - 4. The tooltip says to write at least a few sentences.
  - 5. The button then sets the start time to now.
  - 6. The written text is kept in page state only in the lines read, so it is lost on reload, a finding.
  - 7. The step cannot be skipped, so a learner with no worries must type filler, a finding.
  - 8. A test asserts thirty nine characters keep the button disabled.
- **Data:** none.
- **API and events:** none.
- **UI:** A writing box.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:840` to `:861`
- **Dependencies:** PLN-163
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:840` to `:861`
- **Baseline:** `[x]` exists, skip `[ ]`, save `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-405 Mock timer display

- **Parent / sub-features:** PLN-163
- **What it does:** The countdown shows minutes and seconds beside the title.
- **Rules and edge cases:**
  - 1. The title shows the mock title and the question count.
  - 2. The minutes come from a remaining value defined above the lines read.
  - 3. The seconds are sixty minus the elapsed seconds modulo sixty, so a start on a full minute shows 60, a finding.
  - 4. The value is computed on render from the clock.
  - 5. Nothing in the lines read forces a rerender each second, so an interval elsewhere must exist, unverified.
  - 6. The text turns red at two minutes or less.
  - 7. The timer is not announced to screen readers in the lines read, a finding.
  - 8. A test asserts the 60 case with a fake clock.
- **Data:** none.
- **API and events:** none.
- **UI:** A timer.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:863` to `:880`
- **Dependencies:** PLN-163
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:863` to `:880`
- **Baseline:** `[~]` exists, seconds `[~]` defect, tick `[ ]` unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-406 Mock questions and answers

- **Parent / sub-features:** PLN-163
- **What it does:** Each question shows its first line and a typed answer box.
- **Rules and edge cases:**
  - 1. Each question is numbered from one.
  - 2. Only the first line of the prompt is shown, so later lines are hidden, a finding.
  - 3. Options show as letters a, b, c with their text.
  - 4. The answer is a text input keyed by question index.
  - 5. The placeholder says answer letter for a multiple choice and your answer otherwise.
  - 6. A letter in capitals or with a bracket may not match, unverified.
  - 7. The options are not buttons, so a tap cannot choose one, a finding.
  - 8. A test asserts the hidden lines and the letter mapping.
- **Data:** none.
- **API and events:** none.
- **UI:** A question list.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:881` to `:911`
- **Dependencies:** PLN-163
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:881` to `:911`
- **Baseline:** `[x]` exists, option buttons `[ ]`, matching `[ ]` unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-407 Mock submit and result

- **Parent / sub-features:** PLN-163
- **What it does:** The paper is submitted and a result text appears.
- **Rules and edge cases:**
  - 1. The submit button is disabled while the call runs.
  - 2. The submit call reads answers from page state.
  - 3. A result text shows in a green box that pops in with motion.
  - 4. The pop is gated by the motion setting, per the comment.
  - 5. The result is a plain text, so scores and misses are not itemised in the lines read, a finding.
  - 6. A skip is counted as wrong by an earlier finding in another file.
  - 7. The timer is not stopped by submit in the lines read, unverified.
  - 8. A test asserts the result box shows only after a submit.
- **Data:** none.
- **API and events:** a submit mock mutation.
- **UI:** A result box.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:912` to `:928`
- **Dependencies:** PLN-163
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:912` to `:928`
- **Baseline:** `[x]` exists, itemised result `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
