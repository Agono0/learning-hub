# 14.16 Withdrawing and correcting a response

Header: repo read at branch head `e35a99f6` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what happens after a response has been submitted: the submitter withdrawing it, the owner correcting it, and the difference between those two and deleting it. The inbox is `03-form-publishing-and-responses.md` (FRS-002); the one-submission rule is FRS-004; export is FRS-007; retention is `../15-plans-admin-export/08-retention-and-data-lifecycle.md` (RET-001).

Read in the tree before writing:

- No form, response or receipt table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- `03-form-publishing-and-responses.md` FRS-004 already states one submission per answer set, which is the identity a withdrawal and a correction both need; this file reuses it rather than inventing a second identity.
- FRS-007 covers export, so a withdrawn or corrected response has to say how it appears there, and this file states it.
- Nothing in the tree has a notion of a submitter acting on their own response after submission; the receipt is the only thing that would let them.

### RSP-001 A submitter can withdraw a response with the receipt they were given

- **Parent / sub-features:** root of 14.16. Children RSP-002 (owner correction), RSP-003 (deletion).
- **What it does:** The confirmation a submitter receives carries a receipt link that lets them withdraw their own response, without an account and without contacting the owner.
- **Rules and edge cases:**
  - 1. The receipt is a single-use-per-action token bound to one response, and the page it opens shows the response's own submitted values so the person can confirm they are withdrawing the right one.
  - 2. Withdrawal marks the response withdrawn with a time; the values are removed from the inbox's normal view and the row is kept in the state retention expects (RET-001), not deleted.
  - 3. The receipt token is not the response id, and it does not grant any other action: it cannot read another response, edit values, or list the form's responses.
  - 4. Withdrawal is available until the form's stated withdrawal window closes, which the form owner sets and the confirmation states.
  - 5. A withdrawn response stops counting in the form's response statistics, and the statistics screen states that withdrawn responses are excluded.
  - 6. The owner is told a response was withdrawn, with the time and no values, so a follow-up conversation is not based on a response that no longer exists.
  - 7. A second withdrawal of the same response says it is already withdrawn and changes nothing.
  - 8. A test withdraws with a valid receipt and asserts the inbox view excludes it and the row still exists.
  - 9. A test uses a receipt token against another response id and asserts a refusal.
  - 10. A test withdraws twice and asserts the second attempt changes nothing.
- **Data:** `responses.withdrawn_at`, and `response_receipts(response_id, token_hash, created_at)` (`new`).
- **API and events:** `POST /api/responses/receipt/:token/withdraw` (`new`). Events `response.withdrawn`.
- **UI:** the withdrawal page and the confirmation's receipt link.
- **Repo placement:** core `packages/core/src/forms/withdraw.ts` (`new`), tests (`new`).
- **Dependencies:** FRS-002, FRS-004, FRS-006, RET-001.
- **Acceptance:**
  - [ ] The receipt opens only its own response and shows its values.
  - [ ] Withdrawal marks and keeps the row rather than deleting it.
  - [ ] The token grants no other action.
  - [ ] The window is owner-set and stated on the confirmation.
  - [ ] Statistics exclude withdrawn responses and say so.
- **Test plan:** a withdraw-and-retain test; a token-scope test; a double-withdraw test; a statistics-exclusion test.
- **Sources:** our design. The receipt is the only identity a submitter has; it is deliberately narrower than an account.
- **Baseline:** `[ ]` no response or receipt table exists.
- **Arabic and RTL:** The confirmation and the withdrawal page are translated; values keep their own direction.

### RSP-002 An owner can correct a response, and the correction is recorded

