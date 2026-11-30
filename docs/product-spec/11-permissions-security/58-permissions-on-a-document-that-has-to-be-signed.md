# 11.58 Permissions on a document that has to be signed

A signature request moves a document through people. These entries say who may sign, what order applies, and what the finished document gives away.

### PRM-620 A signature request is its own permission set

- **Parent / sub-features:** children PRM-621 (signer identity), PRM-624 (order), PRM-629 (limits)
- **What it does:** The request names signers and viewers, and those roles are narrower than the item's share roles.
- **Rules and edge cases:**
  - 1. The request has three roles: signer, viewer, and copy recipient, and a person can hold only one per request.
  - 2. A signer can read the document and add their own fields, and cannot edit the document body.
  - 3. A viewer can read and cannot sign, and a copy recipient receives the finished file and nothing during the flow.
  - 4. The request's roles are checked on every step and are independent of the item's share list, which may be wider.
  - 5. A person who has item edit rights does not become a signer, and the request must name them explicitly.
  - 6. Removing a signer before they sign cancels their step and is recorded with the actor and time.
  - 7. A test asserts that a viewer cannot call the sign action, and that a signer cannot call the edit action.
- **Data:** request roles per person.
- **API and events:** the request create call.
- **UI:** The role list on the request.
- **Repo placement:** `packages/core/src/signing/request.ts` (new).
- **Dependencies:** PRM-010, PRM-621, PRM-624.
- **Acceptance:**
  - [ ] Three roles, one per person.
  - [ ] A signer reads and adds fields only.
  - [ ] A viewer reads only.
  - [ ] A copy recipient gets the finished file only.
  - [ ] Roles are independent of the share list.
  - [ ] Removal cancels a step and is recorded.
  - [ ] The cross role refusal test exists.
- **Test plan:** a role matrix test, an edit refusal test, a removal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no signing module exists.
- **Arabic and RTL:** Role labels are short Arabic words and the document keeps its own layout direction.

### PRM-621 A signer is identified before the fields open

- **Parent / sub-features:** parent PRM-620
- **What it does:** A signer proves control of the address the request was sent to before seeing the signing fields, so a forwarded link cannot be signed.
- **Rules and edge cases:**
  - 1. The signer must complete a step up check on the address the request named, and a link alone is not enough (PRM-310).
  - 2. The check is a code sent to that address, and it expires in ten minutes.
  - 3. A forwarded link opened by a different person fails the address check, and the failure is recorded as a failed attempt.
  - 4. Three failed attempts on one request lock the signer step for one hour and notify the requester.
  - 5. The signer sees the document before the check, with fields disabled, so they can confirm it is the right document.
  - 6. The identity used is the address on the request, and a person signed in with another account cannot sign until they confirm the address.
  - 7. A test asserts that no field can be filled before the address check succeeds.
- **Data:** the verification attempt record.
- **API and events:** none.
- **UI:** The check screen before the fields.
- **Repo placement:** `packages/core/src/signing/identity.ts` (new).
- **Dependencies:** PRM-310, PRM-620, PRM-629.
- **Acceptance:**
  - [ ] The address check precedes the fields.
  - [ ] The code expires in ten minutes.
  - [ ] A forwarded link fails and is recorded.
  - [ ] Three failures lock for an hour and notify.
  - [ ] The document is readable before the check.
  - [ ] The signed in account cannot substitute for the address.
  - [ ] The field gate test exists.
- **Test plan:** a forwarded link test, a lockout test, a gate test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The check screen is Arabic and the address stays in Latin characters.

### PRM-622 A signer who declines

- **Parent / sub-features:** parent PRM-620
- **What it does:** A decline stops that step and tells the requester, and the document is not marked as signed by anyone.
- **Rules and edge cases:**
  - 1. A signer can decline with an optional short reason, and the reason is shown to the requester only.
  - 2. A decline ends the request when the order is sequential, and ends only that signer's step when the order is parallel.
  - 3. The requester is notified with the signer's name and the reason if one was given.
  - 4. A declined document keeps any signatures already collected, and the status says declined rather than signed.
  - 5. A decline cannot be undone, and a new request is needed to try again.
  - 6. The decline reason has a 500 character limit and is not sent to other signers.
  - 7. A test asserts that a declined request never produces a completed file.
- **Data:** the decline reason and time.
- **API and events:** the decline event.
- **UI:** The decline form and the requester notice.
- **Repo placement:** `packages/core/src/signing/request.ts` (new).
- **Dependencies:** PRM-620, PRM-624, PRM-014.
- **Acceptance:**
  - [ ] The reason is optional and shown to the requester only.
  - [ ] Sequential and parallel behave as stated.
  - [ ] The notice names the signer.
  - [ ] Collected signatures are kept.
  - [ ] A decline is final.
  - [ ] The 500 character limit applies.
  - [ ] The no completed file test exists.
- **Test plan:** a decline test per order, a notice test, a character limit test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The decline form is Arabic with a right to left text area.

### PRM-623 Fields a signer can place

