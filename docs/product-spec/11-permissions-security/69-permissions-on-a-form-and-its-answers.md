# 11.69 Permissions on a form and its answers

A form collects answers from people who may not be members. These entries say who can read a response and what a responder is told.

### PRM-730 A response is visible to the form owner

- **Parent / sub-features:** children PRM-731 (named answers), PRM-734 (export), PRM-739 (limits)
- **What it does:** A response belongs to the form, and the form's owner and its named reviewers can read it.
- **Rules and edge cases:**
  - 1. The response record holds the form id, the response, the submit time, and a responder reference.
  - 2. The owner sees every response, and a reviewer added to the form sees every response unless the form limits them.
  - 3. A responder who is a workspace member does not gain access to other responses by answering.
  - 4. A test asserts that a responder cannot list responses.
  - 5. The response is not an item and does not appear in the workspace item list.
  - 6. Deleting the form deletes its responses and records the count.
  - 7. A response is editable only by the responder and only before the form closes, and an edit is recorded with both versions.
- **Data:** the response record.
- **API and events:** the response event.
- **UI:** The response list for the owner and reviewers.
- **Repo placement:** `packages/core/src/forms/responses.ts` (new).
- **Dependencies:** PRM-010, PRM-731, PRM-734.
- **Acceptance:**
  - [ ] The record has four fields.
  - [ ] Owner and reviewers read responses.
  - [ ] Responders do not gain access.
  - [ ] The no listing test exists.
  - [ ] Responses are not items.
  - [ ] Form deletion removes responses with a count.
  - [ ] An edit keeps both versions.
- **Test plan:** a responder listing test, an edit test, a deletion test.
- **Sources:** our design.
- **Baseline:** `[ ]` no forms module exists.
- **Arabic and RTL:** The response list is Arabic and answers keep their own script.

### PRM-731 A form that can be answered without signing in

- **Parent / sub-features:** parent PRM-730
- **What it does:** An open form takes answers from anyone with the link, and the product says that the responder is not verified.
- **Rules and edge cases:**
  - 1. The form setting chooses one of three: members only, anyone with the link, anyone with the link and an address check.
  - 2. An open form records the submit time and an address if the responder supplied one, and no verified identity.
  - 3. The response list labels an unverified response as unverified, in the same place a verified one shows its address.
  - 4. A test asserts that an unverified response carries the label.
  - 5. The link can be revoked, which stops new responses and keeps existing ones.
  - 6. An address check sends a code to the address and records the check time, and the response is labelled verified by address.
  - 7. The limits say that a verified address is still not a verified person.
- **Data:** the form setting and the response label.
- **API and events:** none.
- **UI:** The label on each response.
- **Repo placement:** `packages/core/src/forms/responses.ts` (new).
- **Dependencies:** PRM-730, PRM-310, PRM-739.
- **Acceptance:**
  - [ ] Three settings exist.
  - [ ] An open response has no verified identity.
  - [ ] The unverified label is shown.
  - [ ] The label test exists.
  - [ ] Revoking the link stops new responses.
  - [ ] The address check is recorded.
  - [ ] The address is not a person limit is stated.
- **Test plan:** a setting test, a label test, a revocation test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The labels are short Arabic phrases.

### PRM-732 A form that asks for sensitive information

- **Parent / sub-features:** parent PRM-730; children PRM-017
- **What it does:** A form that asks for sensitive data is marked, and its responses get a shorter retention and a narrower reader set.
- **Rules and edge cases:**
  - 1. The owner marks the form as sensitive at creation, and the mark cannot be added later without a confirmation.
  - 2. A sensitive form's responses are readable by the owner and at most three named reviewers.
  - 3. The retention for a sensitive form defaults to 90 days and can be shortened, not extended past a year.
  - 4. A test asserts that a sensitive form refuses a fourth reviewer.
  - 5. The response export for a sensitive form is encrypted to a passphrase, per ENC-190.
  - 6. The form's public page states what the data is used for, from a field the owner fills, and the field is required.
  - 7. The limits say that the product does not judge whether a question is appropriate to ask.
- **Data:** the sensitivity mark and the purpose text.
- **API and events:** none.
- **UI:** The mark, the purpose field, and the reviewer list.
- **Repo placement:** `packages/core/src/forms/responses.ts` (new).
- **Dependencies:** PRM-017, PRM-730, ENC-190.
- **Acceptance:**
  - [ ] The mark is set at creation.
  - [ ] At most three reviewers.
  - [ ] Retention defaults to 90 days with a one year cap.
  - [ ] The fourth reviewer test exists.
  - [ ] The export is passphrase encrypted.
  - [ ] The purpose field is required.
  - [ ] The appropriateness limit is stated.
