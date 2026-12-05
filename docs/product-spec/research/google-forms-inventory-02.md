> EVIDENCE: Google Forms, official docs only. The RTL source is a 2010 post and not current evidence. Dedup forms primitives against Typeform.

# Chunk 02 — Google Forms (forms/quizzes lane)

- Lane: forms/quizzes and focus tools (learning-hub research)
- Retrieval date: 2026-11-29 (Africa/Cairo)
- License check: Google Forms is a proprietary Google service. Terms URL: https://policies.google.com/terms (retrieved 2026-11-29 01:29 EET). Quoted lines: "Although we give you permission to use our services, we retain any intellectual property rights we have in the services." and "Your content remains yours, which means that you retain any intellectual property rights that you have in your content." Research used official public documentation only (Google Docs Editors Help + Google for Developers + official Google Arabia blog). No source code read.
- Overlap caution: nothing here is claimed new or distinct for learning-hub; the peer holds earlier chunks (incl. gap4 Coda/Airtable, Readwise, calendar) we cannot check. Comparisons marked candidate/unverified.

## Sources (all retrieved 2026-11-29)

1. https://support.google.com/docs/answer/7032287?hl=en (Create & grade quizzes with Google Forms)
2. https://support.google.com/docs/answer/141062?hl=en (Show questions based on answers)
3. https://support.google.com/docs/answer/3378864?hl=en (How to set rules for your form)
4. https://support.google.com/docs/answer/7322334?hl=en (Choose a type of question for your form)
5. https://developers.google.com/workspace/forms/api/guides (Google Forms API overview)
6. https://developers.google.com/workspace/forms/api/reference/rest/v1/forms.responses/list (forms.responses.list)
7. https://support.google.com/docs/answer/139706?hl=en (View & manage form responses)
8. https://support.google.com/docs/answer/2839588?hl=en (Publish & share your form with responders)
9. https://arabia.googleblog.com/2010/08/google-forms-goes-arabic.html (official Google Arabia blog)

## Feature 1: Quiz mode, answer key, grading

Behavior (as documented):

- A form becomes a quiz via Settings > Make this a quiz. Via API, a quiz exists only by setting settings.quizSettings.isQuiz=true through batchUpdate() on an existing form.
- Answer key: per question, the creator marks the correct answer or answers and sets a point value (top-right of the question). Points and feedback can be added on ALL question types.
- Answer feedback: a written explanation or a YouTube video can be attached per answer.
- Respondent visibility settings: creator chooses whether respondents see missed questions, correct answers, and point values.
- Release grades: "Immediately after each submission" (default) or "Later, after manual review". After manual review, the owner opens an individual response, clicks Release score, selects people, and sends the score emails. Score release requires collected email addresses.
- Automatic summaries for all responses: frequently missed questions, graphs marked with correct answers, average/median/range of scores.
- Manual grading: per individual response (points + feedback per question, then Save), or per question across responses with full points / partial points (enter number) / no points, plus written or YouTube feedback.

Parameters / limits / data fields:

- Grading resource (API): pointValue, correctAnswers.answers[].value.
- Collect email addresses toggle lives under Settings > Responses.
- Default: grades release immediately; email addresses are not collected.

## Feature 2: Section-based branching

Behavior (as documented):

- "Go to section based on answer" is available ONLY on Multiple choice and Dropdown questions. Each option can route to a chosen section; an option can also route to "Submit form".
- At the bottom of each section, the creator chooses which section comes next (linear flow override).
- A form is broken into pages via section breaks (API: PageBreakItem; sections also carry conditional logic).

Edge cases:

