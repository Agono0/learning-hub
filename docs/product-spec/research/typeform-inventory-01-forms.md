> EVIDENCE: Typeform, official docs only, proposals separated. Arabic and RTL unknown. License header has no legal URL, so nothing is said on licensing. Still needs a Coda and Airtable comparison.

# Chunk 01 — Typeform (forms/quizzes lane)

- Lane: forms/quizzes and focus tools (learning-hub research)
- Retrieval date: 2026-11-29 (Africa/Cairo)
- License check: Typeform is proprietary closed-source SaaS. Research used official public documentation only (Typeform Help Center + Typeform Developer Platform). No source code read. Terms-of-service restrictions on copying were respected; everything below is behavior as documented, restated in our own words.
- Overlap caution: do not treat anything here as new or distinct for learning-hub; the peer holds earlier gap4 (Coda/Airtable) and other chunks we do not hold. Comparisons are marked candidate/unverified.

## Sources (all retrieved 2026-11-29)

1. https://help.typeform.com/hc/en-us/articles/360029116392-What-is-branching-logic
2. https://help.typeform.com/hc/en-us/articles/360054424131-Add-a-price-or-score-calculation-to-your-form
3. https://help.typeform.com/hc/en-us/articles/360051789692-Question-types
4. https://help.typeform.com/hc/en-us/articles/360052320011-Use-Recall-information-to-reference-form-answers-variables-and-more
5. https://help.typeform.com/hc/en-us/articles/360058072351-Outcome-quizzes
6. https://help.typeform.com/hc/en-us/articles/360032972852-Free-plan
7. https://help.typeform.com/hc/en-us/articles/360052676612-Using-URL-parameters-formerly-Hidden-Fields
8. https://help.typeform.com/hc/en-us/articles/35170230692756-Create-a-Knowledge-quiz-with-Typeform
9. https://help.typeform.com/hc/en-us/articles/360051562852-Show-different-Endings-based-on-score
10. https://help.typeform.com/hc/en-us/articles/36047433913364-Which-type-of-logic-should-I-use-and-where-can-I-find-it
11. https://help.typeform.com/hc/en-us/articles/360050914231-Change-your-form-language
12. https://help.typeform.com/hc/en-us/articles/23541138531732-Create-multi-language-forms
13. https://www.typeform.com/developers/webhooks/example-payload
14. https://www.typeform.com/developers/responses/JSON-response-explanation

## Feature 1: Branching logic

Behavior (as documented):

- Branching sends a respondent to a specific question, Question Group, or Ending instead of the default next question, based on a condition.
- Rule pattern: "Go to [destination], when [condition]". Destination can be a question, Question Group, or Ending. The condition usually checks an earlier answer; it can also check URL parameter values or a calculated variable value.
- Multiple rules per question are evaluated in order; the first condition met triggers the jump and later rules are not used for that respondent. An "Always go to X" rule is used as the default path (e.g., last question of a branch group always goes to the default Ending, skipping other branches).
- For question types with selectable answers (Multiple Choice, Picture Choice, Yes/No, Legal), branching can be set per answer choice via an icon beside the choice. For non-selectable types (e.g., Number), rules are set in the Logic side panel.
- A visual "Logic Map" shows all paths for review and troubleshooting.
- Advice in docs: when combining conditions with and/or, make sure the scenario is actually possible (a single-answer question cannot be answered both "Cat" and "Dog").

Parameters / limits / data fields:

- Logic is only configurable in the desktop builder, not the mobile builder.
- Question Groups are optional containers used to keep branch paths organized; an Ending is a terminal screen; a Default Ending always exists.
- Conditions can reference: previous answers, URL parameters, variable values.

Edge cases:

- Rules must cover "all other cases" explicitly or respondents fall through to default order [docs advise adding a destination for all other cases].
- Contradictory and/or conditions silently never match.

## Feature 2: Hide questions / hide answer choices

Behavior (as documented):

- Hide questions: hides individual questions when not relevant, based on previous answers or URL parameter values.
- Hide answer choices: removes answer choices in a later question that don't apply, using answers from a previous question.

Edge cases / unverified:

- [U] Exact per-question-type availability of hide-answer-choices was not in the fetched articles; the choice-tool comparison table (source 10) confirms the feature exists and where to find it, not its per-type limits.

## Feature 3: Calculations (variables, score/price)

Behavior (as documented):

