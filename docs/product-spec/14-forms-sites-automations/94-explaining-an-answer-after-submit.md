# 14.94 Explaining an answer after submit

Header: repo read at branch head `5b8b28fa` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the explanation a scored form can show per question after submission: why the right answer is right. Scoring is `33-a-scored-form-with-an-answer-key.md`; the confirmation page is `26-the-confirmation-page-after-submit.md`; the submission lookup is `52-a-respondents-submission-lookup.md` (RSL-001).

Read in the tree before writing:

- `33-a-scored-form-with-an-answer-key.md` for where the answer key lives

### XPL-001 A scored question can carry an explanation, shown only after the response is final

- **Parent / sub-features:** 33's answer-key family. Children XPL-001.1 (authoring), XPL-001.2 (display).
- **What it does:** The owner can write a short explanation per scored question; a respondent sees the explanations for their own answers once, on the confirmation page or the lookup page, never before submit.
- **Rules and edge cases:**
  - 1. The explanation is one text per question, not per option, because per-option rationales are a course, and this is a form.
  - 2. It is shown only after the submit that scores the response: on the confirmation page when the owner shows scores there, and on the lookup page (RSL-001) when the owner allows the lookup, because an explanation readable before answering is the answer.
  - 3. The owner chooses whether explanations show at all, per form; a certification quiz can score without explaining, and the setting says so plainly.
  - 4. The explanation renders for the respondent's own response only, through the same code-credential page as the lookup, never in any owner-side export of shared links, because explanations travel with the answer key and the key is the owner's.
  - 5. The explanation is per-language text like the question itself (23's family); an untranslated language shows no explanation rather than a machine guess.
  - 6. Editing an explanation after responses exist changes what later viewers see and does not rewrite any stored response, because the explanation is teaching text, not evidence.
  - 7. The explanation never appears in the receipt email (28's family), because mail is forever and the key is in it.
  - 8. Exports of responses (FRS-007, XLS-001) include the respondent's score but not the explanations, keeping the key material out of spreadsheets.
  - 9. A question with no explanation shows nothing in its place; there is no "no explanation provided" filler line.
- **Data:** the explanation sits in the form's settings next to the answer key (`new` key beside 33's storage, no new table, [ ] verify the key's storage shape before placing it).
- **API and events:** none new.
- **UI:** an explanation field under each scored question's key in the builder; the rendered block on the confirmation and lookup pages.
- **Repo placement:** the builder field in the form editor; the render in the confirmation and lookup surfaces (`apps/web`, `new` partials).
- **Dependencies:** 33's family for scoring and key storage; RSL-001 for the lookup credential; 26 for the confirmation surface; the translation rules of 23.
- **Acceptance:**
  - [ ] Explanations render only after submit, per the owner's per-form choice.
  - [ ] They stay out of mail and exports.
  - [ ] Untranslated languages show nothing rather than a guess.
- **Test plan:** a before-submit absence test; a per-form toggle test; an export-exclusion test.
- **Sources:** our design; quiz feedback is the ordinary teaching pattern.
- **Baseline:** [ ] verify the answer key's storage shape in 33's family before adding the sibling key.
- **Arabic and RTL:** explanations are per-language user text and mirror with the page.
