# 08.48 Ambient focus: checking a pack before publishing

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts`, `plugin-loader.ts` and `packages/core/src/focus-soundscape.ts`. Everything below is our design unless a Sources line says otherwise. The authoring rules themselves are AMB-3300s; this covers the checks an author runs before submitting.

### AMB-4600 Running the checks locally

- **Parent / sub-features:** child of AMB-3300, children AMB-4600.1 (checks), AMB-4600.2 (report), AMB-4600.3 (limits)
- **What it does:** Lets an author run the same checks the marketplace runs, on their own machine, before submitting.
- **Rules and edge cases:**
  - 1. The local check covers: file formats and sizes, declared fields present, flash rate, sudden sound, peak level, and the description length.
  - 2. The check is the same code the marketplace runs at submission, so a passing local check does not guarantee approval but a failing one guarantees a refusal.
  - 3. The report lists each check with pass or fail and one line of detail.
  - 4. The check runs on a folder the author selects, without uploading anything.
  - 5. No check requires a network connection.
  - 6. The report can be saved as text next to the pack.
  - 7. A test asserts the local and submission checks return the same result for the same pack.
- **Data:** check results.
- **API and events:** none.
- **UI:** a check action in the pack authoring tool.
- **Repo placement:** pack authoring, moderation checks.
- **Dependencies:** AMB-3300.
- **Acceptance:**
  - [ ] Seven checks.
  - [ ] Same code as submission.
  - [ ] Pass or fail with detail per check.
  - [ ] Works offline, uploads nothing.
- **Test plan:** unit (parity with submission checks), integration (run on a sample pack).
- **Sources:** our design.
- **Baseline:** `[ ]` no local checks.
- **Arabic and RTL:** The report is text and follows the author's direction.

### AMB-4601 Trying a pack before publishing

- **Parent / sub-features:** child of AMB-4600, children AMB-4601.1 (preview), AMB-4601.2 (device), AMB-4601.3 (limits)
- **What it does:** Lets an author see and hear a pack on their own device before it goes to anyone else.
- **Rules and edge cases:**
  - 1. A local pack can be loaded into the app as a preview, shown in the scene or mixer list with a marker that it is local and unpublished.
  - 2. A local pack never appears in the marketplace and never syncs to another device.
  - 3. A preview session using a local pack is recorded like any session, and the record names the pack as local.
  - 4. The local marker is visible in every list the pack appears in.
  - 5. Removing the local pack removes its marker and its layers, with the standard dependents report (MKT-4203).
  - 6. Only one local pack per kind can be loaded at a time, so previews do not accumulate.
  - 7. A test asserts a local pack never reaches the marketplace or another device.
- **Data:** local pack state.
- **API and events:** none.
- **UI:** a local marker in the lists.
- **Repo placement:** pack loader, pack authoring.
- **Dependencies:** AMB-4600.
- **Acceptance:**
  - [ ] Preview on the author's device.
  - [ ] Never in the marketplace, never synced.
  - [ ] Local marker everywhere.
  - [ ] One local pack per kind.
- **Test plan:** unit (no marketplace path), integration (load and remove a local pack).
- **Sources:** our design.
- **Baseline:** `[ ]` no local preview.
- **Arabic and RTL:** The marker is translated; pack names keep their language.

### AMB-4602 Checking how a pack sounds on other devices

- **Parent / sub-features:** child of AMB-4600, children AMB-4602.1 (guidance), AMB-4602.2 (no promise), AMB-4602.3 (limits)
- **What it does:** Tells an author what they cannot check locally, so they do not assume their speakers represent everyone's.
- **Rules and edge cases:**
  - 1. The authoring guide states that the author can check on one device and that the marketplace cannot test every speaker.
  - 2. It names three things to check by ear: peak level on small speakers, clarity of any voice, and whether the loop point is audible.
  - 3. The guide states that a headphone check and a small speaker check are both recommended and neither is required.
  - 4. No copy promises a pack will sound the same on every device.
  - 5. The local check cannot measure a device's output, only the file's levels (AMB-2405 is the app's own measurement rule).
  - 6. The guide is at most 200 words and sits next to the check action.
  - 7. A test asserts the guide does not claim cross device consistency.
- **Data:** guide text.
- **API and events:** none.
- **UI:** a short guide beside the check action.
- **Repo placement:** pack authoring, strings.
- **Dependencies:** AMB-4600.
- **Acceptance:**
  - [ ] Three by ear checks named.
  - [ ] Both checks recommended, neither required.
  - [ ] No cross device promise.
  - [ ] 200 words max.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no guidance.
- **Arabic and RTL:** The guide is written in Arabic as well as English.

### AMB-4603 A pack that fails the local check

- **Parent / sub-features:** child of AMB-4600, children AMB-4603.1 (report), AMB-4603.2 (fix), AMB-4603.3 (limits)
- **What it does:** Tells an author exactly what to change when a local check fails, rather than only that it failed.
- **Rules and edge cases:**
  - 1. Each failure names the file, the check and the measured value against the limit.
  - 2. A failure suggests the fix in one line, such as lowering a peak or shortening a flash, without changing the file.
  - 3. The check never edits a pack's files, and the author makes every change.
  - 4. Re-running the check after a fix reports only the remaining failures.
  - 5. A pack with any failure cannot be submitted, and the submission form refuses it with the same list.
  - 6. The report does not shame the author and uses no exclamation marks.
  - 7. A test asserts the check never writes to the pack folder.
- **Data:** failure details.
- **API and events:** none.
- **UI:** a failure list with one line per failure.
- **Repo placement:** pack authoring, moderation checks.
- **Dependencies:** AMB-4600.
- **Acceptance:**
  - [ ] File, check and measured value named.
  - [ ] One line fix suggestion.
  - [ ] Never edits files.
  - [ ] Submission refused with the same list.
- **Test plan:** unit (no writes), integration (fix and re-run).
- **Sources:** our design.
- **Baseline:** `[ ]` no failure detail.
- **Arabic and RTL:** The report follows the author's direction; numbers use locale digits.

### AMB-4604 What the local check does not prove

- **Parent / sub-features:** child of AMB-4600, children AMB-4604.1 (no approval), AMB-4604.2 (wording), AMB-4604.3 (limits)
- **What it does:** States that a passing local check is not an approval and does not cover the human review.
- **Rules and edge cases:**
  - 1. The report states in one line that a pass means the automatic checks passed and that a person still reviews the pack.
  - 2. No copy calls a passing check approved, verified or ready.
  - 3. The check does not evaluate the description's accuracy, the licence or the credits, which the reviewer checks.
  - 4. No copy promises a review time or an outcome.
  - 5. The report never shows a score, a grade or a percentage.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no report string contains approved, verified or ready.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line at the top of the report.
- **Repo placement:** strings.
- **Dependencies:** AMB-4600.
- **Acceptance:**
  - [ ] Pass is not approval, stated.
  - [ ] Three things the check cannot judge.
  - [ ] No review time promise.
  - [ ] No score or percentage.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
