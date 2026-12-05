# 31.10 Goals and precommitment contracts

**Status:** reachable - `apps/web/app/motivation/page.tsx` exists and the import graph reaches it; `packages/db/tests/natural-key-goals-commitments.test.ts` imports it; not driven in a browser.

Header: repo checked at commit bc8b076 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in the `goals`, `goals_quotes`, `ifthen_plans` and `commitments` tables in `packages/db/src/schema.ts`, `packages/db/src/repos/goals.ts` (296 lines), `packages/db/src/repos/commitments.ts` (204 lines), `apps/web/src/server/handlers/commitments/route.ts` (82 lines) and `apps/web/app/motivation/page.tsx` (738 lines).

Scope note: area 19's PLN-240 to PLN-247 already cover study goals with a measure and a period, daily quests, streaks, habits, points and badges, and the motivation dip. This file does not restate any of that. It covers only what those entries do not: the WOOP record, the implementation-intention records, and the precommitment contract with its weekly report. The comparison that established this is recorded in `manifest-31.md`.

### ECO-1001 A WOOP goal is four prompts, and only the wish is required

- **Parent / sub-features:** area 31. Children ECO-1002 (if-then), ECO-1003 (goal state).
- **What it does:** A goal row carries a wish, an outcome, an obstacle and an if-then plan, and the interface labels them in that order as wish, outcome, obstacle, plan.
- **Rules and edge cases:**
  - 1. Only the wish is required by the schema; the other three are nullable.
  - 2. The wish is trimmed on create and on update, so leading and trailing space never reaches the row.
  - 3. The create input accepts an optional status, defaulting to active.
  - 4. The interface's goal form starts all four fields empty, so a learner writes each prompt rather than accepting a prefilled one.
  - 5. The four prompts are stored as separate columns, which is what lets a screen show the obstacle next to the plan instead of one paragraph.
  - 6. The goal also carries a due date, which is optional and separate from the four prompts.
  - 7. Nothing validates the length or the wording of any prompt, so a one-word obstacle is accepted.
- **Data:** the goal row: wish, outcome, obstacle, if-then plan, if-condition, then-action, status, progress percentage, quote id, due date, created at.
- **API and events:** the goals route family; update and delete exist in the repository.
- **UI:** the WOOP goals panel on the motivation page.
- **Repo placement:** the goals table and the goals repository.
- **Dependencies:** none in this area; the surface is the motivation page.
- **Acceptance:**
  - [ ] A goal saves with only a wish filled in.
  - [ ] The wish is trimmed before storage.
  - [ ] The other three prompts accept null.
- **Test plan:** repository tests for a minimal goal and for trimming.
- **Sources:** repo verified at bc8b076: the goals table, the create input and the form.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the four prompts are translated labels; the panel mirrors and the fields take Arabic text without direction forcing.

### ECO-1002 A goal holds two if-then shapes, and a third lives in its own table

- **Parent / sub-features:** ECO-1001.
- **What it does:** An implementation intention can be stored three ways: as a free-text plan on the goal, as a structured condition-and-action pair on the same goal, and as a row in a separate if-then table with a context and an optional linked id.
- **Rules and edge cases:**
  - 1. The free-text column is what the interface's goal form fills, with a placeholder that spells out the if-then shape.
  - 2. The structured pair is two columns whose comments cap each half at two hundred characters; nothing enforces that cap in code.
  - 3. The separate table stores a condition, an action, a context defaulting to focus and accepting goal, habit or focus, an optional linked id and an active flag.
  - 4. The separate table has its own create, update, delete and list functions, so it is a working feature and not a placeholder.
  - 5. Nothing keeps the three representations in step, so a goal can carry a text plan, a structured pair and a linked table row that say different things.
  - 6. Nothing reads the separate table on the motivation page as far as this area found, so its display path is unverified.
  - 7. The redundancy is the honest finding here: three stores, one concept, no reconciliation.
- **Data:** the two goal columns and the if-then table.
- **API and events:** the if-then repository functions.
- **UI:** the goal form writes the text plan; the other two are not shown in the panel this area read.
- **Repo placement:** the goals table, the if-then table and the goals repository.
- **Dependencies:** ECO-1001.
- **Acceptance:**
  - [ ] The goal form writes the free-text plan.
  - [ ] The structured pair is stored separately from the text.
  - [ ] The if-then table has create, update, delete and list functions.
