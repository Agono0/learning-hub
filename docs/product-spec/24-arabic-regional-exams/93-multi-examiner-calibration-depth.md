# 24.93 Multi-examiner calibration workflow depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-666+). Anchors: rubric calibration ARE-68-file, roles ARE-289, grading ARE-360, audit ARE-170.

### ARE-666 Calibration round model

- **Parent / sub-features:** ARE-360.
- **What it does:** workspaces run calibration rounds: all examiners grade the same sample answers, then compare; rounds are workspace events with a coordinator.
- **Rules and edge cases:**
  1. A round defines the sample set, the rubric and the examiner list; the coordinator is a workspace role.
  2. Sample answers are anonymized excerpts; the docs state samples exclude identifying fields.
  3. Rounds have states (open, comparing, closed); transitions log (ARE-170).
  4. Rounds never change real grades; they produce calibration data only, stated.
  5. The round model documents that participation is a workspace policy matter.
- **Data:** Round rows with state.
- **API and events:** Workspace routes; exam routes.
- **UI:** Round surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-170, ARE-289, ARE-360.
- **Acceptance:**
  - [ ] Anonymized samples (handler test).
  - [ ] No grade impact (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-667 Blind grading in rounds

- **Parent / sub-features:** ARE-666.
- **What it does:** during a round, examiners grade samples without seeing other examiners' scores until they submit; the blind lifts per sample when all assigned examiners submit.
- **Rules and edge cases:**
  1. The blind is enforced at the data layer, tested.
  2. The comparison view opens per sample when the blind lifts, showing all scores with the rubric criteria.
  3. Withdrawn examiners mark; the round notes incomplete coverage.
  4. Examiners can revise before the blind lifts; revisions log.
  5. The coordinator can extend a round; extensions notify participants per ARE-426.
- **Data:** Round submission rows.
- **API and events:** Workspace routes.
- **UI:** Blind grading flow.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-426, ARE-666.
- **Acceptance:**
  - [ ] Blind enforcement (handler test).
  - [ ] Revision logging (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-668 Agreement statistics display

- **Parent / sub-features:** ARE-666.
- **What it does:** the comparison view shows agreement statistics per criterion: spread, mean, and a plain-language agreement summary, labeled as descriptive.
- **Rules and edge cases:**
  1. Statistics compute over the round's submissions only, labeled with the examiner count.
  2. The summary avoids verdict language; it states spread and where scores clustered.
  3. Per-examiner rows show to examiners as their own row highlighted; other examiners appear as coded labels where the workspace chooses anonymity (default on).
  4. Statistics export with the round record as aggregates.
  5. The display documents its descriptive nature in a standing note.
- **Data:** Aggregate computations on read.
- **API and events:** Workspace routes.
- **UI:** Comparison surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-585, ARE-666, ARE-667.
- **Acceptance:**
  - [ ] Coded-label anonymity (UI test).
  - [ ] Descriptive labeling (copy check).
- **Test plan:** UI; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-669 Calibration discussion notes

- **Parent / sub-features:** ARE-666.
- **What it does:** the round carries a discussion area where examiners record agreements reached (rubric clarifications, exemplar choices); notes become workspace rubric guidance.
- **Rules and edge cases:**
  1. Notes are coordinator-authored or examiner-authored per workspace setting; authorship marks.
  2. Accepted clarifications link into the rubric's guidance text as a new version (ARE-378 versioning).
  3. Notes stay in the workspace; they never export to learners, stated.
  4. The discussion area follows conduct rules (ARE-634).
  5. The round record keeps the full note history.
- **Data:** Note rows per round.
- **API and events:** Workspace routes.
- **UI:** Discussion surface.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-378, ARE-634, ARE-666.
- **Acceptance:**
  - [ ] Rubric guidance linkage (handler test).
  - [ ] No learner export (code review check).
- **Test plan:** Handler; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notes are examiner content, any language.

### ARE-670 Calibration and live grading separation

- **Parent / sub-features:** ARE-666.
- **What it does:** calibration results never feed live grading automatically; applying calibration outcomes (rubric updates, regrade decisions) is a separate documented action.
- **Rules and edge cases:**
  1. Rubric updates from calibration create new rubric versions; live exams keep their version unless the teacher migrates them (ARE-378 rules).
  2. Regrade decisions route through the regrade workflow (ARE-618) with the round as a reference, never automatic.
  3. The separation states on the round surface and in help.
  4. The round record lists which follow-up actions were taken, linked.
  5. The model documents that calibration informs humans; it does not grade.
- **Data:** Follow-up links on round rows.
- **API and events:** Workspace routes; exam routes.
- **UI:** Round follow-up surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-378, ARE-618, ARE-666.
- **Acceptance:**
  - [ ] No automatic application (code review check).
  - [ ] Follow-up linkage (handler test).
- **Test plan:** Code review; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-671 Round records and retention

- **Parent / sub-features:** ARE-666.
- **What it does:** round records persist per workspace retention (ARE-472) and export as calibration history with aggregate statistics.
- **Rules and edge cases:**
  1. The export includes round config, anonymized statistics and notes, never sample content (samples reference their source exam).
  2. Examiner-coded labels persist in exports; real names export only under the workspace's own-records policy, stated.
  3. Round records attach to the terms model (ARE-636) for term history.
  4. Retention and deletion follow ARE-472.
  5. The export states its descriptive nature.
- **Data:** Round rows.
- **API and events:** Workspace routes; export paths.
- **UI:** Round history surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-472, ARE-476, ARE-636, ARE-666.
- **Acceptance:**
  - [ ] Anonymized export (unit test).
  - [ ] Term attachment (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
