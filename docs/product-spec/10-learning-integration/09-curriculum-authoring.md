# 10.9 Curriculum authoring and the LHCF document

**Status:** reachable - `apps/web/app/course-authoring/page.tsx` exists and the import graph reaches it; `packages/core/tests/pedagogy.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `9fac79ef` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns how a course is written, validated, generated, linted, merged and published. The course tree it produces is in `08-courses-and-mastery.md`. Nothing here designs a new document format: LHCF already exists in the tree and these entries make its guarantees explicit and testable.

Read in the tree before writing:

- `packages/core/src/curriculum/lhcf/`: `schema.ts` (`LHCF_VERSION`, `slugSchema`, `resourceSchema`, `theorySectionSchema`, `workedExampleSchema`, `keyTermSchema`, `LESSON_TYPES`, `lessonSchema`, `moduleSchema`, `skillSchema`, `projectStageSchema`, `projectSchema`, `finalExamSchema`, `certificateRulesSchema`, `LEVELS`, `lhcfCourseSchema`, `LhcfCourse`), `parse.ts` (`parseLhcfMarkdown`, `parseYamlSafe`, `detectLhcfFormat`, `normalizeLhcfInput`, `LHCF_MAX_SOURCE_CHARS`, `LhcfParseResult`), `validate.ts` (`validateLhcf`, `findPrerequisiteCycle`, `LHCF_LIMITS`, `Issue`, `formatPath`), `slug.ts` (`slugify`, `uniqueSlugger`), `stats.ts` (`lhcfStats`, `LhcfStats`), `publish.ts`, `prompts.ts` (`buildCurriculumPrompt`, `buildImproveCurriculumPrompt`, `courseSizeFor`, `parseCurriculum`, `CurriculumRequest`, `lhcfJsonSchema`, `renderPromptDoc`), `markdown.ts`.
- `packages/core/src/curriculum/authoring/`: `alignment.ts`, `bloom.ts`, `course-index.ts`, `dangling.ts`, `diff.ts`, `duplicates.ts`, `exercise-lint.ts`, `keyed.ts`, `merge.ts`, `packet.ts`, `refactor.ts`, `report.ts`, `sanitize.ts`, `terms.ts`, `time.ts`, `types.ts`.
- `packages/core/src/curriculum/pedagogy.ts`: `parseGeneratedCourse`, `generatedCourseSchema`, `generatedUnitSchema`, `generatedLessonSchema`, `lessonCardSpecSchema`, `generateCoursePrompt`, `backwardDesign`, `BLOOM_VERBS`.
- Tables: `courses.spec` (validated LHCF JSON), `courses.slug` unique, `lessons.slug` per course, `course_project_stages` keyed by three slugs.

### CUR-001 The LHCF document is the source of truth for a course

- **Parent / sub-features:** root of 10.9. Children CUR-002 (validation), CUR-003 (parsing), CUR-007 (publish). Related CRS-001.
- **What it does:** A course authored in the app or imported from a file is one validated LHCF document. The relational rows are derived from it, and the document is stored whole in `courses.spec`, so an export returns exactly what was authored.
- **Rules and edge cases:**
  - 1. `lhcfCourseSchema` is the only accepted shape; a document that does not parse is refused before any row is written.
  - 2. `LHCF_VERSION` is stored in the document and checked on import; a document from a newer version is refused with both versions named, not coerced.
  - 3. `courses.spec` holds the document verbatim after validation, including fields that have no column, so a round trip loses nothing.
  - 4. The relational rows (`units`, `lessons`, `skills`, `course_project_stages`) are projections of the document. A hand edit of a row that the document also describes is reconciled on the next import, and the import report says which rows changed.
  - 5. `slug` is the upsert key: re-importing the same slug updates the course in place and keeps the course id, so progress and certificates survive.
  - 6. A course authored only in the app still gets a document, generated from its rows on save, so both authoring paths produce the same artefact.
  - 7. `level` is one of `LEVELS`; a value outside fails validation.
  - 8. A lesson's `type` is one of `LESSON_TYPES`; the same list backs the relational column (CRS-002).
  - 9. A document with no modules is refused, since a course with no units has nothing to teach.
  - 10. The document is exported with the workspace export and never with a shared deck.
- **Data:** `courses.spec` and `courses.slug` (exist). No new column.
- **API and events:** curriculum authoring routes under `apps/web/app/course-authoring/page.tsx` (exists) and `apps/server/src/routes/curriculum.ts` (exists). Events `course.imported`, `course.reimported`.
- **UI:** authoring page with a document view and a row view of the same course, and an import sheet that shows the parsed summary before writing.
- **Repo placement:** `packages/core/src/curriculum/lhcf/schema.ts`, `parse.ts`, `validate.ts` (all exist), repo `packages/db/src/repos/curriculum.ts` (exists), page `apps/web/app/course-authoring/page.tsx` (exists), tests `curriculum-docs.test.ts` and `curriculum.test.ts` (exist).
- **Dependencies:** CRS-001, CUR-002, CUR-006.
- **Acceptance:**
  - [ ] A document from a newer `LHCF_VERSION` is refused with both versions in the message.
  - [ ] Exporting an imported course returns a document equal to the one imported, field by field.
  - [ ] Re-importing the same slug keeps the course id and its progress.
  - [ ] A document with no modules is refused.
  - [ ] An app-authored course yields a document that passes the same validator.
- **Test plan:** round-trip tests over three fixture documents; a version mismatch test; a re-import test that asserts the id is unchanged; a projection test comparing rows to the document.
- **Sources:** our design; the schema, version constant and validators were read in the tree.
- **Baseline:** `[x]` the schema, the version constant, the parse and validate modules and the `spec` column exist.
- **Arabic and RTL:** Document fields hold text in the course language; the authoring page renders the document in its own direction, and slug generation folds Arabic titles into ASCII keys without losing the title.

### CUR-002 Validation, limits and cycle refusal

- **Parent / sub-features:** CUR-001. Children CUR-002.1 (issues), CUR-002.2 (limits), CUR-002.3 (cycles).
- **What it does:** A document is validated as a whole, every problem is reported with its path, and a prerequisite cycle or an exceeded limit stops the import with a readable reason.
- **Rules and edge cases:**
  - 1. `validateLhcf` returns an `Issue` list with a path from `formatPath`, a code and a message; the import screen lists every issue, not only the first.
  - 2. Validation collects all issues in one pass where the shapes allow it, so a document with five problems reports five.
  - 3. `LHCF_LIMITS` caps the document size (lessons, modules, skills, project stages). A document above a cap is refused with the cap named and the actual count.
  - 4. `findPrerequisiteCycle` returns the cycle path when skills reference each other in a loop, and the import is refused, because a cyclic prerequisite graph can never unlock.
  - 5. A self edge (a skill requiring itself) is a cycle of length one and is refused.
  - 6. A reference to a skill, lesson or project that does not exist in the document is a dangling reference and is an error, not a warning.
  - 7. Duplicate slugs inside one document are refused; `uniqueSlugger` assigns suffixes when a document is generated, so generation never produces a duplicate.
  - 8. A warning does not block an import; an error does. The report separates the two counts.
  - 9. Validation is pure and runs in the client for preview and on the server before writing, from the same module, so the preview cannot disagree with the write.
  - 10. A refused document leaves the database untouched, including its course row if the course already existed.
- **Data:** no table. `LHCF_LIMITS` and the issue type live in core.
- **API and events:** `POST /api/curriculum/validate` (`new`), import route (`[~]`). Events `course.validation.failed`.
- **UI:** import preview with an issue list grouped by path, error and warning counts, and a copy action for the issue list.
- **Repo placement:** `packages/core/src/curriculum/lhcf/validate.ts` (`validateLhcf`, `findPrerequisiteCycle`, `LHCF_LIMITS`, `formatPath`, exist), `slug.ts` (`uniqueSlugger`, exists), tests `curriculum-docs.test.ts`.
- **Dependencies:** CUR-001, CRS-003.
- **Acceptance:**
  - [ ] A document with five problems reports five issues.
  - [ ] A document above a limit names the cap and the actual count.
  - [ ] A cycle is refused with its path.
  - [ ] A self edge is refused.
  - [ ] A refused import writes nothing, proven by a row-count test.
- **Test plan:** fixture documents per failure class; a multi-issue test; a no-write test; a boundary test at each limit.
- **Sources:** our design; the validator, the limit constant and the cycle finder were read in the tree.
- **Baseline:** `[x]` the validator, limits, cycle finder and issue formatter exist.
- **Arabic and RTL:** Issue paths are English keys and stay left to right; the message text is translated, and the issue list mirrors while each path keeps its direction.

### CUR-003 Parsing a course from Markdown or YAML

- **Parent / sub-features:** CUR-001. Children CUR-003.1 (format detection), CUR-003.2 (size guard), CUR-003.3 (normalization).
- **What it does:** A course can arrive as a Markdown file with front matter or as YAML. The parser detects the format, normalizes the input and returns either a document or a parse error with a line reference.
- **Rules and edge cases:**
  - 1. `detectLhcfFormat` decides between the supported source formats; an unrecognized file is refused with the supported list.
  - 2. `parseLhcfMarkdown` reads the document structure from headings and lists, and `parseYamlSafe` reads YAML without executing tags.
  - 3. `LHCF_MAX_SOURCE_CHARS` bounds the input; a larger file is refused with the limit and the size, before parsing.
  - 4. A parse error names the line and column where the source offers one, and never returns a half-parsed document.
  - 5. `normalizeLhcfInput` fills optional fields with documented defaults (level, lesson type, empty arrays) so downstream code sees one shape.
  - 6. Normalization never invents content: a missing objective stays missing and is reported by validation (CUR-002), not filled with a placeholder sentence.
  - 7. Front matter keys are matched case sensitively and an unknown key is reported as a warning rather than silently dropped.
  - 8. Encoding is UTF-8; a file with a byte order mark parses, and a file that is not valid UTF-8 is refused with the encoding named.
  - 9. Arabic text parses without transformation; right-to-left marks and diacritics are preserved in the document.
  - 10. The parser is pure and synchronous, so it can run in the client preview and in a worker for large files.
- **Data:** no table.
- **API and events:** `POST /api/curriculum/parse` (`new`); the authoring page calls the same module directly for preview.
- **UI:** paste or drop area with the detected format shown, a parse error panel with the line, and a size guard message.
- **Repo placement:** `packages/core/src/curriculum/lhcf/parse.ts` (`parseLhcfMarkdown`, `parseYamlSafe`, `detectLhcfFormat`, `normalizeLhcfInput`, `LHCF_MAX_SOURCE_CHARS`, exist), `markdown.ts` (exists), tests `curriculum-docs.test.ts`.
- **Dependencies:** CUR-001, CUR-002.
- **Acceptance:**
  - [ ] A file above the size limit is refused before parsing.
  - [ ] A parse error names a line.
  - [ ] A byte order mark does not break parsing.
  - [ ] Arabic text survives the round trip byte for byte.
  - [ ] An unknown front matter key is a warning, not a drop.
- **Test plan:** fixture files per format and per failure; a size boundary test; an Arabic round-trip test; a BOM test.
- **Sources:** our design; the parser functions and the size constant were read in the tree.
- **Baseline:** `[x]` the four functions and the constant exist.
- **Arabic and RTL:** The parse error panel mirrors while the quoted source line keeps its own direction; the editor uses a monospace face that has Arabic coverage, checked in area 13.

### CUR-004 Generating a course and reviewing it before import

- **Parent / sub-features:** CUR-001. Children CUR-004.1 (prompt), CUR-004.2 (size), CUR-004.3 (parse and review).
- **What it does:** A learner can describe a course they want and get a draft document back, which lands in a review screen as a draft. Nothing enters their library until they accept it.
- **Rules and edge cases:**
  - 1. `buildCurriculumPrompt` and `buildImproveCurriculumPrompt` build the request text; `lhcfJsonSchema` and `renderPromptDoc` give the model the exact output shape, so the reply can be validated.
  - 2. `courseSizeFor` decides how many modules and lessons the request asks for from the learner's stated time budget, so the draft is not fixed at one size.
  - 3. `parseGeneratedCourse` and `generatedCourseSchema` validate the reply; a reply that does not parse is shown as a failure with the reason, not as a partial course.
  - 4. A draft always arrives as a draft. It is not written to `courses` until the learner accepts, and the accept action names the module and lesson count.
  - 5. Generation is an AI step, so it carries the disclosure from area 09 (`COL-040.3`) and is off unless the learner has an AI endpoint configured.
  - 6. Generation never runs as part of an import; the two paths are separate, and a generated draft goes through the same validation and lint as a hand-written one.
  - 7. Each generated lesson must carry an objective with a Bloom verb from `BLOOM_VERBS`, and `lessonCardSpecSchema` decides which cards a lesson asks for.
  - 8. `backwardDesign` produces the outcome-first skeleton that the draft follows: outcome, then evidence, then lessons. A draft whose lessons do not trace to the stated outcome is flagged in review.
  - 9. A generation that exceeds `LHCF_LIMITS` is refused and the learner is told the size to ask for, rather than being handed a document that cannot be saved.
  - 10. The learner's own description is stored with the draft so a later improvement request has the original intent, and it is never sent anywhere else.
- **Data:** no table for drafts until accepted; a `proposal` `curriculum_drafts(id, prompt, document JSON, created_at)` keeps a draft across sessions.
- **API and events:** `POST /api/curriculum/generate` (`new`), `POST /api/curriculum/drafts/:id/accept` (`new`). Events `curriculum.draft.generated`, `curriculum.draft.accepted`.
- **UI:** a generate sheet with the description, the size estimate and the disclosure, then a review screen with the module and lesson tree, the lint results and accept or discard.
- **Repo placement:** `packages/core/src/curriculum/lhcf/prompts.ts` (`buildCurriculumPrompt`, `courseSizeFor`, `lhcfJsonSchema`, exist), `packages/core/src/curriculum/pedagogy.ts` (`parseGeneratedCourse`, `generatedCourseSchema`, `backwardDesign`, exist), page `apps/web/app/course-authoring/page.tsx` (exists), tests `curriculum.test.ts`.
- **Dependencies:** COL-040, CUR-002, CUR-005, CRS-002.
- **Acceptance:**
  - [ ] An unparsable reply is reported as a failure with no partial write.
  - [ ] A draft is written only on accept.
  - [ ] The disclosure appears before any generation call.
  - [ ] A generated lesson without a Bloom verb fails review.
  - [ ] An oversized reply is refused with a suggested size.
- **Test plan:** fixture replies (valid, invalid, oversized); a no-write-before-accept test; a disclosure presence test in the UI; a Bloom verb test.
- **Sources:** our design; the prompt builders, the schemas and `backwardDesign` were read in the tree.
- **Baseline:** `[~]` the prompt builders, the schemas and the parser exist; the draft table, the review screen and the accept path are `[ ]`.
- **Arabic and RTL:** A generated Arabic course is requested with its language and direction in the prompt; the review screen renders each lesson in its own direction and the numbers in the draft follow the learner's digits.

### CUR-005 Authoring lints

- **Parent / sub-features:** CUR-001. Children CUR-005.1 (dangling), CUR-005.2 (duplicates), CUR-005.3 (alignment and Bloom), CUR-005.4 (exercise lint), CUR-005.5 (terms and time).
- **What it does:** Before a course is saved or shared, a set of lints reports the defects a validator cannot see: references that point nowhere, duplicated lessons, objectives that do not match their exercises, and stated times that do not add up.
- **Rules and edge cases:**
  - 1. The dangling lint reports a reference to a missing skill, lesson, resource or project stage, with its path.
  - 2. The duplicates lint reports lessons whose objectives or bodies are the same after normalization, and never merges them automatically.
  - 3. The alignment lint checks that each lesson's objective verb matches the demand of its exercises: a recall objective with only recognition exercises is flagged.
  - 4. The Bloom lint reports an objective whose first word is not a Bloom verb, and suggests the nearest one from `BLOOM_VERBS`.
  - 5. The exercise lint checks each generated exercise against its own schema and reports the ones that would fail grading (CRD-008).
  - 6. The terms lint reports a key term defined twice with different definitions and a key term used but never defined.
  - 7. The time lint compares the sum of `estMinutes` with the course `estHours` and reports a difference above a stated tolerance (`proposal`: 10 percent).
  - 8. Lints are advisory: they never block a save, because an author may have a reason. They do block a publish only when the author has not acknowledged them (CUR-007 rule 4).
  - 9. Every lint returns a path and a message that names the object, so the author can navigate to it.
  - 10. The lints run on the same document the validator saw, so a lint cannot report on a stale copy.
- **Data:** no table.
- **API and events:** `POST /api/curriculum/lint` (`new`), and the authoring page runs the same module locally.
- **UI:** a lint panel with counts per lint, a filter by severity, and a jump action per issue.
- **Repo placement:** `packages/core/src/curriculum/authoring/` (`dangling.ts`, `duplicates.ts`, `alignment.ts`, `bloom.ts`, `exercise-lint.ts`, `terms.ts`, `time.ts`, all exist), tests (`new` for the aggregate report).
- **Dependencies:** CUR-002, CRS-002, CRD-008.
- **Acceptance:**
  - [ ] Each lint has a fixture that produces exactly one issue.
  - [ ] A lint never changes the document.
  - [ ] Every issue carries a navigable path.
  - [ ] The time lint tolerates a difference inside the stated tolerance.
  - [ ] Lints run on the same document the validator saw, proven by a test that mutates one and not the other.
- **Test plan:** one fixture per lint plus a clean document that produces zero; a mutation isolation test; a UI test for the jump action.
- **Sources:** our design; every lint module was read in the tree by name and file.
- **Baseline:** `[x]` the lint modules exist; the aggregate report, the severity model and the publish acknowledgement are `[~]` or `[ ]`.
- **Arabic and RTL:** Issue messages are translated; the quoted fragment from the document keeps its own direction, and the panel mirrors.

### CUR-006 Merging an updated course without losing local edits

- **Parent / sub-features:** CUR-001. Children CUR-006.1 (diff), CUR-006.2 (merge), CUR-006.3 (keys), CUR-006.4 (report).
- **What it does:** When a shared or imported course is updated by its author, the learner's copy merges the change instead of being replaced, and anything the learner changed locally is reported rather than overwritten.
- **Rules and edge cases:**
  - 1. `diff.ts` compares the incoming document with the stored one and classifies each node as added, changed, removed or unchanged.
  - 2. `merge.ts` applies the diff by key, using `keyed.ts` to decide which field is the identity of a node (course slug, lesson slug, project and stage slugs).
  - 3. A node the learner edited locally and the author also changed is a conflict; the merge keeps the learner's text and records the conflict in the report, and the UI offers to take the author's version per node.
  - 4. A node removed by the author but with learner progress attached is kept as archived, never deleted, so progress is not silently destroyed.
  - 5. `refactor.ts` handles a rename by slug history: a lesson whose slug changed but whose content matches is treated as the same lesson, and the slug mapping is stored.
  - 6. A merge never changes the course id, the deck link or the certificate already issued.
  - 7. `report.ts` produces the merge report: counts per class, the conflict list, the archived list and the slug remaps.
  - 8. The merge is one transaction per course; a failure leaves the previous document intact.
  - 9. `sanitize.ts` strips unsafe markup from incoming text before it is stored, so an update cannot inject script into a lesson body.
  - 10. A merge that would leave a prerequisite cycle is refused and the previous document stays.
- **Data:** `courses.spec` (exists); a `proposal` `course_slug_history(course_id, old_slug, new_slug, at)` records remaps.
- **API and events:** `POST /api/courses/:id/merge` (`new`). Events `course.merged`, `course.merge.conflict`.
- **UI:** a merge review screen listing added, changed, removed and conflicting nodes with per-node choices, and a summary before apply.
- **Repo placement:** `packages/core/src/curriculum/authoring/` (`diff.ts`, `merge.ts`, `keyed.ts`, `refactor.ts`, `report.ts`, `sanitize.ts`, all exist), repo `packages/db/src/repos/curriculum.ts`, tests (`new` for merge conflicts).
- **Dependencies:** CUR-001, CUR-002, DKC-007 (deck merge shares the conflict idea), HIS sync.
- **Acceptance:**
  - [ ] A local edit and an author edit on the same node produce a conflict, not a silent overwrite.
  - [ ] A removed node with progress is archived and its progress row survives.
  - [ ] A rename with identical content is treated as the same node.
  - [ ] A merge that would create a cycle is refused.
  - [ ] The merge report lists every class with counts.
- **Test plan:** fixture pairs (added, changed, removed, conflict, rename); a transaction failure test; a cycle test after merge; a report snapshot.
- **Sources:** our design; the six authoring modules were read in the tree by file. Merge semantics for imported decks in `../research/anki-inventory-03-templates-addons-sync.md` are an idea input only.
- **Baseline:** `[x]` the diff, merge, key, refactor, report and sanitize modules exist; the conflict UI and the slug history table are `[ ]`.
- **Arabic and RTL:** Conflict text shows both versions stacked with a direction per version, and the per-node choice buttons keep a fixed order.

### CUR-007 Publishing a course

- **Parent / sub-features:** CUR-001. Children CUR-007.1 (publish gate), CUR-007.2 (manifest), CUR-007.3 (updates).
- **What it does:** An author publishes a course so others can install it, and later publishes updates that reach everyone who installed it.
- **Rules and edge cases:**
  - 1. Publishing uses the share channel path (`packages/core/src/share-channels/publish.ts`, exists) with a manifest that carries the document hash and the LHCF version.
  - 2. Publishing requires a valid document, a slug and a title; a course that fails validation cannot be published.
  - 3. The publish gate checks the lints from CUR-005 and requires an acknowledgement per outstanding lint, recorded with the publish event.
  - 4. Publishing never includes learner data: no progress rows, no reflections, no review history, no certificates.
  - 5. The manifest lists the deck the course links, its card count and its media size, so an installer can see the weight before installing.
  - 6. An update publish keeps the same course slug and increments a version; installers get the merge path (CUR-006) rather than a replacement.
  - 7. Unpublishing stops new installs and leaves installed copies working; the installer's copy never depends on the author's server after install.
  - 8. A published course with a deck over the media cap is refused with the offending files named.
  - 9. The author's identity on the manifest is a handle, not an email address, and is chosen at publish time.
  - 10. Every publish writes an immutable manifest version so an installer can tell which version they have.
- **Data:** `shareChannelManifests`, `shareChannelItems` (exist); `proposal` `courses.publishedVersion`.
- **API and events:** publish route through `publish.ts` (exists), `POST /api/courses/:id/publish` (`new`). Events `course.published`, `course.unpublished`.
- **UI:** publish sheet with the lint acknowledgement list, the weight summary, the handle field and the resulting link.
- **Repo placement:** `packages/core/src/curriculum/lhcf/publish.ts` (exists), `packages/core/src/share-channels/publish.ts` (exists), repo `packages/db/src/repos/share-channel-publish.ts` (exists), tests (`new`).
- **Dependencies:** CUR-002, CUR-005, CUR-006, PRM-013, DKC-007.
- **Acceptance:**
  - [ ] An invalid document cannot be published.
  - [ ] An unacknowledged lint blocks publish with the lint named.
  - [ ] No learner data appears in a published manifest, proven by a field allow-list test.
  - [ ] An update keeps the slug and bumps the version.
  - [ ] Unpublishing leaves installed copies working.
- **Test plan:** publish gate tests per failure; a manifest allow-list test; an update and install test; a media cap test.
- **Sources:** our design; the publish modules and the manifest tables were read in the tree.
- **Baseline:** `[~]` the share channel publish path and the manifest tables exist; the course publish gate and the version bump are `[ ]`.
- **Arabic and RTL:** The publish sheet mirrors; the handle is an identifier and stays left to right; the course title on the manifest keeps its own direction.

### CUR-008 Authoring packet and review report

- **Parent / sub-features:** CUR-005. Children CUR-008.1 (packet), CUR-008.2 (report), CUR-008.3 (course index).
- **What it does:** An author can export a review packet for a course: the document, its lints, its statistics and a course index, so another person can review it offline and hand back a list of changes.
- **Rules and edge cases:**
  - 1. `packet.ts` builds one archive with the document, the lint report, the stats and a short review sheet.
  - 2. The packet contains no learner data and no media over the stated cap; media is referenced by name and hash when it is excluded.
  - 3. `report.ts` writes the human review sheet with counts per lint and one line per issue, in a fixed order so two reviewers can compare.
  - 4. `course-index.ts` builds a table of contents with slugs, titles and estimated minutes, which is the reviewer's map.
  - 5. The packet's document is the exact stored document, so a reviewer's change can be applied back through the merge path (CUR-006).
  - 6. The review sheet never scores the course; it lists what the lints found and leaves judgement to the reviewer.
  - 7. A packet for a course with unresolved validation errors is refused, since a reviewer cannot review a document that does not parse.
  - 8. The packet is a plain archive of text files plus a manifest with a checksum.
  - 9. `lhcfStats` supplies the counts in the packet, so the numbers match what the app shows.
  - 10. The packet is export only; nothing is written back until the author applies a change.
- **Data:** no table.
- **API and events:** `GET /api/courses/:id/packet` (`new`). Event `course.packet.exported`.
- **UI:** a packet action on the course page with a size estimate and the included file list.
- **Repo placement:** `packages/core/src/curriculum/authoring/packet.ts`, `report.ts`, `course-index.ts` (all exist), `packages/core/src/curriculum/lhcf/stats.ts` (`lhcfStats`, exists), tests (`new`).
- **Dependencies:** CUR-005, CUR-006, EXP entries in area 15.
- **Acceptance:**
  - [ ] The packet contains no learner data.
  - [ ] A course with validation errors cannot produce a packet.
  - [ ] The review sheet's order is stable across two exports.
  - [ ] The packet's document equals the stored document.
  - [ ] The packet carries a checksum that a reader verifies.
- **Test plan:** packet content tests; a stability test on the sheet; a checksum test; a refusal test on an invalid document.
- **Sources:** our design; the three modules and the stats function were read in the tree.
- **Baseline:** `[x]` the packet, report, course index and stats modules exist; the route and the UI action are `[ ]`.
- **Arabic and RTL:** The packet is text with declared direction per field; the review sheet's Arabic columns are right aligned and the slugs stay left to right.

### CUR-009 Course statistics

- **Parent / sub-features:** CUR-001. Children CUR-009.1 (counts), CUR-009.2 (time), CUR-009.3 (coverage).
- **What it does:** A course reports its own size: modules, lessons, skills, projects, cards and estimated hours, computed from the document rather than from hand-typed fields.
- **Rules and edge cases:**
  - 1. `lhcfStats` computes the counts from the document, and the course page reads them from there rather than from stored counters.
  - 2. Estimated hours are the sum of lesson `estMinutes` divided by 60, and the sum of missing estimates is reported separately.
  - 3. Card count is the number of distinct card ids referenced across lessons, so a card used in two lessons counts once.
  - 4. Skill count includes skills declared in the document and skills referenced by lessons but not declared, the second group flagged.
  - 5. Project stage count is per project and total, and a project with no stages is reported.
  - 6. Coverage reports the share of declared skills that at least one lesson teaches; an untaught skill is listed.
  - 7. The stats are deterministic and depend only on the document, so two calls agree.
  - 8. A course whose `estHours` column disagrees with the computed hours by more than the stated tolerance is flagged on the page (CUR-005 rule 7).
  - 9. Stats never include learner progress; they describe the course, not the learner.
  - 10. The same numbers appear in the publish sheet, the packet and the course page, because all three call `lhcfStats`.
- **Data:** no table; reads `courses.spec` and the deck reference for card counts.
- **API and events:** `GET /api/courses/:id/stats` (`new`). No events.
- **UI:** a stats strip on the course page with counts and the flagged items as links.
- **Repo placement:** `packages/core/src/curriculum/lhcf/stats.ts` (`lhcfStats`, `LhcfStats`, exist), page `apps/web/app/courses/course` (exists), tests (`new`).
- **Dependencies:** CUR-001, CUR-005, CRS-001.
- **Acceptance:**
  - [ ] A card referenced twice counts once.
  - [ ] Missing lesson estimates are counted separately.
  - [ ] An untaught declared skill is listed.
  - [ ] Two calls return identical stats.
  - [ ] The page, the packet and the publish sheet show the same numbers.
- **Test plan:** unit tests over a fixture document with a repeated card and an untaught skill; a determinism test; a parity test across the three surfaces.
- **Sources:** our design; the stats module was read in the tree.
- **Baseline:** `[x]` `lhcfStats` exists; the page strip and the parity test are `[ ]`.
- **Arabic and RTL:** Counts use the learner's digits; the strip mirrors and the unit words are translated, with the hours label following the locale's decimal separator.
