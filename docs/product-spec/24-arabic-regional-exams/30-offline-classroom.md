# 24.30 Offline classroom workflows (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-276+). Anchors: offline packs (ARE-086 block), export and import routes (verified formats), share modules (verified).

### ARE-276 File-based exam distribution

- **Parent / sub-features:** ARE-189.
- **What it does:** where connectivity is poor, the teacher hands out exam files physically (memory card, direct transfer) and learners import them (ARE-190).
- **Rules and edge cases:**
  1. The export offers a classroom variant: one file per exam, named with the exam name and version (ARE-210).
  2. Imports from files follow ARE-190 validation and land unpublished until the learner opens them.
  3. The teacher's file includes the grading model and rubrics; keys travel only when the teacher chooses (ARE-189 rule 4).
  4. The flow documents itself in-app: each step has a one-line explanation.
- **Data:** Export and import files (existing formats).
- **API and events:** Export and import routes.
- **UI:** Classroom export variant; import steps.
- **Repo placement:** Exams area; import route.
- **Dependencies:** ARE-189, ARE-190, ARE-210.
- **Acceptance:**
  - [ ] A classroom file imports to a working exam (round-trip test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (formats verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Step strings are catalog entries.

### ARE-277 File-based results collection

- **Parent / sub-features:** ARE-276.
- **What it does:** learners return results as attempt files; the teacher imports them into the class record.
- **Rules and edge cases:**
  1. The learner exports their attempt file from the statistics page (ARE-149 area), signed with their identity alias (PFL-001).
  2. The teacher's import validates the attempt against the exam version and rejects mismatches with the reason.
  3. Duplicate submissions update the existing record, never double-count.
  4. The import summary lists accepted, updated and rejected files.
- **Data:** Attempt file format (documented); collection rows.
- **API and events:** Import route; grading routes.
- **UI:** Collection import; summary.
- **Repo placement:** Grading area; import route.
- **Dependencies:** ARE-149, ARE-210, ARE-276, PFL-001.
- **Acceptance:**
  - [ ] A duplicate file updates rather than duplicates (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Summary strings are catalog entries.

### ARE-278 Offline grading transfer

- **Parent / sub-features:** ARE-277.
- **What it does:** the teacher grades collected attempts offline and hands back grade files learners import to see their results.
- **Rules and edge cases:**
  1. Grade files carry the rubric marks, comments and audit entries (ARE-170).
  2. The learner's import merges grades into their attempt and shows the result-ready state (ARE-159) locally.
  3. Files match attempts by id; mismatches refuse with the reason.
  4. The whole flow works with zero network on both sides.
- **Data:** Grade file format (documented).
- **API and events:** Import route; grading routes.
- **UI:** Grade export; learner import.
- **Repo placement:** Grading area; import route.
- **Dependencies:** ARE-159, ARE-170, ARE-277.
- **Acceptance:**
  - [ ] A graded file merges into the matching attempt (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-279 Print-based mock workflow

- **Parent / sub-features:** ARE-246.
- **What it does:** fully paper-based mocks: the teacher prints papers and key sheets (ARE-246), then enters scores manually per member.
- **Rules and edge cases:**
  1. Manual score entry offers a fast grid: member rows, section columns, totals computed live.
  2. Entry validates against the exam's grading model ranges (ARE-040).
  3. Entered scores create attempt records marked paper-based with the entry date (CAL-024).
  4. Corrections follow the ARE-172 adjustment rules.
- **Data:** Manual attempt rows.
- **API and events:** Grading routes.
- **UI:** Score entry grid.
- **Repo placement:** Grading area; print path.
- **Dependencies:** ARE-040, ARE-172, ARE-246, CAL-024.
- **Acceptance:**
  - [ ] Out-of-range scores refuse with the model named (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Grid renders RTL with member names bidi-safe.

### ARE-280 Pack sharing device to device

- **Parent / sub-features:** ARE-086.
- **What it does:** a learner with a downloaded exam pack can pass it to a nearby learner as a file when both lack connectivity.
- **Rules and edge cases:**
  1. The pack export carries content only; the sender's progress never transfers.
  2. The receiver imports through ARE-190's validation with pack provenance shown.
  3. Packs from tracked shares (ARE-191) carry their tracking state; the receiver connects it on next sync.
  4. The export states what the receiver will need (app version per ARE-245).
- **Data:** Pack transfer files.
- **API and events:** Export and import routes.
- **UI:** Pack share action.
- **Repo placement:** Offline packs; import route.
- **Dependencies:** ARE-086, ARE-190, ARE-191, ARE-245.
- **Acceptance:**
  - [ ] A transferred pack imports without sender progress (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (pack concept).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-281 Offline classroom limitations statement

- **Parent / sub-features:** ARE-276.
- **What it does:** the offline flows carry an in-app statement of what does and does not work without sync, so classrooms plan correctly.
- **Rules and edge cases:**
  1. The statement lists: aggregates compute after collection (ARE-252), nudges wait for connectivity (ARE-161), disputes need sync (ARE-167).
  2. The statement lives in the classroom export screen and the help center (HLP-001).
  3. Every offline flow links the statement.
  4. The text is versioned with the app (ABT-001).
- **Data:** Static content (catalog).
- **API and events:** None.
- **UI:** Limitations statement.
- **Repo placement:** Exams area; help center.
- **Dependencies:** ABT-001, ARE-161, ARE-167, ARE-252, ARE-276, HLP-001.
- **Acceptance:**
  - [ ] Each offline flow screen links the statement (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Statement translates through the TWF workflow.
