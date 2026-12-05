# 14.50 Opening a form at a scheduled date

**Status:** reachable - `packages/core/src/forms/schedule.ts` exists and the import graph reaches it; `packages/core/tests/forms-schedule.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `aed0a1e3` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the form that opens itself: published now, accepting responses from a stated moment. Closing by switch, date or count is FRS-008 in `03-form-publishing-and-responses.md`; the publishing states are FRS-001; the waitlist on a closed form is `25-a-waitlist-on-a-closed-form.md`, whose early-interest discipline this file borrows for the not-yet-open form.

Read in the tree before writing:

- FRS-001's publishing states gain one stated state: scheduled-open. The submit link exists and answers before the opening, with the honest message this file defines.
- FRS-008's closing discipline (the form itself enforces, never the UI) applies symmetrically: the opening is enforced by the server, not hidden by the page.
- TWN-001's announce-before-enforce pattern (15/28) applies: the owner sees the schedule in words wherever the form's state appears.

### SOP-001 A published form can hold a scheduled opening moment, stated on the form and enforced by the server

- **Parent / sub-features:** root of 14.50. Children SOP-002 (what visitors see before), SOP-003 (the moment itself and what can move it).
- **What it does:** The owner sets an opening date and time with its timezone; the form publishes immediately, refuses submissions until that moment, and opens automatically when it arrives.
- **Rules and edge cases:**
  - 1. The opening moment carries an explicit timezone, shown wherever the moment is shown, per the timezone discipline the review scheduler uses (SZN-001's family), because "opens Monday" without a zone is a different promise in every reader's chair.
  - 2. The refusal before opening is enforced where submissions are accepted (FRS-004's path), never only by hiding the submit button, because a client-side lock is a suggestion, and the direct API (07's file) will find it.
  - 3. The scheduled moment is visible to the owner wherever the form's state appears, with the time to go, per the announce-before-enforce pattern, because a form that opens quietly at a forgotten moment surprises its own owner first.
  - 4. A form can have a scheduled opening, a scheduled closing (FRS-008), both or neither; the two are independent settings and each is stated, because registration windows are the normal shape of a form's life.
  - 5. A form that never got its opening moment stays a draft-side setting: publishing without the moment confirmed asks once, because an accidental open-ended form is the common mistake this file exists to prevent.
  - 6. A test publishes with a scheduled opening and asserts submissions are refused before and accepted after, through the API, not only the page.
  - 7. A test sets both opening and closing and asserts independence.
  - 8. A test publishes without confirming and asserts the ask.
- **Data:** `forms.opens_at, forms.opens_at_tz` (`new` columns, nullable), migration number placeholder.
- **API and events:** the form-settings write path and the submit path. Events `form.opened`.
- **UI:** the publish dialog's opening section with timezone and the countdown on the form's state row.
- **Repo placement:** core `packages/core/src/forms/schedule.ts` (`new`), tests (`new`).
- **Dependencies:** FRS-001, FRS-004, FRS-008, TWN-001.
- **Acceptance:**
  - [ ] Explicit timezone, shown everywhere.
  - [ ] Server-side enforcement, API included.
  - [ ] The owner always sees the moment.
  - [ ] Opening and closing are independent.
- **Test plan:** an enforcement test; an independence test; a publish-ask test.
- **Sources:** our design.
- **Baseline:** `[ ]` no scheduled opening exists; FRS-008 covers closing only.
- **Arabic and RTL:** The state strings are translated; times use the locale's formats.

### SOP-002 Before the opening, the link answers with the date, the form's face and an optional notify-me

- **Parent / sub-features:** SOP-001. Children SOP-002.1 (the answer page), SOP-002.2 (the notify-me list).
- **What it does:** A visitor before the opening sees the form's title and the stated opening moment, with an optional one-field "tell me when it opens" that the owner can enable.
- **Rules and edge cases:**
  - 1. The pre-opening page shows the form's own title, its owner's stated name and the opening moment with its timezone, and never the questions, because the questions are the thing being waited for (contrast 19's preview links, which are deliberate).
  - 2. The page is the form's own answer, styled like the form, not a platform error, per NAV-004's discipline that a site's pages belong to the site.
  - 3. The notify-me field, when enabled, stores only the address and the form it belongs to, sends exactly one message when the form opens, and the list deletes itself a stated period after, per 25's waitlist discipline: early interest is not a mailing list.
  - 4. The owner sees the notify-me count, never the addresses, until the message has gone, following 25's rule that interest is a number, not a harvest.
  - 5. A test visits early and asserts the answer page shows no questions.
  - 6. A test enables notify-me, opens the form and asserts one message per address and the scheduled deletion.
  - 7. A test asserts the owner sees the count only.
- **Data:** `form_opening_notifications (form_id, address, sent_at)` (`new` table, self-deleting), migration number placeholder.
- **API and events:** a public `POST /api/forms/:id/notify-me` (`new`). Events `form.opening_notified`.
- **UI:** the pre-opening page and the notify-me toggle.
- **Repo placement:** core `packages/core/src/forms/schedule.ts` (`new`), mail templates (`new`), tests (`new`).
- **Dependencies:** SOP-001, NAV-004, FRS-006.
- **Acceptance:**
  - [ ] The page shows no questions.
  - [ ] The page is the form's own face.
  - [ ] One message, then the list deletes.
  - [ ] The owner sees counts, not addresses.
- **Test plan:** a no-questions test; a notify test; a count test.
- **Sources:** our design; the list discipline follows 25's file.
- **Baseline:** `[ ]` no pre-opening page exists.
- **Arabic and RTL:** The page and the mail are translated.

### SOP-003 The moment can move, and moving it is recorded and announced on the page

- **Parent / sub-features:** SOP-001. Children SOP-003.1 (moving), SOP-003.2 (opening early).
- **What it does:** The owner can move the opening later or open the form early; both are recorded, and the pre-opening page always shows the current moment.
- **Rules and edge cases:**
  - 1. Moving the moment later updates the page at once and records the change, because a stated moment that silently slips teaches visitors to stop trusting stated moments.
  - 2. Opening early is an explicit action, not a deletion of the setting: the record keeps that the form was scheduled and was opened early by its owner, because "it just opened" is a support mystery otherwise.
  - 3. Notify-me addresses collected before a move stay valid and get the one message at the actual opening, because the promise was "when it opens," not a date.
  - 4. The automation engine (AUE-002's family) can listen for `form.opened` like any event; it can never set the moment, because a schedule an automation moves is a schedule nobody owns.
  - 5. A test moves the moment and asserts the page, the record and the notify-me continuity.
  - 6. A test opens early and asserts the recorded provenance.
- **Data:** the schedule columns (SOP-001) plus `forms.opened_early_by` (`new` column, nullable), migration number placeholder.
- **API and events:** the form-settings write path. Events `form.opening_moved`, `form.opened`.
- **UI:** the move action and the open-early action on the form's state row.
- **Repo placement:** core `packages/core/src/forms/schedule.ts` (`new`), tests (`new`).
- **Dependencies:** SOP-001, SOP-002, AUE-002.
- **Acceptance:**
  - [ ] Moves update the page and the record.
  - [ ] Early opening is recorded with its actor.
  - [ ] Notify-me promises survive moves.
  - [ ] Automations listen, never set.
- **Test plan:** a move test; an early-open test.
- **Sources:** our design.
- **Baseline:** `[ ]` no move behavior exists.
- **Arabic and RTL:** The actions are translated.
