# 20.13 Course discovery, preview and enrolment

**Status:** reachable - `apps/web/app/courses/course/page.tsx` exists and the import graph reaches it; `packages/core/tests/course-path-frontier.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-001..008 and LMS-020..027. Grounded in the `courses` table (`packages/db/src/schema.ts` line 446: `title`, `description`, `subtitle`, `emoji`, `level` beginner or intermediate or advanced, `language`, `estHours`, `slug` as the upsert key, `spec` holding the validated LHCF document, `deckId`, `updatedAt`), the `units` and `lessons` tables under it (line 507 onward), and the `course-path` module (`packages/core/src/course-path.ts`). There is no enrolment table in the repo, so enrolment is new here. Nothing in this file ranks courses by popularity or ranks learners against each other.

### LMS-140 Finding a course with filters that are facts

- **Parent / sub-features:** area 20 course. Children LMS-145 (catalogue freshness), LMS-146 (search).
- **What it does:** A learner can narrow the catalogue by fields the repo actually stores, and the result order is stated rather than presented as a quality judgement.
- **Rules and edge cases:**
  - 1. Filters are the stored fields: `level` (beginner, intermediate, advanced), `language`, and an estimated-hours band derived from `estHours`.
  - 2. The default order is the track order then the course `order` column, and the screen says "in course order" rather than implying a recommendation.
  - 3. A filter combination with no result says which filter removed the last result instead of showing an empty grid.
  - 4. A course with no `estHours` appears in every hours band and is labelled as having no estimate, rather than being hidden.
  - 5. A course with no `language` set is shown as language not stated, and is included only when no language filter is applied.
  - 6. There is no popularity, rating, enrolment-count or completion-rate sort, and none is computed.
  - 7. A learner's own progress is never used to reorder the catalogue for anyone else, and it is shown only on their own view.
  - 8. Filters are reflected in the URL so a filtered view can be shared as a link, and the link does not carry any learner identifier.
- **Data:** no new table; filters read the existing `courses` columns.
- **API and events:** `GET /api/courses?level=&language=&hours=`. No event (`proposal`).
- **UI:** catalogue page with a filter bar and a result count.
- **Repo placement:** Real: `filterByLanguage` in `packages/core/src/courses`, used at `apps/web/app/courses/page.tsx`. Not built: a level filter, an `estHours` band, and a stated result order; those belong in `filterCatalogue` in `packages/core/src/course-path/catalogue.ts` (new).
- **Dependencies:** LMS-020, LMS-021.
- **Acceptance:**
  - [ ] Filters use only stored fields.
  - [ ] The default order is course order and is labelled as such.
  - [ ] An empty result names the filter that emptied it.
  - [ ] No popularity or rating sort exists.
- **Test plan:** a filter matrix test; an empty-result message test; a URL round trip test that carries no learner id.
- **Sources:** the columns and their allowed `level` values are read from `packages/db/src/schema.ts` lines 446 to 504.
- **Baseline:** `[x]` the course fields exist. `[ ]` no catalogue, filter or order rule.
- **Arabic and RTL:** Level and language names are translated and the filter bar mirrors; the result count uses the user's numerals.

### LMS-141 The course preview before enrolling

- **Parent / sub-features:** LMS-140, LMS-142.
- **What it does:** A learner can read what a course contains before enrolling, and the preview is built from the same records the course will use.
- **Rules and edge cases:**
  - 1. The preview shows title, subtitle, description, level, language, estimated hours, the unit list and the lesson count per unit.
  - 2. The preview shows what the course requires to be marked complete, restated from the course's own completion rule, and says when no rule is set.
  - 3. Lesson titles are shown, and lesson bodies are shown only where the course marks a lesson as a preview; the rest are listed as titles.
  - 4. The preview states whether a certificate is issued on completion, and the certificate rule is the one in LMS-040.
  - 5. A course whose `spec` fails validation is not shown in the catalogue or the preview, and the owner sees the validation error instead.
  - 6. The preview states the course's last update time from `updatedAt`, in the user's date format.
  - 7. The preview carries no enrolment count, no learner names and no reviews.
  - 8. A preview is readable without an account, and nothing about the visit is stored against a person.
- **Data:** no new table.
- **API and events:** `GET /api/courses/:slug/preview`. No event (`proposal`).
- **UI:** preview page with unit list and the completion rule line.
- **Repo placement:** the preview is `apps/web/app/courses/course/page.tsx`, which lists modules and lesson rows with `estMinutes`. Nothing exists at `packages/core/src/course-path/preview.ts`, and the completion-rule restatement is not built.
- **Dependencies:** LMS-140, LMS-040.
- **Acceptance:**
  - [ ] The preview lists units and lesson counts from the course records.
  - [ ] The completion rule and the certificate rule are stated, or their absence is stated.
  - [ ] An invalid `spec` course is not shown.
  - [ ] The preview is readable with no account and stores nothing.
- **Test plan:** a preview payload test; a test that an invalid spec is excluded; a no-account fetch test.
- **Sources:** the fields are read from `packages/db/src/schema.ts` line 446 and the completion rule from LMS-007 and LMS-041.
- **Baseline:** `[x]` course fields and the LHCF `spec` exist. `[ ]` no preview page.
- **Arabic and RTL:** The preview mirrors and the unit list keeps its numbering on the reading side; course titles in Arabic render with the Arabic font stack.

### LMS-142 Enrolling as a record with a start and no fee

- **Parent / sub-features:** LMS-141, LMS-144.
- **What it does:** Enrolling creates one record per learner and course with a start time, and there is no fee, no seat price and no payment anywhere in the flow.
- **Rules and edge cases:**
  - 1. An enrolment is one row per learner and course, enforced by a unique index, and a second enrol returns the existing row rather than creating another.
  - 2. The row records the start time, the course's content version at enrolment, and the state.
  - 3. There is no price, no payment step, no trial and no seat limit in this release, and the enrol button states that the course is free.
  - 4. Enrolling does not copy the course into the learner's own authoring space; it references the course.
  - 5. A learner can enrol in a course whose start is in the future, and the course opens on its start date with the date stated at enrol time.
  - 6. The course's content version at enrolment is kept so a later content change can be explained rather than silently applied.
  - 7. Enrolling in a course that is not published is refused, and the refusal says the course is not open.
  - 8. A learner enrolled in many courses sees each one's own progress and no cross-course total that implies a ranking.
- **Data:** `course_enrolments` (`new`): id, course_id, user_id, started_at, content_version, state, unique on (course_id, user_id).
- **API and events:** `POST /api/courses/:id/enrol`. Events: `course.enrolled` (`new`).
- **UI:** enrol button with the free statement, and the course card on the learner's list.
- **Repo placement:** `packages/core/src/course-path/enrolment.ts` (`new`).
- **Dependencies:** LMS-141, LMS-041.
- **Acceptance:**
  - [ ] A second enrol returns the existing row.
  - [ ] No price or payment field exists in the flow.
  - [ ] The content version at enrolment is stored.
  - [ ] Enrolling in an unpublished course is refused with a stated reason.
- **Test plan:** a unique-index test on double enrol; a schema test asserting no price column; a future-start test with a fake clock.
- **Sources:** our design; there is no enrolment table in `packages/db/src/schema.ts` today, and the course version comes from `courses.updatedAt`.
- **Baseline:** `[ ]` no enrolment model and no free statement.
- **Arabic and RTL:** The enrol button and the free statement mirror; the start date uses the user's format and numerals.

### LMS-143 Prerequisites and the wording of a refusal

- **Parent / sub-features:** LMS-142, LMS-023.
- **What it does:** A course can require another course or an assessment first, and a refusal names the requirement and offers the shortest path to it.
- **Rules and edge cases:**
  - 1. A prerequisite is either another course (completed) or an assessment result, and the rule names which.
  - 2. The prerequisite is checked at enrol time and again when the course opens, so a prerequisite revoked in between is caught.
  - 3. A refusal names the missing prerequisite by title and links to it, and never says only "not eligible".
  - 4. A learner who has the prerequisite recorded sees no refusal and no extra step.
  - 5. A prerequisite cycle is refused when the course is authored, with the cycle named, rather than at enrol time.
  - 6. A course with a prerequisite that has been unpublished states that plainly and does not silently drop the requirement.
  - 7. A teacher may waive a prerequisite for one learner, and the waiver records the actor, the time and the reason.
  - 8. The prerequisite state is computed from records on each check and is not cached in the enrolment row.
- **Data:** `course_prerequisites` (`new`): course_id, kind (`'course'` or `'assessment'`), target_id; `prerequisite_waivers` (`new`): enrolment_id, actor_id, reason, at.
- **API and events:** `POST /api/courses/:id/enrol` runs the check. Events: `course.prerequisite.waived` (`new`).
- **UI:** refusal panel with the missing requirement, plus a waive action for teachers.
- **Repo placement:** `packages/core/src/course-path/prerequisites.ts` (`new`).
- **Dependencies:** LMS-142, LMS-023, LMS-135.
- **Acceptance:**
  - [ ] The prerequisite is checked at enrol and again at open.
  - [ ] A refusal names the missing requirement and links to it.
  - [ ] A cycle is refused at authoring time.
  - [ ] A waiver records actor, time and reason.
- **Test plan:** a cycle detection test; a revocation-between-enrol-and-open test; a waiver audit test.
- **Sources:** our design; ordering and prerequisites are specified in LMS-023, and the teacher role check follows LMS-135.
- **Baseline:** `[ ]` no prerequisite model.
- **Arabic and RTL:** The refusal panel mirrors and the prerequisite title keeps its own direction when it contains Latin text.

### LMS-144 Withdrawing from a course and what stays

- **Parent / sub-features:** LMS-142, LMS-041.
- **What it does:** A learner can leave a course, and the record of what they did stays available to them and to the teacher in the form the course's rules allow.
- **Rules and edge cases:**
  - 1. Withdrawing sets the enrolment state to withdrawn with a time, and does not delete lesson progress or attempt records.
  - 2. The learner's progress is no longer shown on their active list, and a re-enrol restores the view of the same progress with the original start time kept.
  - 3. A teacher sees the withdrawal on the learner's row and sees progress up to the withdrawal time, not after it.
  - 4. A certificate already issued stays issued, and the withdrawal does not revoke it.
  - 5. An assignment submitted before withdrawal stays submitted, and a grading action on it is still allowed.
  - 6. A learner cannot withdraw from a course with an open exam attempt; the attempt must be ended first, and the screen says so.
  - 7. Withdrawal is one action with a line stating what is kept, and no confirmation dialog beyond it.
  - 8. A course that requires enrolment for access stops serving content on withdrawal, and the learner's own notes stay in their account.
- **Data:** `course_enrolments.state` and `withdrawn_at` (`new` fields).
- **API and events:** `POST /api/courses/:id/withdraw`. Events: `course.withdrawn` (`new`).
- **UI:** withdraw action on the course card with the kept-items line.
- **Repo placement:** `packages/core/src/course-path/enrolment.ts` (`new`).
- **Dependencies:** LMS-142, LMS-041, LMS-090.
- **Acceptance:**
  - [ ] Withdrawal deletes no progress or attempt record.
  - [ ] Re-enrol shows the same progress and the original start time.
  - [ ] An issued certificate survives withdrawal.
  - [ ] Withdrawal with an open attempt is refused with the reason.
- **Test plan:** a withdrawal-then-re-enrol test; a certificate survival test; an open-attempt refusal test.
- **Sources:** our design; assignments and submissions are LMS-090..097 and the completion rules are LMS-041.
- **Baseline:** `[ ]` no withdrawal state.
- **Arabic and RTL:** The kept-items line mirrors and reads as a sentence; the withdraw action sits on the reading side of the card.

### LMS-145 A catalogue that says how fresh it is

- **Parent / sub-features:** LMS-140, LMS-141.
- **What it does:** The catalogue states when it was last built and which courses changed since, so a learner is not shown a stale list as current.
- **Rules and edge cases:**
  - 1. The catalogue response carries the time it was generated and the newest `courses.updatedAt` it includes.
  - 2. A course edited after the catalogue was generated is marked as updated in the list until the next build.
  - 3. The build runs on a stated cadence (`proposal`: every 15 minutes) and can be triggered by an author publishing a course.
  - 4. A build failure leaves the previous catalogue in place and marks it as older than the cadence, rather than serving an empty list.
  - 5. A course removed from the catalogue after a build returns not-found on its preview page rather than a cached copy.
  - 6. The freshness line states the build time in the user's time zone, not the server's.
  - 7. A learner's filter combination never causes a rebuild; filters run over the built list.
  - 8. The catalogue excludes courses whose `spec` fails validation, and the count of excluded courses is visible to authors, not to learners.
- **Data:** `catalogue_builds` (`new`): id, built_at, course_count, excluded_count.
- **API and events:** `GET /api/catalogue` returns `built_at`. Events: `catalogue.built` (`new`).
- **UI:** freshness line under the catalogue heading.
- **Repo placement:** `packages/core/src/course-path/catalogue.ts` (`new`), job in `apps/worker/src/` (`new` work).
- **Dependencies:** LMS-140, LMS-141.
- **Acceptance:**
  - [ ] The response carries a build time and the newest update it includes.
  - [ ] A failed build leaves the previous list and marks it stale.
  - [ ] A removed course 404s on preview.
  - [ ] The freshness line uses the user's time zone.
- **Test plan:** a stale-build test; a failure-path test that keeps the old list; a removed-course test.
- **Sources:** our design; the worker runs jobs from `apps/worker/src/index.ts`, and `courses.updatedAt` is the change marker (`packages/db/src/schema.ts` line 372).
- **Baseline:** `[ ]` no catalogue build and no freshness line.
- **Arabic and RTL:** The freshness line mirrors and states the zone name in the user's language.

### LMS-146 Searching inside a course and across courses

- **Parent / sub-features:** LMS-140, LMS-145.
- **What it does:** Search works at two scopes with different results, and each scope states what it searched.
- **Rules and edge cases:**
  - 1. In-course search covers lesson titles and bodies of that course only, and the result count says so.
  - 2. Cross-course search covers course titles, subtitles, descriptions and lesson titles, and does not index lesson bodies in this release.
  - 3. Results state the scope they came from, and a search started in a course never silently widens.
  - 4. A query with no results offers the other scope as one action, and does not widen by itself.
  - 5. Arabic queries match Arabic text with the normalisation rules used for the app's other search, including alef and taa marbuta variants.
  - 6. A search never returns a course the learner cannot open, and the exclusion is silent with a count stated when results were filtered.
  - 7. Search history is not stored, and the query is not written to telemetry.
  - 8. The index is rebuilt with the catalogue from LMS-145, so a result never points at content removed in the last build.
- **Data:** no new table beyond the catalogue build; the index is derived.
- **API and events:** `GET /api/courses/:id/search`, `GET /api/catalogue/search`. No event on search (`proposal`).
- **UI:** search field with a scope label and a count.
- **Repo placement:** `packages/core/src/course-path/search.ts` (`new`).
- **Dependencies:** LMS-145, REL-901.
- **Acceptance:**
  - [ ] In-course search covers only that course and says so.
  - [ ] Cross-course search does not index lesson bodies.
  - [ ] An empty result offers the other scope and does not widen.
  - [ ] Arabic normalisation applies and no query is stored.
- **Test plan:** a scope test that a course id restricts results; an Arabic variant test; a test that no query is written to telemetry.
- **Sources:** our design; the search and indexing rules are REL-901..908 in folder 22, and the fields searched are the `courses` columns in `packages/db/src/schema.ts` line 446.
- **Baseline:** `[ ]` no course search. `[x]` an app-wide search surface exists in `apps/web/app/search`.
- **Arabic and RTL:** The search field mirrors and the scope label sits on the reading side; Arabic results show the matched term in context rather than only the title.

### LMS-147 A course shared by link, and enrolling from it

- **Parent / sub-features:** LMS-141, LMS-142, SOC-1201.
- **What it does:** A shared course link opens the preview, and enrolling from it enrols in the same course rather than a copy.
- **Rules and edge cases:**
  - 1. A shared course uses the existing share channel content type `'course'` (`shareChannelSubscriptions.contentType` at `packages/db/src/schema.ts` line 2798), and the link opens the preview from LMS-141.
  - 2. A link shared with `'link'` visibility is readable without an account; enrolling requires one, and the sign-in returns the learner to the same course.
  - 3. A link shared with `'invite'` visibility requires an accepted invite, and the preview is not readable before acceptance.
  - 4. Enrolling from a shared link creates the same enrolment row as enrolling from the catalogue, with no separate source field that changes the rules.
  - 5. A withdrawn share makes the link return not-found, and a learner already enrolled keeps their enrolment and their progress.
  - 6. The shared preview never shows who shared it beyond the author handle the channel already carries.
  - 7. A course updated after the share shows the current content, and the share does not pin an older version.
  - 8. Enrolling from a link does not subscribe the learner to the channel's future updates unless they subscribe separately, and the screen says so.
- **Data:** no new table; the existing share channel tables and the `course_enrolments` row from LMS-142.
- **API and events:** `GET /api/shared/course/:token`, then `POST /api/courses/:id/enrol`. Events: `course.enrolled` with a source of `share` (`new` field on the event only).
- **UI:** shared preview page with an enrol action.
- **Repo placement:** Real: the share channel accepts `'course'` (`contentType` in `packages/db/src/schema.ts` line 2798, `listChannelSubscriptions` in `packages/db/src/repos/share-channels.ts`). Not built: a shared course preview and an enrol-from-link path.
- **Dependencies:** LMS-141, LMS-142, SOC-1201.
- **Acceptance:**
  - [ ] A shared course uses the existing `'course'` content type.
  - [ ] Enrolling from a link creates the same enrolment as the catalogue path.
  - [ ] A withdrawn share 404s while existing enrolments keep working.
  - [ ] Enrolling does not auto-subscribe to channel updates.
- **Test plan:** a test that both enrol paths produce the same row shape; a withdrawn-share test; a subscription test.
- **Sources:** the share channel columns are read from `packages/db/src/schema.ts`, `shareChannelSubscriptions.contentType` at line 2798, and shared decks in groups are SOC-1201..1208.
- **Baseline:** `[x]` share channels support the `'course'` content type. `[ ]` no shared course preview or enrol path.
- **Arabic and RTL:** The shared preview mirrors; the author handle stays left-to-right and the enrol action sits on the reading side.
