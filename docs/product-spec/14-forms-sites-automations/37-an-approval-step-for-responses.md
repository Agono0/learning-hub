# 14.37 An approval step for responses

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the gate some forms need: a response arrives as pending, and the owner approves or declines it before it counts. Submissions are `03-form-publishing-and-responses.md` (FRS-001's family); the confirmation page is `26-the-confirmation-page-after-submit.md`; analytics are `09-form-analytics-and-custom-domains.md`; exports are FRS-007's family.

Read in the tree before writing:

- A submission is a row; approval adds a state (`new` column), migration number placeholder, and every surface that reads submissions learns the state, listed in APR-002.
- The respondent's confirmation page (26's file) must say "pending review" when the gate is on, and never pretend the response is final.
- The respondent-rights flow (RDR's family) sees pending rows like any other: a person's data is theirs before anyone approves it.

### APR-001 The owner can require approval; responses arrive pending and the respondent knows

- **Parent / sub-features:** root of 14.37. Children APR-002 (what pending means everywhere), APR-003 (deciding).
- **What it does:** A form setting turns on approval; submissions land in a pending queue, the confirmation tells the respondent their response awaits review, and the owner works the queue.
- **Rules and edge cases:**
  - 1. The setting is per form, off by default, and the publish summary (FRS-001's family) names it, because a gated form is a different promise to the respondent.
  - 2. The confirmation page says the response was received and awaits review, in the respondent's language, with no invented timeframe, because "under review" with a fake deadline is a lie with a clock.
  - 3. The pending queue is its own inbox view with the count, and pending rows never mix into the approved list.
  - 4. Turning the setting off with pending rows asks what to do with them: approve all, or leave them pending for individual review, stated plainly; nothing is silently declined.
  - 5. Turning the setting on affects new submissions only; existing approved rows keep their state.
  - 6. A test submits with the gate on and asserts pending state and the honest confirmation.
  - 7. A test toggles the setting with pending rows and asserts both offered paths.
  - 8. A test toggles on and asserts old rows are untouched.
- **Data:** `submissions.approval_state` (`new` column: none, pending, approved, declined), migration number placeholder.
- **API and events:** part of the submit and settings routes. Events `form.submission.pending`.
- **UI:** the setting, the pending queue, the confirmation variant.
- **Repo placement:** core `packages/core/src/forms/approval.ts` (`new`), inbox and confirmation (exist, touched), tests (`new`).
- **Dependencies:** FRS-001, FRS-002.
- **Acceptance:**
  - [ ] Per form, off by default, named at publish.
  - [ ] The confirmation says pending, honestly.
  - [ ] Pending is its own queue with a count.
  - [ ] Turning off offers approve-all or individual review.
  - [ ] Existing rows never change state retroactively.
- **Test plan:** a submit test; a toggle-off test; a toggle-on test.
- **Sources:** our design.
- **Baseline:** `[ ]` no approval state exists.
- **Arabic and RTL:** The confirmation and queue are translated.

### APR-002 Pending means pending everywhere: analytics, exports, automations and slots

- **Parent / sub-features:** APR-001. Children APR-002.1 (the surfaces), APR-002.2 (the slot interaction).
- **What it does:** Every surface that counts or moves submissions treats pending rows by stated rules: excluded from counts and exports, invisible to automations, and holding their slot until decided.
- **Rules and edge cases:**
  - 1. Analytics (09's file) count approved rows only, and the dashboard notes the pending count separately, because a chart that includes the undecided is a chart that flatters.
  - 2. Exports (FRS-007's family) carry approved rows by default with pending as an explicit option, and the export summary always states which, matching RSE-002's filtered-export rule.
  - 3. Automations triggered by submission (AUE's family) fire on approval, not on arrival, because an automation that acts on a response the owner has not accepted acts too early.
  - 4. A time-slot pick (TSL-001's family) holds its place while pending, and a decline frees it, because a gate that does not hold the seat is a gate that overbooks.
  - 5. The response count shown on the form's public page, where one is shown (FRS-008's family), counts approved rows only.
  - 6. A test asserts each surface's treatment: analytics, export, automation timing, public count.
  - 7. A test approves and declines slot picks and asserts the hold and the release.
- **Data:** the approval state (APR-001).
- **API and events:** part of the owning routes. Events `form.submission.approved`, `form.submission.declined`.
- **UI:** the pending note on the analytics dashboard.
- **Repo placement:** core `packages/core/src/forms/approval.ts` (`new`), analytics and automation wiring (exist, touched), tests (`new`).
- **Dependencies:** APR-001, FRS-007, TSL-001, AUE-001.
- **Acceptance:**
  - [ ] Analytics count approved only, pending noted apart.
  - [ ] Exports default to approved with the option stated.
  - [ ] Automations fire on approval.
  - [ ] Pending holds its slot; decline frees it.
  - [ ] Public counts are approved-only.
- **Test plan:** a surface-matrix test; a slot test.
- **Sources:** our design.
- **Baseline:** `[ ]` no approval semantics exist.
- **Arabic and RTL:** The pending note is translated.

### APR-003 Approving and declining are explicit acts with an optional note, and the respondent can be told

- **Parent / sub-features:** APR-001. Children APR-003.1 (the decision), APR-003.2 (telling the respondent).
- **What it does:** The owner approves or declines one by one or in bulk from the queue; a decline can carry a note; where the form collected an address for its receipt, the owner can send the outcome.
- **Rules and edge cases:**
  - 1. Approve and decline are separate buttons with separate confirms; bulk actions name their count, per the browser-confirm rule.
  - 2. A decline asks for an optional one-line note, kept on the row, because a decision the owner cannot explain to themselves is a decision they will relitigate.
  - 3. Telling the respondent is a stated choice per decision and only possible where the response carries a receipt address (RCP-002's family); the message is the outcome plus the decline note when one exists, and nothing else, per RCP's own data-use rule.
  - 4. A decided row never returns to pending; a wrong decision is fixed by the respondent resubmitting or by the owner deleting and saying so, because an undecide button makes the queue meaningless.
  - 5. The decision is on the row with its actor and time, and the audit view (AUD-001) shows the queue's history.
  - 6. A test approves and declines, singly and in bulk, asserting counts, notes and row records.
  - 7. A test sends the outcome and asserts the message's content limits.
  - 8. A test attempts to re-pend a decided row and asserts refusal.
- **Data:** the approval state plus `submissions.approval_note, decided_by, decided_at` (`new` columns), migration number placeholder.
- **API and events:** `POST /api/forms/:id/submissions/decide` (`new`). Events per APR-002.
- **UI:** the queue's decision actions and the outcome message.
- **Repo placement:** core `packages/core/src/forms/approval.ts` (`new`), tests (`new`).
- **Dependencies:** APR-001, APR-002, RCP-002, AUD-001.
- **Acceptance:**
  - [ ] Separate confirms; bulk names its count.
  - [ ] Decline note, optional and kept.
  - [ ] Outcome messages only where a receipt address exists, limited in content.
  - [ ] No re-pending.
  - [ ] Decision, actor and time on the row and in audit.
- **Test plan:** a decision test; a message test; a no-re-pend test.
- **Sources:** our design.
- **Baseline:** `[ ]` no decision flow exists.
- **Arabic and RTL:** The actions and the outcome message are translated.
