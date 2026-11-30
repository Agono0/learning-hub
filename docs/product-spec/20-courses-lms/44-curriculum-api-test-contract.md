# 20.44 Curriculum API test contract

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `apps/web/tests/curriculum-api.test.ts` (311 lines): test names, the harness (temporary empty database, real Requests to the shared handlers) and the key assertions were read for prompt, dry run and import, catalog and overview, lesson and practice with experience paid once, refused practice requests, exam grading and the certificate gate (409 before passing, code starting LH), export and re-import, mixed practice (cram mode) and delete. The handlers themselves were not read and the tests were not run here.

### LMS-348 The curriculum API test harness

- **Parent / sub-features:** LMS-235 area 20.
- **What it does:** The tests drive the real handlers with real requests against an empty temporary database.
- **Rules and edge cases:**
  - 1. The database path is set to a new temporary file before any handler loads.
  - 2. The tables are created by the init step, so no seed data is needed.
  - 3. Handlers are loaded after the path is set, in a before-all step.
  - 4. Requests are plain Request objects, so the same handlers serve the web shims and the native worker.
  - 5. Example course files are read from the repo examples folder.
  - 6. The test needs no network.
  - 7. The run leaves no data in the user's real database.
  - 8. A new course route adds a test here first.
- **Data:** a temporary empty database created for the test run.
- **API and events:** the curriculum routes named in the rules.
- **UI:** none.
- **Repo placement:** `apps/web/tests/curriculum-api.test.ts`:`:1` to `:56`.
- **Dependencies:** LMS-348.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/web/tests/curriculum-api.test.ts`:`:1` to `:56`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Course text may be Arabic and is shown right to left.

### LMS-349 Prompt, preview and import

- **Parent / sub-features:** LMS-348.
- **What it does:** A wizard builds a prompt, and an import can be previewed first.
- **Rules and edge cases:**
  - 1. The prompt route answers 200 with a prompt that names the topic and asks for only YAML.
  - 2. Bad wizard input answers 400.
  - 3. A dry run previews the import and returns no report.
  - 4. An invalid course returns ok false with errors as data, not a crash.
  - 5. A real import returns a report with created true.
  - 6. Importing the same course again reports that it updates the existing one.
  - 7. Errors come back as data so the screen can list them.
  - 8. The tests assert these fields.
- **Data:** a temporary empty database created for the test run.
- **API and events:** the curriculum routes named in the rules.
- **UI:** none.
- **Repo placement:** `apps/web/tests/curriculum-api.test.ts`:`:58` to `:115`.
- **Dependencies:** LMS-348.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/web/tests/curriculum-api.test.ts`:`:58` to `:115`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Course text may be Arabic and is shown right to left.

### LMS-350 Catalog and overview

- **Parent / sub-features:** LMS-348.
- **What it does:** The catalog lists courses and the overview shows modules.
- **Rules and edge cases:**
  - 1. After the import the list holds one course.
  - 2. The overview shows two modules.
  - 3. An unknown numeric id answers 404.
  - 4. A non numeric id answers 400.
  - 5. The overview needs no sign in on this single user hub, `[unverified]`.
  - 6. Ids are whole numbers.
  - 7. The screen shows an empty state for no courses.
  - 8. The tests assert the counts and the two codes.