- A form can hold any number of custom text or number variables plus the built-in score and price variables. Rules modify variables: "Add/Subtract/Multiply/Divide X to/by variable" (docs show +Add and XMultiply operations) when a condition is met, or "Always".
- score/price default to 0 for every respondent; the default value can be changed after at least one rule modifies it.
- Variables can be combined mathematically with each other (variable-to-variable operations).
- Calculations support decimals with a maximum of 2 decimal places.
- price variable requires the Payment question type (Stripe or PayPal; paid plans).

Parameters / limits / data fields:

- Question types NOT supported for variable calculations: Contact Info, Email, Phone, Address, Video Answer, Clarify with AI, Ranking, Matrix.
- Updated variable values are visible to Recall piping in later questions only after the respondent answers the question whose rule changed the value.

## Feature 4: Scoring with score-range Endings

Behavior (as documented):

- Points can be attached to answers on: Multiple Choice, Picture Choice, Yes/No, Opinion Scale, Rating, Dropdown, Legal.
- Number, Statement, Long Text, Short Text, Phone Number, Email, Date, File Upload, Payment, Website questions can exist in a scored form but cannot carry points.
- Endings can be tied to score ranges; a default Ending message shows the respondent their score.

Parameters / limits / data fields:

- Score ranges must not overlap (1-3 then 4-5, not 1-3 then 3-5). A single-value range is allowed (e.g., 5-5 for perfect score).

## Feature 5: Outcome quiz (answer combinations to Endings)

Behavior (as documented):

- Each Ending is linked to a set of answer choices across questions ("people who answer mostly B get Ending X"). The respondent sees the Ending matching their answer combination.
- Ties: if multiple Endings apply equally, the Ending listed first wins; creators order End Screens to set tie preference.
- Branching rules can be combined with an Outcome quiz so specific rules take priority over the majority-match logic.
- A separate "Match quiz mode" matches answers to an outcome and shows the Ending with the most matches (per logic-tool comparison table, source 10) [U: no dedicated article fetched].

## Feature 6: Knowledge quiz mode (graded quizzes)

Behavior (as documented):

- A creation mode that adds: correct-answer marking per choice question, per-answer point values, immediate correct/incorrect feedback, and four auto-created quiz variables.
- Compatible question types only: Dropdown, Multiple Choice, Picture Choice, Yes/No.
- Setting multiple correct answers forces the question into multiple-selection mode with the exact number of selectable correct answers displayed; the respondent must select exactly all correct answers — NO partial credit (3 correct + 1 incorrect of 4 correct = incorrect).
- "Show correct answers and feedback after each question" is on by default; can be toggled off (which also disables custom feedback).
- Custom feedback is form-level only: one message for correct answers and one for incorrect answers, applied to every question; max 100 characters. Workaround for per-question explanations: branch to different Statement questions based on the answer.
- Answer lock-in: once a respondent confirms with OK they cannot change the selection, even after reloading the form; only clearing browser data or incognito allows a fresh attempt.
- Auto-generated Ending shows quiz score and number of correct answers; Endings can be tied to quiz_score ranges (score-range Endings in this mode use the quiz_score variable, not score).
- Multi-Question Page option shows several questions on one page; correct answers are then revealed only after all questions on that page are answered; not compatible with Picture Choice.

Parameters / limits / data fields (quiz variables, also stored per response in Results):

- total_scorable_questions: number of questions with a correct answer defined (changes with published versions).
- correct_answers: respondent's count of correct answers.
- max_score: total possible score across scorable questions.
- quiz_score: respondent's achieved score.

Plan gating: Knowledge quiz mode is NOT on the Free plan (paid feature).

## Feature 7: Question type catalog

Behavior / parameters per type (as documented; source 3):

