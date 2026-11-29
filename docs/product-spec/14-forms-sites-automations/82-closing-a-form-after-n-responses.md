# 14.82 Closing a form after N responses

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the response cap: a form that closes itself once it has enough answers. Manual closing is FFM-009's family; scheduled opening is the schedule family's; counts come from FRS-002's family.

Read in the tree before writing:

- Nothing caps a form by response count; closing exists as a manual act and as a schedule, so a count-based close is a third trigger over the same closed state, not a new kind of closed.

### MXR-001 The owner can set a maximum response count, and the form closes itself the moment the count lands

- **Parent / sub-features:** root of 14.82, beside FFM-009 (closing). Children MXR-002 (the race at the boundary), MXR-003 (the owner's view).
- **What it does:** A per-form setting: after N accepted responses, the form stops accepting more and shows its closed message; the counter counts real responses only.
- **Rules and edge cases:**
  - 1. Only non-junk, non-deleted responses count, per the junk exclusion rule (SPM-002), because spam must not burn the owner's cap.
  - 2. The close lands server-side at accept time: the submission that hits N succeeds, the next one meets the closed message, because "around N" is not a cap.
  - 3. The closed state is the same state manual closing produces, with the reason recorded as the cap, because three different flavors of closed are two too many.
  - 4. Lowering the cap below the current count closes the form at save; raising it reopens nothing automatically unless the owner saves an open form, stated plainly, because a settings change that silently reopens a form is an ambush.
  - 5. Removing the cap from a cap-closed form does not reopen it, because the close already happened and undoing it is the owner's explicit act (FFM-009's reopen).
  - 6. A test sets a cap of two, submits three, and asserts the third is refused with the closed message.
- **Data:** `forms.response_cap` (`new` column, migration placeholder 062); the close records its reason.
- **API and events:** the settings write path and the submit path. Event `form.closed` with reason `cap_reached`.
- **UI:** the cap setting with the current count beside it.
- **Repo placement:** core `packages/core/src/forms/submit.ts` (`new`), the settings screen, tests (`new`).
- **Dependencies:** FFM-009, FRS-002, SPM-002.
- **Acceptance:**
  - [ ] Real responses only.
  - [ ] Exact boundary, server-side.
  - [ ] One closed state, reason recorded.
- **Test plan:** a boundary test.
- **Sources:** our design.
- **Baseline:** `[ ]` no response cap exists.
- **Arabic and RTL:** The setting and closed message are translated.

### MXR-002 Two submissions racing for the last slot are settled by the server, and the loser gets the closed message, not an error

- **Parent / sub-features:** MXR-001. Children MXR-002.1 (the race), MXR-002.2 (the loser's experience).
- **What it does:** The cap check and the accept are one server-side decision; when two submissions race for slot N, exactly one wins and the other sees the ordinary closed message.
- **Rules and edge cases:**
  - 1. The count-and-accept is a single serialized step at the data layer, because a check-then-write across two statements is how caps become "N plus however many were in flight".
  - 2. The loser sees the form's closed message (FFM-009's family) with no hint they almost made it, because "you were unlucky by a millisecond" is cruelty dressed as transparency, and the closed message is the product's ordinary way of saying it.
  - 3. The loser's entered data is not stored as a response, per the no-partial-response rule, but the closed page keeps their entries on screen so they can copy them, because losing the race must not also erase their typing.
  - 4. A test fires concurrent submissions at a cap of one and asserts exactly one stored response and one graceful closed message.
- **Data:** no new storage; the serialization is a data-layer concern.
- **API and events:** the submit path.
- **UI:** the closed page with entries preserved.
- **Repo placement:** core `packages/core/src/forms/submit.ts` (`new`), tests (`new`).
- **Dependencies:** MXR-001, FFM-009.
- **Acceptance:**
  - [ ] Exactly N stored under concurrency.
  - [ ] Loser sees the ordinary closed message.
  - [ ] Loser's typing survives on screen.
- **Test plan:** a concurrency test.
- **Sources:** our design.
- **Baseline:** `[ ]` no race handling exists (no cap exists).
- **Arabic and RTL:** The closed page is translated.

### MXR-003 The owner sees progress toward the cap where they manage the form, and can be told when it closes

- **Parent / sub-features:** MXR-001. Children MXR-003.1 (the progress display), MXR-003.2 (the close notification).
- **What it does:** The form's management row shows "M of N" while a cap is set; when the cap closes the form, the owner gets one notification through the ordinary path.
- **Rules and edge cases:**
  - 1. The progress line derives from the live count, per the derive-never-store discipline, because a cached counter that drifts from the real count manufactures confusion at exactly the number the owner watches.
  - 2. The notification fires once per close, not per refused submission, because a popular form hitting its cap could otherwise send a thousand emails in an afternoon.
  - 3. The notification says the form closed at the cap and links to the responses, one paragraph, per the mail discipline (MLG-001's family), because this is good news and should read like it.
  - 4. A test closes a form by cap twice (close, reopen, close) and asserts exactly one notification per close.
- **Data:** no new storage.
- **API and events:** the notification hook on `form.closed` with reason `cap_reached`.
- **UI:** the progress line on the management row.
- **Repo placement:** the forms list and the notification path, tests (`new`).
- **Dependencies:** MXR-001, FRS-002, MLG-001.
- **Acceptance:**
  - [ ] Live derived progress.
  - [ ] One notification per close.
  - [ ] No per-refusal mail.
- **Test plan:** a double-close test.
- **Sources:** our design.
- **Baseline:** `[ ]` no cap progress or notification exists.
- **Arabic and RTL:** The line and the notification are translated.
