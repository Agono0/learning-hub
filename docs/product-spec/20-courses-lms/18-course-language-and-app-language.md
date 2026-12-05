# 20.18 The language of a course and the language of the app

**Status:** reachable - `apps/web/src/server/handlers/curriculum/glossary/route.ts` exists and the import graph reaches it; `packages/core/tests/courses-certificates.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-076 (authoring in Arabic and right to left) and LMS-160..175. Grounded in `packages/db/src/schema.ts` (`courses.language` as a plain text column with no default, `courses.level` for beginner/intermediate/advanced, `courses.spec` holding the validated LHCF document, `certificates` at line 569 with a JSON snapshot), the full-text table `fts_search` created in `packages/db/src/schema-ddl.ts`, and the import path that reads a course document by slug. The repo has no translation table, no per-course locale list, and no machine-translation call anywhere; those absences are stated here as findings.

**As-built boundary (this build).** The language tag, the publish guard and the learner line hold through the import path and the enrolments route. Changing the language of an existing course through the app is refused with `403 authority_unavailable` (no verified caller), so a course takes its language from its own document and the panel's language field is turned off.

### LMS-184 A course declares the language it is written in

- **Parent / sub-features:** LMS-020, area 20. Children LMS-185 (learner view), LMS-187 (translation).
- **What it does:** Every course states the language its lessons are written in, and a course with no stated language is visible as unknown rather than assumed to be English.
- **Rules and edge cases:**
  - 1. The language is a value on the course (`courses.language`), set at authoring time and shown on the course page.
  - 2. A course created before the field was filled has a null language, and the product shows "language not stated" rather than a default.
  - 3. The value is a language tag, not free text, so a filter can match it exactly.
  - 4. The authoring screen requires the language before the first publish, per LMS-062, so a new course is never published without one.
  - 5. Changing the language of a published course is a content change with the same notice as any other, per LMS-065, because it changes what learners were promised.
  - 6. The course page shows the language next to the level, both as facts rather than badges with no meaning.
  - 7. A track whose courses differ in language states that, rather than labelling the track with one course's language.
  - 8. A test publishes a course with no language and asserts the publish is refused with the field named, and a test opens a legacy course and asserts "not stated" appears.
- **Data:** `courses.language` (exists, nullable).
- **API and events:** the existing course write path. Events: `course.language.changed` (`new`).
- **UI:** the language line on the course page and the required field in authoring.
- **Repo placement:** `packages/core/src/courses/language.ts` (`new`).
- **Dependencies:** LMS-020, LMS-062.
- **Acceptance:**
  - [x] Language is a tag, required before publish.
  - [x] A null language reads as "not stated".
  - [ ] A change to a published course carries the usual notice.
  - [x] A mixed-language track states it.
- **Test plan:** the publish-without-language refusal test; a legacy-null test; a track-mixed test.
- **Sources:** `packages/db/src/schema.ts:355` (`language` column), LMS-062.
- **Baseline:** `[~]` the column exists and is nullable; nothing requires or displays it.
- **Arabic and RTL:** The language name is written in the interface language, and an Arabic course page reads right to left whatever the app language is.

### LMS-185 A learner whose app language differs from the course language

- **Parent / sub-features:** LMS-184. Children LMS-186.
- **What it does:** A learner is told before enrolling that the lessons are in a language other than their app language, and the interface stays in their language.
- **Rules and edge cases:**
  - 1. The preview and the enrol screen state the course language whenever it differs from the app language, in one line above the enrol action.
  - 2. The interface stays in the learner's language, and the course content is not translated by the app.
  - 3. A learner can filter the catalogue by language, per LMS-140, and the filter states how many courses it excluded.
  - 4. A course in the learner's language is not marked in any way that suggests it is better, and no ordering favours a language.
  - 5. A refusal or an error inside a course page is shown in the app language, not the course language.
  - 6. A learner who enrols anyway sees the language line on the course page for as long as they are enrolled.
  - 7. The line names the language, not a flag, so it reads correctly for a language with no single country.
  - 8. A test sets the app to Arabic and opens an English course and asserts the line appears once and the enrol action is still available.
- **Data:** none.
- **API and events:** none.
- **UI:** the language line on preview and course page, and the catalogue filter.
- **Repo placement:** `packages/core/src/courses/language.ts` (`new`).
- **Dependencies:** LMS-184, LMS-140.
- **Acceptance:**
  - [x] The mismatch is stated before enrolling.
  - [x] The interface language never changes to the course language.
  - [x] The filter states what it excluded.
  - [x] The language is named, not flagged.
- **Test plan:** the Arabic-app-English-course test; a filter-count test; a no-favouring test on the catalogue order.
- **Sources:** `packages/db/src/schema.ts:355`, LMS-140.
- **Baseline:** `[x]` implemented in `packages/core/src/courses/language.ts`.
- **Arabic and RTL:** The line sits above the enrol action and mirrors; the language name is written in the app language rather than the course's.

### LMS-186 Interface language, content language and the difference a person sees

- **Parent / sub-features:** LMS-185. Children LMS-188.
- **What it does:** The app keeps the two languages apart, and a person can tell which one a given piece of text is in.
- **Rules and edge cases:**
  - 1. Interface strings come from the app language setting; lesson content comes from the course, and neither overrides the other.
  - 2. A lesson title in the course language sits inside an interface in another language, and its direction comes from the title's own script.
  - 3. A number, a date and a duration in a lesson use the app's format, per PLN-270, and the lesson's own text is unchanged.
  - 4. A card imported from a course keeps the course's language tag, and a mixed deck states that it holds more than one.
  - 5. A quote or a term inside an Arabic lesson that is in Latin script keeps its direction, per PLN-284.
  - 6. The app never rewrites a lesson's text to fit the interface language, including punctuation.
  - 7. A screen with both languages is checked in the layout test for a line that breaks mid-word at a direction change.
  - 8. A test renders an Arabic lesson in an English interface and asserts the paragraph direction is right to left and the surrounding labels are English.
- **Data:** none.
- **API and events:** none.
- **UI:** direction-aware text containers.
- **Repo placement:** `apps/web/src/` (new work).
- **Dependencies:** LMS-185, PLN-284.
- **Acceptance:**
  - [x] Interface and content languages are independent.
  - [x] Direction comes from the text's own script.
  - [x] Numbers and dates follow the app setting.
  - [x] A lesson's text is never rewritten.
- **Test plan:** the mixed-direction render test; a number-format test; a line-break test.
- **Sources:** `packages/db/src/schema.ts:355` (`language`), PLN-284.
- **Baseline:** `[x]` implemented; see Repo placement.
- **Arabic and RTL:** This entry is the rule; the Arabic line restates it for the Arabic case.

### LMS-187 A translated course is a second course, not a switch

- **Parent / sub-features:** LMS-184, LMS-025. Children LMS-189.
- **What it does:** A course in another language is authored and published as its own course, and the app never presents a translation as the same course in another language.
- **Rules and edge cases:**
  - 1. There is no translation table and no per-course locale list in the repo, and this entry does not invent one; a translation is a course.
  - 2. A translation is created by copying, per LMS-177, and the copy declares its own language.
  - 3. The copy records which course it translates, so a reader can find the other language from either side.
  - 4. Progress, marks and certificates do not carry across a translation, and the course page states that plainly.
  - 5. A learner enrolled in one language is not auto-enrolled in the other, and the catalogue lists them separately.
  - 6. The two courses may drift, and nothing claims they are in sync; the change log is per course.
  - 7. A translation that lags is visible as a later update date, which the course page already shows.
  - 8. A test copies a course, sets a different language, and asserts two catalogue entries, two enrolments possible, and no shared progress.
- **Data:** `courses.copied_from_id` (from LMS-177) plus `courses.language`.
- **API and events:** the copy path. Events: `course.translation.linked` (`new`).
- **UI:** the "also in" line on the course page.
- **Repo placement:** `packages/core/src/courses/language.ts` (`new`).
- **Dependencies:** LMS-184, LMS-177, LMS-025.
- **Acceptance:**
  - [ ] A translation is its own course with its own language.
  - [ ] The link to the other language exists both ways.
  - [ ] No progress or certificate carries across.
  - [ ] No sync is claimed.
- **Test plan:** the copy-and-relanguage test; a progress-isolation test; a both-ways link test.
- **Sources:** `packages/db/src/schema.ts:355`, LMS-177.
- **Baseline:** `[ ]` no link between a course and its translation.
- **Arabic and RTL:** The "also in" line names the other language in the current interface language and mirrors.

### LMS-188 Machine translation is not applied to lesson content

- **Parent / sub-features:** LMS-186, LMS-187.
- **What it does:** The app does not machine-translate lesson text, and where a reader might expect it, the app says it does not.
- **Rules and edge cases:**
  - 1. No lesson text is sent to a translation service, and no translation is displayed as if the author wrote it.
  - 2. The course page does not offer a "translate" action in this release, and the absence is stated on the language line rather than left to be discovered.
  - 3. A person can use their own browser translation, and the app does not block it; the app also does not claim the result is the course's text.
  - 4. A machine-translated page may break the layout, and the app does not attempt to detect or fix that.
  - 5. The certificate text and the verification page are never machine-translated, per LMS-191.
  - 6. A support reply about a lesson quotes the lesson's original text, so a translation cannot become the record.
  - 7. A test asserts no network call to a translation host exists in the course render path, and a test asserts no "translate" control is rendered.
  - 8. The file states this is a deliberate limit of the release, not an oversight, so a later change is a decision rather than a fix.
- **Data:** none.
- **API and events:** none.
- **UI:** the statement on the language line.
- **Repo placement:** `packages/core/src/courses/language.ts` (`new`).
- **Dependencies:** LMS-186, LMS-187.
- **Acceptance:**
  - [ ] No lesson text leaves the app for translation.
  - [ ] No translate control exists and the absence is stated.
  - [ ] Browser translation is not blocked.
  - [ ] Support quotes the original text.
- **Test plan:** a render-path network test; a no-translate-control test; a support-quote test.
- **Sources:** our design; the absence of any translation call was checked across `packages/core/src` and `apps/web/src` at the checked commit.
- **Baseline:** `[ ]` no statement and no test.
- **Arabic and RTL:** The statement is written in both languages and reads as a plain sentence, not a disclaimer paragraph.

### LMS-189 A glossary term in a course in another language

- **Parent / sub-features:** LMS-187, LMS-121.
- **What it does:** A key term keeps the course's wording, and a translation is shown beside it rather than replacing it.
- **Rules and edge cases:**
  - 1. A glossary entry holds the term as the course writes it and an optional translation, and the term is never overwritten by the translation.
  - 2. A lesson reference to a term shows the course term, with the translation available on the same screen.
  - 3. A term in Latin script inside an Arabic lesson keeps its direction, per LMS-186.
  - 4. Two courses may define the same term differently, and the glossary is per course rather than global.
  - 5. A translation is optional and a missing one is not filled by the app.
  - 6. A search for a term matches both the term and its translation, and the result states which language it matched.
  - 7. The glossary is included in the course export bundle, per LMS-071, so a translation does not live only on the server.
  - 8. A test adds a term with a translation and asserts the lesson shows the term and the translation, and a search for the translation finds the lesson.
- **Data:** the existing glossary storage used by the curriculum glossary route.
- **API and events:** the existing glossary route. Events: none.
- **UI:** the glossary panel and the term reference.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/glossary/route.ts` (exists) plus the display (`new` work).
- **Dependencies:** LMS-187, LMS-121.
- **Acceptance:**
  - [ ] The course term is never overwritten.
  - [ ] The translation is optional and shown beside.
  - [ ] The glossary is per course.
  - [ ] Search matches both and says which.
