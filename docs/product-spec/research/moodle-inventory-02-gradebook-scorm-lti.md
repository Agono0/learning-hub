> EVIDENCE: Moodle gradebook, SCORM, LTI. GPL, ideas only. 31 unexecuted checks. Vendor worked numbers are not our validation.

# A5 - Moodle: gradebook aggregation, categories, course completion, SCORM and LTI

Product: Moodle LMS (MoodleDocs). Family (a), second Moodle chunk covering the gaps named in A1.
License: GPL, observed at `https://docs.moodle.org/en/About_Moodle` - "Moodle is provided freely as Open Source software, under the GNU General Public License." **Ideas only.** No Moodle code, templates or theme markup read or reused; nothing here is a code recipe.
Retrieved: 29 Nov 2026, 01:29-01:30 EET.

Sources (all MoodleDocs, official):

- `https://docs.moodle.org/en/Grade_categories`
- `https://docs.moodle.org/en/Grade_aggregation`
- `https://docs.moodle.org/en/Course_completion`
- `https://docs.moodle.org/en/Course_completion_settings`
- `https://docs.moodle.org/en/Using_Course_completion`
- `https://docs.moodle.org/en/SCORM_module`
- `https://docs.moodle.org/en/SCORM_settings`
- `https://docs.moodle.org/en/LTI_External_tool`

## Evidence status (read this first)

- **I tested nothing.** No account, no install, no sandbox course, no package uploaded, no LTI tool registered.
- The arithmetic in section 1 is the vendor's own worked examples, reproduced as documentation. I did not execute any calculation; where I restate a vendor example I quote its numbers.
- [V] = stated on the cited page. [S] = version-gated. [U] = not established. [INF] = my inference or design proposal, never feature credit.
- Dedup: this is my second Moodle chunk. A1 covered assignment lifecycle, grading surfaces, marking workflow, quiz mechanics and completion gating. Nothing here repeats those; where they touch, I cross-reference A1 and give no new credit.

## 1. Gradebook aggregation

Source: `https://docs.moodle.org/en/Grade_aggregation` (retrieved 29 Nov 2026).

### Behaviour as stated

The pipeline is fixed before any strategy applies [V]: "All grades are first converted to percentage values (interval from 0 to 1), then aggregated using one of the strategies below and finally converted to the associated category item's range (between Minimum grade and Maximum grade)."

Nine strategies, each with a stated definition and the vendor's own worked example [V], on items A1=70/100, A2=20/80, A3=10/10 in a category with maximum 100:

- **Mean of grades**: sum of normalised grades divided by the count - "(0.7 + 0.25 + 1.0)/3 = 0.65 --> 65".
- **Weighted mean**: each item weighted, "the sum of the scores in each grade item, each multiplied by its grade weight, and that sum is finally divided by the sum of all weights" - with weights 10/5/3 gives 0.625.
- **Simple weighted mean**: "the weight of each item is its Maximum grade" - gives 0.526. Under this strategy an item can act as **extra credit**: "the grade item's maximum grade will not be added to the category total's maximum grade, but the item's grade will" - the same data gives 0.556 with A3 as extra credit.
- **Mean of grades (with extra credits)**: "An old, now unsupported, aggregation strategy is provided here only for backward compatibility"; the extra-credit value is "a factor by which the grade value will be multiplied before it is added to the sum of all grades, but the item itself will not be counted in the division" - vendor example yields 95/100 from 20x2 + (40+70)/2.
- **Median of grades**: middle normalised value; "not affected by outliers".
- **Lowest grade**: min of normalised values.
- **Highest grade**: max of normalised values.
- **Mode of grades**: the most frequent normalised value; "it loses its meaning once there is more than one most frequently occurring grade (only one is kept) or when all the grades differ".
- **Natural**: "the sum of all grade values, scaled by relative weights. The Maximum grade of the category is the sum of the maximums of all aggregated items" - (70+20+10)/(100+80+10) = 100/190. It "functions as a sum of grades when the weight boxes are left alone" and "can also function as a mean of grades when the weight boxes are checked and then adjusted so that the weights are equal". Extra credit works here too: an extra-credit item's maximum is excluded from the total's maximum but its grade is added, so a learner can reach 75/75.

