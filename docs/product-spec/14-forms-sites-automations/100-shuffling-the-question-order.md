# 14.100 Shuffling the question order

Header: repo read at branch head `a696fb63` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns randomizing the order of a form's questions per respondent, the anti-copying measure for classroom quizzes. Shuffling a question's choices is `71-shuffling-a-questions-choices.md` (SLL family); pagination is `38-paginating-a-long-form.md`; piping is `55-answer-piping-into-later-questions.md`.

Read in the tree before writing:

- `apps/web` form surfaces for the renderer

### SHQ-001 A form can shuffle its question order per respondent, with stated blocks kept in place

- **Parent / sub-features:** FFM-001. Children SHQ-001.1 (the toggle), SHQ-001.2 (the anchors).
- **What it does:** The owner can have each respondent see the questions in a different order, while stated questions stay fixed: the opener stays first, the closer stays last.
- **Rules and edge cases:**
  - 1. The toggle is per form and off by default, because most forms are a conversation with an intended order, and only assessments gain from shuffling.
  - 2. The owner marks anchor questions that keep their position: the first and last are anchored by default, because an identity question or a consent field (CNS-001) floating mid-form is nonsense.
  - 3. A form that uses answer piping (55's family) cannot shuffle, and the toggle says why, because piping into "later questions" has no meaning when later is different for everyone.
  - 4. A paginated form (38's family) shuffles within each page, never across pages, because a page break the owner placed is a structural decision, not a shuffle boundary to cross.
  - 5. Section headers and text blocks (59's family) anchor the questions that follow them within their section; sections shuffle as units when shuffling, so an instruction never lands away from its questions.
  - 6. Question numbering (58's family) follows the shuffled order the respondent sees, so "question 4" means the same thing to the respondent and in their own response view.
  - 7. The stored response records the order the respondent saw, so an owner reviewing answers can reconstruct who saw what, and a dispute about question wording has its context.
  - 8. A scored form (33's family) scores identically whatever the order; the explanation display (AFX-001) follows the respondent's own order on the confirmation page.
  - 9. Resuming a saved response (21's family) restores the same order the respondent started with, because a mid-form reshuffle loses their place.
  - 10. The shuffle is seeded per response and the seed is stored, so the order is reproducible for the record in rule 7.
- **Data:** `forms.settings jsonb` gains `shuffle_questions` with anchor list (`new` key); the response row stores the seen order and seed (`new` column, migration placeholder 086).
- **API and events:** none new; the order rides the response payload.
- **UI:** the toggle in the form's behavior settings with the anchor marks on questions; the response view shows the seen order.
- **Repo placement:** the shuffle in the renderer's form-start path (`apps/web`, `new` module); the anchor UI in the builder.
- **Dependencies:** FFM-001; the families of 21, 33, 38, 55, 58, 59; CNS-001; AFX-001.
- **Acceptance:**
  - [ ] Anchors keep position; sections move as units; pages never merge.
  - [ ] Piping refuses the toggle with the reason.
  - [ ] The seen order and seed are stored and a resume keeps them.
- **Test plan:** an anchor-stability test over many seeds; a piping-refusal test; a resume-order test; a within-page-only test.
- **Sources:** our design; classroom anti-copying is the driving case.
- **Baseline:** [ ] verify the response row has room for the order payload or plan the column as stated.
- **Arabic and RTL:** shuffling is order-only; each question keeps its own direction and script.

### SHQ-002 The owner can preview several shuffle outcomes before publishing

- **Parent / sub-features:** SHQ-001.
- **What it does:** The preview's device view gains a "shuffle preview" that re-rolls the order, so the owner sees that every arrangement reads sensibly before turning it on live.
- **Rules and edge cases:**
  - 1. The preview re-roll uses fresh seeds and shows the anchors holding, because the owner needs to trust the anchor marks, not read the rules.
  - 2. The preview never writes a response or a seed, per the test-response rules (TSB-001's family); it is marked as preview throughout.
  - 3. A form where some arrangements read badly (an explanation that refers to "the previous question") is the owner's to fix; the preview surfaces the problem, the spec does not forbid the wording.
- **Data:** none new.
- **API and events:** none.
- **UI:** the re-roll control in the preview bar.
- **Repo placement:** the preview control in the builder's preview (`new`).
- **Dependencies:** SHQ-001; TSB-001's family.
- **Acceptance:**
  - [ ] The preview re-rolls with anchors holding and writes nothing.
- **Test plan:** a re-roll test; a no-write assertion.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the preview bar mirrors; the re-roll label is localized.