- **Parent / sub-features:** RSP-001. Children RSP-002.1 (edit), RSP-002.2 (record).
- **What it does:** A form owner can fix a typo or a wrong value in a response, and the response keeps a record of what changed, who changed it and when.
- **Rules and edge cases:**
  - 1. Editing is available to the owner and to a role with the stated capability, and not to a viewer (the role rules live in `../15-plans-admin-export/04-admin-and-workspace-controls.md`, ADX-002).
  - 2. The edit runs the same field validation the form runs on submission, so an edit cannot put a value into a response that the form would have refused.
  - 3. The record keeps the previous value, the new value, the editor and the time, and it is shown beside the field rather than hidden in a log nobody opens.
  - 4. An edit never changes the response's submitted time or its identity; a corrected response is the same response.
  - 5. An edit to a field that was marked prefilled keeps the prefill marker (FPF-002), since correcting a value does not make it the submitter's own claim.
  - 6. An edit to a withdrawn response is refused with a stated reason, because the submitter asked for it to be withdrawn.
  - 7. The export states corrected values as corrected and includes the edit record when the owner asks for it (FRS-007).
  - 8. A test edits a value and asserts the record has both values, the editor and the time.
  - 9. A test submits an invalid edit and asserts the refusal names the field.
  - 10. A test edits a withdrawn response and asserts a refusal.
- **Data:** `response_edits(id, response_id, field_key, old_value, new_value, edited_by, edited_at)` (`new`).
- **API and events:** `PATCH /api/responses/:id` (`new`). Events `response.edited`.
- **UI:** the inline edit with the record beside the field.
- **Repo placement:** core `packages/core/src/forms/response-edit.ts` (`new`), tests (`new`).
- **Dependencies:** RSP-001, FRS-002, FPF-002, ADX-002, FRS-007.
- **Acceptance:**
  - [ ] Editing requires the stated capability.
  - [ ] The edit runs the form's own validation.
  - [ ] The record keeps old, new, editor and time and is visible beside the field.
  - [ ] Submitted time and identity are unchanged.
  - [ ] A withdrawn response cannot be edited.
- **Test plan:** an edit-record test; an invalid-edit test; a withdrawn-refusal test; an export-marker test.
- **Sources:** our design.
- **Baseline:** `[ ]` no edit path exists.
- **Arabic and RTL:** The edit record is translated and mirrors; values keep their own direction.

### RSP-003 Deleting a response is separate, and it says what it removes

- **Parent / sub-features:** RSP-001. Children RSP-003.1 (delete), RSP-003.2 (effect on numbers).
- **What it does:** Deleting a response is its own action with its own confirmation, and the confirmation states what disappears: the values, the edit record, the statistics contribution and any file uploads.
- **Rules and edge cases:**
  - 1. Delete is distinct from withdraw, and the inbox offers them as two actions with different words, because a submitter withdrawing is not the same as an owner erasing.
  - 2. The confirmation names every part that goes: the values, the edit record, uploaded files, and the response's contribution to the form's statistics.
  - 3. Delete is available only to the owner, and the deletion is recorded in the audit log (the audit path `AUD-001`).
  - 4. A deleted response's uploads are deleted with it, and a file shared with another response by hash (FFM-006 rule 4) survives while any other response still references it.
  - 5. Deleting a response does not delete an automation run it triggered; the run history keeps its own record (`05-automation-engine.md`, AUE-008).
  - 6. Retention's own deletion (RET-001) is unaffected by this action and the confirmation says the two are separate.
  - 7. A test deletes a response with an upload and asserts the upload is gone when nothing else references it.
  - 8. A test deletes a response whose upload is shared and asserts the file survives.
  - 9. A test asserts the automation run history still names the run after the response is deleted.
- **Data:** the delete record (`new`), and the existing upload reference counting.
- **API and events:** `DELETE /api/responses/:id` (`new`). Events `response.deleted`.
- **UI:** the delete confirmation listing every part.
- **Repo placement:** core `packages/core/src/forms/response-delete.ts` (`new`), tests (`new`).
- **Dependencies:** RSP-001, RSP-002, FFM-006, AUE-008, RET-001, AUD-001.
- **Acceptance:**
  - [ ] Withdraw and delete are separate actions with different words.
  - [ ] The confirmation names values, edit record, uploads and statistics.
  - [ ] Only the owner can delete, and it is audited.
  - [ ] A shared upload survives while referenced.
  - [ ] Automation run history survives.
- **Test plan:** an upload-deleted test; a shared-upload test; a run-history test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no delete path exists.
- **Arabic and RTL:** The confirmation is translated and mirrors; file names keep their own characters.