- **Parent / sub-features:** parent PRM-620; children PRM-625
- **What it does:** The requester places fields and the signer fills them, and a signer cannot add a field the requester did not place.
- **Rules and edge cases:**
  - 1. The requester places signature, initial, date, text, and checkbox fields on the document.
  - 2. A signer fills only the fields assigned to them, and fields for other signers are visible but locked.
  - 3. A signer cannot add, move, or delete a field, and the product does not offer a free placement mode.
  - 4. A required field blocks completion, and an optional text field does not.
  - 5. A date field defaults to the signing date and can be changed by the signer within one year either way.
  - 6. A field placement is stored as a page, an x and y in page units, and a size, so it renders the same on every device.
  - 7. A test asserts that a field placed outside the page bounds is refused at placement time.
- **Data:** field placement and assignment.
- **API and events:** none.
- **UI:** The placement view for the requester and the fill view for the signer.
- **Repo placement:** `packages/core/src/signing/fields.ts` (new).
- **Dependencies:** PRM-620, PRM-625, PRM-621.
- **Acceptance:**
  - [ ] Five field types exist.
  - [ ] A signer fills only their fields.
  - [ ] Other fields are visible and locked.
  - [ ] No free placement for a signer.
  - [ ] Required blocks completion.
  - [ ] The date default and range are stated.
  - [ ] The out of bounds refusal test exists.
- **Test plan:** a field matrix test, a bounds test, a date range test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Field labels are Arabic and the document layout is not mirrored by the client.

### PRM-624 Signing order

- **Parent / sub-features:** parent PRM-620
- **What it does:** A request is sequential or parallel, and the order is fixed when the request is sent rather than changed mid flow.
- **Rules and edge cases:**
  - 1. Sequential means each signer is invited when the previous one signs, and parallel means all are invited at once.
  - 2. The order is chosen at creation and cannot change after the first signature, and a change before that cancels and recreates the request.
  - 3. In a sequential request, a later signer who opens the link early sees that their turn has not started.
  - 4. The requester can see which step is current and who is waiting.
  - 5. A step that has not started has no expiry, and a step that has started expires after 14 days with a reminder at day 3 and day 10.
  - 6. A test asserts that a later signer in a sequential request cannot fill fields before their turn.
  - 7. The order is stored as a list of positions, and a person cannot appear twice.
- **Data:** the order list and step states.
- **API and events:** the step start event.
- **UI:** The step tracker.
- **Repo placement:** `packages/core/src/signing/request.ts` (new).
- **Dependencies:** PRM-620, PRM-622, PRM-623.
- **Acceptance:**
  - [ ] Sequential and parallel are defined.
  - [ ] The order is fixed after the first signature.
  - [ ] An early opener sees turn not started.
  - [ ] The requester sees the current step.
  - [ ] Expiry applies to started steps only, with two reminders.
  - [ ] The turn gate test exists.
  - [ ] A person cannot appear twice.
- **Test plan:** an order test per mode, a reminder test, a duplicate person test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The tracker is Arabic and names keep their own script.

### PRM-625 The completed file

- **Parent / sub-features:** parent PRM-620; children PRM-626
- **What it does:** The finished file carries a signature record on a page of its own, and every recipient gets the same file.
- **Rules and edge cases:**
  - 1. The completed file is a PDF with the filled fields flattened and a record page appended.
  - 2. The record page lists each signer, the address used, the time, and a digest of the signed content.
  - 3. The record page states that the digest covers the document as signed, and gives the algorithm used.
  - 4. Every recipient gets the identical file, byte for byte, and the file hash is shown in the request.
  - 5. The completed file is scanned like any upload before it is served (PRM-590).
  - 6. A recipient can verify the file hash against the request page without an account.
  - 7. A test asserts that two recipients downloading the same completed request get identical bytes.
- **Data:** the signature record and the file hash.
- **API and events:** the completion event.
- **UI:** The record page and the hash on the request.
- **Repo placement:** `packages/core/src/signing/completion.ts` (new).
- **Dependencies:** PRM-620, PRM-626, PRM-590.
- **Acceptance:**
  - [ ] Fields are flattened and a record page is appended.
  - [ ] The record lists signers, addresses, times and digest.
  - [ ] The algorithm is named.
  - [ ] All recipients get identical bytes.
  - [ ] The file is scanned before serving.
  - [ ] The hash can be checked without an account.
  - [ ] The identical bytes test exists.
- **Test plan:** a completion test, a byte identity test, a hash page test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The record page is Arabic with addresses in Latin characters.

### PRM-626 Who can read the audit trail of a request

- **Parent / sub-features:** parent PRM-620; children PRM-040
- **What it does:** The requester and the workspace admins can read the trail, and signers see only their own step.
- **Rules and edge cases:**
  - 1. The requester sees every step with times and outcomes.
  - 2. A signer sees their own step and the overall status, and not the other signers' addresses.
  - 3. A workspace admin sees the full trail, because the request may concern a contract the workspace must keep.
  - 4. A copy recipient sees the status only, and no trail.
  - 5. The trail records failed address checks and lockouts, since those are the security relevant events.
  - 6. The trail is exportable by the requester as a text file, and the export is audited (PRM-510).
  - 7. A test asserts that a signer's view omits other signers' addresses.
