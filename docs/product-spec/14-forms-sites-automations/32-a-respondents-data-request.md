# 14.32 A respondent's data request on a form

Header: repo read at branch head `76314cea` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the person who is not a member: a respondent who answered a form and later asks for their answers or for them to be gone. What the submitter is told is `03-form-publishing-and-responses.md` (FRS-006); withdrawing one's own response is `16-withdrawing-and-correcting-responses.md`; member data requests are `17-member-data-requests.md` in area 15 (DGL-001); retention is RET-001.

Read in the tree before writing:

- No response table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- DGL-001 owns requests from members about their accounts; a respondent is not a member, and this file states the different shape of the same obligation rather than borrowing the member flow.
- `16-withdrawing-and-correcting-responses.md` owns the respondent's own link-based withdrawal at submit time; this file owns the later, request-driven case, and states the boundary.

### RDR-001 The form tells the respondent how to ask, before they ever need to

- **Parent / sub-features:** root of 14.32. Children RDR-002 (the request), RDR-003 (answering it).
- **What it does:** Every published form states, in its stated place, that a respondent can ask the owner for their answers or their deletion, and how; the same statement rides the receipt where one is sent.
- **Rules and edge cases:**
  - 1. The form's privacy line (FRS-006) names the owner as the one to ask and states the two requests a respondent can make, see it and delete it, in the form's own language (MLT-001).
  - 2. The receipt email (RCP-002) carries the same line, so the respondent's own record of the response is also the pointer for acting on it.
  - 3. The platform's role is stated plainly in the line: the owner controls the response data, the platform provides the tools, and the line never promises the platform will act on the owner's behalf without them.
  - 4. Where the form collects no identifying field at all, the line says the honest thing: answers cannot be matched to a person, so deletion can only mean everything or nothing, and the owner is told the same on their side (RDR-003).
  - 5. A test renders the line on the form and the receipt in each language and asserts its three parts.
  - 6. A test renders the no-identifier variant on both sides.
- **Data:** none new.
- **API and events:** none; rendered text on existing surfaces. No new events.
- **UI:** the privacy line on the form and in the receipt.
- **Repo placement:** core `packages/core/src/forms/privacy-line.ts` (`new`), tests (`new`).
- **Dependencies:** FRS-006, MLT-001, RCP-002.
- **Acceptance:**
  - [ ] The line names the owner, the two requests and the platform's role.
  - [ ] The receipt carries the same line.
  - [ ] The no-identifier case is stated honestly on both sides.
- **Test plan:** a line test per language; a receipt test; a no-identifier test.
- **Sources:** our design.
- **Baseline:** `[ ]` no such line exists.
- **Arabic and RTL:** The line is translated per the form's languages.

### RDR-002 The request reaches the owner as a task, with the response found by what the respondent proves

- **Parent / sub-features:** RDR-001. Children RDR-002.1 (finding the response), RDR-002.2 (the task).
- **What it does:** A respondent's request, made through the stated route, becomes a task for the owner naming the response where it can be found, and the matching is by what the respondent can prove, not what they claim.
- **Rules and edge cases:**
  - 1. The stated route is a request form on the platform, linked from the privacy line, asking which form, when they answered, and the proof available: the response code (SRL-001), the receipt, or the identifying field's value.
  - 2. Matching uses the proof: a code or receipt finds the exact response; an identifying value finds candidates, and the owner confirms the match, because an email address proves receipt, not identity, and the task says so.
  - 3. Where nothing matches, the task says no response was found for the stated proof, and the respondent is told the same, never ghosted.
  - 4. The task carries the request kind, see or delete, the respondent's stated contact for the answer, and a stated due-by the owner is shown, with the privacy line's promise kept honest.
  - 5. The task is a task, not an email: it lives in the owner's list until done (RDR-003), and a reminder follows the stated due-by, because obligations that live in inboxes die in inboxes.
  - 6. A test requests with a code and asserts the exact-response task.
  - 7. A test requests with a value and asserts the candidate list with the confirm step.
  - 8. A test requests with no match and asserts both sides are told.
- **Data:** `respondent_requests(id, form_id, kind, proof JSON, state, created_at, due_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/forms/:id/data-request` (`new`). Events `form.data_request.received`.
- **UI:** the request form and the owner's task.
- **Repo placement:** core `packages/core/src/forms/data-requests.ts` (`new`), tests (`new`).
- **Dependencies:** RDR-001, SRL-001, FRS-002.
- **Acceptance:**
  - [ ] The route asks form, time and proof.
  - [ ] Code and receipt match exactly; values need owner confirmation, stated.
  - [ ] No match tells both sides.
  - [ ] The task carries kind, contact and a stated due-by.
  - [ ] The task lives in a list with reminders, not in mail.
- **Test plan:** an exact-match test; a candidate test; a no-match test; a reminder test.
- **Sources:** our design.
- **Baseline:** `[ ]` no request route exists.
- **Arabic and RTL:** The request form and task are translated.

### RDR-003 Answering means showing or deleting, with the act recorded and the respondent told

- **Parent / sub-features:** RDR-001. Children RDR-003.1 (the answer), RDR-003.2 (the record).
- **What it does:** The owner answers a request by producing the response or deleting it through the stated actions; both acts are recorded, and the respondent is told the outcome at their stated contact.
- **Rules and edge cases:**
  - 1. Answering a see request produces the response's data as a stated document to the respondent's contact, with the form named and the recorded time, matching what the inbox shows (FRS-002).
  - 2. Answering a delete request deletes the response through the response inbox's own delete path, with its confirmation, and the deletion follows the same retention rules (RET-001) as any deletion.
  - 3. Where the response is under a legal hold (SUS-001's family), the delete answer states the hold as the reason it cannot complete, because the honest answer to a blocked deletion is the block, not silence.
  - 4. Both answers record the act: the request closes with the outcome, the actor and the time, and the outcome goes to the respondent's stated contact, in the language the request used.
  - 5. The owner's list shows open and answered requests with their due-bys, and the counts appear nowhere in analytics (FAN-001), because a rights request is not a metric.
  - 6. A test answers see and asserts the document's content and delivery.
  - 7. A test answers delete and asserts the inbox deletion and the retention rule.
  - 8. A test answers delete under a hold and asserts the stated block.
  - 9. A test asserts the record and the respondent notification.
- **Data:** the request rows (RDR-002).
- **API and events:** `POST /api/forms/:id/data-request/:id/answer` (`new`). Events `form.data_request.answered`.
- **UI:** the answer actions and the request list.
- **Repo placement:** core `packages/core/src/forms/data-requests.ts` (`new`), tests (`new`).
- **Dependencies:** RDR-002, FRS-002, RET-001, FAN-001.
- **Acceptance:**
  - [ ] See produces the response's own data to the contact.
  - [ ] Delete uses the inbox path and its retention rules.
  - [ ] A hold blocks with the reason stated.
  - [ ] Both acts are recorded and the respondent is told.
  - [ ] Requests stay out of analytics.
- **Test plan:** a see test; a delete test; a hold test; a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` no answer flow exists.
- **Arabic and RTL:** The document and the outcome mail are translated.