Two configuration facts change what a teacher can even choose [V]: by default "the only available aggregation type is 'Natural'", others must be enabled by an admin in `Site administration > Grades > Grade category settings > Available aggregation types`, and "reducing the number of aggregation types simply results in disabled aggregation types not appearing in the aggregation type dropdown menu. All existing grade category calculations remain the same, regardless of whether an administrator later disables the aggregation type."

Empty grades are ambiguous and the docs say so twice [V]: "An 'empty grade' is a missing gradebook entry and could mean different things. For example, it could be a participant who hasn't yet submitted an assignment, an assignment submission not yet graded by the teacher, or a grade that the gradebook administrator has manually deleted."

### Parameters and limits

| Parameter                       | Values                                                                                                     | Stated effect                                                |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `aggregation`                   | mean, weighted mean, simple weighted mean, mean with extra credits, median, lowest, highest, mode, natural | strategy for a category                                      |
| `aggregate_only_non_empty`      | on/off                                                                                                     | on: ungraded items ignored; off: treated as minimal (e.g. 0) |
| `include_outcomes`              | on/off                                                                                                     | whether outcome scores enter the aggregate                   |
| `drop_lowest`                   | integer X                                                                                                  | drops X lowest grades                                        |
| `keep_highest`                  | integer X                                                                                                  | keeps X highest; no effect if drop_lowest is set             |
| `extra_credit`                  | per item, on/off                                                                                           | item's grade counts, its maximum does not                    |
| `category_min` / `category_max` | numbers                                                                                                    | output range of the aggregate                                |
| `parent_item_weight`            | number                                                                                                     | category weight inside its parent                            |
| `aggregation_view`              | full / aggregated only / items only                                                                        | display                                                      |

### Edge cases

- [V] Drop-lowest and keep-highest are mutually exclusive: "If you have both set then only `Drop the lowest` will be usable under course categories", and keep-highest "will have no effect" if drop-lowest is non-null.
- [V] Under natural weighting, drop-lowest is allowed only when all four hold: children have equal weights, children have equal max grade, no subcategories, and no extra-credit items.
- [V] An empty grade means three different things and is indistinguishable in the data. This is the single most consequential ambiguity in the whole gradebook.
- [V] Disabling an aggregation type later does not recompute anything; the stored calculation stands.
- [V] Median and mode are lossy in a way that matters: mode keeps only one value when several tie, and mode is meaningless when all values differ.
- [U] Whether the extra-credit factor in "mean with extra credits" can be fractional and how it rounds is not stated beyond the integer example.

## 2. Grade categories

Source: `https://docs.moodle.org/en/Grade_categories` (retrieved 29 Nov 2026).

### Behaviour as stated

Categories nest without limit and items do not [V]: "There is no limit to the level of nesting of categories (a category may belong to another category). However, each grade item may belong to only one category. Also, all grade items and categories belong to at least one, permanent category: the course category."

Weights behave differently per aggregation [V]: under weighted mean of grades "the weight values do not need to add up to 100"; under natural grading "All other weights will adjust in response to the amount you set here."

Display is per category [V]: "Full mode (aggregated column and grade item columns), the aggregated column only, or the grade items alone."

### Parameters and limits

| Parameter        | Values                                            | Stated effect                      |
| ---------------- | ------------------------------------------------- | ---------------------------------- |
| nesting depth    | unlimited                                         | category inside category           |
| item membership  | exactly one category                              | enforced by the model              |
| course category  | permanent                                         | every item belongs to at least one |
| weight           | number, not required to total 100 (weighted mean) | relative                           |
| weight (natural) | number, other weights auto-adjust                 | relative, recomputed               |
| aggregation view | 3 modes                                           | per category display               |

### Edge cases

- [V] Because every item belongs to exactly one category, "move item to another category" is a single-parent move, not a multi-tagging operation.
- [V] Setting one weight under natural aggregation silently changes the effective weight of every sibling. A teacher adjusting one number moves the whole distribution.
- [U] What happens to a category's aggregate when a subcategory is emptied is not stated.

