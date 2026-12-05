# 28.07 Persistence, history and review

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/db/src/repos/dialectic.ts` (insert, single read, list, verdict update and the experience award) and the debate table in the schema.

### DIA-701 The ruling and its score live on the debate row

- **Parent / sub-features:** area 28. Children DIA-702 (award), DIA-703 (once-only).
- **What it does:** A submitted ruling is stored on the debate row itself, together with its numeric score. There is no separate verdict table and no per-turn verdict history.
- **Rules and edge cases:**
  - 1. The debate row carries a ruling column and a score column, and both are written in one update.
  - 2. A second ruling overwrites the first. The schema keeps one ruling per debate, so an earlier ruling is not recoverable after a resubmission.
  - 3. The score is the assessor's output at the time of the ruling. It is stored rather than recomputed on read, so a later change to the assessor would not rewrite history.
  - 4. The ruling is stored trimmed and capped, matching what the API accepted.
  - 5. A debate with no ruling has nulls in both columns, which is how the page tells an unruled debate from a ruled one.
  - 6. Because the verdict is on the debate row, the page can render the ruled state from a single read with no join.
- **Data:** the ruling and score columns on the debate table.
- **API and events:** written by the verdict action.
- **UI:** the ruled state of the debate view.
- **Repo placement:** the verdict update in the dialectic repository.
- **Dependencies:** DIA-105.
- **Acceptance:**
  - [ ] One update writes both columns.
  - [ ] A resubmitted ruling replaces the earlier text and score.
  - [ ] An unruled debate reads back with both columns null.
- **Test plan:** repository tests for the write and the overwrite.
- **Sources:** repo verified at e248f30: the verdict update.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the ruling column stores Arabic text as entered.

### DIA-702 The reward is written with the ruling, or not at all

- **Parent / sub-features:** DIA-701, DIA-703.
- **What it does:** When a ruling clears the payout threshold, the experience award is written in the same transaction as the ruling. Either both land or neither does.
- **Rules and edge cases:**
  - 1. The award row and the ruling update share one transaction, so a failure after the ruling cannot leave a ruled debate with no reward.
  - 2. The award row names the debate as its source, which is what makes the once-only rule checkable later.
  - 3. The award is written to the shared experience table, not to a debate-specific table, so the total experience figure stays in one place.
  - 4. If the award insert fails, the ruling is rolled back and the action reports a server error rather than a success.
  - 5. A ruling below the threshold writes the ruling and no award row, still inside one transaction.
  - 6. The transaction is the reason the endpoint can return the amount actually awarded and be right about it.
- **Data:** one ruling update and, when earned, one experience row.
- **API and events:** the verdict action.
- **UI:** the score panel shows the amount.
- **Repo placement:** the verdict submission function in the dialectic repository.
- **Dependencies:** DIA-701, DIA-801.
- **Acceptance:**
  - [ ] A qualifying ruling produces exactly one experience row.
  - [ ] A failing award insert leaves the ruling unchanged.
  - [ ] A below-threshold ruling produces no experience row.
- **Test plan:** database tests that force a failure inside the transaction and assert the rollback.
- **Sources:** repo verified at e248f30: the transactional submit.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### DIA-703 The reward is paid once per debate, not once per submission

- **Parent / sub-features:** DIA-702.
- **What it does:** The payout checks for an existing award tied to the debate before writing. A learner who resubmits a better ruling keeps the first payment and gains no second one.
- **Rules and edge cases:**
  - 1. The check is by debate, so two different debates each pay once.
  - 2. A resubmission that scores higher pays nothing and returns zero, and the higher score is still stored.
  - 3. A resubmission that scores lower also pays nothing, and the lower score replaces the higher one. The page shows the new score beside a zero award.
  - 4. The once-only rule is enforced in application code, not by a database constraint, so a concurrent double submission could in principle write twice.
  - 5. The debate identifier is the key, so deleting and recreating a debate from the same case would pay again.
  - 6. There is no visible marker on the debate that says it has already paid, other than the zero amount on resubmission.
- **Data:** the experience table's source column.
- **API and events:** the verdict action.
- **UI:** the award line, which reads zero on a repeat.
- **Repo placement:** the existence check in the verdict function.
- **Dependencies:** DIA-702.
- **Acceptance:**
  - [ ] A second qualifying ruling on the same debate returns zero.
  - [ ] Two debates from the same case each pay once.
  - [ ] A lower resubmission replaces the stored score and pays nothing.
- **Test plan:** repository tests for each case; note the concurrency gap as an open item.
- **Sources:** repo verified at e248f30: the existence check.
- **Baseline:** `[x]` implemented; the concurrency gap is `[~]` partial.
- **Arabic and RTL:** no direction-specific behaviour.

### DIA-704 The history list is newest first with a fixed limit

- **Parent / sub-features:** DIA-701.
- **What it does:** Debates are listed newest first, capped at a fixed number, with no paging. The list is ordered by creation time and backed by an index on that column.
- **Rules and edge cases:**
  - 1. The order is by creation time descending, and the index on that column makes the read cheap.
  - 2. The limit is fixed in the repository and is not a client parameter.
  - 3. There is no cursor, so a learner with more debates than the limit cannot reach the older ones through the API.
  - 4. The list returns rows, not summaries, so each row carries its ruling and score whether or not the page needs them.
  - 5. The list is not filtered by ruled state. A page that wants only completed debates filters on the client.
  - 6. The list is the only discovery surface, since there is no search route.
- **Data:** reads the debate table.
- **API and events:** the read branch with no id.
- **UI:** the history list.
- **Repo placement:** the list function in the dialectic repository.
- **Dependencies:** DIA-701.
- **Acceptance:**
  - [ ] The list returns newest first.
  - [ ] A limit parameter in the request does not change the result size.
  - [ ] Older debates beyond the cap are unreachable through the API.
- **Test plan:** repository test with more rows than the cap.
- **Sources:** repo verified at e248f30: the list function and the index.
- **Baseline:** `[x]` implemented; paging is `[ ]` absent.
- **Arabic and RTL:** the list order is by time, not by script.

### DIA-705 A debate stores a snapshot, not a live session

- **Parent / sub-features:** DIA-701, DIA-503.
- **What it does:** The transcript is written once when the debate is created and read back as stored. Nothing in the arena path edits it after creation.
- **Rules and edge cases:**
  - 1. The transcript is a single stored value on the row, written at insert.
  - 2. There is no route that updates the transcript, so what a learner reads later is exactly what was created.
  - 3. The repository has an append function for turns, but the arena route does not call it, so appends never happen through the product.
  - 4. Because the transcript is a snapshot, a later change to the case library does not alter an existing debate.
  - 5. The planted fallacies are part of the stored transcript and are stripped only on the way out, so a database read shows them.
  - 6. Two debates from the same case share content but not identity, so each has its own row and its own award.
- **Data:** the transcript column.
- **API and events:** read and start.
- **UI:** the debate view.
- **Repo placement:** the insert and the read projection.
- **Dependencies:** DIA-503, DIA-504.
- **Acceptance:**
  - [ ] The stored transcript equals the created transcript after a full read cycle.
  - [ ] No route path calls the append function.
  - [ ] The stored value contains planted fallacies while the API response does not.
- **Test plan:** repository tests for the round trip and a static check that the append function has no route caller.
- **Sources:** repo verified at e248f30: the insert and the public projection.
- **Baseline:** `[x]` implemented; appending is `[~]` unwired.
- **Arabic and RTL:** the transcript stores text as created.

### DIA-706 Nothing is deleted, and nothing ages out

- **Parent / sub-features:** DIA-701.
- **What it does:** Debates are kept indefinitely. There is no delete route, no retention window, no archive step and no purge job.
- **Rules and edge cases:**
  - 1. No delete function exists in the dialectic repository.
  - 2. No scheduled job touches the debate table.
  - 3. A learner cannot remove a debate, including one created by mistake.
  - 4. A deletion request would have to be handled by an operator directly against the database, with no product path.
  - 5. Because awards reference debates, a manual deletion would leave experience rows pointing at a missing debate.
  - 6. The absence of retention is a stated gap, not a policy decision recorded anywhere in the repo.
- **Data:** the debate table over time.
- **API and events:** none.
- **UI:** no delete control.
- **Repo placement:** the repository's exported functions.
- **Dependencies:** DIA-701, DIA-703.
- **Acceptance:**
  - [ ] The repository exports no delete function.
  - [ ] No job references the debate table.
  - [ ] The retention gap is recorded as an open item in this spec.
- **Test plan:** static check of the repository exports and the job list.
- **Sources:** repo verified at e248f30: the repository module and the job registry.
- **Baseline:** `[ ]` absent.
- **Arabic and RTL:** no direction-specific behaviour.

### DIA-707 Reopening a debate shows what was ruled, not what was planted

- **Parent / sub-features:** DIA-705, DIA-104.
- **What it does:** A single read returns the debate, its case metadata and the transcript with planted fallacies removed, plus the stored ruling and score when one exists.
- **Rules and edge cases:**
  - 1. The read returns the case metadata alongside the row, so a reopened debate has the same frame as a fresh one.
  - 2. The planted fallacies are stripped, so reopening never reveals the answer key.
  - 3. The ruling and score come back as stored, so a reopened debate shows the learner's own words.
  - 4. A custom debate has no case metadata, and the read returns the debate without it rather than failing.
  - 5. A missing id returns 404 rather than an empty object.
  - 6. The read does not recompute the score, so a reopened debate shows the score at the time of the ruling.
- **Data:** reads the debate table.
- **API and events:** the read branch with an id.
- **UI:** the debate view in its ruled state.
- **Repo placement:** the single-read function and the public projection.
- **Dependencies:** DIA-705.
- **Acceptance:**
  - [ ] A reopened ruled debate returns its stored ruling and score.
  - [ ] The response contains no planted fallacy list.
  - [ ] A custom debate reads back without case metadata and without an error.
- **Test plan:** handler tests for the three cases.
- **Sources:** repo verified at e248f30: the read branch.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** stored ruling text renders in the interface direction with the paragraph direction set from the text.

### DIA-708 There is no export and no shareable record

- **Parent / sub-features:** DIA-707, DIA-608.
- **What it does:** A debate cannot be exported, printed to a document, or shared by link. The only way to read one is the in-app view.
- **Rules and edge cases:**
  - 1. There is no export route and no generated document.
  - 2. There is no public or tokenised link to a debate, so it cannot be shared outside the account.
  - 3. A learner who wants a record must copy the text from the page by hand.
  - 4. The ruling and the transcript are both stored, so an export could be built from existing data without new storage.
  - 5. Nothing in the repo prepares a printable or exportable form.
  - 6. This is recorded as a gap rather than as a deliberate restriction.
- **Data:** none.
- **API and events:** the absence list.
- **UI:** no export or share control.
- **Repo placement:** the handler's method set.
- **Dependencies:** DIA-608.
- **Acceptance:**
  - [ ] No export route exists.
  - [ ] No share token column exists on the debate table.
  - [ ] The gap is recorded in this spec as an open item.
- **Test plan:** static check of the route set and the schema.
- **Sources:** repo verified at e248f30: the handler exports and the debate table.
- **Baseline:** `[ ]` absent.
- **Arabic and RTL:** no direction-specific behaviour.