- **Data:** a temporary empty database created for the test run.
- **API and events:** the curriculum routes named in the rules.
- **UI:** none.
- **Repo placement:** `apps/web/tests/curriculum-api.test.ts`:`:116` to `:132`.
- **Dependencies:** LMS-348.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/web/tests/curriculum-api.test.ts`:`:116` to `:132`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Course text may be Arabic and is shown right to left.

### LMS-351 Lessons, practice and experience points

- **Parent / sub-features:** LMS-348.
- **What it does:** Practice goes through the review pipeline and completion pays experience once.
- **Rules and edge cases:**
  - 1. A lesson view returns the lesson title.
  - 2. A pretest answer is marked as a pretest, graded, and gives no review and no progress.
  - 3. A right answer gives a review with experience above 0 and a due time that is not in the past.
  - 4. A wrong answer gives grade 1.
  - 5. Progress then shows 2 attempts and 1 correct.
  - 6. Completing the lesson pays experience the first time and 0 the second time.
  - 7. Experience is a game number and never money.
  - 8. The tests assert these numbers.
- **Data:** a temporary empty database created for the test run.
- **API and events:** the curriculum routes named in the rules.
- **UI:** none.
- **Repo placement:** `apps/web/tests/curriculum-api.test.ts`:`:133` to `:198`.
- **Dependencies:** LMS-348.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/web/tests/curriculum-api.test.ts`:`:133` to `:198`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Course text may be Arabic and is shown right to left.

### LMS-352 Bad practice requests

- **Parent / sub-features:** LMS-348.
- **What it does:** Unknown cards and malformed bodies are refused.
- **Rules and edge cases:**
  - 1. A practice request for an unknown card id answers a client error.
  - 2. A card id that is not a number answers a client error.
  - 3. No review row is created by a refused request.
  - 4. No experience is paid for it.
  - 5. The error holds no internal text.
  - 6. The refusal is fast and cheap.
  - 7. The screen shows a short try again message.
  - 8. The tests assert the two refusals.
- **Data:** a temporary empty database created for the test run.
- **API and events:** the curriculum routes named in the rules.
- **UI:** none.
- **Repo placement:** `apps/web/tests/curriculum-api.test.ts`:`:199` to `:207`.
- **Dependencies:** LMS-348.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/web/tests/curriculum-api.test.ts`:`:199` to `:207`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Course text may be Arabic and is shown right to left.

### LMS-353 Exam and certificate gate

- **Parent / sub-features:** LMS-348.
- **What it does:** The final exam is graded on the server and gates the certificate.
- **Rules and edge cases:**
  - 1. The exam returns 3 exercises in the test.
  - 2. Asking for a certificate before passing answers 409.
  - 3. The server grades the answers and returns score, passed and certificate eligibility.
  - 4. A perfect run gives score 1, passed true and eligible true.
  - 5. Issuing then returns a code that begins with LH dash.
  - 6. The grade is never taken from the client.
  - 7. A certificate has no price and no rank.
  - 8. The tests assert the 409, the score and the code prefix.
- **Data:** a temporary empty database created for the test run.
- **API and events:** the curriculum routes named in the rules.
- **UI:** none.
- **Repo placement:** `apps/web/tests/curriculum-api.test.ts`:`:208` to `:247`.
- **Dependencies:** LMS-348.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/web/tests/curriculum-api.test.ts`:`:208` to `:247`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Course text may be Arabic and is shown right to left.

### LMS-354 Export, mixed practice and delete

- **Parent / sub-features:** LMS-348.
- **What it does:** A course exports, re-imports the same, builds mixed practice and can be deleted.
- **Rules and edge cases:**
  - 1. Export gives JSON and YAML, with a file name from the course slug.
  - 2. Re-importing the export gives the same course and no warnings.
  - 3. A mixed practice request with a course id returns cards from more than one lesson in cram mode.
  - 4. An unknown course id returns ok with no cards and no course.
  - 5. The improve prompt keeps every existing slug.
  - 6. Delete answers 200 and a later fetch answers 404.
  - 7. Delete removes the course for good, so the screen asks first.
  - 8. The tests assert these results.
- **Data:** a temporary empty database created for the test run.
- **API and events:** the curriculum routes named in the rules.
- **UI:** none.
- **Repo placement:** `apps/web/tests/curriculum-api.test.ts`:`:248` to `:311`.
- **Dependencies:** LMS-348.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/web/tests/curriculum-api.test.ts`:`:248` to `:311`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Course text may be Arabic and is shown right to left.