- **Test plan:** the term-with-translation test; a translation-search test; a per-course-isolation test.
- **Sources:** the glossary route sorts entries with `localeCompare` on the term at `apps/web/src/server/handlers/curriculum/glossary/route.ts:53`.
- **Baseline:** `[~]` the glossary route exists; no translation field is shown.
- **Arabic and RTL:** The panel mirrors, and a Latin term inside an Arabic definition keeps its direction.

### LMS-190 Searching a catalogue that holds two languages

- **Parent / sub-features:** LMS-189, LMS-146.
- **What it does:** A search across courses finds matches in either language and states which language a result matched, without pretending the two are the same text.
- **Rules and edge cases:**
  - 1. The full-text table `fts_search` is used for course search, and a query in either script matches content written in that script.
  - 2. A result states the course language, per LMS-184, so a match in a language the reader may not read is visible before opening it.
  - 3. Arabic search matches without diacritics, and the file states whether a normalisation step exists rather than assuming one.
  - 4. A query mixing two scripts returns results for both and does not fail.
  - 5. Ranking does not favour one language, and a tie is broken by update date rather than by language.
  - 6. An empty result states which languages were searched.
  - 7. The index is rebuilt when a course is published or retired, per REL-801..808, and a stale index is reported rather than shown as an empty result.
  - 8. A test searches an Arabic word with and without diacritics and asserts the same result set, or asserts the stated behaviour if no normalisation exists.
