# 15.33 Offboarding an organization

**Status:** reachable - `packages/core/src/admin/offboarding.ts` exists and the import graph reaches it; `packages/core/tests/admin-offboarding.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `d3508459` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns closing a whole organization's account: the ordered run of export, settle and delete across every workspace, with a stated record of what happened. Workspace deletion is ADX-006; export is `05-export-and-archive.md` (XAR-001); billing closure is `07-billing-hygiene-and-support.md` (BIL entries); retention is `08-retention-and-data-lifecycle.md` (RET-001); member data is `17-member-data-requests.md` (DGL-001).

Read in the tree before writing:

- No organization or closure table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- ADX-006 owns deleting one workspace; this file owns the ordered whole-account close, and it uses the per-workspace machinery rather than re-owning any of it.
- BIL entries own the money side; the offboarding run calls it and states what it did, never re-implements it.

### OFC-001 The close is a stated run of steps, each with a done state, not one red button

- **Parent / sub-features:** root of 15.33. Children OFC-002 (what each step does), OFC-003 (the record).
- **What it does:** Closing an organization runs as an ordered checklist: export every workspace, settle billing, delete every workspace, close the account; each step shows its state, and the run survives being done over days.
- **Rules and edge cases:**
  - 1. The run is a stated ordered list with each step's state visible: pending, running, done, or failed with its reason, so a close that spans a week stays legible the whole time.
  - 2. The run can pause between steps and resume; closing is not a transaction, and the screen says so, because a week's work should not pretend to be a button press.
  - 3. Every step is owner-confirmed once at the start of the run, with the whole list and its order on the confirm screen, so each step does not re-ask, and nothing runs that was not on that screen.
  - 4. A failed step stops the run with the reason and the resume path; later steps never run over a failed earlier one, because deleting before exporting is the unforgivable order.
  - 5. The run names a second owner as a stated contact where the organization has one, and both are mailed at start and finish, because the person who clicked is not always the person who must know.
  - 6. A test starts a run and asserts the ordered states and the one-confirmation rule.
  - 7. A test fails a step and asserts the stop, the reason and the resume path.
  - 8. A test completes over several sessions and asserts the state survives.
- **Data:** `org_closures(id, org_id, state, steps JSON, started_by, started_at, finished_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/org/close`, `GET /api/org/close` (`new`). Events `org.close.started`, `org.close.step_done`, `org.close.failed`, `org.close.finished`.
- **UI:** the run screen.
- **Repo placement:** core `packages/core/src/admin/offboarding.ts` (`new`), worker runner (`new`), tests (`new`).
- **Dependencies:** ADX-006, XAR-001, BIL-001, PRM-040.
- **Acceptance:**
  - [ ] An ordered list with visible per-step states.
  - [ ] Pauses and resumes between steps.
  - [ ] One confirmation for the whole stated run.
  - [ ] A failure stops the run, reason shown, order never violated.
  - [ ] Both owners are mailed at start and finish.
- **Test plan:** an order test; a failure test; a resume test; a mail test.
- **Sources:** our design.
- **Baseline:** `[ ]` no close run exists.
- **Arabic and RTL:** The run screen and mails are translated.

### OFC-002 Each step does its own job through the owning machinery, and says what it did

- **Parent / sub-features:** OFC-001. Children OFC-002.1 (export and settle), OFC-002.2 (delete and close).
- **What it does:** The export step produces a full export per workspace; the settle step closes billing; the delete step removes each workspace through ADX-006's own flow; the close step ends the account, and each step reports its outcome in the run.
- **Rules and edge cases:**
  - 1. Export: one full export per workspace (XAR-001), with the links delivered to the owners and their expiry dates stated in the run, because a close whose exports expire silently is a data-loss machine.
  - 2. Settle: the billing closure follows the billing rules (BIL-004): what is owed is stated, what refunds apply are stated, and the step's report lists both with the provider's own references.
  - 3. Delete: each workspace goes through the two-step deletion (ADX-006) including its reversible window, and the run's own completion waits for the windows to lapse, stated plainly so nobody expects instant erasure.
  - 4. Close: the account's own sign-in ends after the deletions complete, with the date stated in the finish mail; until then the owners can still sign in to reach the exports.
  - 5. Member data obligations (DGL-001) and retention schedules (RET-001) keep running on their own rules through and after the close, and the run's record says which obligations outlive it.
  - 6. A test runs each step and asserts it calls the owning machinery and reports its outcome.
  - 7. A test asserts the export links' expiry dates are in the run.
  - 8. A test asserts the finish waits for the deletion windows.
- **Data:** the run's step reports (OFC-001).
- **API and events:** part of the runner. Events per step (OFC-001).
- **UI:** the step reports on the run screen.
- **Repo placement:** core `packages/core/src/admin/offboarding.ts` (`new`), tests (`new`).
- **Dependencies:** OFC-001, XAR-001, BIL-004, ADX-006, DGL-001, RET-001.
- **Acceptance:**
  - [ ] Exports are per workspace with expiry dates stated.
  - [ ] Settling states owed and refunded with provider references.
  - [ ] Deletion honours the reversible windows, stated.
  - [ ] Sign-in survives until deletions complete, stated.
  - [ ] Outliving obligations are named in the record.
- **Test plan:** a machinery test per step; an expiry test; a window test.
- **Sources:** our design.
- **Baseline:** `[ ]` no step flow exists.
- **Arabic and RTL:** The reports are translated; provider references stay Latin.

### OFC-003 The close leaves a stated record: what was exported, settled and deleted, and when

- **Parent / sub-features:** OFC-001. Children OFC-003.1 (the record), OFC-003.2 (the aftermath).
- **What it does:** When the run finishes, a closing record is kept: every step's outcome and time, the export references, the billing references and the deletion confirmations, kept for a stated period after the account is gone.
- **Rules and edge cases:**
  - 1. The record lists each workspace with its export reference, its settle outcome and its deletion confirmation, each with times, so any later question has one document to read.
  - 2. The record is delivered to both owners at finish and kept by the platform for a stated number of years, and the finish mail states the period and how to ask for a copy after the account is closed.
  - 3. The record contains references and outcomes, never content: no response data, no card data, no member data beyond names and times, and the entry states that boundary.
  - 4. The record's retention is itself under the retention rules (RET-001): a stated period, then deletion, with the record's own end logged.
  - 5. A later member-data request (DGL-001) about a closed organization is answered from the record where it can be, and the answer says plainly what no longer exists.
  - 6. A test finishes a run and asserts the record's contents, delivery and stated period.
  - 7. A test asks about a closed organization and asserts the record-based answer with the honest gaps.
  - 8. A test reaches the record's own retention date and asserts the logged deletion.
- **Data:** the closing record rows (`new`).
- **API and events:** part of the runner. Events `org.close.record_issued`.
- **UI:** the record view and the finish mail.
- **Repo placement:** core `packages/core/src/admin/offboarding.ts` (`new`), tests (`new`).
- **Dependencies:** OFC-001, OFC-002, RET-001, DGL-001, PRM-040.
- **Acceptance:**
  - [ ] One record per close with every step's outcome and time.
  - [ ] Delivered at finish; kept for a stated period with a stated copy path.
  - [ ] References and outcomes only, never content.
  - [ ] The record's own retention is stated and logged.
  - [ ] Later data requests get record-based, honest answers.
- **Test plan:** a record test; a copy-path test; a later-request test; a retention test.
- **Sources:** our design.
- **Baseline:** `[ ]` no closing record exists.
- **Arabic and RTL:** The record and mails are translated; references stay Latin.
