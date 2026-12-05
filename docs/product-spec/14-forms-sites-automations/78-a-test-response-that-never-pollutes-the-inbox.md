# 14.78 A test response that never pollutes the inbox

Header: repo read at branch head `45bf663f` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the owner's rehearsal: checking a form end to end without leaving fake data in it. The inbox is FRS-002's family; publishing is FRS-001; counts that must stay true are FRS-008's and the analytics family's.

Read in the tree before writing:

- Today the only way to feel a form is to submit to it, and every rehearsal becomes a response: counts drift, exports carry fake rows, and the owner learns to distrust their own inbox.

### TSB-001 The owner can submit through a stated test mode whose responses are marked, quarantined and excluded from every count

- **Parent / sub-features:** root of 14.78. Children TSB-002 (the mark's reach), TSB-003 (clearing the rehearsal).
- **What it does:** A stated test mode on the owner's preview submits through the real path; the response is stored with a test mark, quarantined from the inbox's default view and excluded from counts, analytics and close-by-count.
- **Rules and edge cases:**
  - 1. Test mode is entered from the owner's preview and stated on every screen while active, because a test mode the owner forgets is on is how "our form is broken, nobody can find responses" tickets are born.
  - 2. The submission rides the real validation and write path (FFM-003's family) with the mark added, because a rehearsal that skips the real path rehearses nothing.
  - 3. The mark excludes the response from the inbox's default view, the public counts (FRS-008's family), the analytics and every export unless explicitly included, per the stated-scope discipline, because a fake row in any of those is a small lie with a long tail.
  - 4. Automations do not fire on test responses, stated in the mode, because a rehearsal that sends real mail to a test address is a bug with a postage stamp.
  - 5. A test submits in test mode and asserts the mark, the quarantine and the exclusions.
  - 6. A test asserts no automation fires.
- **Data:** `responses.test` flag (`new` column, migration placeholder).
- **API and events:** the submit path with the mode. Event `form.test_response_submitted`.
- **UI:** the mode banner, the inbox's test filter state.
- **Repo placement:** core `packages/core/src/forms/submit.ts` (`new`), the preview path, tests (`new`).
- **Dependencies:** FRS-001, FRS-002, FRS-008, FFM-003, INT-001.
- **Acceptance:**
  - [ ] Stated mode, real path.
  - [ ] Excluded from counts, analytics, exports.
  - [ ] No automation fires.
- **Test plan:** a mark test; a no-automation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no test mode exists.
- **Arabic and RTL:** The mode banner and filter words are translated.

### TSB-002 The mark follows the response everywhere: detail view, search, exports and the API name it plainly

- **Parent / sub-features:** TSB-001. Children TSB-002.1 (the surfaces), TSB-002.2 (the opt-in inclusion).
- **What it does:** Wherever a response can appear - detail, search results, an export that opted in, the API - the test mark is visible in the same stated words.
- **Rules and edge cases:**
  - 1. The detail view of a test response opens with the mark at the top, because finding a rehearsal row later and mistaking it for a customer is the confusion the mark exists to prevent.
  - 2. Search never returns test rows unless the test state is explicitly on, and says so, per RAR-002's scope-labeling discipline, because a search that mixes rehearsals into results poisons trust in counts.
  - 3. Exports include test rows only behind a stated toggle, and the file's statement names them, per FRS-007's stated-filter rule, because "include test data" must be a decision, not a default.
  - 4. The API returns the mark as its own field, never folded into a status string, per the public API's shape discipline, because consumers filtering on a substring of "status" is a breaking change waiting to happen.
  - 5. A test reads each surface and asserts the mark's presence and wording.
  - 6. A test exports with the toggle and asserts the file's statement.
- **Data:** the flag (TSB-001).
- **API and events:** the read paths.
- **UI:** the mark on each surface.
- **Repo placement:** the inbox, export and API beside their owning files, tests (`new`).
- **Dependencies:** TSB-001, FRS-002, FRS-007, RAR-002.
- **Acceptance:**
  - [ ] Marked on every surface.
  - [ ] Exports opt in, stated.
  - [ ] API carries a real field.
- **Test plan:** a surface test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no mark propagation exists.
- **Arabic and RTL:** The mark's words are translated on every surface.

### TSB-003 Clearing rehearsals is one stated act per form, and the rehearsal data deletes without touching real responses

- **Parent / sub-features:** TSB-001. Children TSB-003.1 (the clear), TSB-003.2 (the safety).
- **What it does:** The owner clears all test responses of a form in one action with the count named; the deletion is a real delete bounded by the test mark.
- **Rules and edge cases:**
  - 1. The clear deletes only rows carrying the mark, with the count on the confirm, because the act's safety stands entirely on the mark's boundary and the owner should see the number.
  - 2. The delete is immediate and ordinary - no undo window, stated on the confirm - because test rows carry no respondent's data and no history worth a recovery path, and saying so keeps the act light.
  - 3. The clear also removes the rows' uploads (FFU-002's family), freeing the storage count, because rehearsal bytes that linger are quota spent on nothing.
  - 4. A real response can never carry the mark: the flag is set only by the test-mode submit path, enforced at write, because an owner-togglable mark on real data is a delete-real-responses button with extra steps.
  - 5. A test seeds test and real rows, clears, and asserts only the marked rows and their uploads go.
  - 6. A test tries to mark a real response and asserts the write refuses.
- **Data:** the flag (TSB-001); deletion follows the ordinary response-delete path.
- **API and events:** the responses write path. Event `form.test_responses_cleared` with the count.
- **UI:** the clear action in the test filter state with its confirm.
- **Repo placement:** core `packages/core/src/forms/submit.ts` (`new`), tests (`new`).
- **Dependencies:** TSB-001, TSB-002, FFU-002.
- **Acceptance:**
  - [ ] Bounded by the mark, count named.
  - [ ] Uploads freed.
  - [ ] Real rows can never be marked.
- **Test plan:** a bounded-clear test; a mark-refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no rehearsal clearing exists.
- **Arabic and RTL:** The confirm and its counts are translated.