- Contact info: composite block; fields can be added/removed/reordered/customized.
- Email: validates format xxxx@yyy.zzz with a warning on invalid input; extra patterns via Answer validation.
- Phone Number: country-code selector; per-country format enforcement.
- Address: composite block with customizable fields.
- Website: collects URLs.
- Multiple Choice: optional multiple selections, optional "Other" option, optional "None of the above" option.
- Dropdown: for long option lists.
- Picture Choice: image answers; same multiple/Other/None options.
- Yes/No: closed binary.
- Legal: must be Required to force agreement before submission.
- Checkbox: single consent checkbox.
- NPS: 0-10 scale; promoters 9-10, passives 7-8, detractors 0-6.
- Opinion Scale: numeric rating with configurable range via steps tool.
- Rating: visual icon rating (stars, crowns, cats, etc.).
- Ranking: respondent orders options by picking a position number from a dropdown per option.
- Matrix: rows evaluated against column choices; supports Likert scales.
- Long Text: optional character limit; unlimited if unset; Answer validation available.
- Short Text: character limit 0-999; Answer validation available.
- Video and Audio: respondent records an answer in-form.
- Clarify with AI: generates up to two personalized follow-up questions from the respondent's initial answer.
- FAQ with AI: respondent asks questions; AI answers from a knowledge base the creator entered.
- Payment: Stripe or PayPal; paid plans.
- Number: numbers only.
- Date: formats Month-Day-Year or Day-Month-Year; can restrict with earliest and/or latest selectable date.
- Scheduler: books a time via Google Calendar or Calendly inside the form.
- Signature: type, draw, or upload signature.
- Structure blocks: Question Group, Welcome Screen, Statement (no-answer text), End Screen (always exists by default).
- Question reference (ref): developer-facing unique ID per block, editable (a-z, A-Z, 0-9, dash, underscore only); used to match answers to questions in APIs; not editable for fields inside Contact Info.

## Feature 8: Recall information (answer piping)

Behavior (as documented):

- Typing @ in any question, statement, Welcome Screen, or Ending text inserts a placeholder for: previous answers, variables, URL parameters, score, price.
- Works in redirect URLs too: respondents can be redirected to different pages based on their Multiple Choice answer or URL parameters.
- Recall in follow-up/notification emails is supported.

Parameters / limits / data fields:

- No formatting on recalled text (no bold/italic/URLs).
- Cannot recall into Multiple/Picture Choice answer option text.
- Cannot recall from a different form; cross-form passing is only via URL parameters.
- If a score is displayed in a question and then changed by that same question's rule, the updated value must be recalled again in a later question/Ending.

## Feature 9: URL parameters (formerly Hidden Fields)

Behavior (as documented):

- Free feature. Creator declares parameter names; values are appended to the form URL after a # (e.g., form.url/to/ID#first_name=Fran&source=twitter) and stored with each response in the Results panel.
- Uses: tracking source, segmentation, pre-filling known identity fields, piping into questions via Recall, hide-question conditions.
- Values can contain spaces via %20; any character via UTF-8 percent-encoding.
- Parameter names must be lowercase with underscores for spaces.

Edge cases (documented):

- Renaming a parameter that already collected responses deletes the previously collected responses for it.
- Toggling a parameter off and republishing hides collected data in Results but does not delete it; re-enabling restores it.
- "name" is a reserved parameter on WordPress embeds (use first_name/last_name).
- Cannot populate score or price variables via URL parameters.
- Docs warn values appear in browser history, server/proxy logs, and connected analytics tools; advise against passwords, tokens, card data, government IDs, health data.

## Feature 10: Responses API / webhook data model

Behavior (as documented; sources 13, 14):

- Webhook payload event_type "form_response" with event_id, form_id, token (response ID), response_url, submitted_at, landed_at, calculated.score, variables array, hidden (URL parameter values), definition (field list), answers array.
- Responses API wraps items with total_items and page_count (pagination).
- Each item's general data: landing_id (= token), landed_at, submitted_at, metadata (user_agent, platform, referer, network_id, browser).
- Answers array order is random and not guaranteed consistent across responses; consumers must match answers to questions by field id or ref.
- ref is only present if the creator set it.
- Partial (unfinished) submissions produce an item with null answers and no hidden/calculated values.

Question-type to answer-type mapping (answers[n]):

- short_text/long_text/dropdown -> .text
- multiple_choice/picture_choice single -> .choice.label; multiple -> .choices.labels
- email -> .email; website/calendly/google_calendar -> .url
- file_upload -> .file_url (do not rely on URL structure; use Content-Disposition header)
- multi_format -> .multi_format.[video_url/audio_url]
- legal/yes_no -> .boolean
- checkbox -> .choices
- signature -> .signature.url
- rating/opinion_scale/number -> .number
- date -> .date
- payment -> .payment

## Feature 11: Language, Arabic, and RTL behavior (observed in docs)