- Non-choice question types cannot branch; branching is section-level, not question-level (no per-question skip logic like Typeform's hide-questions; that is a design difference, candidate/unverified against peer files).

## Feature 3: Response validation rules

Behavior (as documented):

- Per-question "Response validation" with an optional custom error text shown when the answer breaks the rule.
- Short answer rules: Number (e.g., greater than or equal to X, between A and B), Text (contains specific text; email-format check), Length (max/min character count), Regular expression (Contains / Doesn't contain / Matches / Doesn't match + pattern).
- Paragraph rules: Length (max/min characters), Regular expression (same four operators).
- Multiple choice grid and Checkbox grid: "Require a response in each row", "Limit to one response per column", "Shuffle row order".
- Documented regex flavor (Google Docs table): . (any char), * (zero+), + (one+), ? (optional), ^ (start), $ (end), {A,B} (repeat range), [x] character sets, [a-z] ranges, [^...] negation, \s whitespace; escape special chars with backslash. Documented examples: 10-digit phone [0-9]{10}, US zip [0-9]{5}(-[0-9]{4})?, names starting lowercase ^[a-z].*

Edge cases:

- Example shown: word limit errors ("You reached the limit of 200 words") come from custom error text; the rule types themselves are number/text/length/regex.
- [U] Whether regex is RE2-syntax-complete or how it treats Arabic combining marks (diacritics) is not documented in the fetched page.

## Feature 4: Question types and per-type behaviors

Behavior / parameters (as documented; source 4):

- Multiple choice: one option; optional "Other" free-text option; supports section branching.
- Checkboxes: multiple options; optional "Other"; supports section branching per the branching doc's MC/dropdown note [U: source 4 lists branching under checkboxes text but source 2 restricts go-to-section to Multiple choice and Dropdown].
- Dropdown: one option; supports section branching.
- File upload: responders must sign in to a Google Account; unavailable if the form is on a shared drive or admin Data Loss Prevention is on; creator can restrict file types, max number of files, max file size; uploads land in a new Google Drive folder for the owner.
- Multiple choice grid / Checkbox grid: rows x columns; one (or more) answers per row; rules per Feature 3.
- Short answer, Paragraph, Linear scale, Date, Time exist as types (source 4 menu); Rating exists (it blocks email embedding per source 8).
- Required toggle per question; Description field per question.
- Structure: sections (page breaks), images (imageItem with alignment).

## Feature 5: Response collection, limits, and sharing

Behavior (as documented; sources 7, 8):

- Publish gate: responders cannot access a form until it is Published; access can be restricted to a domain, trusted audience, or named users before publishing; per-responder access can have an expiration date.
- Limit to 1 response: requires respondents to sign in to a Google Account; usernames are NOT recorded unless email collection is also on.
- Email collection modes: Verified (Google Account email, confirmation shown on each page) or Responder input (manual entry).
- Response receipts: respondents can get a copy of their answers When requested or Always (may be lost to spam filters).
- Stop collecting: toggle off Accepting responses with a default or custom closed message; or set a close date, or a response-count limit. The limit must exceed the current response count; simultaneous submissions can still exceed the limit.
- Allow response editing: respondents get a link to edit after submission.
- View results summary: respondents see the results summary; full text responses and charts for each question are visible to anyone who can respond to the form (privacy-relevant).
- Confirmation message is customizable.
- Pre-filled forms: creator fills fields, gets a pre-populated link to send.
- Responses UI: Summary tab (appears with >=1 response), Individual browsing, link to Sheets (collaborator access is separate between form and spreadsheet), Download responses (.csv), email notifications for new responses (custom follow-ups via add-on), block a responder who messages the owner.
- New limits announced: starting September 2026, Forms has 1 GB total storage and 500k responses per form.
- Email embed restrictions: a form cannot be embedded in email when it contains a file upload question, rating question, image in a question or option, or a secured quiz.

## Feature 6: API data model (Google Forms API)

Behavior (as documented; sources 5, 6):

- Form is a Drive-stored document: formId (letters, numbers, hyphens, underscores), info.title, info.description, info.documentTitle, settings.quizSettings.isQuiz, revisionId, responderUri, items[].
- Item types: questionItem (question.questionId, required, grading, choiceQuestion.type e.g. RADIO with options[].value), questionGroupItem (shared answer set, e.g., 1-5 rating grid), pageBreakItem (section), imageItem.
- Answer resource: grade info (if present), metadata, answer content. FormResponse: one submission.
- Watch resource: push notifications on form schema changes or new responses.
- forms.responses.list: list responses for a form (pagination via the API reference).
- Recommended dev flow: build example forms in the UI, then forms.get() the JSON to map visuals to fields.

## Feature 7: Arabic / RTL / i18n behavior (observed evidence only)

- Official Google Arabia blog (2010): Google Forms added an Arabic interface; quoted line: "when you create a form with an Arabic title or description, the form is arranged right-to-left and is ready to take right-to-left input."
- RTL is triggered by the content language (Arabic title/description), not a per-form language switch in the doc observed. [U] Current per-form language controls: a support-community thread says form language follows the owner's Google account/document locale; not confirmed by an official help page here.
- [U] Hijri calendar support in Forms date questions: not documented in fetched sources.
- [U] Diacritic-insensitive matching in validation/search: not documented; regex rules are character-pattern based, so Arabic diacritics would need explicit handling (design implication, unverified).
- Multi-language forms: Google Forms has no built-in multi-language form feature comparable to Typeform translations (no such feature in the official docs fetched) [candidate gap; unverified against peer files].

## Proposed place in our app (design only, not implemented)

Note: forms-vs-Coda/Airtable positioning deliberately not claimed (peer holds gap4; candidate/unverified).

- Screen: quiz settings sheet with: make-quiz toggle, respondent visibility (missed questions / correct answers / point values), release mode (immediate vs after manual review), collect-email mode (verified vs manual), limit-to-one-response, allow-response-editing, view-results-summary, custom confirmation message.
- Screen: grading view with automatic summary (frequently missed questions, average/median/range) plus per-question grading with full/partial/no points and text or video feedback.
- Mechanic: answer key per question on every question type, with per-answer feedback (text or video).
- Mechanic: section-based branching restricted to single-select and dropdown questions, with an explicit per-section "next section" default and a submit-form terminal option.
- Mechanic: response validation rules (number range, text contains, min/max length, regex with contains/matches operators) with custom error text; treat Arabic diacritics explicitly in any text matching [design, unverified need].
- Mechanic: close-date and response-count limits with the documented simultaneous-submission caveat; custom closed message.
- Data model: form(info, settings{isQuiz}, items[]) where items are typed blocks (question, questionGroup, pageBreak, image); answers keyed by questionId; grading{pointValue, correctAnswers[]} attached to questions; response receipts optional.
- i18n: content-language-driven RTL (form flips when title/description is Arabic) as the observed Google behavior; decide our own explicit per-form locale setting with full RTL mirroring [design only].
- Privacy note for design: results-summary visibility means anyone who can respond sees full text answers; gate this deliberately.

## Acceptance criteria (unexecuted — design verification only)

- [ ] A quiz toggle converts a form to graded mode; per-question point values and correct answers are editable on all question types.
- [ ] Answer feedback supports text and video attachments.
- [ ] Release mode immediate vs manual-review works; manual release emails scores to collected addresses only.
- [ ] Summary shows frequently missed questions and average/median/range.
- [ ] Branching is offered only on single-select and dropdown questions; each option routes to a section or submit.
- [ ] Validation rules enforce number range, text contains, length, and regex with custom error text.
- [ ] Response-count limit rejects new submissions after the limit but tolerates simultaneous overflow (documented behavior).
- [ ] Arabic-titled forms render fully RTL including input direction [observed trigger; our exact rule TBD].

## Gaps / unverified

- [U] Current official doc for per-form language setting (only the 2010 blog and a community thread observed).
- [U] Hijri date support in Forms.
- [U] Regex engine specifics and diacritic behavior.
- [U] Whether checkboxes support go-to-section (sources conflict; see Feature 4).
- [U] Shuffle-questions global setting (shuffle row order on grids is documented; global question shuffle mentioned only indirectly).
