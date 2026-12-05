# 10.5 Card formats and authoring

**Status:** reachable - `apps/web/app/review/page.tsx` exists and the import graph reaches it; `packages/core/tests/cards.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `9fac79ef` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the card formats themselves: what each format stores, how it is authored, how an answer is graded, and what a client may render. Session flow is in `04-review-session-and-card-state.md`; scheduling is in `02-scheduling-comparison.md`; import of foreign card types is in `03-import-tts-card-stats.md`.

Verified in the tree before writing:

- `CardFormat` in `packages/core/src/types.ts` has ten members: `basic`, `cloze`, `mcq`, `typein`, `occlusion`, `sketch`, `proof_step`, `grammar`, `matching`, `exercise`.
- `CardContent` in the same file is one object with an optional branch per format, plus the shared fields listed below.
- `packages/core/src/cards.ts` holds `findClozeMarkers`, `replaceClozeMarkers`, `hasClozeMarker`, `parseCloze`, `clozeSegments`, `buildCloze`, `evaluateClozeAnswer`, `normalizeAnswer`, `evaluateTypeinAnswer`, `isCardAnswerCorrect`, `isCardFormat`, `validateCardContent`, `pickBasicFront`, `pickCardPrompt`, `cardPreviewText`, `interleaveQueue`, `stripBulletMarker`, `syncBulletCard`.
- `packages/core/src/practice/` holds the exercise engine: `exerciseSchema` and one schema per type (`mcqSchema`, `multiSchema`, `trueFalseSchema`, `numericSchema`, `typeInSchema`, `clozeSchema`, `orderingSchema`, `parsonsSchema`, `matchingSchema`, `categorizeSchema`, `freeTextSchema`, `codeSchema`), `gradeExercise`, `scoreToGrade`, `EXERCISE_CATALOG`, and the successive-relearning state machine in `successive-relearning.ts`.
- Tables: `cards` (line 120) with `type`, `content` as JSON, `tags`, `source`, `skillId`, `sourceKey`; `images` (id, filename, mime, data as base64); `cardAttemptImages` (cardId, reviewId, imageData, createdAt).

### CRD-001 One format set, one content schema, one validator

- **Parent / sub-features:** root of 10.5. Children CRD-002 to CRD-010, one per format family. Related LRN-001 (cards from blocks).
- **What it does:** Every card declares one of ten formats and stores its content in the matching branch of a single JSON object. A card that does not validate against its format is refused at write time and reported at read time instead of rendering as a blank card.
- **Rules and edge cases:**
  - 1. `isCardFormat` is the only place a format string is accepted; an unknown format fails the write with a message naming the accepted values.
  - 2. `validateCardContent` checks the content against its format branch and returns the reasons it failed, not a boolean alone.
  - 3. A card may carry more than one branch in storage (an import can bring a `basic` and a `cloze` branch), but only the branch matching `cards.type` is rendered and graded.
  - 4. The shared fields are `tags`, `source`, `skillId` and `sourceKey`; `sourceKey` is unique, so a re-import of the same course card updates the row in place and keeps its scheduling state.
  - 5. Format is immutable after the first review. Changing it would leave a `revlog` history that describes a different task, so the UI offers "create a new card and suspend this one" instead.
  - 6. Before the first review the format may change, and the old content branch is replaced rather than merged.
  - 7. Empty strings are not valid content. A front with only whitespace fails validation, as does a cloze with no marked range.
  - 8. A format that needs a resource (an image for occlusion, a rubric for sketch) fails validation when the resource id does not resolve, and the error names the missing resource.
  - 9. Validation runs on the write path for web, MCP, CLI and import alike, because all four call the same function.
  - 10. A card whose stored content stops validating after a schema change renders a repair state with the option to edit or suspend, never an empty card in a session.
- **Data:** `cards.type` typed as `CardFormat`, `cards.content` as `CardContent` JSON. No new column; a `proposal` `cards.contentVersion` integer would let the repair path know which schema wrote the row.
- **API and events:** card create and update routes (`new` under `apps/web/src/server/handlers/cards/`), MCP `cards` tool (`apps/mcp/src/tools/cards.ts`, exists), CLI card commands (`apps/cli/src/commands/`, `[~]`). Events `card.created`, `card.updated`, `card.validation.failed`.
- **UI:** the editor shows the format picker, then only the fields of that format; validation errors sit under the field they belong to; the repair state appears on the card and in the deck's problem list.
- **Repo placement:** `packages/core/src/cards.ts` (all validators exist), `packages/core/src/types.ts` (`CardFormat`, `CardContent`), editor `apps/web/app/decks` (exists), tests `packages/core/tests/cards.test.ts` (exists).
- **Dependencies:** LRN-001, SES-003 grading, IMP entries in `03-import-tts-card-stats.md`.
- **Acceptance:**
  - [ ] An unknown format string is refused with the accepted list.
  - [ ] Each of the ten formats has a fixture that passes and one that fails validation with a named reason.
  - [ ] Changing format after the first review is refused and offers the suspend-and-recreate path.
  - [ ] A re-import with the same `sourceKey` updates the row and keeps FSRS state.
  - [ ] A card failing validation after a schema change shows the repair state, not a blank card.
- **Test plan:** unit table over ten formats times pass and fail fixtures; handler test for each write path calling the same validator; UI test for the repair state.
- **Sources:** our design; the union, the content type and the validator were read in `packages/core/src/cards.ts` and `types.ts`. Card types in `../research/anki-inventory-03-templates-addons-sync.md` are an idea input only, and nothing from that file's note types is copied.
- **Baseline:** `[x]` the union, the content type, `validateCardContent` and `isCardFormat` exist; the repair state, the content version and the format-change rule are `[ ]`.
- **Arabic and RTL:** Format names are translated; the editor mirrors; a mixed Arabic and Latin front keeps Latin runs left to right inside the Arabic paragraph, and the format picker opens on the reading side.

### CRD-002 Cloze authoring and grading

- **Parent / sub-features:** CRD-001. Children CRD-002.1 (markers), CRD-002.2 (modes), CRD-002.3 (hints), CRD-002.4 (multiple deletions).
- **What it does:** A cloze card hides one or more marked ranges inside a sentence. The learner fills them in, types them, or lists them, depending on the mode chosen when the card was written.
- **Rules and edge cases:**
  - 1. Markers are parsed by `parseCloze` into segments and blanks, and `clozeSegments` gives the renderable pieces, so the editor and the review screen agree on where the gaps are.
  - 2. `hasClozeMarker` decides whether a pasted text is a cloze at all; text without a marker becomes a basic card or is refused, never a cloze with zero blanks.
  - 3. The three modes are `basic` (one blank shown, the rest visible), `typein` (typed answers) and `enumeration` (list all blanks in any order). The mode is stored in `cloze.mode`.
  - 4. `evaluateClozeAnswer` returns per-blank results, so a partly correct answer is shown as partly correct rather than as a single failure.
  - 5. `buildCloze` produces the review text from stored segments, so a card is never re-parsed from a rendered string and cannot lose a marker in round trip.
  - 6. A hint belongs to the card, not to one blank, and is shown on request only. Asking for the hint is recorded with the review (`proposal`: a `usedHint` flag on the review request) so the stats can tell hinted from unhinted reviews.
  - 7. Multiple deletions are allowed, with a `proposal` cap of 5 blanks per card and a warning above 3, because more blanks turn one card into a list recall task.
  - 8. An empty blank is invalid; a blank that contains only punctuation is invalid.
  - 9. A blank whose answer is longer than 60 characters is allowed but flagged in the editor, because typing it is slow and the card becomes a writing drill (`proposal`).
  - 10. In `enumeration` mode, duplicate answers count once, and order never matters.
  - 11. The Arabic text path keeps diacritics inside the blank and treats a blank that crosses a word boundary as one blank, so an RTL render cannot split it.
- **Data:** `cards.content.cloze` with `text`, `answers[]`, `mode`, `hint`. No new column.
- **API and events:** create and update through the card routes; grading through the review route with the cloze evaluation done in core. Event `card.cloze.graded` (`proposal`).
- **UI:** editor with a marker toolbar, a per-blank preview, a mode selector and a hint field; review screen with one blank at a time in `basic`, an input per blank in `typein`, and a list builder in `enumeration`.
- **Repo placement:** `packages/core/src/cards.ts` (`parseCloze`, `clozeSegments`, `buildCloze`, `evaluateClozeAnswer`, `hasClozeMarker`, `findClozeMarkers`, `replaceClozeMarkers`, all exist), review page `apps/web/app/review/page.tsx` (exists), tests `packages/core/tests/cards.test.ts`.
- **Dependencies:** CRD-001, CRD-003 normalization, LRN-001.2 (cloze from a highlighted range).
- **Acceptance:**
  - [ ] Text without a marker cannot be saved as a cloze.
  - [ ] A three-blank card in `enumeration` accepts the answers in any order.
  - [ ] A partly correct answer reports per-blank results.
  - [ ] Saving and reopening a card preserves every marker exactly.
  - [ ] An Arabic blank crossing a word boundary renders as one gap in RTL.
- **Test plan:** unit tests for the parser and the builder over Arabic and Latin fixtures; grading tests per mode; a round-trip test that saves, reloads and compares segments.
- **Sources:** our design; every function named in this entry was read in `packages/core/src/cards.ts`. Cloze syntax in `../research/anki-inventory-03-templates-addons-sync.md` and `../research/mochi-inventory-01-cards-templates-srs.md` is an idea input; our marker syntax is our own and is documented in the editor help.
- **Baseline:** `[x]` parser, builder, segmentation and evaluation exist; the hint logging, the blank cap and the editor warnings are `[ ]`.
- **Arabic and RTL:** The gap renders as a single mirrored box, the hint is right aligned, and the marker characters themselves are never shown to the learner in either direction.

### CRD-003 Type-in answers and answer normalization

- **Parent / sub-features:** CRD-001. Children CRD-003.1 (normalization), CRD-003.2 (accepted answer list), CRD-003.3 (near-miss feedback).
- **What it does:** The learner types the answer and the app compares it against the accepted answers after normalization, so a missing diacritic, a different Arabic letter form or a comma does not count as a wrong answer, while a different word does.
- **Rules and edge cases:**
  - 1. `normalizeAnswer` is the single normalization used by type-in cards and by cloze blanks in `typein` mode.
  - 2. Normalization folds case, trims, collapses internal whitespace and unifies common punctuation spacing.
  - 3. Arabic normalization folds alef forms, yeh and alef maqsura forms, teh marbuta, tatweel and optional diacritics. The folded form is used for comparison only; the learner's own spelling is what the card displays back.
  - 4. Numeral forms are folded so `٤` and `4` compare equal, and Arabic decimal and thousands separators are unified.
  - 5. `evaluateTypeinAnswer` compares against every entry in `acceptedAnswers`, and the list is shown after the grade so the learner sees what else counted.
  - 6. A near miss within a stated edit distance is graded wrong but shown as "almost", with the difference highlighted. It never changes the grade, because a generous grade would corrupt the scheduler.
  - 7. An answer list with more than 20 entries is refused in the editor; beyond that the card is a guessing game (`proposal`).
  - 8. A blank accepted answer is invalid, and so is an answer that normalizes to the same string as another entry; the editor collapses duplicates.
  - 9. Typing performance is not part of the grade. `timeMs` is recorded but never used to fail an answer.
  - 10. The comparison never runs on the client alone: the same function runs on the server so a modified client cannot mark itself correct.
- **Data:** `cards.content.typein` with `question`, `acceptedAnswers[]`, `variants[]`. No new column.
- **API and events:** grading in the review route through `isCardAnswerCorrect`; event `card.typein.graded` (`proposal`).
- **UI:** a single input with the learner's keyboard, an "almost" state that shows the difference, the accepted list after the grade, and an IME-safe commit that does not grade mid-composition.
- **Repo placement:** `packages/core/src/cards.ts` (`normalizeAnswer`, `evaluateTypeinAnswer`, `isCardAnswerCorrect`, all exist), `packages/core/src/practice/schema.ts` (`typeInSchema`, exists), tests `packages/core/tests/cards.test.ts`.
- **Dependencies:** CRD-001, CRD-002, ARB entries in area 13 for digit and diacritic policy.
- **Acceptance:**
  - [ ] `٤` and `4` compare equal in the same answer.
  - [ ] An answer without diacritics is accepted for a card whose accepted answer has them.
  - [ ] A near miss is graded wrong and shown as almost.
  - [ ] A duplicate accepted answer is collapsed in the editor.
  - [ ] Grading does not fire while an IME composition is open.
- **Test plan:** a normalization table with at least 20 pairs covering Arabic, Latin, digits and spacing; grading tests for accept, reject and near miss; a UI test for the IME case.
- **Sources:** our design; the three functions were read in `packages/core/src/cards.ts`. Diacritic and digit handling follows the locale policy researched in `../research/diacritics-keyboard-inventory-09.md` and `../research/cldr-arabic-numbers-dates-bidi-04.md`, cited here as idea inputs, not as adopted vendor behavior.
- **Baseline:** `[x]` normalization and evaluation exist; the near-miss display, the answer-list cap and the IME guard are `[ ]`.
- **Arabic and RTL:** The input keeps the learner's script, the difference view marks the changed letters rather than the changed bytes, and the accepted list is right aligned with each entry on its own line.

### CRD-004 Multiple choice with stepwise reveal

- **Parent / sub-features:** CRD-001. Children CRD-004.1 (options and reveal), CRD-004.2 (rationale), CRD-004.3 (variants).
- **What it does:** A multiple choice card shows the question first and the options only after the learner commits to answering, which keeps the options from priming the answer. After the choice, the rationale for each option is available.
- **Rules and edge cases:**
  - 1. `cards.content.mcq` stores `question`, `options[]`, `correctIndex` and an optional `rationale`, plus `variants[]`.
  - 2. `correctIndex` must point at an existing option; a card whose index is out of range fails validation.
  - 3. Two options with identical text after normalization are refused, since one of them would be unanswerable.
  - 4. The stepwise reveal is the default: question, then a "show options" action, then the choice. A deck setting may turn the reveal off for exam simulation, where the options are part of the question.
  - 5. A wrong choice is graded Again; a right choice is graded by the deck's rule for choice cards, which is Good by default and Easy only when the learner also wrote the reason (see CRD-004.2).
  - 6. The rationale is shown after the grade and is never shown before it.
  - 7. An option count outside 2 to 6 is refused (`proposal`), because one option is not a question and seven is a reading task.
  - 8. The correct answer position is randomized per exposure when the deck setting asks for it, and the randomization is seeded from the card id and the review count so a retried request produces the same order.
  - 9. Shuffling never changes `correctIndex` in storage; the mapping lives in the request.
  - 10. An imported multiple choice card with no rationale is valid, and the review screen simply omits the rationale block.
- **Data:** `cards.content.mcq` as above. No new column.
- **API and events:** grading through the review route; the chosen option index is part of the grade request (`proposal` field `choice`) so the log can support option-level stats later.
- **UI:** question, a reveal action, the options as buttons with a stable physical order, the rationale panel after the grade, and a keyboard path 1 to 6 for options.
- **Repo placement:** `packages/core/src/cards.ts` (validation, exists), `packages/core/src/practice/schema.ts` (`mcqSchema`, `multiSchema`, exist), review page (exists), tests `packages/core/tests/cards.test.ts` and `practice.test.ts`.
- **Dependencies:** CRD-001, CRD-009 variants, SES-003.
- **Acceptance:**
  - [ ] Options are hidden until the reveal action by default.
  - [ ] An out-of-range `correctIndex` fails validation.
  - [ ] Two identical options are refused.
  - [ ] Shuffled order is stable for the same card and review count.
  - [ ] The rationale never appears before the grade.
- **Test plan:** unit tests for validation and for the seeded shuffle; grading tests for right and wrong; UI test for the reveal flow and the rationale placement.
- **Sources:** our design; the content branch and the practice schemas were read in the tree. The stepwise reveal is our own choice and is not taken from any product in the research set.
- **Baseline:** `[~]` the content branch, the validator and the practice schemas exist; the stepwise reveal, the option cap and the seeded shuffle are `[ ]`.
- **Arabic and RTL:** Option letters use the learner's alphabet order when the locale asks for it, options are right aligned, and a Latin formula inside an Arabic option stays left to right as a unit.

### CRD-005 Image occlusion

- **Parent / sub-features:** CRD-001. Children CRD-005.1 (rectangles), CRD-005.2 (modes), CRD-005.3 (groups), CRD-005.4 (labelling).
- **What it does:** A card covers parts of a diagram and asks the learner to recall what is hidden. The covered areas are stored as rectangles normalized to the image, so the same card renders correctly at any screen size.
- **Rules and edge cases:**
  - 1. `cards.content.occlusion` stores `imageId`, `rects[]` and an optional `mode`. Each rect has a normalized x, y, width and height between 0 and 1, an `id`, and an optional `label`.
  - 2. Normalized coordinates are the storage form; pixels are computed at render time from the displayed image box, never stored.
  - 3. A rect outside 0 to 1, or with zero width or height, fails validation.
  - 4. Rectangles may overlap; the overlap area is drawn once and belongs to both rects, and the review asks for each rect's own label.
  - 5. The two modes are `hide-all-guess-one` (all rects covered, one asked at a time) and `hide-one-guess-one` (only the asked rect is covered, the rest visible as context). The default is the first.
  - 6. `groupId` groups rects so a set of occlusions made from one image stay together for sibling burying (SES-005 rule 2).
  - 7. The image is referenced by id from `images`, so a card is small and the bytes live once. Deleting an image that a card references is refused while the card exists.
  - 8. An image larger than the stored-size cap is downscaled on upload with the original dimensions kept in the card content for coordinate math (`proposal` for the cap; the mechanism is `[unverified]` until the upload path is read).
  - 9. A label is text, and an empty label means the answer is "identify the region" with the label revealed after the grade.
  - 10. Keyboard access: Tab moves between rects and Enter reveals, and every rect has an accessible name built from its label or its index.
  - 11. A card whose image is missing renders the repair state from CRD-001 rule 10 rather than an empty frame.
- **Data:** `cards.content.occlusion` and `images` (both exist). No new column.
- **API and events:** image upload route (`[~]`, confirm under `apps/web/src/server/handlers/`), card routes for save; event `card.occlusion.saved`.
- **UI:** an editor with a drag-to-draw surface, rect list with labels, mode selector and a per-rect preview; a review screen that draws the masks at the image's aspect ratio and never stretches the picture.
- **Repo placement:** `packages/core/src/cards.ts` (validation, add rect checks), `packages/core/src/media.ts` (exists, image handling), editor `apps/web/app/decks` (exists), tests `packages/core/tests/cards.test.ts`.
- **Dependencies:** CRD-001, CRD-010 media, SES-005 sibling burying, PLAT entries in area 25 for touch.
- **Acceptance:**
  - [ ] The same card renders identically at three viewport sizes because coordinates are normalized.
  - [ ] A rect at 1.2 or with zero size fails validation.
  - [ ] Both modes are reachable and the default is `hide-all-guess-one`.
  - [ ] Deleting a referenced image is refused.
  - [ ] Every rect is reachable and named for a screen reader.
- **Test plan:** unit tests over coordinate validation and the ask-one selection; a visual test at three widths; an accessibility test on the rect list; manual script with a rotated phone.
- **Sources:** our design; the content branch was read in `packages/core/src/types.ts`. Image occlusion in `../research/anki-inventory-03-templates-addons-sync.md` is an idea input only.
- **Baseline:** `[~]` the branch, the `images` table and the attempt-image table exist; the editor surface, the mode selector and the accessibility naming are `[ ]`.
- **Arabic and RTL:** The image itself is never mirrored, only the surrounding chrome, and a labelled region keeps its label anchored to the region rather than to the page direction.

### CRD-006 Sketch cards and rubrics

- **Parent / sub-features:** CRD-001. Children CRD-006.1 (drawing surface), CRD-006.2 (rubric), CRD-006.3 (attempt storage).
- **What it does:** The learner draws from memory, then compares the drawing with a reference image, a reference text or a rubric, and grades themselves against that rubric.
- **Rules and edge cases:**
  - 1. `cards.content.sketch` stores `prompt`, an optional `referenceImageId` or `referenceImageUrl`, an optional `referenceText` and an optional `rubric[]`.
  - 2. At least one of the three reference forms must be present; a sketch card with none is refused, because the learner would have nothing to compare against.
  - 3. A `referenceImageUrl` is a remote link and is displayed only after the learner allows remote images for the deck; the default is to show the prompt and offer to load it (`proposal`).
  - 4. The rubric is a list of checkable statements, shown as checkboxes after the drawing, and the number of checked statements is recorded with the review.
  - 5. The grade comes from the rubric result through a stated mapping: all statements met is Easy, most met is Good, some met is Hard, none is Again. The mapping is `proposal` and is shown on the deck settings screen.
  - 6. Drawings are stored per attempt in `card_attempt_images` with the card id and the review id, so a learner can see progress over time.
  - 7. Storage of attempts is bounded: the last N attempts per card are kept (default 10, `proposal`) and older ones are deleted on the next attempt, with the count stated in settings.
  - 8. An attempt image is never sent anywhere except the user's own sync, and it is excluded from a content-only export (EXP entries in area 15).
  - 9. The drawing surface works with a stylus, a finger and a mouse, and pressure is optional; a device without pressure still draws.
  - 10. Clearing the canvas is one action with undo, and leaving the card with a drawing asks whether to keep it as an attempt or discard it.
  - 11. Ink entries in area 18 own the stroke model; this card stores a rendered image plus the stroke data when the ink module is available (`[unverified]` until the ink format is read).
- **Data:** `cards.content.sketch`, `card_attempt_images` (both exist). No new column.
- **API and events:** attempt save route (`new`), card routes for save; event `card.sketch.attempted`.
- **UI:** prompt, canvas, rubric checklist, reference reveal, and a history strip of past attempts; the reference panel never covers the canvas in either direction.
- **Repo placement:** `packages/core/src/cards.ts` (validation), `apps/web/src/ui/InkPad.tsx` (exists, PNG data URL per the lane brief; confirm the stroke model in area 18), handler for attempts (`new`), tests `packages/core/tests/cards.test.ts`.
- **Dependencies:** CRD-001, CRD-010, INK entries in area 18, HIS for sync of attempt rows.
- **Acceptance:**
  - [ ] A sketch card with no reference of any kind is refused.
  - [ ] The rubric result maps to a grade by the stated rule.
  - [ ] Attempts beyond the cap are deleted oldest first and the count is reported.
  - [ ] A device without pressure still produces a usable drawing.
  - [ ] A remote reference is not fetched before the learner allows it.
- **Test plan:** unit tests for validation and the rubric mapping; a UI test on the canvas with a pointer event fixture; a storage test that writes eleven attempts and checks ten remain.
- **Sources:** our design; the content branch and `card_attempt_images` were read in the tree. Sketch and rubric ideas appear in `../research/quarantine/goodnotes-inventory-01-ink-ocr-audio-pdf.md` (QUARANTINED, no credit), which is quarantined, so nothing is taken from it and the entry stands on our own design.
- **Baseline:** `[~]` the content branch, the attempt table and `InkPad` exist; the rubric mapping, the attempt cap and the remote-image consent are `[ ]`.
- **Arabic and RTL:** The canvas is a neutral surface and is not mirrored; the rubric list and the history strip mirror, and a reference text in Arabic is right aligned beside a drawing.

### CRD-007 Proof-step and grammar cards

- **Parent / sub-features:** CRD-001. Children CRD-007.1 (proof step), CRD-007.2 (grammar pattern), CRD-007.3 (mixed script).
- **What it does:** Two narrow formats serve subjects where the answer is a step in a chain or a form inside a sentence. A proof card asks which justification supports a given step. A grammar card hides a pattern inside an example sentence.
- **Rules and edge cases:**
  - 1. `cards.content.proof_step` stores `theorem`, `proofSteps[]`, `stepIndex`, `justification` and an optional `sourceLemma`.
  - 2. `stepIndex` must point at an existing step; an out of range index fails validation.
  - 3. The card asks for the justification of the chosen step, and the answer is compared with `justification` after normalization (CRD-003).
  - 4. `sourceLemma` is shown only after the grade, so it cannot be used as the answer.
  - 5. `cards.content.grammar` stores `sentence`, `pattern`, `target` and an optional `translation`.
  - 6. `target` must appear in `sentence`; if it does not, the card fails validation, because there is nothing to hide.
  - 7. The translation is hidden until after the grade and is never part of the comparison.
  - 8. A grammar card in Arabic stores the sentence with the learner's own diacritics and the comparison folds them (CRD-003 rule 3), so the same pattern typed without diacritics is accepted.
  - 9. Mixed script is expected: an Arabic sentence with a Latin technical term keeps the term left to right inside the sentence, and the hidden target may be either script.
  - 10. Both formats are gradable by the same review flow as a type-in card and carry no separate scheduler state.
- **Data:** `cards.content.proof_step` and `cards.content.grammar` (both exist in the type). No new column.
- **API and events:** the card routes and the review route; no separate events.
- **UI:** proof cards show the theorem, the steps with the asked step marked, and a single answer field; grammar cards show the sentence with a gap and the pattern as a hint on request.
- **Repo placement:** `packages/core/src/cards.ts` (validation), `packages/core/src/practice/schema.ts` (exercise types for the same shapes, exists), review page (exists).
- **Dependencies:** CRD-001, CRD-003, CRD-002.
- **Acceptance:**
  - [ ] An out-of-range `stepIndex` fails validation.
  - [ ] A grammar card whose target is absent from the sentence is refused.
  - [ ] The translation and the lemma never appear before the grade.
  - [ ] A diacritic-free Arabic answer is accepted for a diacritized target.
- **Test plan:** unit tests for both validators; grading tests with Arabic and Latin fixtures; UI test for the hidden fields.
- **Sources:** our design; both branches were read in `packages/core/src/types.ts`. Nothing in this entry comes from a competitor.
- **Baseline:** `[~]` both branches exist in the content type and are validated by the shared validator; no editor screen was found for either, so the UI is `[ ]`.
- **Arabic and RTL:** The proof list is ordered top to bottom and mirrors its numbering column; the grammar gap in an Arabic sentence renders as one mirrored box even when the target is a Latin term.

### CRD-008 Matching and practice-engine cards

- **Parent / sub-features:** CRD-001. Children CRD-008.1 (matching), CRD-008.2 (exercise cards), CRD-008.3 (successive relearning state).
- **What it does:** A matching card asks the learner to pair items, and an exercise card carries any of the twelve practice-engine types. Both are scheduled like any other card, so practice and review share one memory model.
- **Rules and edge cases:**
  - 1. `cards.content.matching` stores `pairs[]` with a left and a right string; fewer than two pairs is refused.
  - 2. A pair with an empty side, or a left value repeated, fails validation; a repeated right value is allowed only when the deck setting permits one-to-many pairing.
  - 3. `cards.content.exercise` stores an `Exercise`, validated by `exerciseSchema`, which narrows by type to one of the twelve schemas.
  - 4. The twelve types are those in `EXERCISE_CATALOG`; a type outside the catalog fails validation and the error names the catalog.
  - 5. Grading goes through `gradeExercise`, which returns a score and per-part results, and `scoreToGrade` maps the score to one of the four ratings. The mapping is fixed in code, not in the UI.
  - 6. A partial score never becomes Easy. Easy requires a full score on the first attempt, as `scoreToGrade` defines it.
  - 7. Successive relearning state for a card lives in `practice/successive-relearning.ts` (`initialSrState`, `recordSrResult`, `needsAnotherRecall`) and is separate from the FSRS state; a card may be due for FSRS while its successive-relearning criterion is already met, and the two are reported apart.
  - 8. A matching card shuffles the right column per exposure with a seed from the card id and the review count (CRD-004 rule 8).
  - 9. A `code` exercise is graded by its own comparison rule, and its language is declared in the exercise; an unsupported language fails validation instead of grading everything wrong.
  - 10. A `freeText` exercise has no automatic grade and is self-graded with a rubric, like a sketch card, and the self-grade is labelled as such in the log.
  - 11. An exercise card with a score below the mastery threshold queues a remediation item through the practice engine rather than only rescheduling the card.
- **Data:** `cards.content.matching`, `cards.content.exercise` (both exist). No new column; the successive-relearning state is a `proposal` column or a side table if it is not already stored.
- **API and events:** grading through the review route and the practice engine; event `card.exercise.graded` with the score.
- **UI:** matching as two columns with drag or tap pairing and keyboard pairing; exercises rendered by type with their own answer controls; the remediation banner when a queue item is created.
- **Repo placement:** `packages/core/src/practice/` (`grade.ts`, `schema.ts`, `catalog.ts`, `successive-relearning.ts`, all exist), `packages/core/src/cards.ts` (validation), review page (exists), tests `packages/core/tests/practice.test.ts`.
- **Dependencies:** CRD-001, CRD-003, SES-003, area 10.8 courses for remediation links.
- **Acceptance:**
  - [ ] A matching card with one pair is refused.
  - [ ] Each of the twelve exercise types has a passing and a failing fixture.
  - [ ] A partial score maps to Hard or Again, never Easy.
  - [ ] FSRS due state and successive-relearning state are reported separately.
  - [ ] A free-text self-grade is labelled as self-graded in the log.
- **Test plan:** table tests over the twelve types; a mapping test from scores to grades; a UI test for keyboard pairing; a test that the two states cannot overwrite each other.
- **Sources:** our design; the engine, the catalog and the schemas were read in `packages/core/src/practice/`. Matching and pair games in `../research/quizlet-inventory-01-study-modes-srs.md` are an idea input only.
- **Baseline:** `[x]` the practice engine, its twelve schemas and `gradeExercise` exist; the matching card branch exists in the type; the review-screen rendering of exercise cards is `[~]`.
- **Arabic and RTL:** Pairing columns mirror so the left column sits on the right, pair arrows point in the reading direction, and a mixed-script pair keeps each value's own direction.

### CRD-009 Front variants and rotating prompts

- **Parent / sub-features:** CRD-001. Children CRD-009.1 (variants), CRD-009.2 (prompt picking), CRD-009.3 (surface-form resistance).
- **What it does:** A card may carry several phrasings of the same question. Each exposure uses a different one, so the learner cannot pass by recognizing the wording rather than recalling the fact.
- **Rules and edge cases:**
  - 1. `variants[]` exists on the `basic`, `mcq` and `typein` branches, and holds alternate phrasings of the question, not alternate answers.
  - 2. `pickCardPrompt` chooses the phrasing for an exposure, and `pickBasicFront` is the `basic` case of the same rule.
  - 3. The choice is deterministic per card and review count, so a retried request shows the same phrasing and the log stays honest.
  - 4. The first exposure uses the first variant, which is the authored phrasing; later exposures rotate.
  - 5. A variant identical to another after normalization is refused, since it would not rotate anything.
  - 6. `cardPreviewText` builds the list preview from the first variant only, so the card list stays stable while sessions rotate.
  - 7. Variants never change the accepted answer list; a card whose variants imply different answers is a different card and the editor says so.
  - 8. The number of variants is capped at 5 (`proposal`), because authoring more phrasings than that is work nobody does.
  - 9. Rotating phrasing is off by default for exam-simulation decks, where the wording must match the exam's own.
  - 10. The rotation index is derived, never stored on the card, so undo (SES-004) restores the same phrasing the learner saw.
- **Data:** `cards.content.*.variants` (exists on three branches). No new column.
- **API and events:** no route of its own; the review route returns the chosen prompt in the queue response (`[~]`, confirm the field name).
- **UI:** the editor shows variants as a numbered list with a duplicate warning; the review screen shows only the chosen phrasing with no indicator that others exist.
- **Repo placement:** `packages/core/src/cards.ts` (`pickCardPrompt`, `pickBasicFront`, `cardPreviewText`, all exist), review page (exists), tests `packages/core/tests/cards.test.ts`.
- **Dependencies:** CRD-001, CRD-004, SES-004.
- **Acceptance:**
  - [ ] Two exposures of the same card show different phrasings when variants exist.
  - [ ] A retried request for the same review count shows the same phrasing.
  - [ ] A duplicate variant is refused in the editor.
  - [ ] The card list preview does not change between sessions.
  - [ ] Exam-simulation decks keep the authored phrasing.
- **Test plan:** unit tests for the picker over a seeded fixture; a handler test that repeats a request; a UI test for the list preview stability.
- **Sources:** our design; the three functions and the `variants` fields were read in the tree. The desirable-difficulty framing is stated in the type comments.
- **Baseline:** `[~]` the fields and the picker functions exist; the editor list, the cap and the exam-mode exemption are `[ ]`.
- **Arabic and RTL:** Variants are authored in the card's own language; a variant list in Arabic is right aligned and numbered with the learner's numerals, and rotation never reorders the list itself.

### CRD-010 Media on cards: images and audio

- **Parent / sub-features:** CRD-001. Children CRD-010.1 (images), CRD-010.2 (audio), CRD-010.3 (missing media).
- **What it does:** A card can carry an image on the front, the back or both, and an audio clip for listening practice. Media is stored once and referenced, so a card stays small and sync stays cheap.
- **Rules and edge cases:**
  - 1. Images live in `images` (id, filename, mime, base64 data) and cards reference the id; no card stores image bytes inline in its content.
  - 2. Accepted image types are limited to those the renderer can show without a plugin, and an unknown mime is refused with the accepted list (`proposal`: png, jpeg, webp, gif, svg with script stripped).
  - 3. An SVG is sanitized with the existing `html-scan.ts` rules before storage, since an SVG can carry script.
  - 4. Audio on a card references a media row and declares its language and duration; `packages/core/src/audio` and `audio.ts` exist and the audio entries in `03-import-tts-card-stats.md` (TTS-001 and after) own playback rules.
  - 5. A card may have at most one image per side and at most one audio clip per side (`proposal`), which keeps the review screen readable.
  - 6. Media is never auto-played on card show unless the deck says so; autoplay rules and the muted-first default are in TTS-005.
  - 7. A missing media row renders a visible placeholder that names the media and offers to relink or remove it, and the card is still gradable so a session is never blocked.
  - 8. Deleting a media row that is referenced by any card is refused while a reference exists, and the refusal lists the card count.
  - 9. Media is included in export and in sync and excluded from a content-only export, as EXP entries in area 15 define.
  - 10. Alt text is required for an image that carries the question and optional for a decorative one; the editor enforces the first case and offers the second.
  - 11. An image larger than the storage cap is downscaled on upload and the card content records that it was downscaled, so a later edit does not claim full resolution.
- **Data:** `images` (exists), the media rows used by `packages/core/src/media.ts` (exists). No new column.
- **API and events:** image and audio upload routes (`[~]`, confirm names under `apps/web/src/server/handlers/`), event `media.uploaded`, `media.referenced`, `media.deleted`.
- **UI:** an editor with drag and drop, a size and type readout before saving, alt text fields, and a relink flow from the placeholder.
- **Repo placement:** `packages/core/src/media.ts`, `packages/core/src/audio/`, `packages/core/src/html-scan.ts` (all exist), handlers (`[~]`), tests `packages/core/tests/cards.test.ts` plus a media test (`unknown`: confirm a media test file exists).
- **Dependencies:** CRD-005, CRD-006, TTS entries, HIS sync, PLAT entries for file pickers.
- **Acceptance:**
  - [ ] A card never stores image bytes in its content.
  - [ ] An SVG with a script is refused or sanitized, proven by a fixture.
  - [ ] Deleting a referenced image is refused with the card count.
  - [ ] A missing media row shows a placeholder and the card is still gradable.
  - [ ] An image that carries the question cannot be saved without alt text.
- **Test plan:** unit tests for mime filtering and SVG sanitization; a delete-guard test; a UI test for the placeholder and relink; a manual script with a large photo.
- **Sources:** our design; `images`, `media.ts`, `audio/` and `html-scan.ts` were read in the tree. Media handling in `../research/anki-inventory-03-templates-addons-sync.md` is an idea input only.
- **Baseline:** `[~]` the tables and the helpers exist; the caps, the alt-text rule, the delete guard and the placeholder are `[ ]`.
- **Arabic and RTL:** Alt text is authored per language and read as its own direction; a picture is never mirrored, and the audio controls mirror their order while the play triangle keeps its usual meaning.
