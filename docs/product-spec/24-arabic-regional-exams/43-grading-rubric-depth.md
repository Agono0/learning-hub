# 24.43 Grading and rubric depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-360+). Anchors: rubric ARE-177, grading queue ARE-217, comments ARE-274, disputes ARE-276.

### ARE-360 Rubric builder

- **Parent / sub-features:** ARE-177.
- **What it does:** rubrics build from criteria rows: name, max marks, level descriptors; the builder enforces totals matching the question's marks.
- **Rules and edge cases:**
  1. A rubric refuses to save when criteria totals differ from the question marks, with the difference shown.
  2. Level descriptors are optional per criterion; missing levels mark clearly in the grading UI.
  3. Rubrics duplicate across questions and save as reusable templates per workspace.
  4. Editing a rubric in use forks it (ARE-177 rule); the builder shows where the original is used.
  5. Arabic descriptors edit with full bidi support.
- **Data:** Rubric rows with criteria.
- **API and events:** Grading routes.
- **UI:** Rubric builder.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-177, ARE-190.
- **Acceptance:**
  - [ ] Total mismatch refuses save (unit test).
  - [ ] Fork-on-edit preserves original uses (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (exam model verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Builder fully bidi-safe.

### ARE-361 Anonymous grading mode

- **Parent / sub-features:** ARE-217.
- **What it does:** the grading queue hides member identity until the grade publishes; the teacher sees an alias per attempt.
- **Rules and edge cases:**
  1. Aliases are stable within one exam's grading, so a teacher can recognize their own queue notes.
  2. Identity reveals on publish or on an explicit override that writes to the audit trail (ARE-170).
  3. The mode is per exam, set before grading starts; changing mid-grading notifies in the queue.
  4. Comments (ARE-274) written anonymously attribute to the teacher normally at publish.
  5. The member list (ARE-289 scope) never shows aliases.
- **Data:** Alias map per exam.
- **API and events:** Grading routes.
- **UI:** Queue with aliases.
- **Repo placement:** Grading area.
- **Dependencies:** ARE-170, ARE-217, ARE-274, ARE-289.
- **Acceptance:**
  - [ ] Override writes to the trail (handler test).
  - [ ] Aliases stable per exam (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Aliases are neutral tokens, not names.

### ARE-362 Grading calibration samples

- **Parent / sub-features:** ARE-361.
- **What it does:** teachers seed the queue with pre-graded sample answers to calibrate; samples interleave silently and report agreement.
- **Rules and edge cases:**
  1. Samples mark as samples only in the calibration report, never in the queue.
  2. The report shows per-criterion agreement between the teacher's grade and the sample's reference grade.
  3. Samples never count in member results or analytics (ARE-307 block).
  4. A workspace builds its sample bank over time; samples are reusable across exams.
  5. The feature states it is a calibration aid, not a monitor of teachers.
- **Data:** Sample rows with reference grades.
- **API and events:** Grading routes.
- **UI:** Calibration report.
- **Repo placement:** Grading area; workspaces.
- **Dependencies:** ARE-217, ARE-307, ARE-360, ARE-361.
- **Acceptance:**
  - [ ] Samples excluded from results (unit test).
  - [ ] Agreement math matches fixtures (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-363 Second marking and moderation

- **Parent / sub-features:** ARE-361.
- **What it does:** a workspace with multiple teachers assigns a sample (percent or all) of attempts for blind second marking.
- **Rules and edge cases:**
  1. Second markers grade without seeing first marks; the queue enforces this.
  2. Differences beyond a workspace-set tolerance (default 10 percent of marks, `proposal`) open a resolution view with both mark sets.
  3. The final grade records which marks were reconciled and how, in the audit trail (ARE-170).
  4. Members see the final grade only, with the moderation note where the teacher adds one.
  5. Assignment balances load across markers and reports imbalance.
- **Data:** Mark sets per attempt; resolution rows.
- **API and events:** Grading routes.
- **UI:** Assignment view; resolution view.
- **Repo placement:** Grading area; workspaces.
- **Dependencies:** ARE-170, ARE-217, ARE-361.
- **Acceptance:**
  - [ ] Second marker cannot see first marks (handler test).
  - [ ] Resolution writes to the trail (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-364 Marking keyboard workflow

- **Parent / sub-features:** ARE-217.
- **What it does:** the grading queue is fully keyboard-driven: move between criteria, enter marks, advance to next answer, per KBD rules.
- **Rules and edge cases:**
  1. Every grading action has a key binding listed in the overlay (ARE-324 pattern).
  2. Focus lands predictably after each action: next criterion, then next answer.
  3. Mark entry validates against the criterion max inline, before moving on.
  4. The queue resumes where the teacher left off across sessions.
  5. The workflow works identically in RTL.
- **Data:** Queue position rows.
- **API and events:** Grading routes.
- **UI:** Queue keyboard flow.
- **Repo placement:** Grading area.
- **Dependencies:** ARE-217, ARE-324, KBD-001.
- **Acceptance:**
  - [ ] Scripted keyboard run grades an answer (CI test).
  - [ ] Over-max mark refused inline (unit test).
- **Test plan:** CI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL flow mirrors correctly.

### ARE-365 Grade boundary setting

- **Parent / sub-features:** ARE-360.
- **What it does:** teachers set grade bands (boundaries per letter or label) per exam; bands apply at publish and show to members.
- **Rules and edge cases:**
  1. Boundaries validate: monotonic, covering 0 to max marks, no gaps or overlaps, with errors named.
  2. Bands support any label set, including numeric, letter and regional labels (`proposal` presets, [unverified]).
  3. Changing boundaries after publish re-marks labels and notifies members (ARE-192 pattern).
  4. The results page shows the learner's band and the boundary table where the teacher enabled it.
  5. Band presets save per workspace for reuse.
- **Data:** Band rows per exam.
- **API and events:** Grading routes.
- **UI:** Boundary editor.
- **Repo placement:** Exam editor; results.
- **Dependencies:** ARE-192, ARE-217, ARE-360.
- **Acceptance:**
  - [ ] Invalid boundaries refuse with named error (unit test).
  - [ ] Re-publish updates labels (handler test).
- **Test plan:** Unit; handler.
- **Sources:** No fetched sources for regional labels; marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label sets include Arabic labels.

### ARE-366 Grading progress and workload view

- **Parent / sub-features:** ARE-217.
- **What it does:** the queue shows grading progress per exam: graded, remaining, average time per answer, projected finish at current pace.
- **Rules and edge cases:**
  1. The projection states it is a simple pace extrapolation, not a promise.
  2. Progress numbers recompute on each grade submit (ARE-312 freshness rules).
  3. Multi-teacher exams show per-marker progress within the workspace.
  4. The view links the calibration report (ARE-362) where samples ran.
  5. All numbers localize (FMT block).
- **Data:** Computed from grading rows.
- **API and events:** Grading routes; stats.
- **UI:** Progress view.
- **Repo placement:** Grading area.
- **Dependencies:** ARE-217, ARE-312, ARE-362, FMT-001.
- **Acceptance:**
  - [ ] Progress counts match grading rows (unit test).
  - [ ] Projection labeled as extrapolation (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers localize.
