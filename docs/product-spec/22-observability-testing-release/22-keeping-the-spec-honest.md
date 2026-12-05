# 22.22 Keeping this specification honest

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-1801..1808 (test data) and REL-2001..2008 (migrations). This file is about the document itself: the checks that keep its claims tied to the code they describe, and the failure modes it has already hit. Grounded in the practice this spec was written under: every file's header names the commit it was checked against, entries cite file paths and line numbers, ids are defined once and cited only when defined, absences are recorded as findings, and counts are measured. Two real failures are recorded here rather than smoothed away: a wrong absence claim about the seed file, and a citation of an id that was never defined.

### REL-2401 Every file names the commit it was checked against

- **Parent / sub-features:** REL-1801, area 22. Children REL-2402 (ids), REL-2403 (absences).
- **What it does:** A reader can tell how old a claim is, and a file without a pinned commit is treated as unverified rather than current.
- **Rules and edge cases:**
  - 1. Every file's header states the commit its claims were checked against, in the same wording, so the pin is found in one place.
  - 2. A file whose pin predates a change to the code it cites is marked as needing a re-check rather than silently kept.
  - 3. The pin is a commit that exists in the repository, and a check resolves it, so a mistyped hash fails rather than reading as current.
  - 4. Line numbers in a citation are valid at the pinned commit, and a citation without a line number is reserved for whole modules.
  - 5. A file added later carries its own pin and does not inherit an older one from a neighbour.
  - 6. The pin is not updated without re-reading the claims it covers, and a pin update with no other change is refused in review.
  - 7. A test resolves every header's pin and fails on a hash that does not exist.
  - 8. The file states that a pin is a snapshot and not a promise that the code has not changed since.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `docs/product-spec/` (the headers).
- **Dependencies:** REL-1801.
- **Acceptance:**
  - [ ] Every file has a pin in the same wording.
  - [ ] A pin resolves to a real commit.
  - [ ] Line numbers are valid at the pin.
  - [ ] A pin update implies a re-read.
- **Test plan:** the pin-resolution test; a header-wording check; a review rule for pin-only changes.
- **Sources:** the headers of every file in this folder and in the three sibling folders.
- **Baseline:** `[x]` `scripts/check-spec-honesty.mjs` validates a header sha shape, and `--strict` resolves it in the clone; CI runs the shape check.
- **Arabic and RTL:** Not applicable; the headers are English.

### REL-2402 An id is defined once, and cited only when defined

- **Parent / sub-features:** REL-2401. Children REL-2404 (counts).
- **What it does:** A reference in the spec either resolves to an entry that exists or is not written, and no id is defined twice.
- **Rules and edge cases:**
  - 1. An id is a three-letter area prefix and a number, and an entry's heading is the definition.
  - 2. An id is defined in exactly one file, and a duplicate definition fails the check even when the texts agree.
  - 3. A citation of an id that has no definition fails the check, and the failure names the citing file and the missing id.
  - 4. A range citation (`REL-401..408`) is allowed only when both ends are defined, and the check reads the ends rather than the whole range.
  - 5. A parenthetical example that mentions an id shape, such as a code prefix in prose, is excluded by a stated rule so the check does not cry wolf.
  - 6. The check runs across all four folders of a writer's own lane and across the whole spec before a merge.
  - 7. The check has already caught two real mistakes: a citation of an id defined in another lane under a different number, and a set of four dangling citations in one writer's folders.
  - 8. A test introduces a dangling citation in a fixture and asserts the check fails with the file named.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** a spec check script (`new`).
- **Dependencies:** REL-2401.
- **Acceptance:**
  - [ ] Duplicate definitions fail.
  - [ ] A dangling citation fails with the citing file named.
  - [ ] A range needs both ends defined.
  - [ ] The check is itself tested.
- **Test plan:** the dangling-fixture test; a duplicate test; a range-end test.
- **Sources:** the headings and citations across `docs/product-spec/`.
- **Baseline:** `[x]` the check fails an id defined in two files (39,438 ids, none duplicated today).
- **Arabic and RTL:** Not applicable.

### REL-2403 An absence is a finding, with the search that established it

