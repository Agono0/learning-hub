# 24.16 Exam question import (detailed entries)

**Status:** reachable - `packages/core/src/anki-export.ts` exists and the import graph reaches it; `packages/core/tests/anki-export-math.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-182+). Anchors: `packages/core/src/anki.ts` (`parseAnkiTxt`, verified), `packages/core/src/anki-export.ts` (`parseHubDeckJson`, verified), `packages/core/src/html-scan.ts` (verified to exist), `apps/extension/src/capture.ts` (verified to exist per folder 17 lane).

### ARE-182 Import past-paper questions from text

- **Parent / sub-features:** ARE-127.
- **What it does:** teachers and learners paste or upload past-paper text and turn it into exam questions through a guided mapping step.
- **Rules and edge cases:**
  1. The mapping step lets the user mark which lines are question, options, answer and explanation; nothing imports unreviewed.
  2. Detected structure shows as a preview table with counts before import.
  3. Each imported question links its source file name and import date for provenance.
  4. Import writes draft questions (ARE-127); publishing is a separate step.
- **Data:** Import batch rows. New migration, number assigned at implementation.
- **API and events:** Import route.
- **UI:** Mapping screen; preview table.
- **Repo placement:** Exam authoring area; import route.
- **Dependencies:** ARE-127, BAK-003.
- **Acceptance:**
  - [ ] A fixture paper imports with correct field mapping (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (import parsers verified).
- **Baseline:** [~] card import exists; [ ] exam-question mapping.
- **Arabic and RTL:** Pasted Arabic keeps diacritics as pasted (ARB-001); preview renders bidi-safe.

### ARE-183 Import questions from Anki decks

- **Parent / sub-features:** ARE-182.
- **What it does:** an existing Anki text export converts into exam questions, basic cards to short-answer, cloze to fill-in (verified representable formats).
- **Rules and edge cases:**
  1. Only formats Anki TSV represents (verified: basic, cloze) convert; the import names anything skipped.
  2. Cloze deletions map to fill-in blanks keeping `{{cN::}}` numbering (verified syntax).
  3. The import offers dedupe against existing questions using BAK-003 modes.
  4. Tags map to exam topics with a review step.
- **Data:** Import batch rows; question rows.
- **API and events:** Import route (`parseAnkiTxt` existing).
- **UI:** Format notice; dedupe step.
- **Repo placement:** Import route; exam authoring.
- **Dependencies:** ARE-127, ARE-182, BAK-003.
- **Acceptance:**
  - [ ] Cloze numbering survives the conversion (unit test, verified syntax).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (verified parser and syntax).
- **Baseline:** [~] parser exists; [ ] exam mapping.
- **Arabic and RTL:** Arabic card content imports unchanged (ARB-001).

### ARE-184 Import from Hub JSON collections

- **Parent / sub-features:** ARE-182.
- **What it does:** Hub JSON decks (verified lossless format) convert into exam sections, preserving every card format.
- **Rules and edge cases:**
  1. MCQ cards map to exam MCQ with their options and key intact (verified format support).
  2. Type-in cards map to short-answer; occlusion cards map to image-based questions with their media.
  3. Media referenced by the JSON imports through the media pipeline (ARE-093).
  4. The import summary lists per-format counts converted and skipped.
- **Data:** Import batch rows; media rows.
- **API and events:** Import route (`parseHubDeckJson` existing).
- **UI:** Summary screen.
- **Repo placement:** Import route; exam authoring.
- **Dependencies:** ARE-093, ARE-127, ARE-183.
- **Acceptance:**
  - [ ] An MCQ fixture keeps options and key (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (verified parser).
- **Baseline:** [~] parser exists; [ ] exam mapping.
- **Arabic and RTL:** Content imports unchanged.

### ARE-185 Web capture into question drafts

- **Parent / sub-features:** ARE-182.
- **What it does:** the browser extension (folder 17 owns capture) sends selected question text into the exam question drafts inbox.
- **Rules and edge cases:**
  1. Captured text lands as a draft with source URL and capture date; it is never published directly.
  2. The drafts inbox groups captures by source page for batch review.
  3. The capture action respects the site and never bypasses paywalls or login walls (capture rules, folder 17).
  4. Duplicate captures of the same selection merge with a count.
- **Data:** Draft rows with provenance fields.
- **API and events:** Capture inbox route (existing concept).
- **UI:** Drafts inbox; batch actions.
- **Repo placement:** Capture pipeline; exam authoring.
- **Dependencies:** ARE-127, ARE-182.
- **Acceptance:**
  - [ ] Two captures of the same selection merge (handler test).
- **Test plan:** Handler; manual.
- **Sources:** Repo code (capture module verified to exist).
- **Baseline:** [~] capture exists; [ ] exam drafts inbox.
- **Arabic and RTL:** Captured Arabic keeps its characters; inbox renders bidi-safe.

### ARE-186 Question provenance and licensing fields

- **Parent / sub-features:** ARE-182.
- **What it does:** every imported or authored question carries provenance: source type, reference, and a license note when known.
- **Rules and edge cases:**
  1. Source types: authored, pasted, file import, deck import, web capture; each renders a plain label.
  2. The license note is free text with a reminder that past papers may have usage terms; the app never asserts a license.
  3. Provenance shows on the question editor and in exports (ARE-149) per question or as a batch statement.
  4. Questions without provenance (older data) show unknown, never a fabricated source.
- **Data:** Provenance fields on question rows. New migration, number assigned at implementation.
- **API and events:** Question routes.
- **UI:** Editor provenance section; export statement.
- **Repo placement:** Exam authoring.
- **Dependencies:** ARE-127, ARE-149, ARE-182.
- **Acceptance:**
  - [ ] Exports include the provenance statement (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels are catalog entries.

### ARE-187 Bulk question operations

- **Parent / sub-features:** ARE-182.
- **What it does:** authors select questions in bulk to move between sections, retag, change type where lossless, or delete with confirm.
- **Rules and edge cases:**
  1. Type changes are offered only where lossless (MCQ to short-answer drops options, so it requires an extra confirm naming the loss).
  2. Bulk delete lists counts per section before confirming.
  3. Every bulk action writes one audit line (ARE-170 trail area) with the action and count.
  4. Bulk actions refuse on published exam versions; they apply to drafts only.
- **Data:** Question rows; audit rows.
- **API and events:** Question routes.
- **UI:** Bulk toolbar; confirm sheets.
- **Repo placement:** Exam authoring.
- **Dependencies:** ARE-127, ARE-170, ARE-182.
- **Acceptance:**
  - [ ] A lossy type change requires the extra confirm (UI test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-188 Import quality checks

- **Parent / sub-features:** ARE-182.
- **What it does:** before publishing, an import batch runs checks: empty questions, duplicate stems, options without a key, and unbalanced cloze markers.
- **Rules and edge cases:**
  1. Each check lists offending questions with one-click jump to edit.
  2. Publishing is blocked only by empty questions and missing keys; other findings are warnings.
  3. Check results store with the batch so a later reviewer sees the same findings.
  4. Re-running checks after edits updates the stored result.
- **Data:** Check result rows per batch.
- **API and events:** Import route.
- **UI:** Check report screen.
- **Repo placement:** Exam authoring; import route.
- **Dependencies:** ARE-127, ARE-182, ARE-183.
- **Acceptance:**
  - [ ] A batch with a missing key cannot publish (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Check names are catalog entries.