- **Test plan:** repository tests on each store and a review of which one the panel reads.
- **Sources:** repo verified at bc8b076: the three stores and their functions.
- **Baseline:** `[~]` three stores exist; no reconciliation and no verified display for two of them.
- **Arabic and RTL:** the condition and action are free text and take Arabic; no direction forcing.

### ECO-1003 Goal state is a status, a percentage and optional pinned quotes

- **Parent / sub-features:** ECO-1001.
- **What it does:** AS-BUILT: a goal carries a status defaulting to active, a progress percentage defaulting to zero, and a link to motivational quotes through both a column and a join table. This diverges from PLN-240 in area 19, which requires a goal's progress to be computed from the records the planner already writes rather than stored; the shipped column is stored, and the divergence stays open.
- **Rules and edge cases:**
  - 1. The progress percentage is a real number stored on the row, so it is written rather than derived; nothing in the repository recomputes it from activity.
  - 2. The status is free text with a default, not a closed set, so a caller can write a value the interface does not know.
  - 3. The update path trims the wish but not the other prompts.
  - 4. The update path notices a transition into a done status, which is the one place the repository reacts to a status change.
  - 5. Quotes are pinned two ways: a single quote id on the goal and a join table with a unique pair index, so a goal can cite one quote directly and many through the table.
  - 6. The join table's link and unlink functions are separate from the goal's own write, so the two can disagree.
  - 7. Because the percentage is stored, a goal can show progress the underlying records do not support; the planner's own goal entries in area 19 require the opposite.
- **Data:** the goal row and the quotes join table.
- **API and events:** the goal update path and the quote link functions.
- **UI:** the goal list with its progress bar.
- **Repo placement:** the goals table and repository.
- **Dependencies:** ECO-1001.
- **Acceptance:**
  - [ ] A new goal stores a status of active and a percentage of zero.
  - [ ] Nothing recomputes the percentage from activity records.
  - [ ] A quote can be pinned through either path.
- **Test plan:** repository tests on defaults and on both quote paths.
- **Sources:** repo verified at bc8b076: the table defaults and the repository functions.
- **Baseline:** `[~]` stored percentage; no derivation.
- **Arabic and RTL:** the percentage renders as a number; the status label is translated.

### ECO-1004 A commitment names one metric, a weekly threshold and an optional end date

- **Parent / sub-features:** area 31. Children ECO-1005 (the report), ECO-1006 (statuses).
- **What it does:** A commitment is a contract row with a title, one of three metrics, a positive weekly threshold, an optional end date and optional stakes.
- **Rules and edge cases:**
  - 1. The metrics are exactly reviews, focus minutes and lessons, and the route rejects anything else with one shared message naming all three.
  - 2. The threshold must be a positive whole number; zero and negatives are refused by the route's validation.
  - 3. The title is trimmed and must be at least three characters.
  - 4. The module states its basis: precommitment devices, with two named studies in its header.
  - 5. The start time is stamped on creation and is not editable.
  - 6. The end date is optional, so a contract can run open-ended.
  - 7. There is no per-day target; the threshold is weekly by construction.
- **Data:** the commitment row.
- **API and events:** the commitments route: create, patch, delete and list.
- **UI:** the commitments panel on the motivation page, whose form defaults to the reviews metric and a threshold of fifty.
- **Repo placement:** the commitments table, repository and route.
- **Dependencies:** ECO-1005.
- **Acceptance:**
  - [ ] A metric outside the three is refused.
  - [ ] A threshold of zero is refused.
  - [ ] A commitment saves without an end date.
- **Test plan:** route tests for each refusal and for an open-ended contract.
- **Sources:** repo verified at bc8b076: the route's validation and the repository's create.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the metric names are translated labels; the form mirrors.

### ECO-1005 The weekly report counts real rows over a Monday-to-Sunday week

- **Parent / sub-features:** ECO-1004.
- **What it does:** The list call returns every commitment plus a report for the current week: the week bounds, the measured value, the threshold, whether it was met and a note.
- **Rules and edge cases:**
  - 1. The week starts on the Monday of the learner's local day and ends six days later.
  - 2. The reviews metric reads a daily reviews view summed over the week's day keys, so it needs no offset arithmetic.
  - 3. The focus metric sums completed focus sessions whose start falls inside the week's local range, and ignores incomplete ones.
  - 4. The lessons metric counts lessons completed inside the same range.
  - 5. The week's local range is built by shifting the UTC day boundaries by the learner's offset, so a session at eleven at night local time lands in the right week.
  - 6. A commitment whose metric is not one of the three still appears in the list with a value of zero and a note saying to treat it manually, so a bad row is visible rather than silently skipped.
  - 7. Only active commitments get a report line, so a kept or cancelled contract drops out of the weekly view while remaining in the list.
