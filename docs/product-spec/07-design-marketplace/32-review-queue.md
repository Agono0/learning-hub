# 07.32 Design marketplace: review queue and tooling

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `plugin-loader.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise. This covers the internal queue the marketplace team works from, not what a publisher sees.

### MKT-3100 One queue, one order

- **Parent / sub-features:** child of MKT-1200, children MKT-3100.1 (order), MKT-3100.2 (states), MKT-3100.3 (limits)
- **What it does:** Puts every submission that needs a person into one queue with a stated order, so nothing waits because it was in a different list.
- **Rules and edge cases:**
  - 1. The queue holds new submissions, updates, resubmissions after a refusal, licence disputes and ownership claims.
  - 2. Order is oldest first within a priority band, and the bands are: safety, held item with open reports, then everything else.
  - 3. Each row shows item name, publisher, kind of work, age and the checks that failed automatically.
  - 4. A row never shows a publisher's personal details, only their display name.
  - 5. A row can be claimed by one reviewer, and a claim expires after 2 hours of no activity.
  - 6. Nothing is auto approved by age; an old row is still reviewed by a person.
  - 7. The queue shows its own counts per band at the top, so a backlog is visible rather than inferred.
- **Data:** queue rows with band, claim and age.
- **API and events:** queue claim and release.
- **UI:** a single queue list with band counts.
- **Repo placement:** review tooling.
- **Dependencies:** MKT-1200.
- **Acceptance:**
  - [ ] Five work kinds in one queue.
  - [ ] Three bands with oldest first inside each.
  - [ ] Claims expire after 2 hours idle.
  - [ ] Nothing auto approved by age.
- **Test plan:** integration (insert rows in each band and check order), unit (claim expiry).
- **Sources:** our design.
- **Baseline:** `[ ]` no review queue.
- **Arabic and RTL:** The queue list mirrors; item names keep their own direction.

### MKT-3101 The checklist a reviewer works through

- **Parent / sub-features:** child of MKT-3100, children MKT-3101.1 (checks), MKT-3101.2 (record), MKT-3101.3 (limits)
- **What it does:** Gives every review the same checklist, with each item tied to a rule elsewhere in this spec, so two reviewers reach the same decision.
- **Rules and edge cases:**
  - 1. The checklist covers: manifest completeness, licence presence, dependency declaration, description wording, media and alt text, language coverage evidence, accessibility claims, and prohibited terms.
  - 2. Each checklist line names the spec entry it enforces, so a decision can be traced.
  - 3. A reviewer must mark every line pass, fail or not applicable, and a submission cannot be approved with an unmarked line.
  - 4. A failed line requires one sentence of explanation that the publisher will read.
  - 5. The completed checklist is stored with the review outcome and shown to the publisher in summary form.
  - 6. The checklist itself lives in one file and a change to it requires review.
  - 7. An automatic check that failed is shown with its measured value beside the reviewer's line, so the reviewer is not guessing.
- **Data:** checklist definition, per review answers.
- **API and events:** none.
- **UI:** a checklist panel beside the item.
- **Repo placement:** review tooling, review checklist file.
- **Dependencies:** MKT-3100, MKT-1200.
- **Acceptance:**
  - [ ] Eight checklist areas, each tied to a spec entry.
  - [ ] No approval with an unmarked line.
  - [ ] Failures need a sentence the publisher reads.
  - [ ] Automatic values shown beside the line.
- **Test plan:** unit (approval blocked with unmarked lines), integration (publisher view of the summary).
- **Sources:** our design.
- **Baseline:** `[ ]` no checklist.
- **Arabic and RTL:** Checklist labels translated; publisher facing explanations follow the publisher's language.

### MKT-3102 Automatic checks and their limits

- **Parent / sub-features:** child of MKT-3100, children MKT-3102.1 (checks), MKT-3102.2 (reported), MKT-3102.3 (limits)
- **What it does:** Runs the measurable checks before a person looks, and states that passing them is not a review.
- **Rules and edge cases:**
  - 1. Automatic checks are: manifest schema, file kinds, size caps, loop render, loudness range, frame budget on the reference device, contrast at both brightness extremes, alt text presence, and prohibited terms.
  - 2. Each check reports pass, fail or could not run, with the measured value.
  - 3. A check that could not run is never treated as a pass, and blocks approval until a person decides.
  - 4. The queue row shows the failing checks so a reviewer starts with the problems.
  - 5. The thresholds come from the same configuration the publisher harness uses (AMB-3305), so a publisher can predict the result.
  - 6. No automatic check approves an item; approval is always a person's action.
  - 7. A test asserts every check has a stated threshold in one configuration file.
- **Data:** check results per submission.
- **API and events:** none.
- **UI:** check results in the queue row and the checklist.
- **Repo placement:** review tooling, pack build.
- **Dependencies:** MKT-3101, AMB-3305.
- **Acceptance:**
  - [ ] Nine named automatic checks.
  - [ ] Could not run never counts as pass.
  - [ ] Same thresholds as the publisher harness.
  - [ ] Approval always by a person.
- **Test plan:** unit (threshold parity and could not run path), integration (submission with one failing check).
- **Sources:** our design.
- **Baseline:** `[ ]` no automatic checks.
- **Arabic and RTL:** Check names translated; measured values are numeric and direction neutral.

### MKT-3103 Two reviewers on one submission

- **Parent / sub-features:** child of MKT-3100, children MKT-3103.1 (dual), MKT-3103.2 (disagreement), MKT-3103.3 (limits)
- **What it does:** Requires a second reviewer for the cases where one person's judgement is not enough, and settles disagreement without a coin toss.
- **Rules and edge cases:**
  - 1. Dual review is required for a first submission from a new publisher, any safety related report, and any submission that changes declared data kinds or permissions.
  - 2. Both reviewers complete the checklist independently and neither sees the other's answers until both are done.
  - 3. When they agree, the outcome applies.
  - 4. When they disagree, the submission goes to a third person whose decision is final and recorded with a sentence.
  - 5. A dual review never lengthens the queue order beyond its band; the row stays in place while it waits.
  - 6. Both reviewers are named in the outcome record, and the publisher sees neither name.
  - 7. A test asserts the second reviewer cannot read the first's answers before submitting their own.
- **Data:** review answers per reviewer, outcome record.
- **API and events:** none.
- **UI:** a dual review indicator and a third person step.
- **Repo placement:** review tooling.
- **Dependencies:** MKT-3101.
- **Acceptance:**
  - [ ] Three dual review triggers.
  - [ ] Independent answers, hidden until both done.
  - [ ] Third person decides disagreements, with a sentence.
  - [ ] Reviewer names hidden from publishers.
- **Test plan:** integration (dual review with disagreement), unit (answer visibility).
- **Sources:** our design.
- **Baseline:** `[ ]` no dual review.
- **Arabic and RTL:** Labels translated; names keep their own direction.

### MKT-3104 Telling a publisher what to fix

- **Parent / sub-features:** child of MKT-3100, children MKT-3104.1 (outcome), MKT-3104.2 (wording), MKT-3104.3 (limits)
- **What it does:** Turns a refusal into a short list of things to fix, with the rule named, so a publisher can act instead of guessing.
- **Rules and edge cases:**
  - 1. A refusal lists each failed checklist line with the reviewer's sentence and the spec entry name.
  - 2. The publisher sees the list in the console and in one notification, never as a raw checklist dump.
  - 3. Wording is addressed to the item, not the person, and never speculates about intent.
  - 4. An approval shows the checklist summary and no scores.
  - 5. A resubmission shows what changed since the last review, so a reviewer does not re read everything.
  - 6. A publisher can reply once per refusal with a question, relayed through the support path (MKT-2103).
  - 7. The outcome text is checked by the prohibited terms test used in this folder, including for tone words like poor or unacceptable.
- **Data:** outcome text per failed line.
- **API and events:** none.
- **UI:** a fix list in the publisher console.
- **Repo placement:** review tooling, publisher console.
- **Dependencies:** MKT-3101, MKT-2103.
- **Acceptance:**
  - [ ] Each failed line with a sentence and the rule name.
  - [ ] Item addressed, never the person.
  - [ ] Resubmission shows the diff.
  - [ ] Tone checked by the wording test.
- **Test plan:** integration (refuse, resubmit, read the diff), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no fix list.
- **Arabic and RTL:** Fix lists are translated; item names keep their direction.

### MKT-3105 How long a review may take

- **Parent / sub-features:** child of MKT-3100, children MKT-3105.1 (targets), MKT-3105.2 (escalation), MKT-3105.3 (limits)
- **What it does:** Sets a target time for each work kind and says what happens when it is missed, without promising a publisher something the team cannot keep.
- **Rules and edge cases:**
  - 1. Targets are: 3 working days for a first submission, 2 for an update, 1 for a safety report, and 5 for a licence dispute.
  - 2. The publisher sees the target for their kind and the date it is due, not a countdown clock.
  - 3. A row past its target is flagged in the queue and moves to the top of its band.
  - 4. Missing a target never shortens a review or skips a checklist line.
  - 5. The publisher is told once when a target is missed, in plain words, with the new expected date.
  - 6. Targets are working days in the team's own time zone and never promise weekend work.
  - 7. The published help text says targets are targets and not guarantees.
- **Data:** target per kind, due date per row.
- **API and events:** none.
- **UI:** a due date on the publisher's submission and a flag in the queue.
- **Repo placement:** review tooling.
- **Dependencies:** MKT-3100.
- **Acceptance:**
  - [ ] Four targets stated.
  - [ ] Past target moves to the top of its band.
  - [ ] Nothing is skipped when late.
  - [ ] Targets described as targets, not guarantees.
- **Test plan:** unit (due date computation over weekends), integration (missed target notice).
- **Sources:** our design.
- **Baseline:** `[ ]` no targets.
- **Arabic and RTL:** Dates locale formatted; the help text is translated.

### MKT-3106 What the queue does not decide

- **Parent / sub-features:** child of MKT-3100, children MKT-3106.1 (scope), MKT-3106.2 (no ranking), MKT-3106.3 (review)
- **What it does:** States that the review queue decides whether an item meets the published rules, and nothing about taste, quality or placement.
- **Rules and edge cases:**
  - 1. A review decides whether the item meets the rules in this spec; it never ranks, recommends or features an item.
  - 2. No reviewer action can place an item higher in search or on a shelf (MKT-2201, MKT-2203).
  - 3. Approval is not an endorsement and no copy says so.
  - 4. A reviewer's personal view of the item's style is not a checklist line and cannot be a refusal reason.
  - 5. The outcome record contains no quality score, star or ranking field.
  - 6. A test asserts the search and shelf code paths read no review outcome field.
  - 7. The internal help text says this in one sentence, so a new reviewer learns it on day one.
- **Data:** help text.
- **API and events:** none.
- **UI:** one line in the review tooling help.
- **Repo placement:** review tooling, strings file.
- **Dependencies:** MKT-3100, MKT-2203.
- **Acceptance:**
  - [ ] No ranking or featuring from review.
  - [ ] No style based refusal.
  - [ ] No quality field in the outcome.
  - [ ] Test enforces no ranking read.
- **Test plan:** unit (ranking read test), review (outcome schema), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated with the same limits.