- **Data:** the trail per role.
- **API and events:** none.
- **UI:** The trail view per role.
- **Repo placement:** `packages/core/src/signing/request.ts` (new).
- **Dependencies:** PRM-040, PRM-620, PRM-510.
- **Acceptance:**
  - [ ] The requester sees all steps.
  - [ ] A signer sees their own step only.
  - [ ] An admin sees the full trail.
  - [ ] A copy recipient sees status only.
  - [ ] Failures and lockouts are recorded.
  - [ ] The export is audited.
  - [ ] The address omission test exists.
- **Test plan:** a per role view test, an export test, a failure record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The trail is Arabic and addresses stay in Latin characters.

### PRM-627 A request sent to an address outside the workspace

- **Parent / sub-features:** parent PRM-620; children PRM-110
- **What it does:** An external signer gets the narrowest access that lets them sign, and nothing else in the workspace.
- **Rules and edge cases:**
  - 1. The external signer gets access to the request and the document only, and no workspace membership.
  - 2. Their access ends when the request completes, declines, or expires.
  - 3. They cannot browse the folder the document lives in, and a link to the folder does not work for them.
  - 4. Their access is listed on the item's share list as a signing grant, distinct from a guest (PRM-110).
  - 5. A workspace policy can refuse external signers, and then the request is refused at creation with the reason.
  - 6. The external signer's activity is audited under the request, not under the workspace.
  - 7. A test asserts that an external signer cannot list the folder after signing.
- **Data:** the signing grant.
- **API and events:** none.
- **UI:** The signing grant on the share list.
- **Repo placement:** `packages/core/src/signing/request.ts` (new).
- **Dependencies:** PRM-110, PRM-620, PRM-100.
- **Acceptance:**
  - [ ] Access is limited to the request and document.
  - [ ] It ends on completion, decline or expiry.
  - [ ] No folder browsing.
  - [ ] It appears as a signing grant.
  - [ ] The policy refusal exists.
  - [ ] Auditing is under the request.
  - [ ] The folder list test exists.
- **Test plan:** an external signer test, an access end test, a policy test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The grant label is Arabic.

### PRM-628 A request for a document the requester cannot read

- **Parent / sub-features:** parent PRM-620
- **What it does:** A requester must be able to read the document they send, and a request never becomes a way to pass along a file the sender could not open.
- **Rules and edge cases:**
  - 1. The create call checks the requester's read access and refuses with a stated reason when it is missing.
  - 2. The check is on the document at the time of sending, and losing access later does not cancel the request.
  - 3. A requester who loses access can still see the request status and cannot download the completed file.
  - 4. An admin can take over a request when the requester leaves, and the takeover is recorded (PRM-013).
  - 5. A test asserts that a requester without read access cannot create a request.
  - 6. The refusal names the missing access and not the document's owner.
  - 7. A request created by a service account needs a named person as the responsible owner, so a takeover is possible.
- **Data:** the responsible owner on the request.
- **API and events:** none.
- **UI:** The refusal and the responsible owner field.
- **Repo placement:** `packages/core/src/signing/request.ts` (new).
- **Dependencies:** PRM-010, PRM-013, PRM-620.
- **Acceptance:**
  - [ ] Read access is checked at send.
  - [ ] Losing access later does not cancel.
  - [ ] Status stays visible and the file does not.
  - [ ] Admin takeover is possible and recorded.
  - [ ] The no read refusal test exists.
  - [ ] The refusal names access only.
  - [ ] A service account request has a person owner.
- **Test plan:** a refusal test, a takeover test, a service account test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is one Arabic sentence.

### PRM-629 What a signature request cannot promise

- **Parent / sub-features:** parent PRM-620
- **What it does:** The limits are stated, because a signature sounds legally conclusive and the product is not a notary.
- **Rules and edge cases:**
  - 1. It cannot prove the person behind an address, only control of that address at that time.
  - 2. It cannot replace a witness, a notary, or a jurisdiction's own formalities, and the help says so once.
  - 3. It cannot stop a signer from signing under pressure or without reading.
  - 4. It cannot keep a signer from downloading the document before signing, when download is allowed by policy.
  - 5. It cannot undo a signature, and a correction is a new request.
  - 6. It cannot guarantee that an address belongs to the intended person, and a wrong address is the requester's error.
  - 7. Nothing here weakens a permission check, and a conflict between a smoother flow and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the signing help.
- **Repo placement:** `packages/core/src/signing/request.ts` (new).
- **Dependencies:** PRM-620, PRM-621, PRM-625.
- **Acceptance:**
  - [ ] The address control limit is stated.
  - [ ] The notary limit is stated once.
  - [ ] The pressure limit is stated.
  - [ ] The download limit is stated.
  - [ ] The no undo limit is stated.
  - [ ] The wrong address limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
