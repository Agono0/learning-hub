# 14.28 A receipt email for the respondent

Header: repo read at branch head `d3508459` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns emailing the respondent a copy of what they submitted: when it is offered, what it contains, and how it stays out of the spam folder and the privacy hole. What the submitter is told is `03-form-publishing-and-responses.md` (FRS-006); owner notifications are FRS-003; the confirmation page is `26-the-confirmation-page-after-submit.md` (THX-001).

Read in the tree before writing:

- No response or mail table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- FRS-006 owns what the submitter is told at submit time; the receipt is the same facts by email, and this file states the differences an email forces, not the facts again.
- FRS-003 owns telling the owner a response arrived; the respondent receipt is a separate mail to a separate person, and the two never share a template or a recipient list.

### RCP-001 The receipt is offered, never assumed, and only where the form collects an address

- **Parent / sub-features:** root of 14.28. Children RCP-002 (what the receipt contains), RCP-003 (deliverability and privacy).
- **What it does:** Where the form has an email field, the owner can offer to send the respondent a copy of their response; the respondent opts in at submit, and the offer states what will arrive.
- **Rules and edge cases:**
  - 1. The feature is off by default and on per form; the owner picks which email field receives the receipt, and forms without an email field cannot turn it on, with the setting saying why.
  - 2. At submit the respondent sees a stated checkbox, off by default, saying a copy will be mailed to the address they entered; pre-ticking it is not allowed, and the entry states that as a rule, not a style choice.
  - 3. The receipt goes only to the address in that submission, never to an address from a previous one, and never to any other field, so a mistyped address mails exactly one stranger nothing.
  - 4. The mail is sent once per submission, after the response is recorded (FRS-004), and a send failure is retried on the stated schedule and then recorded as failed, visible to the owner, never silently dropped.
  - 5. The offer text is per language where the form is translated (MLT-001), and the receipt mail follows the response's language.
  - 6. A test submits with the box unticked and asserts no mail; with it ticked and asserts exactly one.
  - 7. A test fails a send and asserts the retry schedule and the owner-visible failure.
  - 8. A test turns the feature on for a form with no email field and asserts the refusal and the reason.
- **Data:** the response's receipt state (`new` columns), migration number placeholder.
- **API and events:** part of the submit route. Events `form.receipt.sent`, `form.receipt.failed`.
- **UI:** the setting and the checkbox with its text.
- **Repo placement:** core `packages/core/src/forms/receipts.ts` (`new`), worker sender (`new`), tests (`new`).
- **Dependencies:** FRS-004, FRS-006, MLT-001, MLT-002.
- **Acceptance:**
  - [ ] Off by default, per form, needs an email field.
  - [ ] The checkbox is unticked by default, stated as a rule.
  - [ ] The mail goes only to that submission's address.
  - [ ] One send per submission, retried then visibly failed.
  - [ ] Offer and mail follow the response's language.
- **Test plan:** an opt-in test; a single-send test; a retry test; a no-field test.
- **Sources:** our design.
- **Baseline:** `[ ]` no receipt exists.
- **Arabic and RTL:** The offer and mail are translated; the mail mirrors per the response's language.

### RCP-002 The receipt carries the answers as submitted, the facts, and no way to reply into the form

- **Parent / sub-features:** RCP-001. Children RCP-002.1 (the content), RCP-002.2 (the boundaries).
- **What it does:** The receipt shows the response exactly as recorded, with the form's name, the time and the code where one exists, and it is a record, not a channel back into the form.
- **Rules and edge cases:**
  - 1. The mail lists each answered question and the answer as recorded, in the response's language, with the form's name, the recorded time and the response code (SRL-001) where codes are on, matching the confirmation page's facts (THX-001).
  - 2. File uploads appear as their filenames, never as attachments, and the mail says the files themselves stay with the form's owner, because a receipt that re-delivers uploads is an exfiltration path with a stamp on it.
  - 3. The mail is from a stated no-reply identity, and it says replies are not read; corrections, where allowed, are linked to their own flow (16-withdrawing-and-correcting-responses), never to "just reply".
  - 4. The mail carries no tracking pixel and no open or click analytics, and the entry states that as a rule, because a receipt is the respondent's record, not the owner's funnel.
  - 5. The mail includes one line on who runs the form and where their privacy statement sits (FRS-006), so the record explains itself when it is forwarded.
  - 6. A test asserts the mail's content equals the recorded response, filenames only for uploads.
  - 7. A test replies to the receipt and asserts nothing is read or recorded.
  - 8. A test inspects the mail and asserts no pixel and no tracked link.
- **Data:** none new.
- **API and events:** part of RCP-001's sender. No new events.
- **UI:** the mail template.
- **Repo placement:** core `packages/core/src/forms/receipts.ts` (`new`), tests (`new`).
- **Dependencies:** RCP-001, THX-001, SRL-001, FRS-006.
- **Acceptance:**
  - [ ] The content matches the recorded response.
  - [ ] Uploads are filenames only, with the reason stated.
  - [ ] No-reply, with corrections linked to their own flow.
  - [ ] No pixel and no tracked links, stated.
  - [ ] The operator and privacy line is present.
- **Test plan:** a content-parity test; a no-attachment test; a reply test; a no-tracking test.
- **Sources:** our design.
- **Baseline:** `[ ]` no receipt template exists.
- **Arabic and RTL:** The mail mirrors; filenames keep their own script.

### RCP-003 The address is used for the receipt and nothing else, and the mail behaves like mail

- **Parent / sub-features:** RCP-001. Children RCP-003.1 (the use limit), RCP-003.2 (deliverability).
- **What it does:** The address a receipt goes to is used for that receipt only; the mail itself carries the headers and the unsubscribe-free shape a transactional record should, and a bounce is recorded honestly.
- **Rules and edge cases:**
  - 1. The address is stored only as part of the response it came with, used for the receipt and, where corrections are on, the correction flow, and for nothing else: no list, no marketing, no cross-form reuse, and the entry states that as a rule.
  - 2. The mail is transactional: it carries no unsubscribe link because it is a record of an act the respondent just took, and it never joins any digest or campaign path, stated plainly.
  - 3. A bounce or a complaint marks the response's receipt state as failed with the reason, visible to the owner, and no retry storm follows a hard bounce.
  - 4. A respondent who asks to be left alone is handled through the member-data request path (DGL-001) against the response itself, not through a mail preference, because the receipt creates no subscription to manage.
  - 5. The sending identity and its domain follow the platform's mail configuration, authenticated as such, so the receipt does not read as a forgery of the form owner's own domain.
  - 6. A test asserts the address appears in no list, digest or other form's path.
  - 7. A test hard-bounces and asserts the failed state with no retry storm.
  - 8. A test inspects the headers and asserts the authenticated platform identity.
- **Data:** the receipt state (RCP-001).
- **API and events:** part of the sender. Events `form.receipt.bounced`.
- **UI:** the failed state on the response row.
- **Repo placement:** core `packages/core/src/forms/receipts.ts` (`new`), tests (`new`).
- **Dependencies:** RCP-001, RCP-002, DGL-001.
- **Acceptance:**
  - [ ] The address is used for the receipt and the correction flow only.
  - [ ] Transactional shape, no unsubscribe, no digest, stated.
  - [ ] Bounces mark the response visibly, with no storm.
  - [ ] Leaving-alone requests route through the data path.
  - [ ] The identity is authenticated as the platform's.
- **Test plan:** a use-limit test; a bounce test; a header test.
- **Sources:** our design.
- **Baseline:** `[ ]` no use limit exists.
- **Arabic and RTL:** The failed-state line is translated.