## 3. Course completion

Sources: `https://docs.moodle.org/en/Course_completion`, `.../Course_completion_settings`, `.../Using_Course_completion` (retrieved 29 Nov 2026).

### Behaviour as stated

Course completion is a report, not a gate [V]: "Course completion does not have a 'restrict access' function. It is best thought of as a report", and again "this feature is only a reporting feature". This is the exact opposite of activity completion plus restrict access, which does gate (see A1 section 5).

Conditions are a menu, combined by a single all/any switch [V]: "Choose here how you wish to mark the course complete - whether you want Any or All of the requirements that follow to count towards completion." The conditions are:

- **Activity completion**: selected activities, each with its own ALL/ANY rule.
- **Completion of other courses**: "This does not block the student from your current course; it simply means that the current course will not be marked complete until the first course has been marked complete."
- **Date**: a date after which the course is declared complete.
- **Enrolment duration**: a number of days after enrolment.
- **Unenrolment**: complete once the student is unenrolled.
- **Course grade**: a passing grade, with a stated trap: "course grade in Completion status is looking at total of points (rawgrade) rather than a percentage."
- **Manual self-completion**: the student marks it complete from the Self completion block.
- **Manual completion by others**: roles with the capability, where "ALL means that each role must mark the course complete before; ANY means that it will be classed as complete once one role has marked it complete."

Timing differs by how the criterion is met [V]: manual marks "update immediately", automatic criteria update "the next time Moodle's Cron runs".

### Parameters and limits

| Parameter                | Values                       | Stated effect                          |
| ------------------------ | ---------------------------- | -------------------------------------- |
| `completion_combination` | Any / All                    | across the enabled conditions          |
| `activity_completion`    | selected activities, ALL/ANY | per-condition rule                     |
| `other_courses`          | course list                  | completion dependency, no access block |
| `date`                   | datetime                     | completes after that date              |
| `enrolment_duration`     | days                         | completes after N days                 |
| `unenrolment`            | on/off                       | completes on unenrolment               |
| `course_grade`           | points (raw grade, not %)    | passing threshold                      |
| `self_completion`        | on/off                       | student marks complete                 |
| `manual_by_roles`        | role list, ALL/ANY           | staff sign-off                         |

### Edge cases

- [V] The course-grade condition compares points, not percentage, so the same numeric threshold means different things across courses with different totals.
- [V] Automatic criteria lag by one cron cycle, so "complete" is never instant for automated rules.
- [V] A completion dependency on another course never blocks access; it only delays the "complete" flag.
- [V] Unenrolment as a completion trigger means leaving the course can complete it.
- [U] Whether a manual completion can be undone by a later failing automatic criterion is not stated.

## 4. SCORM packages

Sources: `https://docs.moodle.org/en/SCORM_module`, `https://docs.moodle.org/en/SCORM_settings` (retrieved 29 Nov 2026).

### Behaviour as stated

A SCORM activity hosts uploaded SCORM or AICC packages, and the vendor describes SCORM as a set of standards giving LMSs and content "a 'universal language'" [V]. A course can be a single SCORM package via the single-activity course format [V]. Students see Enter, or Browse then Normal depending on appearance settings [V].

**Grading is chosen per activity, and the choice must match what the package reports** [V]:

- **Learning Objects**: "shows the number of completed/passed Learning Objects for the activity. The max value is the number of Package's Learning Objects." Recommended when the package reports `cmi.core.lesson_status` but not `cmi.core.score.raw`.
- **Highest grade**: "the highest score obtained by users in all passed Learning Objects". Recommended when the package reports a raw score but not a lesson status.
- **Average grade** and **Sum grade**: average of all scores, or all scores added.
- **Maximum grade**: "Not applicable if Grading Method is Learning objects ... When grading Method is one of the score settings, then the gradebook grade is package score divided by this number."

**Attempts are package-standard dependent** [V]: "Number of attempts ... works only with SCORM 1.2 and AICC packages. SCORM2004 has its own max attempts definition." An attempt "is not complete until the cmi.core.lesson_status for the attempt is set to either 'completed' or 'passed'. After that, the Start new attempt checkbox is available to the learner." The starting checkbox lives above the Enter button, so it must be reachable to allow more attempts [V].