- Typeform's own platform UI is available only in English and Spanish (source 11).
- Forms can ship with default texts, helpers, and error messages in 26 languages including Arabic and Hebrew.
- Explicit statement (source 11): "Currently, the only right-to-left languages supported are Arabic and Hebrew."
- Changing form language does not translate creator content (question text, choices); system strings only. System messages are customizable.
- Multi-language forms (paid: Business and up): manual or AI translation; auto-translate when browser language matches a configured language, or a translate banner when auto mode is off; force a language with URL parameter typeform-lang=xx (ISO code, e.g., ar for Arabic, he for Hebrew), placed before any # URL parameters; AI translation takes ~10-15 seconds and can fail on very large forms; translated copies lose edits if the form is duplicated (the copy won't contain edited translations).
- Response display: closed-ended answers shown in the form's main language; open-ended answers shown in whatever language the respondent typed.
- Translation CSV round-trip: columns id, original, translation; only the translation column editable; all cells required; row count fixed; uploading replaces the previous translation file.
- [U] Whether the in-form RTL rendering covers layout/mirroring beyond text direction is not stated in the fetched pages; no page visited was rendered in Arabic, so actual RTL visual behavior is unverified.

## Plan limits relevant to a learning app (source 6)

- Free: unlimited forms; 10 responses/month total across all forms; Logic (branching, scores, variables) included; URL parameters; custom Endings; embeds; result export; basic metrics; APIs.
- Paid-only features relevant to quizzes: Knowledge quiz mode, partial responses/partial submit points, redirect to URL after submit, button links on End Screens, multi-language forms, file upload, signature, prevent duplicate responses, close/auto-close forms, reCAPTCHA/advanced spam protection, follow-up emails to respondents.

## Proposed place in our app (design only, not implemented)

Note: forms-vs-Coda/Airtable positioning is deliberately NOT claimed here; the peer holds gap4 files we cannot check (candidate / unverified against the peer's files).

- Screen: quiz player in the practice engine, one question per screen with OK-to-lock answers (mirrors Knowledge quiz lock-in), immediate correct/incorrect feedback toggle per quiz, optional per-question explanations via a post-answer explanation screen (mirrors the Statement-branching workaround).
- Screen: quiz results screen with score-range-based outcome messages (mirrors score-range Endings; enforce non-overlapping ranges in the editor).
- Screen: quiz editor with correct-answer marking, per-question points (e.g., 1/3/5 by difficulty), exact-match multi-select with no partial credit.
- Data model: quiz (id, title, settings{feedback_mode, lock_answers}), question (id, type, ref, points, correct_answers[]), response (id, quiz_id, landed_at, submitted_at, answers[] keyed by question ref, calculated{score}, variables{quiz_score, correct_answers, max_score, total_scorable_questions}, url_params{}).
- Data model: answer storage keyed by stable question ref/id, since answer order in storage/API is not guaranteed (mirrors Typeform's random answers array).
- API: webhook-style response event carrying form_id, token, landed_at/submitted_at, calculated score, variables, hidden/url-param values; page-based listing with total_items/page_count.
- Mechanic: URL parameters (source/campaign, pre-known user fields) stored per response; documented privacy rule that sensitive data never goes into URLs.
- Mechanic: Recall-style piping of a learner's name or previous answer into later question text (plain text only, no formatting).
- i18n: Arabic and Hebrew are the only RTL languages Typeform supports (candidate RTL baseline: full mirrored layout, not just text direction [U]); per-form default texts with language forced via a URL parameter pattern like typeform-lang=ar; closed-ended response labels stored in the form's main language, open text in the respondent's language.

## Acceptance criteria (unexecuted — design verification only)

- [ ] Quiz editor allows marking correct answers on MC/picture/yes-no/dropdown-type questions and assigning integer points per answer.
- [ ] Multi-correct questions require exactly all correct selections; no partial credit is awarded.
- [ ] When immediate feedback is on, answers lock after confirmation and cannot be changed on reload.
- [ ] Score-range results screens reject overlapping ranges and support single-value ranges.
- [ ] Responses store quiz_score, correct_answers, max_score, total_scorable_questions per submission.
- [ ] Answer records are matched to questions by ref/id, independent of storage order.
- [ ] URL parameters (lowercase/underscore names) are stored per response and usable in piping; sensitive data guidance is shown in the UI.
- [ ] Arabic form UI renders fully RTL (direction, layout) [U: exact scope of Typeform's own RTL mirroring unverified from docs; define our own standard].
- [ ] A typeform-lang-style parameter forces the form language regardless of browser settings.

## Gaps / unverified

- [U] Per-question-type availability of hide-answer-choices and Match quiz mode details (dedicated articles not fetched).
- [U] Paid-plan response quotas beyond the Free 10/month (pricing page not itemized here).
- [U] Visual RTL rendering scope (mirroring vs text-only) not shown in docs.
- [U] Answer validation pattern syntax (regex or presets) not covered in fetched pages.
