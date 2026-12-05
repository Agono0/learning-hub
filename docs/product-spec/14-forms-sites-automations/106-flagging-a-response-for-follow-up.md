# 14.106 Flagging a response for follow-up

Header: repo read at branch head `9f5e732d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the small triage mark on a response: a member with response access flags one as needing follow-up and clears the flag when it is handled. The response table is `03-form-publishing-and-responses.md` (FRS-001, PRS-001); the respondent's own lookup is `52-a-respondents-submission-lookup.md`, which never sees flags.

Read in the tree before writing:

- `03-form-publishing-and-responses.md` (FRS-001) for the response record and its access rules

### RFL-001 A flag is a per-response mark with a state, a setter and a time, shared by everyone with response access

- **Parent / sub-features:** FRS-001. Children RFL-001.1 (the mark), RFL-001.2 (the triage view).
- **What it does:** Anyone who can read the responses can flag one for follow-up; the flag is shared workspace state with a who and a when, and the responses view filters by it.
- **Rules and edge cases:**
  - 1. The flag is one state, on or off, with no categories and no notes field, because a taxonomy here becomes a shadow task system; a note belongs in whatever the follow-up actually is.
  - 2. Setting and clearing record the member and the time, and the row's tooltip names both, because "someone is on it" and "who" are the two questions a shared mark must answer.
  - 3. The filter is one toggle in the responses view, and the flagged count shows on the form's row in the forms list, because a flag nobody trips over is a flag nobody clears.
  - 4. The respondent never sees the flag anywhere, including their submission lookup (52's family) and any receipt, because internal triage is internal.
  - 5. A flagged response that is deleted (the deletion family in 03's file) loses its flag with it; the audit log (PRM-040) has the deletion, and flags add no retention of their own.
  - 6. Exports (FRS-007, XLS-001) carry the flag as a column, because the triage state is response data the owner owns.
  - 7. Automations can read the flag as a condition (05's catalog gains it), because "flagged and unanswered after a week" is exactly the reminder a person would write by hand.
  - 8. Access follows the response itself: whoever can read responses can flag, because triage is reading with intent and splitting the permission makes a second class of reader nobody wants to manage.
  - 9. A test asserts a flag set by one member is visible with their name to another.
- **Data:** `form_responses.flagged_by`, `flagged_at` nullable pair (`new` columns, migration 094).
- **API and events:** `POST /api/forms/:id/responses/:rid/flag` and its delete (`new`); a `response.flagged` / `response.unflagged` event in the automation catalog (`new` entries).
- **UI:** the flag toggle on the response row and detail; the filter; the list count.
- **Repo placement:** the columns and route beside the response queries (`packages/core` forms lane, `new`); the toggle in `apps/web` (`new`).
- **Dependencies:** FRS-001, PRS-001; FRS-007, XLS-001; the automation catalog; PRM-040.
- **Acceptance:**
  - [ ] One shared state with who and when; the respondent never sees it.
  - [ ] Exports carry it; automations can read it; deletion takes it with the response.
- **Test plan:** a shared-visibility test; a respondent-blindness test; an export-column test.
- **Sources:** our design; the single-state mark follows ordinary shared-inbox practice.
- **Baseline:** [ ] verify the response row shape accepts the nullable pair without backfill cost.
- **Arabic and RTL:** the toggle label and tooltip localize; the tooltip names the setter in the member's display name as stored.

### RFL-002 Clearing the flag is the same small act, and nothing nags about old flags

- **Parent / sub-features:** RFL-001.
- **What it does:** Clearing is one tap by anyone with access, and the product never escalates, reminds or ages a flag on its own; aging is visible as the flag's date and nothing more.
- **Rules and edge cases:**
  - 1. Anyone with response access can clear anyone's flag, because the flag means "needs a look", not "mine", and reassignment theater belongs in a task tool.
  - 2. The flag's age shows as its date in the tooltip and the export, never as a color ramp or an overdue badge, because a form inbox is not a queue with promises.
  - 3. An owner who wants reminders builds one through the automation condition (RFL-001 rule 7), so nudging is a choice the workspace makes, not a default the product imposes.
- **Data:** none.
- **API and events:** none beyond RFL-001's.
- **UI:** the clear affordance is the same toggle.
- **Repo placement:** with RFL-001.
- **Dependencies:** RFL-001.
- **Acceptance:**
  - [ ] Clearing is peer-level; no automatic nagging exists anywhere.
- **Test plan:** a clear-permission test; a no-nag grep over the notification templates.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** no new surface beyond RFL-001's.