**Attempt aggregation mirrors the quiz** [V]: "When you permit multiple attempts for students, you can choose how to record the result in gradebook by first, last, average or highest settings." Plus **Force new attempt** ("every time the student accesses the package, it will count as a new attempt") and a lock-after-final-attempt option ("once a student has used up all their attempts, they can no longer access the SCORM package").

**The package can override its own status** [V]: with "Mastery score overrides status" enabled and a mastery score in the package, "if the raw score is lower than the mastery score, the lesson status will be overridden and set to 'failed'".

**Tracking is fragile in stated ways** [V]: auto commit "will Commit() the data from the SCORM package 60 seconds after the values are set, unless the package Commit()s sooner"; and for a remote package whose base URL differs from the Moodle URL, "browser security will block cross-domain communication and no grades/tracking information will be passed back to Moodle".

### Parameters and limits

| Parameter                        | Values                                         | Stated effect                                 |
| -------------------------------- | ---------------------------------------------- | --------------------------------------------- |
| `grading_method`                 | learning objects / highest / average / sum     | how the grade is derived                      |
| `maximum_grade`                  | number (usual 100)                             | divisor: package score / this number          |
| `attempts`                       | integer, SCORM 1.2 and AICC only               | cap; SCORM 2004 uses its own                  |
| `attempts_grading`               | first / last / average / highest               | which attempt counts                          |
| `force_new_attempt`              | on/off                                         | every access counts as an attempt             |
| `lock_after_final`               | on/off                                         | access denied after last attempt              |
| `mastery_score_overrides_status` | on/off                                         | raw score below mastery sets status to failed |
| `auto_commit`                    | on (60s)                                       | stores data if the package does not commit    |
| attempt completion signal        | `cmi.core.lesson_status` = completed or passed | gates the "start new attempt" control         |

### Edge cases

- [V] An attempt that never reports completed/passed is not complete, so a learner can be stuck with no way to start a new attempt.
- [V] A package with a mastery score can downgrade a "completed" status to "failed" at finish, which changes the recorded outcome after the learner believed they were done.
- [V] Cross-domain hosting silently loses all tracking, with no error surfaced to the learner.
- [V] Force-new-attempt turns browsing into consumption of the attempt budget.
- [V] Attempt caps are ignored for SCORM 2004 packages because the standard defines its own.
- [U] What Moodle records when a package reports a score but no lesson status, and grading is set to Learning Objects, is not stated.

## 5. LTI external tools

Source: `https://docs.moodle.org/en/LTI_External_tool` (retrieved 29 Nov 2026).

### Behaviour as stated

An LTI tool is an activity, launched inside the course without a separate login, and "Where available, and depending on each tool, teachers can also have grades sent back into Moodle" [V].

Configuration differs by LTI version [V]:

- LTI 1.1-style: `Consumer key` ("tells the connecting LTI compliant site that your Moodle is allowed to connect") and `Shared secret` ("the 'password' to connect to the tool"), plus optional custom parameters and a default launch container (including "New Window"). [V] "If you are merely linking to a tool with no secure access or gradebook sharing then you won't need a consumer key."
- Content selection [V]: "The Content Selection URL will be used to launch the content selection page from the tool provider. If it is empty, the Tool URL will be used."
- LTI Advantage / 1.3 [V]: a registration URL plus "Add LTI Advantage" starts dynamic registration, and the tool arrives "in a pending state" where an admin reviews "the tool configuration, the privacy and services granted", can modify it, then activates it. Registration details are visible only for LTI 1.3 tools.

Privacy is three explicit switches [V]: "Share launcher's name with the tool", "Share launcher's email with the tool", and "Accept grades from the tool" - "if this is checked, the connecting site will send back grades to Moodle's gradebook."

Governance [V]: a tool configured site-wide shows a lock icon instead of the edit menu; admins can "Restrict to category" so a tool is available only in selected course categories; and a tool can be exposed in the activity chooser with its description.

