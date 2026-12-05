# 20.16 Extensions, accommodations and keeping a course fair

**Status:** reachable - `packages/core/src/courses/accommodations.ts` exists and the import graph reaches it; `packages/core/tests/courses-accommodations.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-001..008 and LMS-090..097. Grounded in the assignment and submission entries in folder 20 (LMS-090..097, including the late policy in LMS-094), the timed practice run in PLN-220..227, the completion rules in LMS-007 and LMS-041, and the audit in LMS-130. The repo has no extension or accommodation model, so all of this is new work and is marked as such. Nothing here verifies a medical condition, and no accommodation is visible to another learner.

### LMS-168 An extension on one assignment, with a reason and a date

- **Parent / sub-features:** LMS-094, area 20. Children LMS-169 (accommodation), LMS-174 (the record).
- **What it does:** A teacher can extend one learner's deadline on one assignment, and the extension states its new date and its reason code.
- **Rules and edge cases:**
  - 1. An extension sets a new due time for one learner and one assignment and leaves every other learner's due time unchanged.
  - 2. It requires a reason code from a fixed list (`proposal`: illness, family, technical, approved request, other) and an optional note.
  - 3. The learner sees the new due time on the assignment page and in the deadline reminder, and the reminder recomputes from the new time.
  - 4. An extension cannot move a deadline into the past, and the field refuses a time before now.
  - 5. An extension can be withdrawn, and the withdrawal restores the course due time and is recorded.
  - 6. An extension is per learner and cannot be applied to the whole course in one action; a course-wide date change is a separate course action.
  - 7. An extension past the course's own end date is refused with that date named.
  - 8. A test extends one learner by three days and asserts the other learners' due times are byte-identical.
- **Data:** `assignment_extensions` (`new`): id, assignment_id, user_id, due_at, reason_code, note, granted_by, granted_at, withdrawn_at.
- **API and events:** `POST /api/assignments/:id/extensions`, `DELETE /api/assignments/:id/extensions/:extensionId`. Events: `extension.granted`, `extension.withdrawn` (`new`).
- **UI:** extension control on the submission list, new due time on the learner page.
- **Repo placement:** `packages/core/src/courses/extensions.ts`.
- **Dependencies:** LMS-094, LMS-090, LMS-135.
- **Acceptance:**
  - [x] An extension affects exactly one learner and one assignment.
  - [x] A reason code is required.
  - [x] The reminder uses the extended time.
  - [x] An extension past the course end date is refused.
- **Test plan:** a three-day extension with a byte-comparison of other learners; a past-time refusal test; a course-end refusal test.
- **Sources:** our design; the late policy is LMS-094 and the assignment model is LMS-090..097.
- **Baseline:** `[x]` implemented in `packages/core/src/courses/extensions.ts`.
- **Arabic and RTL:** The new due time uses the user's format and zone; the reason code is shown as a translated label.

### LMS-169 An accommodation that applies to every timed assessment in a course

- **Parent / sub-features:** LMS-168, PLN-220.
- **What it does:** A teacher can record an accommodation that adds time to every timed assessment for one learner, and the learner never has to ask for it again.
- **Rules and edge cases:**
  - 1. An accommodation sets an extra-time factor (`proposal`: 25 or 50 per cent, or a stated number of minutes) and applies to every timed assessment in the course.
  - 2. The factor is applied by the system when the run starts, so the learner does not choose it and cannot be accused of choosing it.
  - 3. The timer shows the extended limit as the limit, without a badge saying extra time, so the learner's screen looks ordinary.
  - 4. An accommodation requires the same reason-code structure as an extension, and the note is internal.
  - 5. It applies from the moment it is granted and does not retroactively change a run already submitted.
  - 6. It can be granted per course and not across the whole account, because different courses run different assessments.
  - 7. Withdrawing it affects runs started after the withdrawal, and a run already started keeps its limit.
  - 8. A test runs a timed assessment with a 25 per cent accommodation and asserts the limit equals 1.25 times the base, rounded by the rule in LMS-152.
- **Data:** `accommodations` (`new`): id, course_id, user_id, kind, factor_json, reason_code, note, granted_by, granted_at, withdrawn_at.
- **API and events:** `POST /api/courses/:id/accommodations`. Events: `accommodation.granted`, `accommodation.withdrawn` (`new`).
- **UI:** accommodation control in the course roster, ordinary timer for the learner.
- **Repo placement:** `packages/core/src/courses/accommodations.ts`.
- **Dependencies:** LMS-168, PLN-220, LMS-152.
- **Acceptance:**
  - [x] The factor is applied by the system and shown as the limit.
  - [x] No badge or label marks the learner's screen as extended.
  - [x] A submitted run is not changed retroactively.
  - [x] A run already started keeps its limit after a withdrawal.
- **Test plan:** the 25 per cent case with rounding; a withdrawal-mid-run test; a payload test asserting no extra-time label on the learner screen.
- **Sources:** our design; timed runs are PLN-220..227 and rounding is LMS-152.
- **Baseline:** `[x]` implemented in `packages/core/src/courses/accommodations.ts`.
- **Arabic and RTL:** The timer mirrors and uses the user's numerals; the roster control shows the factor as words plus a number.

### LMS-170 What a learner is told about their own accommodation

- **Parent / sub-features:** LMS-169, LMS-171.
- **What it does:** A learner sees that an accommodation exists for a course and what it changes, in plain words, and can ask for it to be reviewed.
- **Rules and edge cases:**
  - 1. The learner's course page states that an accommodation is in place, in one line, without the internal reason code or note.
  - 2. It states what the accommodation changes: the time limit on timed assessments, with the factor in words.
  - 3. It states who granted it, as a role rather than a name, and when.
  - 4. It offers one action to ask for a review, which messages the course owner with the request and no medical detail.
  - 5. A learner with no accommodation sees no line at all, rather than a line saying none is in place.
  - 6. The line is not shown to any other learner, and a test asserts it is absent from another account's payload.
  - 7. The learner can hide the line from their own view if they prefer not to see it, and hiding changes nothing about the accommodation.
  - 8. The line never uses medical language, and a copy test asserts the banned terms are absent.
- **Data:** no new table; reads `accommodations`.
- **API and events:** `GET /api/courses/:id` includes the learner's own accommodation summary. Events: `accommodation.review.requested` (`new`).
- **UI:** the one line on the course page and the review action.
- **Repo placement:** `packages/core/src/courses/accommodations.ts`.
- **Dependencies:** LMS-169, LMS-171.
- **Acceptance:**
  - [x] The line states the factor in words and no reason code.
  - [x] Another learner's payload has no such line.
  - [x] The review action sends no medical detail.
  - [x] No medical term appears in the copy.
- **Test plan:** a cross-account payload test; a copy test over banned terms; a hide-line test.
- **Sources:** our design; the grant is LMS-169 and the visibility rule is LMS-171.
- **Baseline:** `[x]` implemented in `packages/core/src/courses/accommodations.ts`.
- **Arabic and RTL:** The line is a full sentence in both languages and mirrors; the factor is written in words rather than as a symbol.

### LMS-171 An accommodation is never visible to another learner

- **Parent / sub-features:** LMS-170, LMS-053.
- **What it does:** No learner can learn that another learner has an accommodation, from any surface, and the class list shows none of it.
- **Rules and edge cases:**
  - 1. The roster, the submission list and the results view carry no accommodation field for a learner other than the account holder.
  - 2. A count of accommodations is visible to the course owner only, and it is a count without identities.
  - 3. A timed run's duration is not shown to other learners, so an extended run cannot be inferred from timing.
  - 4. A class statistic that uses run duration excludes accommodated runs, and the exclusion is stated on the statistic.
  - 5. A test asserts that no endpoint returns an accommodation row for a learner who is not the caller or a teacher on the course.
  - 6. A support request from a learner about an accommodation is visible only through the safeguarding-style restriction in REL-1503, not through an ordinary support view.
  - 7. An export of a course's submissions carries no accommodation field.
  - 8. A teacher's own view states, beside the roster, that this information is not shown to learners.
- **Data:** no new table; the rule constrains reads of `accommodations`.
- **API and events:** none new.
- **UI:** the teacher-only note beside the roster.
- **Repo placement:** `packages/core/src/courses/accommodations.ts`.
- **Dependencies:** LMS-170, LMS-053.
- **Acceptance:**
  - [x] No learner surface carries another learner's accommodation.
  - [x] The owner sees a count without identities.
  - [x] Duration statistics exclude accommodated runs and say so.
  - [x] The export carries no accommodation field.
- **Test plan:** an endpoint matrix test over learner, other learner, teacher; an export field test; a statistic-exclusion test.
- **Sources:** our design; what a teacher may see is LMS-053 and the support field allow-list is REL-1503.
- **Baseline:** `[x]` implemented in `packages/core/src/courses/accommodations.ts`.
- **Arabic and RTL:** The teacher note mirrors and is written as a sentence, not a warning icon.

### LMS-172 An extension that changes a completion or certificate decision

- **Parent / sub-features:** LMS-168, LMS-156.
- **What it does:** When an extension or accommodation changes whether a learner can complete, the app states the effect and routes the decision to the completion audit rather than deciding quietly.
- **Rules and edge cases:**
  - 1. An extension that lets a submission in after the course end date is flagged as affecting completion, and the flag is shown when the extension is granted.
  - 2. The completion audit in LMS-130 runs for that learner after the submission is marked, and its result states which rule the extension affected.
  - 3. A certificate issued after an extension records the extension in its snapshot, so the basis is visible later.
  - 4. An extension never changes another learner's completion or certificate.
  - 5. A completion decision that depends on an extension cannot be made while the extension is withdrawn, and the app says so.
  - 6. An accommodation never changes a completion threshold; it changes time, not the standard, and the screen says that in one line.
  - 7. A test grants an extension past the course end, marks the submission and asserts the audit names the extension.
  - 8. A test asserts that granting an accommodation leaves the pass threshold unchanged.
- **Data:** `assignment_extensions` (from LMS-168) plus the certificate snapshot field already in `certificates.snapshot`.
- **API and events:** the audit reads the extension. Events: `completion.extension.checked` (`new`).
- **UI:** the effect flag on the extension sheet and the audit result.
- **Repo placement:** `packages/core/src/assignments/completion.ts` (`new`).
- **Dependencies:** LMS-168, LMS-169, LMS-156, LMS-130.
- **Acceptance:**
  - [x] An extension affecting completion is flagged when granted.
  - [ ] The audit names the rule the extension affected.
  - [ ] The certificate snapshot records the extension.
  - [x] An accommodation leaves the threshold unchanged.
- **Test plan:** the past-course-end extension case; a snapshot field test; a threshold-unchanged test.
- **Sources:** the certificate snapshot column is read from `packages/db/src/schema.ts` line 569; the audit is LMS-130 and the threshold is LMS-156.
- **Baseline:** `[ ]` no link between extensions and completion.
- **Arabic and RTL:** The effect line is a sentence in both languages and the audit result mirrors.

### LMS-173 An accommodation and a timed run that ends mid-way

- **Parent / sub-features:** LMS-169, LMS-170.
- **What it does:** A run that ends because of a connection loss or a crash is treated the same way for an accommodated learner as for anyone else, and the extra time is not consumed by the failure.
- **Rules and edge cases:**
  - 1. A run interrupted by a connection loss is resumable within a stated window (`proposal`: 15 minutes) and the remaining time is computed from the run's own start and limit.
  - 2. The extended limit is part of the run record from the start, so a resume does not need to re-read the accommodation.
  - 3. A run that cannot be resumed is marked interrupted and the learner is offered a fresh run under the same limit, with the interrupted attempt recorded separately.
  - 4. An interrupted attempt never counts as a fail and never feeds the completion rule as a zero.
  - 5. A withdrawal of the accommodation between the interruption and the resume does not shorten the run already recorded.
  - 6. The learner is told plainly what happened to their run and what the next action is.
  - 7. A test interrupts a run at half its limit and asserts the resumed run has the remaining half plus nothing extra.
  - 8. A test asserts an interrupted attempt does not lower a completion result.
- **Data:** `attempt_runs.limit_seconds` (`new` column) captured at start; `attempt_runs.state` includes `'interrupted'`.
- **API and events:** `POST /api/attempts/:id/resume`. Events: `attempt.interrupted`, `attempt.resumed` (`new`).
- **UI:** interruption notice with the remaining time and a resume action.
- **Repo placement:** `packages/core/src/courses/timed-runs.ts`.
- **Dependencies:** LMS-169, LMS-172.
- **Acceptance:**
  - [x] The limit is captured at start and used on resume.
  - [x] An interrupted attempt is never a zero.
  - [x] A withdrawal does not shorten a recorded run.
  - [x] The learner is told what happened and what to do next.
- **Test plan:** an interruption at half the limit; a resume-window expiry test with a fake clock; a completion-not-lowered test.
- **Sources:** our design; timed runs are PLN-220..227 and completion is LMS-156.
- **Baseline:** `[x]` implemented in `packages/core/src/courses/timed-runs.ts`.
- **Arabic and RTL:** The interruption notice mirrors and the remaining time uses the user's numerals.

### LMS-174 Who granted what, and the review that follows

- **Parent / sub-features:** LMS-168, LMS-169.
- **What it does:** Every extension and accommodation is recorded with its grantor and reason, and the list is reviewed on a cadence by the course owner.
- **Rules and edge cases:**
  - 1. The record states the grantor, the time, the reason code, the factor or new date, and the learner, and it is append-only.
  - 2. The course owner sees every grant on their course, including those made by a co-teacher.
  - 3. A review runs each term (`proposal`) over all live extensions and accommodations, and each is marked keep or end.
  - 4. An accommodation not marked by the deadline stays live and is listed as unreviewed, rather than expiring silently.
  - 5. The review records the reviewer and the date, and the record is readable by the owner and by the access review in REL-1504.
  - 6. A grant made by a person who is no longer on the course stays recorded and is attributed to them.
  - 7. The review never lists a learner's reason note to anyone but the owner.
  - 8. A test asserts that a co-teacher's grant appears in the owner's list with the co-teacher's name.
- **Data:** `accommodation_reviews` (`new`): id, term_start, term_end, item_kind, item_id, decision, reviewer_id, decided_at.
- **API and events:** `GET /api/courses/:id/accommodations/review`, `PATCH /api/accommodations/reviews/:id`. Events: `accommodation.reviewed` (`new`).
- **UI:** review list on the course settings screen.
- **Repo placement:** `packages/core/src/assignments/review.ts` (`new`).
- **Dependencies:** LMS-168, LMS-169, REL-1504.
- **Acceptance:**
  - [x] The record is append-only and names the grantor.
  - [ ] A co-teacher's grant appears in the owner's list.
  - [x] An unreviewed item is listed as unreviewed, not expired.
  - [ ] Reason notes are visible to the owner only.
- **Test plan:** a co-teacher grant test; an unreviewed-item test; a note-visibility test.
- **Sources:** our design; the privileged access review is REL-1504 and the course roles are LMS-135.
- **Baseline:** `[ ]` no grant record and no review.
- **Arabic and RTL:** The review list mirrors; decision words are translated and the term dates use the owner's format.

### LMS-175 What the app does not verify, said where it matters

- **Parent / sub-features:** LMS-174, LMS-169.
- **What it does:** The app states that it does not verify a condition, does not decide who deserves an accommodation, and relies on the person granting it.
- **Rules and edge cases:**
  - 1. The statement says the app records a decision made by a person and verifies no medical or personal condition.
  - 2. It says the app does not detect a need and does not suggest an accommodation to a teacher.
  - 3. It says a learner's request for review reaches a person and is not assessed automatically.
  - 4. It says the record is kept for the stated retention and is visible to the course owner.
  - 5. Each limit names what the app does instead: it applies the granted factor, hides it from other learners, and keeps the record.
  - 6. The statement appears on the grant sheet and in the learner's review request screen.
  - 7. It is reviewed when the accommodation feature changes, as a checklist item.
  - 8. A test asserts every limit line has its paired line.
- **Data:** none.
- **API and events:** none.
- **UI:** the limits block on the grant sheet and the request screen.
- **Repo placement:** `packages/core/src/courses/accommodations.ts`.
- **Dependencies:** LMS-169, LMS-174.
- **Acceptance:**
  - [x] The four limits are stated.
  - [x] Every limit has a paired action line.
  - [x] The block appears on both screens.
  - [x] A test enforces the pairing.
- **Test plan:** a text-key pairing test; a presence test on both screens.
- **Sources:** our design; the honesty stance matches SOC-1508 and REL-1708.
- **Baseline:** `[x]` implemented in `packages/core/src/courses/accommodations.ts`.
- **Arabic and RTL:** The block is written in both languages by a person and mirrors; the request screen keeps the block above the send action.
