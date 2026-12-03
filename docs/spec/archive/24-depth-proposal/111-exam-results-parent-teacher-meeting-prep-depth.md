# 24.111 Exam results parent-teacher meeting prep depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-774+). Anchors: results ARE-592, report cards ARE-424, family sharing ARE-694, stats ARE-585.

### ARE-774 Meeting prep sheet scope

- **Parent / sub-features:** ARE-592.
- **What it does:** the teacher can generate a per-learner meeting prep sheet that gathers exam results, trends and notes into one printable view for a parent-teacher meeting.
- **Rules and edge cases:**
  1. The sheet covers one learner across the workspace's exams the teacher chooses; selection defaults to the current term's exams.
  2. Sections: results list, per-section strengths from weighted scores (ARE-756), trend line from history, and the teacher's notes field.
  3. The sheet renders on demand; nothing stores beyond the teacher's notes, documented.
  4. The sheet header names the learner, the workspace and the generation date in the teacher's locale.
  5. Generation requires the teacher role; learners never see prep sheets about themselves unless the teacher shares them (ARE-778).
- **Data:** Computed from existing result rows; notes field.
- **API and events:** Exam routes.
- **UI:** Prep sheet view.
- **Repo placement:** Teacher board; learner result views.
- **Dependencies:** ARE-585, ARE-592, ARE-756.
- **Acceptance:**
  - [ ] Role gating (unit test).
  - [ ] On-demand rendering (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sheet header and section titles localize; RTL layout correct.

### ARE-775 Trend and comparison framing honesty

- **Parent / sub-features:** ARE-774.
- **What it does:** trend lines and class comparisons on the sheet carry honest framing: sample sizes, version labels and no invented benchmarks.
- **Rules and edge cases:**
  1. Trend lines label each point with its exam and version (ARE-758); gaps in the history show as gaps.
  2. Class comparison lines show only when the class has five or more attempts on that exam; otherwise a note explains the omission.
  3. The sheet never invents regional or national benchmarks; external comparisons belong in the benchmark feature (ARE-437) with its own sourcing rules.
  4. Score banding (ARE-474) applies wherever the workspace uses bands, stated.
  5. The framing rules print on the sheet footer.
- **Data:** Computed from existing rows.
- **API and events:** Exam routes.
- **UI:** Sheet charts.
- **Repo placement:** Teacher board.
- **Dependencies:** ARE-437, ARE-474, ARE-585, ARE-774.
- **Acceptance:**
  - [ ] Minimum-count gating (unit test).
  - [ ] Footer presence (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Chart labels localize; numerals follow locale choice.

### ARE-776 Teacher notes on the sheet

- **Parent / sub-features:** Parent: ARE-774.
- **What it does:** the teacher can write notes onto the prep sheet before the meeting; notes are private to workspace editors by default.
- **Rules and edge cases:**
  1. Notes edit inline on the sheet and save explicitly; the save state shows.
  2. Notes are visible to workspace editors only until the teacher chooses to include them in a share (ARE-778).
  3. Notes are plain text with a documented length cap; no formatting, stated.
  4. Notes persist with the sheet context (learner plus exam selection), not as global comments.
  5. Deleting the sheet context deletes its notes, and data-clearing rules apply, documented.
- **Data:** Notes rows per sheet context.
- **API and events:** Exam routes.
- **UI:** Notes editor.
- **Repo placement:** Teacher board.
- **Dependencies:** ARE-774, ARE-778.
- **Acceptance:**
  - [ ] Visibility default (unit test).
  - [ ] Persistence scope (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notes editor handles Arabic input per FRM rules.

### ARE-777 Printable layout

- **Parent / sub-features:** Parent: ARE-774.
- **What it does:** the sheet prints on one or two pages with a fixed layout contract: summary first, details after, charts simplified for print.
- **Rules and edge cases:**
  1. The print layout puts learner identity, results summary and notes on page one; charts and trends follow, documented.
  2. Charts render in print-safe form per the print surface rules: no reliance on color alone, tested.
  3. The layout holds in both locales, including RTL mirroring, tested.
  4. Page footer carries the framing lines of ARE-775 and the generation date.
  5. Print uses the system print flow; no custom print backend, documented.
- **Data:** None.
- **API and events:** None.
- **UI:** Print stylesheet.
- **Repo placement:** Teacher board.
- **Dependencies:** ARE-774, ARE-775, and the print surface rules.
- **Acceptance:**
  - [ ] One-page summary (manual print pass).
  - [ ] RTL print layout (manual print pass).
- **Test plan:** Manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL print verified; fonts per FNT rules.

### ARE-778 Sharing the sheet with family

- **Parent / sub-features:** Parent: ARE-774.
- **What it does:** the teacher may share a sheet snapshot with the learner's family through the family-sharing channel; the share is a fixed snapshot with explicit scope.
- **Rules and edge cases:**
  1. Sharing creates a snapshot; later edits to notes or new results never alter a sent snapshot, enforced.
  2. The share states whether teacher notes are included; default excluded (ARE-776).
  3. Sharing uses the existing family-sharing channel (ARE-694) and its consent state; a new channel is never implied.
  4. The sheet shows a share log entry with time and scope for the teacher's records.
  5. Revoking access follows the family-sharing rules, not a sheet-specific mechanism, documented.
- **Data:** Snapshot rows; share log rows.
- **API and events:** Exam routes.
- **UI:** Share sheet action.
- **Repo placement:** Teacher board; family view.
- **Dependencies:** ARE-694, ARE-774, ARE-776.
- **Acceptance:**
  - [ ] Snapshot immutability (unit test).
  - [ ] Notes default exclusion (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Share log and scope text localize.

### ARE-779 No-decision framing for meetings

- **Parent / sub-features:** Parent: ARE-774.
- **What it does:** the prep sheet informs the meeting but never recommends decisions; copy states that placement, remediation and similar decisions stay with the school.
- **Rules and edge cases:**
  1. The sheet contains no automated recommendations about learner placement or advancement, enforced in copy review.
  2. A footer line states the sheet summarizes app-recorded results only.
  3. Strength labels derive from weighted section scores with their rule cited (ARE-756); no invented aptitude claims.
  4. The docs remind teachers that app results are one input among many, stated in help.
  5. Any future recommendation feature requires its own spec block; this block forbids it here.
- **Data:** None.
- **API and events:** None.
- **UI:** Sheet copy.
- **Repo placement:** Teacher board.
- **Dependencies:** ARE-756, ARE-774, ARE-775.
- **Acceptance:**
  - [ ] Copy review (release process check).
  - [ ] Footer line (UI test).
- **Test plan:** Release process; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Footer and disclaimer localize in both locales.
