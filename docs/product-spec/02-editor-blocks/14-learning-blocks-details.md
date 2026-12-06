# 02.14 Learning block details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/brilliant-inventory-01-assessment.md` (assessment layer concepts, ideas only, proprietary source), `../research/notion-inventory-02-blocks.md` (block concepts). Learning blocks are the BLK-080 to BLK-083 family; deck and card lifecycle belong to the LRN lane (coordinate); this file owns the editor-side blocks.

### BLK-246 Flashcard block card model

- **Parent / sub-features:** BLK-080, BLK-155. Children: LRN lane (deck lifecycle).
- **What it does:** the flashcard block holds a deck of cards inline in a page; each card has a front and a back.
- **Rules and edge cases:**
  1. Card content: front and back are each rich content (marks, images, equations, code per BLK-020 and the block restrictions of BLK-155's settings), never nested blocks beyond one level (proposal; cards are leaf content).
  2. A card can mark a front field as "cloze source": selecting text in the front and choosing "make cloze" creates a `{{c1::...}}`-style masked region stored as structured data, not marker text (proposal; marker text in storage is an export concern, BLK-255).
  3. Cards have stable ids (BLK-002 pattern) so review history (LRN lane) survives content edits.
  4. Card order is manual by default with a shuffle option at review time (BLK-247), never stored shuffled (proposal).
  5. Deleting a card with review history asks: keep history (card archived, excluded from review) or delete both (proposal; the archive default protects the LRN lane's statistics).
- **Data:** flashcard block `{ cards: [{ id, front, back, archived? }] }` (proposal shape; LRN lane owns review records).
- **API and events:** card CRUD through the block transaction path (BLK-030); review events per LRN.
- **UI:** card list editor with front and back fields per card.
- **Repo placement:** core `packages/core/src/blocks/flashcard.ts` (new), tests `packages/core/tests/flashcard.test.ts` (new).
- **Dependencies:** BLK-002, BLK-003, BLK-020, BLK-030, BLK-155, LRN entries.
- **Acceptance:**
  - [ ] Cloze creation and structured storage tested.
  - [ ] Archive-versus-delete path tested.
  - [ ] Id stability across edits tested.
- **Test plan:** unit.
- **Sources:** proposal; grounded on BLK-155 settings.
- **Baseline:** [~] Partly built. `packages/core/src/blocks/flashcard.ts` holds cards with stable ids, add, update, archive, remove and move, and the flashcard kind is in the registry (`packages/core/tests/blocks-editor-ui.test.ts`). Not built: cloze creation. Checked at commit 02520e00.
- **Arabic and RTL:** card fields follow per-field direction (BLK-108); Arabic cloze selections operate on logical ranges.

### BLK-247 Flashcard review session flow

- **Parent / sub-features:** BLK-246. Children: LRN lane (scheduling).
- **What it does:** reviewing a deck in place: flip, grade, next, with session states.
- **Rules and edge cases:**
  1. Review starts from the block's "review" action and runs in an overlay: card front, reveal action, then grading (proposal).
  2. Grading scale comes from the LRN lane's scheduler (`unknown` scale until that lane lands; the block renders whatever scale it is given, proposal).
  3. Session states: intro (count, shuffle toggle), in-progress (position indicator "3 of 12"), summary (graded counts, again-list) (proposal).
  4. Shuffle is per session (BLK-246 rule 4); "again" cards repeat within the session after the remaining queue (proposal).
  5. Keyboard: Space reveals, number keys grade, Escape ends with the summary of what was done (proposal; full keyboard path per BLK-107).
  6. A session interrupted (navigate away) saves its position and offers resume (proposal).
- **Data:** session state is ephemeral except the recorded grades (LRN storage).
- **API and events:** grade events to the LRN lane (coordinate names).
- **UI:** review overlay with the three states.
- **Repo placement:** web `apps/web/src/components/editor/FlashcardReview.tsx` (new), tests (new).
- **Dependencies:** BLK-107, BLK-246, LRN entries.
- **Acceptance:**
  - [ ] State machine tested (intro, progress, summary, interrupt-resume).
  - [ ] Full keyboard session tested.
- **Test plan:** UI tests.
- **Sources:** review flow proposal; low-stakes continuous practice concept per `brilliant-inventory-01-assessment.md` (ideas only).
- **Baseline:** [ ] new.
- **Arabic and RTL:** the overlay mirrors; position indicator localizes numerals per LAN-006.

### BLK-248 Flashcard scheduling linkage

- **Parent / sub-features:** BLK-246. Children: LRN lane.
- **What it does:** what the block knows about scheduling: due counts and review entry points.
- **Rules and edge cases:**
  1. The block shows "N due" from the LRN lane's schedule; zero due shows "all caught up" with an optional practice-anyway review (proposal; practice without scheduling effect is the LRN lane's call, `unknown` until it lands).
  2. Due counts update after each grade event without a page reload (BLK-272-pattern live update, proposal).
  3. A card whose scheduling data is missing (imported deck) reviews as "new" per the LRN lane's new-card rules (coordinate).
  4. The block never computes schedules itself; it renders LRN results (proposal; one scheduling brain).
- **Data:** none in the block.
- **API and events:** LRN due-count query (coordinate).
- **UI:** due badge on the block.
- **Repo placement:** as BLK-247.
- **Dependencies:** BLK-246, BLK-247, LRN entries.
- **Acceptance:**
  - [ ] Due badge updates on grade events (fake stream test).
  - [ ] New-card path tested.
- **Test plan:** UI tests with mocked LRN.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** badge text localizes.

### BLK-249 Quiz block question types

- **Parent / sub-features:** BLK-080, BLK-156. Children: BLK-252, BLK-253, BLK-254.
- **What it does:** the quiz block holds questions of several types, inline in a page.
- **Rules and edge cases:**
  1. Types in v1: single choice, multiple choice, true-false, fill-in-the-blank (BLK-252), matching (BLK-253), ordering (BLK-254), short text answer (proposal set).
  2. Question stems are rich content (BLK-246 rule 1 restrictions apply).
  3. Every question has an optional explanation shown after answering (BLK-250).
  4. Questions have stable ids (BLK-246 rule 3 pattern) so attempts (BLK-251) survive edits; editing a question's correct answer invalidates prior attempts' scores with a version note (proposal).
  5. Question order is manual with a per-attempt shuffle option (BLK-251).
- **Data:** quiz block `{ questions: [{ id, type, stem, config (per type), explanation? }] }` (proposal shape).
- **API and events:** quiz CRUD through block transactions; attempt events per BLK-251.
- **UI:** question list editor with per-type editors.
- **Repo placement:** core `packages/core/src/blocks/quiz.ts` (new), tests `packages/core/tests/quiz.test.ts` (new).
- **Dependencies:** BLK-002, BLK-003, BLK-156, BLK-250, BLK-251, BLK-252 to BLK-254.
- **Acceptance:**
  - [ ] Each type's config validated (unknown type refused with a reason).
  - [ ] Answer-edit invalidation with version note tested.
- **Test plan:** unit.
- **Sources:** question variety as a concept per `brilliant-inventory-01-assessment.md` (ideas only); type set and rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** stems follow per-field direction; option lists mirror.

### BLK-250 Quiz scoring and feedback

- **Parent / sub-features:** BLK-249. Children: none.
- **What it does:** how answers are checked, scored and explained.
- **Rules and edge cases:**
  1. Objective types (all v1 types except short text) score automatically: full credit or zero per question in v1 (proposal; partial credit for multiple choice is v2).
  2. Short text answers match against listed acceptable answers with case and diacritics folding (DBS-100 rules); a near-miss shows "check the answer" with the accepted answers, never auto-credit (proposal).
  3. Feedback shows after each question (immediate mode) or at the end (exam mode), a per-quiz setting (proposal; the Brilliant ladder's low-stakes versus high-stakes distinction, ideas only).
  4. The explanation (BLK-249 rule 3) shows with the feedback regardless of correctness (proposal).
  5. The score summary lists per-question results with jump-to-question navigation (proposal).
- **Data:** per-quiz `feedbackMode` setting.
- **API and events:** none new.
- **UI:** feedback panels, score summary.
- **Repo placement:** as BLK-249.
- **Dependencies:** BLK-249, DBS-100.
- **Acceptance:**
  - [ ] Scoring per type tested.
  - [ ] Folding match and near-miss display tested with Arabic answers.
  - [ ] Both feedback modes tested.
- **Test plan:** unit; UI.
- **Sources:** assessment layer ideas per `brilliant-inventory-01-assessment.md` (ideas only); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** diacritics folding in short-answer matching is the Arabic-critical rule here.

### BLK-251 Quiz attempts and retakes

- **Parent / sub-features:** BLK-249. Children: none.
- **What it does:** taking a quiz: attempt lifecycle, retakes and attempt history.
- **Rules and edge cases:**
  1. An attempt records: start time, answers, per-question results, score, and the quiz content version (BLK-249 rule 4's version note joins here).
  2. Retakes are unlimited by default with a per-quiz attempt limit option (proposal).
  3. Attempt order shuffles questions and options when the quiz enables it (BLK-249 rule 5); the shuffle is per attempt and recorded for review (proposal).
  4. An interrupted attempt (page close) is resumable where the quiz allows (proposal; exam-mode quizzes can forbid resume, a per-quiz setting).
  5. Attempt history is per user and visible only to that user (and to teachers where a classroom lane exists, `unknown`; proposal).
- **Data:** `quiz_attempts` table (new migration, number assigned at implementation).
- **API and events:** `quiz.attempt.*` (proposal).
- **UI:** attempt review screens, history list.
- **Repo placement:** db repo `packages/db/src/repos/quizAttempts.ts` (new), web review UI (new), tests (new).
- **Dependencies:** BLK-249, BLK-250, PRM entries.
- **Acceptance:**
  - [ ] Resume and no-resume modes tested.
  - [ ] Attempt privacy tested (other users cannot read attempts).
- **Test plan:** unit; API integration.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** review screens mirror and localize.

### BLK-252 Fill-in-the-blank question details

- **Parent / sub-features:** BLK-249. Children: none.
- **What it does:** text with blanks the learner fills; each blank has acceptable answers.
- **Rules and edge cases:**
  1. Blanks are authored by selecting stem text and marking it as a blank (BLK-246 rule 2 cloze pattern reused); alternatives are added per blank (proposal).
  2. Matching folds case and diacritics (BLK-250 rule 2); per-blank "strict" option requires exact match (proposal).
  3. Blanks render as inline inputs sized to the longest acceptable answer, capped at 30 characters display (proposal).
  4. A blank left empty scores zero for its question and shows as "unanswered" in feedback, distinctly from "wrong" (proposal).
- **Data:** blank config on the question: `{ blanks: [{ answers: string[], strict? }] }`.
- **API and events:** none.
- **UI:** inline inputs, feedback states.
- **Repo placement:** as BLK-249.
- **Dependencies:** BLK-249, BLK-250, DBS-100.
- **Acceptance:**
  - [ ] Folding versus strict matching tested, including Arabic diacritics.
  - [ ] Unanswered-versus-wrong display tested.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** inputs follow stem direction; Arabic acceptable answers fold per DBS-100.

### BLK-253 Matching question details

- **Parent / sub-features:** BLK-249. Children: none.
- **What it does:** two columns of items to pair.
- **Rules and edge cases:**
  1. Config: pairs `{ left, right }` plus optional decoy right-side items (proposal).
  2. Right-side order shuffles per attempt (BLK-251 rule 3); the left side keeps authored order (proposal).
  3. Interaction: pick a left item then a right item (or drag on pointer devices); re-picking moves the pairing; each right item pairs at most once (decoys may stay unused, proposal).
  4. Scoring is all-or-nothing per BLK-250 rule 1; feedback shows the correct pairs (proposal).
  5. Cap: 10 pairs per question (proposal; beyond that the interaction degrades).
- **Data:** pair list on the question config.
- **API and events:** none.
- **UI:** two-column matcher, drag and tap paths.
- **Repo placement:** as BLK-249.
- **Dependencies:** BLK-249, BLK-250, BLK-251.
- **Acceptance:**
  - [ ] Pairing interaction tested (tap and drag).
  - [ ] Decoy behavior tested.
  - [ ] Cap refusal tested.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** columns mirror (left column is inline-start); items `dir="auto"`.

### BLK-254 Ordering question details

- **Parent / sub-features:** BLK-249. Children: none.
- **What it does:** items the learner arranges into the correct sequence.
- **Rules and edge cases:**
  1. Config: the correct sequence; the attempt view shuffles per attempt (BLK-251 rule 3).
  2. Interaction: drag to reorder, with up and down buttons on each item as the keyboard and touch-accessible path (BLK-107 requirement, proposal).
  3. Scoring is all-or-nothing in v1 (BLK-250 rule 1); partial-credit ordering (adjacency scoring) is v2, recorded.
  4. Cap: 12 items (proposal).
  5. The feedback view shows the correct order alongside the given order with per-item correctness markers (proposal).
- **Data:** ordered item list on the question config.
- **API and events:** none.
- **UI:** sortable list with buttons.
- **Repo placement:** as BLK-249.
- **Dependencies:** BLK-107, BLK-249, BLK-250, BLK-251.
- **Acceptance:**
  - [ ] Button-based reorder tested (keyboard only).
  - [ ] Feedback markers tested.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** sequence semantics are direction-sensitive: "first" renders inline-start; tests cover RTL.

### BLK-255 Learning block export and print

- **Parent / sub-features:** BLK-246, BLK-249. Children: BLK-114, BLK-160.
- **What it does:** how flashcards and quizzes export to Markdown and print.
- **Rules and edge cases:**
  1. Flashcards export as a definition-list-like Markdown form (front, then back as an indented block) plus the envelope with the structured card data (proposal; Obsidian-flavor cloze markers `==...==` or `{{c1::}}` are used only when the target flavor is set to an SRS-aware flavor, proposal).
  2. Quizzes export stems and options as lists with the correct answers in an answer-key section at the end (proposal; inline answers would spoil the print use case).
  3. Print renders flashcards as two-column tables (front, back) and quizzes like export (BLK-114 stylesheet rules).
  4. Attempt data and review history never export with the page (they are user progress, LRN lane; workspace export may include them per the LRN lane's export entry, `unknown`).
- **Data:** none new.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** exporter cases in the BLK-160 module; print in BLK-114's stylesheet; fixtures (new).
- **Dependencies:** BLK-114, BLK-160, BLK-246, BLK-249, LRN entries.
- **Acceptance:**
  - [ ] Round-trip fixtures for cards and quizzes.
  - [ ] Print rendering checked visually in both directions.
- **Test plan:** fixtures; visual print test.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** print mirrors; cloze markers are ASCII.

### BLK-256 Learning block analytics events

- **Parent / sub-features:** BLK-246, BLK-249. Children: LRN lane.
- **What it does:** the events learning blocks emit so progress features exist.
- **Rules and edge cases:**
  1. Events: `card.graded`, `quiz.started`, `quiz.completed`, `question.answered` (proposal set; payloads carry ids and results, never content text).
  2. Events flow on the plugin event bus (existing anchor per DBS-073) so the LRN lane and plugins consume them (proposal).
  3. No per-keystroke or per-hover telemetry (proposal; events are meaningful actions only).
  4. Events are workspace data: they follow the workspace's data rules (nothing leaves the self-host boundary, proposal).
- **Data:** event payloads as typed contracts in core.
- **API and events:** the four events above.
- **UI:** none.
- **Repo placement:** core `packages/core/src/blocks/learning-events.ts` (new), tests there.
- **Dependencies:** BLK-246, BLK-249, LRN entries, plugin bus.
- **Acceptance:**
  - [ ] Payload contracts tested (no content text, assertion on fields).
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-257 Learning blocks availability and gating

- **Parent / sub-features:** BLK-080. Children: BLK-237 (menu group gating).
- **What it does:** learning blocks are present but unobtrusive; nothing learning-specific shows where it is not wanted.
- **Rules and edge cases:**
  1. Learning blocks are core features, always available (unlike religious features, which are opt-in per LANES; learning needs no gating, decision recorded).
  2. The Learning group in the slash menu sorts after Basic and Media (BLK-237 ordering).
  3. Pages shared publicly (04/05 lane sharing) render learning blocks read-only: flashcards flippable, quizzes answerable without recording attempts (proposal; no attempt storage for anonymous viewers).
  4. Export of a page with learning blocks works without any LRN lane data (BLK-255 rule 4).
- **Data:** none new.
- **API and events:** none.
- **UI:** read-only public variants.
- **Repo placement:** as BLK-247 for public variants.
- **Dependencies:** BLK-080, BLK-237, BLK-246, BLK-249, BLK-255, LANES.
- **Acceptance:**
  - [ ] Public read-only rendering tested (flip works, nothing records).
- **Test plan:** UI tests.
- **Sources:** proposal; LANES opt-in rules applied (learning is not a gated category).
- **Baseline:** [ ] new.
- **Arabic and RTL:** public variants mirror.