### Parameters and limits

| Parameter                            | Values                          | Stated effect                                                    |
| ------------------------------------ | ------------------------------- | ---------------------------------------------------------------- |
| `lti_version`                        | 1.1-style / 1.3 (LTI Advantage) | registration path differs                                        |
| `consumer_key` / `shared_secret`     | strings                         | 1.1 credential pair; not needed for a link with no grade sharing |
| `tool_url` / `content_selection_url` | URLs                            | content selection falls back to tool URL when empty              |
| `launch_container`                   | default / embed / new window    | presentation                                                     |
| `share_name` / `share_email`         | on/off                          | PII passed to the tool                                           |
| `accept_grades`                      | on/off                          | grade passback into the gradebook                                |
| `restrict_to_category`               | category list                   | availability scope                                               |
| `pending → active`                   | state                           | 1.3 registration review gate                                     |

### Edge cases

- [V] Grade passback is opt-in per tool and only "where available", so an activity can exist with no grade flowing either way.
- [V] Name and email sharing are separate switches; a tool can receive an identity with no email.
- [V] A site-configured tool cannot be edited by a teacher (lock icon), so a teacher who needs a different configuration must ask an admin.
- [V] A 1.3 registration sits in a pending state until an admin activates it, so a successful registration is not a working tool.
- [U] Whether grade passback overwrites a teacher-entered grade, and with what precedence, is not stated on this page.
- [U] The LTI Advantage services actually granted (assignment and grade services, names and roles, deep linking) are named as reviewable in the pending state, but the specific service list is not enumerated here.

## 6. Proposed place in our app (design only)

[INF] Design proposal. Not source fact, not authority to implement. Moodle internals were not read (GPL, and out of scope).

Screens:

- **Gradebook setup** as a tree: categories nest, items hang off exactly one category, and each row shows its aggregate formula in words ("mean of 3 items, lowest dropped"). The source makes the strategy a dropdown; a spec should make the resulting arithmetic legible.
- **Aggregation picker** that previews the effect of each strategy on a sample of real grades before saving, because the vendor's own examples show the same data scoring 65, 62.5, 52.6 and 100/190 under different strategies.
- **Empty-grade policy banner** on any category with ungraded items: "3 items have no grade; treated as 0" or "ignored", with a link to the affected learners. The docs call this ambiguity out; a design that hides it will be wrong in front of students.
- **Course completion panel** showing each condition, its all/any combination, and the last evaluation time (because automatic criteria only refresh on a scheduled run).
- **SCORM activity page** that states which grading method is in use and which signal the package must report, plus a visible "tracking not received" state when a package is cross-domain.
- **LTI tool registry** with a pending state that lists exactly which privacy switches and services are granted before activation, and a lock indicator for site-managed tools.

Data model (proposal):

- `grade_category` (`parent_id` nullable, `aggregation`, `drop_lowest` xor `keep_highest`, `aggregate_only_non_empty`, `include_outcomes`, `min`, `max`), `grade_item` (`category_id` exactly one, `max`, `weight`, `extra_credit`), `grade` (`item_id`, `learner_id`, `value` nullable - null means "no entry", and that null must never be coerced to 0 silently).
- `aggregate_snapshot` (`category_id`, `learner_id`, `value`, `strategy`, `computed_at`) so a strategy change is auditable rather than retroactive and invisible.
- `completion_rule` (`kind` activity | other_course | date | enrolment_days | unenrolment | course_grade | self | role_manual, `combine` any|all, `value`, `role_id`), `completion_state` (`learner_id`, `completed_at`, `source` manual|automatic, `evaluated_at`).
- `scorm_package` (`grading_method`, `max_grade`, `attempts`, `attempts_grading`, `force_new_attempt`, `lock_after_final`, `mastery_overrides_status`), `scorm_attempt` (`number`, `lesson_status`, `raw_score`, `committed_at`), `scorm_tracking_event` (raw CMI calls for debugging, since the vendor documents a 60-second auto-commit).
- `lti_tool` (`version`, `client_id`, `deployment_id`, `state` pending|active, `restrict_categories`), `lti_grant` (`share_name`, `share_email`, `accept_grades`, `services[]`), `lti_grade_link` (lineitem, `last_sync_at`, `conflict_policy`).

