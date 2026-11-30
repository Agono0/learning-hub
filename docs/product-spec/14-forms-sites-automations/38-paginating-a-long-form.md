# 14.38 Paginating a long form

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns breaking a long form into pages: the owner's page breaks, the respondent's progress, and the validation story across pages. The builder is `02-form-builder-and-fields.md` (FFM-001's family); validation is FFM-003; save-and-resume is `21-save-and-resume-a-response.md`; conditional logic is FFM-004's family.

Read in the tree before writing:

- Pages are structure in the form document, not a table: the field list carries page boundaries (`new` config), migration number placeholder only if a settings column is touched.
- Save-and-resume (21's file) holds a draft mid-form; pagination must state which page a draft reopens on, and PAG-003 does.
- FFM-004's conditions can hide a whole page's fields; the interaction is stated in PAG-002, because a page that renders empty is a broken form to the respondent.

### PAG-001 The owner breaks a form into pages, and the respondent walks them in order

- **Parent / sub-features:** root of 14.38. Children PAG-002 (conditions and validation across pages), PAG-003 (progress, drafts and the review-before-submit).
- **What it does:** The builder offers page breaks; the published form shows one page at a time with next and back, and the respondent can see where they are.
- **Rules and edge cases:**
  - 1. A page break is an item in the field list like a field, with an optional title; reordering fields across breaks moves the page with them.
  - 2. A one-page form renders exactly as before: pagination is invisible until the first break exists.
  - 3. Back never loses answers: walking back shows the page with its answers intact, because a back button that erases is a trap with a label.
  - 4. The respondent sees their position: page number of total, with the optional page titles, and no fake percentage bar that pretends to know how long thought takes.
  - 5. The final page carries the submit action; there is no submit mid-form, and a keyboard enter on an early page advances rather than submits.
  - 6. A test builds a three-page form and asserts ordered walking with intact answers.
  - 7. A test asserts position display with and without titles.
  - 8. A test presses enter on page one and asserts advance, not submit.
- **Data:** page breaks in the form document (`new` config).
- **API and events:** part of the builder save route. No new events.
- **UI:** the builder's break item and the respondent's page walker.
- **Repo placement:** core `packages/core/src/forms/pagination.ts` (`new`), builder and public form (exist, touched), tests (`new`).
- **Dependencies:** FFM-001, FFM-003.
- **Acceptance:**
  - [ ] Breaks are list items with optional titles.
  - [ ] One-page forms are unchanged.
  - [ ] Back keeps answers.
  - [ ] Position is honest, never a fake percentage.
  - [ ] Submit lives on the last page only.
- **Test plan:** a walking test; a position test; an enter-key test.
- **Sources:** our design.
- **Baseline:** `[ ]` no pagination exists.
- **Arabic and RTL:** The walker mirrors; page titles are owner text in their own direction.

### PAG-002 Conditions can hide a whole page, and validation waits its turn

- **Parent / sub-features:** PAG-001. Children PAG-002.1 (hidden pages), PAG-002.2 (validation timing).
- **What it does:** A page whose every field is conditionally hidden is skipped; validation runs when leaving a page, and the final submit re-checks everything.
- **Rules and edge cases:**
  - 1. A page is skipped when all its fields are hidden by conditions (FFM-004), and the position display adjusts, so "page 2 of 4" never counts a page that will not appear.
  - 2. A required field on a skipped page is treated as answered-through-absence per FFM-004's own rule, never as a blocker, and the builder keeps its warning about required fields hidden in some condition (23's file states the language variant).
  - 3. Validation runs on leaving a page: the respondent fixes this page's problems before walking on, because errors discovered at submit across four pages are a small cruelty.
  - 4. The final submit re-validates everything server-side regardless, per FFM-003's rule that the client is a convenience, never the gate.
  - 5. A condition change from going back and editing re-evaluates later pages immediately, and newly-skipped pages' answers are kept but excluded, per FFM-004's kept-but-excluded rule.
  - 6. A test hides a page by condition and asserts the skip and the adjusted position.
  - 7. A test leaves a page with an invalid field and asserts the block with the field named.
  - 8. A test edits an early answer and asserts later pages re-evaluate with answers kept.
- **Data:** the form document (PAG-001).
- **API and events:** part of the submit route's validation. No new events.
- **UI:** the skip behavior and the per-page errors.
- **Repo placement:** core `packages/core/src/forms/pagination.ts` (`new`), tests (`new`).
- **Dependencies:** PAG-001, FFM-003, FFM-004.
- **Acceptance:**
  - [ ] Fully hidden pages are skipped and uncounted.
  - [ ] Page-exit validation; server re-validation at submit.
  - [ ] Condition re-evaluation on edit, answers kept.
- **Test plan:** a skip test; a validation-timing test; a re-evaluation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no page logic exists.
- **Arabic and RTL:** Error messages are translated per the form's languages.

### PAG-003 Drafts reopen on the right page, and the last page reviews before submit

- **Parent / sub-features:** PAG-001. Children PAG-003.1 (the draft), PAG-003.2 (the review).
- **What it does:** A resumed draft (21's file) opens on the page where the respondent stopped; an optional review page shows the answers before the final submit.
- **Rules and edge cases:**
  - 1. The draft records the furthest page reached, and a resume opens there, because reopening on page one of a long form is a quiet punishment.
  - 2. The review page is a form setting, off by default, listing each page's answers compactly with an edit jump per page, because "what did I say" before submitting is a fair question on a long form.
  - 3. The review page never shows a field the respondent could not see, hidden-by-condition fields excluded, because the review mirrors the walk, not the document.
  - 4. Kiosk mode (KSM-001's family) disables the review page, because the next person at the tablet must never see the last person's answers.
  - 5. A test saves a draft on page three, resumes, and asserts the reopen page.
  - 6. A test enables review and asserts the per-page answers and edit jumps, minus hidden fields.
  - 7. A test asserts kiosk suppresses the review page.
- **Data:** the draft's furthest-page field (`new` on the draft, per 21's file), migration number placeholder.
- **API and events:** part of the draft routes (21's file). No new events.
- **UI:** the review page and the resume behavior.
- **Repo placement:** core `packages/core/src/forms/pagination.ts` (`new`), drafts (exist, touched), tests (`new`).
- **Dependencies:** PAG-001, PAG-002, KSM-001.
- **Acceptance:**
  - [ ] Drafts reopen on the furthest page.
  - [ ] Review is a setting with per-page edit jumps.
  - [ ] The review excludes hidden fields.
  - [ ] Kiosk disables the review.
- **Test plan:** a resume test; a review test; a kiosk test.
- **Sources:** our design.
- **Baseline:** `[ ]` no resume-page or review exists.
- **Arabic and RTL:** The review page is translated; edit jumps mirror.