- **Parent / sub-features:** REL-2401, REL-2402.
- **What it does:** When the spec says the code does not have something, it says where it looked, so a later reader can re-run the search.
- **Rules and edge cases:**
  - 1. An absence is written as a finding with the paths searched, not as a claim about the product's intent.
  - 2. The wording separates "not found at the pinned commit" from "not planned", and the two never share a sentence.
  - 3. A finding names the search that established it in enough detail to repeat, such as the table or the module that would hold the thing.
  - 4. An absence that later turns out to be wrong is corrected in place with a note that the earlier claim was wrong, per REL-2405.
  - 5. A finding is re-checked when the pinned commit changes, per REL-2401.
  - 6. The file records the one absence claim that was wrong: a seed file was reported missing and exists at `packages/db/src/seed.ts`.
  - 7. A test asserts every finding in a stated list carries a path or a module name beside it.
  - 8. A review rule requires a finding to name the module where the thing would live, not only that a search returned nothing.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** REL-2401, REL-2402.
- **Acceptance:**
  - [ ] Findings name where the search looked.
  - [ ] "Not found" and "not planned" are kept apart.
  - [ ] The wrong seed claim is recorded.
  - [ ] A finding names the module it would live in.
- **Test plan:** the finding-shape test; a review checklist; a re-check list per pin.
- **Sources:** `packages/db/src/seed.ts` (the corrected finding), the findings in this folder.
- **Baseline:** `[~]` a baseline without a marker is reported as a warning (2,231 today); the shape rule is not enforced as a gate.
- **Arabic and RTL:** Not applicable.

### REL-2404 A count in this document is measured

- **Parent / sub-features:** REL-2402, REL-2403.
- **What it does:** Every number in the spec is a count of something that was counted, and a number that was not counted is not written.
- **Rules and edge cases:**
  - 1. A file count, a line count and an entry count are read from the tree at the pinned commit.
  - 2. A test-file count names the directories it counted.
  - 3. A figure taken from a module, such as a limit of 100 fields or a window of 1500ms, is quoted with the file that holds it.
  - 4. No number is rounded up to sound larger, and an approximate figure is written as approximate.
  - 5. A count that changed since the pin is corrected with a note rather than left to drift.
  - 6. A percentage is never given without the two counts behind it.
  - 7. A test asserts that a stated figure in a file matches a value in the code, for the figures that are checkable.
  - 8. The file states that counts are the least durable claim in the document, because they change with every commit, and that they are re-read rather than trusted.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** REL-2402.
- **Acceptance:**
  - [ ] Counts name what was counted.
  - [ ] Module figures quote their file.
  - [ ] Percentages carry their counts.
  - [ ] Counts are re-read, not trusted.
- **Test plan:** the checkable-figure test; a percentage-without-counts test; a re-read list per pin.
- **Sources:** the counts in this folder's headers and in the sibling folders.
- **Baseline:** `[x]` the check compares a folder README's stated file and entry counts with the tree, and `--fix` rewrites them.
- **Arabic and RTL:** Not applicable.

### REL-2405 A correction is recorded, not quietly overwritten

- **Parent / sub-features:** REL-2404, REL-2403.
- **What it does:** When a claim in the spec turns out to be wrong, the file says it was wrong and what the right answer is, rather than erasing the trace.
- **Rules and edge cases:**
  - 1. A correction keeps the entry id and states in the entry that an earlier version was wrong.
  - 2. It names what the earlier version said and what is true now, in one sentence each.
  - 3. It does not delete the neighbouring claims that were right, and the correction is scoped to what was wrong.
  - 4. The correction is in the same commit as the fix, so a reader never sees a half-corrected file.
  - 5. A correction that changes a finding also updates the entries that cited it, as REL-1802 and REL-1008 were updated together.
  - 6. A correction is not a silent pin bump, per REL-2401.
  - 7. A test asserts that a corrected entry contains the words that mark it as a correction, so the note is not dropped in a later edit.
  - 8. The file states that a spec which never records a correction is not more reliable, only less examined.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** REL-2404, REL-2403.
- **Acceptance:**
  - [ ] The id is kept and the correction is stated.
  - [ ] What was wrong and what is true are both named.
  - [ ] Citing entries are updated in the same commit.
  - [ ] A marker word is present for the check.
- **Test plan:** the correction-marker test; a same-commit check; a citing-entry review.
- **Sources:** the correction in REL-1802 and the two references in REL-1008.
- **Baseline:** `[~]` corrections are still recorded by hand in the entry; the check does not verify that a correction line exists.
- **Arabic and RTL:** Not applicable.

### REL-2406 A placeholder stays a placeholder