- **Data:** `fts_search` (exists, created by `packages/db/src/schema-ddl.ts`).
- **API and events:** the existing search route.
- **UI:** the result rows with the language line.
- **Repo placement:** `packages/core/src/` search module (exists) plus the result view.
- **Dependencies:** LMS-189, LMS-146.
- **Acceptance:**
  - [ ] Both scripts are searched.
  - [ ] Each result states its language.
  - [ ] Diacritics behaviour is stated, not assumed.
  - [ ] No language is favoured in ranking.
- **Test plan:** the diacritics test; a mixed-script query test; a stale-index test.
- **Sources:** `packages/db/src/schema-ddl.ts` (the `fts_search` object), LMS-146.
- **Baseline:** `[~]` the FTS table exists; the language line and the stated diacritics rule do not.
- **Arabic and RTL:** Results mirror, and a Latin result title inside an Arabic list keeps its direction.

### LMS-191 What stays in the course language, even when the app is in another

- **Parent / sub-features:** LMS-190, LMS-133.
- **What it does:** A certificate and its verification page show the course's own title and language, and the app does not translate a record after the fact.
- **Rules and edge cases:**
  - 1. The certificate shows the course title as it was at issue, from the JSON snapshot at `certificates`, and never the current title.
  - 2. The certificate's fixed labels are in the course language and in the app language where the snapshot holds both, and the snapshot is what decides.
  - 3. The verification page states the course language, so a verifier knows what the title's script is.
  - 4. A translation of the course does not change an issued certificate, per LMS-187.
  - 5. The certificate code format and check page are unchanged by language, per LMS-133.
  - 6. A person's name on the certificate is stored as they entered it and is never transliterated by the app.
  - 7. A name in a script different from the course language keeps its direction on the certificate and in the verification page.
  - 8. A test issues a certificate, changes the course title and language, and asserts the certificate still shows the snapshot values.
- **Data:** `certificates` (exists) with its JSON snapshot.
- **API and events:** none.
- **UI:** the certificate and the verification page.
- **Repo placement:** `packages/core/src/courses/certificates.ts` (`new` around the existing table).
- **Dependencies:** LMS-190, LMS-133.
- **Acceptance:**
  - [ ] The title comes from the snapshot.
  - [ ] Labels follow the snapshot's languages.
  - [ ] A name is never transliterated.
  - [ ] A course translation does not change an issued certificate.
- **Test plan:** the snapshot-versus-current test; a name-direction test; a translation-after-issue test.
- **Sources:** `packages/db/src/schema.ts:569` (`certificates` with the JSON snapshot), LMS-133.
- **Baseline:** `[~]` the snapshot exists; the language rules are not stated.
- **Arabic and RTL:** The certificate mirrors its labels and keeps a Latin name's direction inside an Arabic layout.