- **Test plan:** a reviewer cap test, a retention test, a purpose field test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The purpose text renders right to left.

### PRM-733 A responder asking for their answer to be removed

- **Parent / sub-features:** parent PRM-730; children PRM-017
- **What it does:** A responder can ask the owner to remove their response, and the request is a message the owner acts on rather than an automatic deletion.
- **Rules and edge cases:**
  - 1. The request names the response by a reference the responder received on submit.
  - 2. The owner removes the response or refuses, and the decision is recorded with the time.
  - 3. A removal deletes the response and keeps a count, and the record does not keep the answers.
  - 4. A test asserts that a removal leaves no answer text.
  - 5. A responder who did not keep the reference can still ask by address if they supplied one, and the owner matches it manually.
  - 6. The request does not oblige the owner, and the limits say the product does not arbitrate.
  - 7. A removal after the retention period is refused as already deleted.
- **Data:** the removal request and decision.
- **API and events:** none.
- **UI:** The request form and the owner's decision.
- **Repo placement:** `packages/core/src/forms/responses.ts` (new).
- **Dependencies:** PRM-017, PRM-730, PRM-739.
- **Acceptance:**
  - [ ] The request uses the submit reference.
  - [ ] The owner decides and the decision is recorded.
  - [ ] A removal leaves a count and no answers.
  - [ ] The no answer text test exists.
  - [ ] The address route exists.
  - [ ] The no obligation limit is stated.
  - [ ] A late request is refused as deleted.
- **Test plan:** a removal test, an address route test, a late request test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The request form is Arabic.

### PRM-734 Exporting responses

- **Parent / sub-features:** parent PRM-730
- **What it does:** An export is a separate right on the form, and the export record names the actor and the count.
- **Rules and edge cases:**
  - 1. The form owner can export responses, and a reviewer can only if the owner grants it.
  - 2. The export includes the answers and the labels, and no reviewer comments.
  - 3. The export is recorded with the actor, the count, and the time.
  - 4. A test asserts that a reviewer without the export right is refused.
  - 5. A sensitive form's export is passphrase encrypted (PRM-732).
  - 6. The export does not include responses removed before the export.
  - 7. The limits say that an exported file is outside the product's protection.
- **Data:** the export record.
- **API and events:** none.
- **UI:** The export action and its record.
- **Repo placement:** `packages/core/src/forms/responses.ts` (new).
- **Dependencies:** PRM-730, PRM-732, PRM-739.
- **Acceptance:**
  - [ ] Export is a separate right.
  - [ ] Answers and labels are included, comments are not.
  - [ ] The record has actor, count and time.
  - [ ] The reviewer refusal test exists.
  - [ ] Sensitive exports are encrypted.
  - [ ] Removed responses are excluded.
  - [ ] The outside protection limit is stated.
- **Test plan:** a right test, a contents test, an exclusion test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The export action is Arabic.

### PRM-735 A form in a workspace that is archived

- **Parent / sub-features:** parent PRM-730; children PRM-190
- **What it does:** Archiving closes a form to new responses and keeps the existing ones readable.
- **Rules and edge cases:**
  - 1. An archived workspace's forms stop accepting responses, and the link shows a closed message.
  - 2. Existing responses stay readable by the owner and reviewers.
  - 3. The retention clock keeps running in the archive, so responses still delete on schedule.
  - 4. A restore reopens the form only if the owner chooses, and the default is closed.
  - 5. A test asserts that a response submitted during the archive is refused.
  - 6. The archive screen states that forms are included and closed.
  - 7. A form whose responses are held by a legal hold keeps them past retention, and the archive screen shows the hold.
- **Data:** none new.
- **API and events:** the archive events.
- **UI:** The closed message and the archive line.
- **Repo placement:** `packages/core/src/forms/responses.ts` (new).
- **Dependencies:** PRM-190, PRM-330, PRM-730.
- **Acceptance:**
  - [ ] Forms close on archive.
  - [ ] Responses stay readable.
  - [ ] Retention keeps running.
  - [ ] Restore defaults to closed.
  - [ ] The refused submission test exists.
  - [ ] The archive line exists.
  - [ ] A hold keeps responses.
- **Test plan:** an archive test, a retention test, a hold test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The closed message is Arabic.

### PRM-736 A form that a person answers twice

- **Parent / sub-features:** parent PRM-730
- **What it does:** A form can allow one response per person or many, and the setting is stated before the first question.
- **Rules and edge cases:**
  - 1. The setting is one response per verified address, one per member, or many.
  - 2. Under one per address, a second submit from the same verified address is refused with a stated message.
  - 3. Under one per member, the check uses the account and not the address.
  - 4. Under many, the responses are separate and the list shows the count per responder where a reference exists.
  - 5. A test asserts that a second submit is refused under the one per address setting.
  - 6. The refusal does not reveal the earlier response or its answers.
  - 7. The limits say that an open form without an address check cannot enforce one response per person.