- **Parent / sub-features:** REL-2405, REL-2001.
- **What it does:** A migration number written before the migration exists is marked as a placeholder, and no entry invents a number that a later migration will collide with.
- **Rules and edge cases:**
  - 1. A new table or column names the shape it needs and marks the migration number as a placeholder.
  - 2. A placeholder is never rendered as a specific number in a code block that a reader might run.
  - 3. The registry in `packages/db/src/migrations/` is the only place a number is assigned, per REL-2003.
  - 4. A spec entry that names a number is corrected when the real migration lands, per REL-2405.
  - 5. A test asserts no file in the spec claims a migration id above the highest registered one without the placeholder marker.
  - 6. The highest registered id is quoted with the file that holds it, per REL-2404.
  - 7. A placeholder is not a commitment about ordering relative to another lane's placeholders.
  - 8. A test builds a fixture with a claimed number and asserts the check fails.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** REL-2405, REL-2003.
- **Acceptance:**
  - [ ] Placeholders are marked as such.
  - [ ] No invented number appears as runnable.
  - [ ] The registry assigns numbers.
  - [ ] A landed migration corrects the entry.
- **Test plan:** the claimed-number test; a placeholder-marker test; a fixture failure test.
- **Sources:** `packages/db/src/migrations/` (the registry), REL-2003.
- **Baseline:** `[~]` the placeholder registry exists; the check does not yet refuse a placeholder that was filled without evidence.
- **Arabic and RTL:** Not applicable.

### REL-2407 The checks run before a merge, not after

- **Parent / sub-features:** REL-2406, REL-401.
- **What it does:** The id check, the pin check and the count check run on a pull request, so a broken reference is caught before it lands.
- **Rules and edge cases:**
  - 1. The checks run in a job that is part of the single gate, per REL-401, and not in a separate workflow that can be ignored.
  - 2. They read only the repository, need no network and finish quickly.
  - 3. A failure names the file, the line and the problem, so the fix needs no investigation.
  - 4. The job runs on a documentation-only change as well, which is the change most likely to break a reference.
  - 5. A check that is slow enough to be skipped is replaced rather than tolerated.
  - 6. The checks do not edit the document, and a fix is always a person's edit.
  - 7. A test asserts the checks are wired into the gate, by reading the workflow file.
  - 8. The file states that a green check proves the references resolve and nothing about whether the claims are true.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/ci.yml` (`new` job) plus the check script.
- **Dependencies:** REL-2406, REL-401.
- **Acceptance:**
  - [ ] The checks are in the gate.
  - [ ] They run on docs-only changes.
  - [ ] A failure names file, line and problem.
  - [ ] No check edits the document.
- **Test plan:** the gate-wiring test; a docs-only run; a failure-message test.
- **Sources:** `.github/workflows/ci.yml` (the job map and the gate).
- **Baseline:** `[x]` `check:spec` and `check:tests` run in CI's static job before the gate.
- **Arabic and RTL:** Not applicable.

### REL-2408 What these checks cannot do

- **Parent / sub-features:** REL-2407.
- **What it does:** The file states the limits of the checks, so a green run is not read as a true specification.
- **Rules and edge cases:**
  - 1. A check can prove a reference resolves; it cannot prove the referenced entry is right.
  - 2. It cannot prove a cited line number still says what the entry claims, beyond the pinned commit.
  - 3. It cannot detect a claim that is true of the code and wrong about the product, which is a judgement a person makes.
  - 4. It cannot prove a design is good, only that it is described consistently.
  - 5. It cannot detect an absence that was never searched for.
  - 6. It cannot keep two lanes from describing the same behaviour differently, and the merge review is where that is settled.
  - 7. A test asserts the file lists these limits, so a later editor does not delete them.
  - 8. The file states plainly that the spec's reliability comes from re-reading it against the code, and the checks only remove the mechanical mistakes.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** REL-2407.
- **Acceptance:**
  - [ ] The limits are listed.
  - [ ] A green run is not presented as correctness.
  - [ ] Re-reading is named as the real safeguard.
  - [ ] The list is itself checked.
- **Test plan:** a limits-present test; a review that no copy overstates the checks.
- **Sources:** the failures recorded in REL-2402 and REL-2403, which the checks would and would not have caught.
- **Baseline:** `[x]` the header of `scripts/check-spec-honesty.mjs` states what the check cannot do: it cannot tell whether a `[x]` is true.
- **Arabic and RTL:** Not applicable.