- **Data:** the commitment row, the reviews view, the focus sessions and the lessons.
- **API and events:** the commitments list route, which takes the offset as a query parameter.
- **UI:** the commitments panel with a value against the threshold.
- **Repo placement:** the commitments repository.
- **Dependencies:** ECO-1004, ECO-902.
- **Acceptance:**
  - [ ] The week starts on Monday in the learner's offset.
  - [ ] Only completed focus sessions count.
  - [ ] An unknown metric yields zero and a manual note.
- **Test plan:** repository tests with a fake clock around a Sunday midnight and a metric-less row.
- **Sources:** repo verified at bc8b076: the week arithmetic and the three metric reads.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the week range is presented in the learner's date format.

### ECO-1006 Four statuses exist, and nothing changes them by itself

- **Parent / sub-features:** ECO-1004, ECO-1005.
- **What it does:** A commitment is active, kept, broken or cancelled. The route accepts any of the four on an update, and the database default is active.
- **Rules and edge cases:**
  - 1. The report computes whether the week was met, but it does not write a status from that result.
  - 2. So a contract can show a met week while its status stays active, and an unmet week likewise.
  - 3. Moving to kept or broken is a manual update through the patch route.
  - 4. The end date is not compared with the current date anywhere in the repository, so an expired contract stays active until someone changes it.
  - 5. Deleting a contract removes the row and records a tombstone for sync, so a deletion propagates to other devices.
  - 6. The four statuses are enforced only by the route's validation, not by a database constraint.
  - 7. This is the largest honest gap in the precommitment layer: the contract records an intention and reports on it, but nothing adjudicates it.
- **Data:** the commitment status column.
- **API and events:** the patch and delete actions of the commitments route.
- **UI:** the commitments panel.
- **Repo placement:** the commitments repository and route.
- **Dependencies:** ECO-1005.
- **Acceptance:**
  - [ ] The report never writes a status.
  - [ ] An expired end date leaves the status active.
  - [ ] A deletion records a tombstone.
- **Test plan:** a report test asserting an unchanged status after a met and an unmet week.
- **Sources:** repo verified at bc8b076: the report function, the patch route and the delete path.
- **Baseline:** `[~]` statuses exist; no adjudication.
- **Arabic and RTL:** the status label is translated text.

### ECO-1007 Stakes are a free-text note, and fresh-start framing is copy only

- **Parent / sub-features:** ECO-1004.
- **What it does:** A commitment may carry stakes, which is a trimmed free-text field the schema describes as visible stakes. Separately, the motivation page shows a fresh-start banner on the first day of a week, month or year.
- **Rules and edge cases:**
  - 1. The stakes field is text with no length limit, no structured target and no counterparty.
  - 2. In the files inspected here (the commitments table, repository, route and the motivation page) there is no payment, transfer, wallet, ledger or third-party notification path attached to stakes. That is a statement about those four artifacts, not a claim about the whole product.
  - 3. Nothing checks that stakes were honoured, and nothing records an outcome for them.
  - 4. The fresh-start check returns new-year for the first of January, new-month for the first of any month and new-week for a Monday, in that order of precedence.
  - 5. The banner copy is a fixed line per reason, one of which suggests setting a WOOP goal for the next thirty days.
  - 6. The banner is presentation: it writes nothing, changes no target and is not stored, so it can appear again on the same day in a new session.
  - 7. A learner in a timezone ahead of UTC can see the new-week banner on a day that is still Sunday elsewhere, because the check reads the client's local date.
- **Data:** the stakes column; no storage for the banner.
- **API and events:** the commitment create and patch routes for stakes; none for the banner.
- **UI:** the commitments form and the banner above the motivation page.
- **Repo placement:** the commitments table and the fresh-start helper in the motivation module.
- **Dependencies:** ECO-1004.
- **Acceptance:**
  - [ ] Stakes save as free text and are trimmed.
  - [ ] No payment or transfer path reads stakes in the four files inspected.
  - [ ] The banner writes nothing and is not stored.
- **Test plan:** a route test on stakes trimming; a helper test for each of the three reasons and for an ordinary day.
- **Sources:** repo verified at bc8b076: the commitments table and route, the motivation page and the fresh-start helper.
- **Baseline:** `[x]` stakes and the banner exist; nothing adjudicates stakes.
- **Arabic and RTL:** the banner copy is translated per reason; the stakes field takes Arabic text.