- **Data:** the response setting.
- **API and events:** none.
- **UI:** The setting and the refusal.
- **Repo placement:** `packages/core/src/forms/responses.ts` (new).
- **Dependencies:** PRM-730, PRM-731, PRM-739.
- **Acceptance:**
  - [ ] Three settings exist.
  - [ ] The address check enforces one per address.
  - [ ] The member check uses the account.
  - [ ] Many keeps separate responses with counts.
  - [ ] The second submit test exists.
  - [ ] The refusal reveals nothing.
  - [ ] The open form limit is stated.
- **Test plan:** a setting test per value, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The setting labels are short Arabic phrases.

### PRM-737 A form used by an integration

- **Parent / sub-features:** parent PRM-730; children PRM-630
- **What it does:** An integration can read responses only with the response read scope, and its reads are counted against its budget.
- **Rules and edge cases:**
  - 1. The response read scope is separate from the item read scope.
  - 2. The connection record lists the forms whose responses it may read.
  - 3. Each read is counted against the connection's budget (PRM-635).
  - 4. A test asserts that a connection without the scope is refused.
  - 5. A form not on the connection's list is refused even with the scope.
  - 6. When the installer leaves, the connection suspends and response reads stop (PRM-631).
  - 7. The limits say that a connection with the scope can read every answer on its listed forms, and the list is the control.
- **Data:** the form list on the connection.
- **API and events:** none.
- **UI:** The list on the connection.
- **Repo placement:** `packages/core/src/forms/responses.ts` (new).
- **Dependencies:** PRM-630, PRM-635, PRM-730.
- **Acceptance:**
  - [ ] The scope is separate.
  - [ ] The form list is required.
  - [ ] Reads count against the budget.
  - [ ] The no scope refusal test exists.
  - [ ] An unlisted form is refused.
  - [ ] Suspension stops reads.
  - [ ] The list control limit is stated.
- **Test plan:** a scope test, a list test, a suspension test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list labels are Arabic.

### PRM-738 The record of a form

- **Parent / sub-features:** parent PRM-730; children PRM-040
- **What it does:** The form records its setting changes, its reviewer changes, and its exports, and not who read a response.
- **Rules and edge cases:**
  - 1. The record covers creation, setting changes, reviewer changes, exports, and deletion.
  - 2. A read of a response is not recorded, matching the read rule (PRM-668).
  - 3. A sensitive form's record is readable by the owner only.
  - 4. A test asserts that no read of a response produces an audit row.
  - 5. The record holds no answer text.
  - 6. The record is kept with the account audit retention, which may outlive the form.
  - 7. The limits say that the record shows a form existed and not what it collected.
- **Data:** the audit rows.
- **API and events:** the audit class.
- **UI:** The form history.
- **Repo placement:** `packages/core/src/forms/responses.ts` (new).
- **Dependencies:** PRM-040, PRM-668, PRM-730.
- **Acceptance:**
  - [ ] Five kinds of change are recorded.
  - [ ] Reads are not recorded.
  - [ ] A sensitive form's record is owner only.
  - [ ] The no read row test exists.
  - [ ] No answer text in rows.
  - [ ] Retention applies.
  - [ ] The existence limit is stated.
- **Test plan:** an audit test, a read absence test, a retention test.
- **Sources:** our design.
- **Baseline:** `[ ]` no form audit class exists.
- **Arabic and RTL:** The history is Arabic.

### PRM-739 What a form cannot promise

- **Parent / sub-features:** parent PRM-730
- **What it does:** The limits are stated, because a form looks like a controlled collection and an open link is not.
- **Rules and edge cases:**
  - 1. It cannot verify a responder's identity beyond an address check.
  - 2. It cannot enforce one response per person on an open form without an address check.
  - 3. It cannot stop a responder copying their own answer, and it cannot recall it once submitted.
  - 4. It cannot prevent an owner reading answers in a way the responder would object to, and the purpose text is the only statement.
  - 5. It cannot keep a sensitive answer out of an export the owner makes.
  - 6. It cannot judge whether a question is appropriate to ask.
  - 7. Nothing here weakens a permission check, and a conflict between an open form and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the forms help.
- **Repo placement:** `packages/core/src/forms/responses.ts` (new).
- **Dependencies:** PRM-730, PRM-731, PRM-734.
- **Acceptance:**
  - [ ] The identity limit is stated.
  - [ ] The one response limit is stated.
  - [ ] The copy limit is stated.
  - [ ] The owner reading limit is stated.
  - [ ] The export limit is stated.
  - [ ] The appropriateness limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
