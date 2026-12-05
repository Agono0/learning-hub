# 14.57 Syncing responses to a spreadsheet

Header: repo read at branch head `1476745b` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the live pipe from a form to a Google Sheet the owner picks: new responses appear as rows. Exporting responses is FRS-007's family (manual, one-shot); the automation engine is AUE-001's family; the public API is `07-public-api-and-keys.md`; the mail and external-account discipline is MLG-001's family.

Read in the tree before writing:

- FRS-007's export is the on-demand path; this file is the standing one, and the screen distinguishes them so nobody sets up a sync for a one-time need.
- The sync writes rows; it never reads the sheet back, per this file's one-way rule, because a two-way sync of responses is a second database with sync conflicts, and the response store is the truth.
- Google sign-in for the sync is the owner's own account, connected for this purpose, with the connection's scope stated, per the external-account discipline of INT-001's family (01's file).

### GSS-001 The owner can connect a form to a Google Sheet, and new responses append as rows, one way only

- **Parent / sub-features:** root of 14.57. Children GSS-002 (the row's shape), GSS-003 (failures and the honesty rules).
- **What it does:** The owner connects their Google account, picks a sheet, and turns the sync on; every new response appends one row, in submission order, with a stated column layout.
- **Rules and edge cases:**
  - 1. The sync is one way, responses to sheet, stated on the setup screen, because the response store is the truth and a sheet that could write back would be a second truth with a worse audit trail.
  - 2. Each response appends exactly one row, keyed by the response's code (24's file), and a retried append never duplicates, per FRS-004's one-submission discipline applied to the pipe, because a sync that double-writes under retry corrupts the sheet it exists to keep tidy.
  - 3. The Google connection is the owner's own account with a stated, minimal scope, and the settings screen shows which account and which sheet, because a sync whose destination is a mystery is a leak with good intentions (INT-001's least-privilege rule).
  - 4. Only responses submitted after the sync turns on flow; the setup screen offers a one-time backfill via the ordinary export (FRS-007), stated, because silently rewriting a sheet's history is how two truths start disagreeing.
  - 5. Withdrawn responses (RSP-001's family) are not removed from the sheet; the sync appends nothing for them and the withdrawal is visible only in the app, stated on the setup screen, because the sheet is a copy, and pretending it tracks state makes it a wrong copy with confidence.
  - 6. A test connects, submits and asserts one row per response in order.
  - 7. A test retries an append and asserts no duplicate.
  - 8. A test withdraws a response and asserts the sheet keeps the row with the stated behavior.
- **Data:** `form_syncs (form_id, kind, destination, account_label, state)` (`new` table), migration number placeholder.
- **API and events:** the sync write path and the submission hook. Events `form.sync_appended`, `form.sync_failed`.
- **UI:** the sync setup on the form's sharing screen with account, sheet and the one-way note.
- **Repo placement:** core `packages/core/src/forms/sheets-sync.ts` (`new`), tests (`new`).
- **Dependencies:** FRS-004, FRS-007, INT-001.
- **Acceptance:**
  - [ ] One way, stated.
  - [ ] One row per response, idempotent.
  - [ ] Minimal scope, destination shown.
  - [ ] No silent history; withdrawals stay app-side.
- **Test plan:** an append test; an idempotency test; a withdrawal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no live sync exists; FRS-007 is manual.
- **Arabic and RTL:** The setup screen is translated; the sheet's content keeps the responses' scripts.

### GSS-002 The row's columns are stated and stable: metadata first, then fields in form order, with types as text

- **Parent / sub-features:** GSS-001. Children GSS-002.1 (the layout), GSS-002.2 (the header and its stability).
- **What it does:** The sheet gets a stated header row: the response's code, its submission time with timezone, then one column per field in the form's order, with each field kind's value rendered in a stated way.
- **Rules and edge cases:**
  - 1. The layout is fixed and documented on the setup screen: metadata columns first, fields in form order, because a sync whose columns move under the reader is a report that lies by rearrangement.
  - 2. Field kinds render in stated ways: choices as their label, rankings as the ordered labels joined, locations as their text, uploads as the filename, dates as ISO with the form's timezone, because a sheet is words and the words must mean the same thing to every reader (RPP-001's words-first discipline).
  - 3. Adding or reordering fields after the sync started appends new columns, never reorders existing ones, and the change is noted in the sync's state, per the versioning discipline of FFM-008's family, because sheets feed pivots and a moved column breaks them silently.
  - 4. The write-in text of an "Other" answer (OTH-001's family) lands in its own stated column beside the choice, never merged into it, because merged text destroys the count-versus-text separation OTH-002 guarantees.
  - 5. A test asserts the header, the per-kind renderings and the appended-column rule.
  - 6. A test reorders fields and asserts existing columns hold.
- **Data:** the sync row carries the layout version (`new` column on the sync row).
- **API and events:** none beyond GSS-001.
- **UI:** the layout documentation on the setup screen.
- **Repo placement:** core `packages/core/src/forms/sheets-sync.ts` (`new`), tests (`new`).
- **Dependencies:** GSS-001, FFM-008, OTH-001.
- **Acceptance:**
  - [ ] A fixed, documented layout.
  - [ ] Stated renderings per field kind.
  - [ ] Schema changes append, never reorder.
  - [ ] Write-in text gets its own column.
- **Test plan:** a layout test; a stability test.
- **Sources:** our design.
- **Baseline:** `[ ]` no sync layout exists.
- **Arabic and RTL:** The documentation is translated; values keep their scripts.

### GSS-003 A failed append retries with a stated bound, then surfaces, and the sync's state is always visible

- **Parent / sub-features:** GSS-001. Children GSS-003.1 (the failure ladder), GSS-003.2 (the visible state).
- **What it does:** A failed append retries on a stated schedule; past the bound, the sync marks itself degraded on the form's screen with the reason and the fix, and the owner is told once.
- **Rules and edge cases:**
  - 1. Failures retry with the automation engine's own discipline (AUE-005's retry and dead-letter rules), because a second retry machinery is a second place to be wrong.
  - 2. Past the retry bound, the failed responses queue visibly: the form's screen shows the count awaiting sync and the reason in plain words, because a silent backlog is a sync that claims health it does not have.
  - 3. The owner is told once per degradation, by the ordinary mail path (MLG-001's family), with the reason and the fix path, per the warn-once discipline, because a sync alarm that mails hourly teaches ignoring.
  - 4. A revoked Google grant degrades the sync immediately at the next append, with the reconnection path named, because a dead grant retried for days is a backlog built for no reason.
  - 5. Turning the sync off is always available, stated with what happens: appends stop, the sheet keeps what it has, and the queue is dropped with a named consequence, per the no-data-hostage rule.
  - 6. A test fails appends and asserts the retry, the visible queue and the one mail.
  - 7. A test revokes the grant and asserts immediate degradation with the named path.
  - 8. A test turns the sync off and asserts the stated queue behavior.
- **Data:** the sync row's state and the queue (`new` columns on the sync row).
- **API and events:** covered by `form.sync_failed` and `form.sync_stopped`.
- **UI:** the sync state on the form's screen.
- **Repo placement:** core `packages/core/src/forms/sheets-sync.ts` (`new`), tests (`new`).
- **Dependencies:** GSS-001, AUE-005, MLG-001.
- **Acceptance:**
  - [ ] The engine's retry discipline, not a new one.
  - [ ] A visible queue with plain reasons.
  - [ ] One mail per degradation.
  - [ ] Off is always available with stated consequences.
- **Test plan:** a retry test; a revocation test; an off test.
- **Sources:** our design.
- **Baseline:** `[ ]` no sync failure handling exists.
- **Arabic and RTL:** The states and the mail are translated.