API needs (proposal):

- `POST /categories/{id}/preview` returning the computed aggregate for a strategy without saving.
- `GET /categories/{id}/empty-grades` listing items with null grades and the learners affected.
- `POST /completion/evaluate` (idempotent, scheduled) returning per-learner state and the criteria that fired.
- `POST /scorm/{id}/attempts` refusing a new attempt unless the previous `lesson_status` is completed or passed.
- `POST /lti/registrations/{id}/activate` requiring an explicit grant review payload; grade writes carry `lineitem` and `attempt` so a late passback cannot overwrite a newer local grade without a stated policy.

## 7. Acceptance criteria (unexecuted - no test was run)

Grounded in the pages cited. None were run.

Aggregation

- [ ] All grades are normalised to 0-1 before aggregation and rescaled to the category range afterwards.
- [ ] Mean of grades on 70/100, 20/80, 10/10 yields 65.
- [ ] Weighted mean with weights 10/5/3 on the same data yields 62.5.
- [ ] Simple weighted mean on the same data yields 52.6, and 55.6 with the third item as extra credit.
- [ ] Natural aggregation on the same data yields 100/190.
- [ ] Setting both drop-lowest and keep-highest leaves drop-lowest in effect and keep-highest inert.
- [ ] Drop-lowest under natural weighting is refused unless the four stated conditions hold.
- [ ] A null grade is distinguishable from a zero grade in storage.
- [ ] With aggregate-only-non-empty off, an ungraded item counts as minimal; with it on, it is ignored.
- [ ] Disabling an aggregation type later does not change an existing category's computed value.

Categories

- [ ] A category can nest inside another without limit.
- [ ] An item belongs to exactly one category.
- [ ] Every item resolves to at least the permanent course category.

Course completion

- [ ] Any/All governs how the enabled conditions combine.
- [ ] A manual mark updates completion immediately; an automatic criterion updates only on the next scheduled evaluation.
- [ ] The course-grade condition compares raw points, not percentage.
- [ ] A completion dependency on another course delays the flag without blocking access.
- [ ] Unenrolment can complete a course.

SCORM

- [ ] Grading method Learning Objects counts completed/passed learning objects, not scores.
- [ ] With a score-based grading method, the gradebook value is package score divided by the maximum grade.
- [ ] A new attempt is unavailable until `lesson_status` is completed or passed.
- [ ] Attempt caps apply to SCORM 1.2 and AICC and are ignored for SCORM 2004.
- [ ] A raw score below the mastery score sets the status to failed at finish.
- [ ] A cross-domain package yields no grades or tracking and no learner-facing error.
- [ ] Force-new-attempt consumes an attempt on every access.

LTI

- [ ] A tool with no grade sharing can be linked without a consumer key.
- [ ] Content selection falls back to the tool URL when the content selection URL is empty.
- [ ] Name and email sharing can be granted independently.
- [ ] Grade passback happens only when "Accept grades from the tool" is on.
- [ ] A 1.3 registration stays pending until an admin activates it.
- [ ] A site-configured tool cannot be edited by a teacher.

## 8. Unknowns, limits, counts

- Arabic and RTL: [U] nothing in this chunk claims RTL or Arabic behaviour. Pages read are English; no interface opened.
- [U] No live instance. Arithmetic reproduced from vendor examples, not executed.
- [U] Not read this pass: grade letters, scales, grade penalties, grade history, grade import/export, learning outcomes/competencies, badges, the SCORM FAQ, LTI Advantage service details, the external tool "Using" page.
- [S] SCORM attempt counting differs by standard version (1.2/AICC vs 2004) as stated; no version pin beyond the retrieval date, 29 Nov 2026.
- Raw counts for this file: 9 top-level sections including the evidence-status header; 0 blockquoted lines (vendor wording is inline-quoted); 5 parameter tables; 31 acceptance checkboxes, all unexecuted. Raw figures for this file only, not a distinct-content count against any other file.
