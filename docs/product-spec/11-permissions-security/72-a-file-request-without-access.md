# 11.72 A file request without access

Sometimes the point is to get a file from someone who should not see the folder. These entries say what a request gives and what it withholds.

### PRM-760 A request grants upload and nothing else

- **Parent / sub-features:** children PRM-761 (scope), PRM-766 (withdrawal), PRM-769 (limits)
- **What it does:** A file request lets a named person put one file into a folder without reading anything already there.
- **Rules and edge cases:**
  - 1. The request carries the folder, the requester, the recipient, an optional due time, and the upload scope.
  - 2. The upload scope allows create in that folder and denies read, list, update and delete.
  - 3. The recipient cannot see the folder's name or its other items, and the upload screen names only the request.
  - 4. A test asserts that a request recipient listing the folder returns nothing.
  - 5. The uploaded file appears in the folder with the recipient as its uploader and the requester as its owner.
  - 6. The recipient can replace their own upload until the due time, and replacement is a new version (PRM-380).
  - 7. The limits say that the recipient may recognise the folder from the request text, and the request text is the requester's words.
- **Data:** the request row with its scope.
- **API and events:** the request created event.
- **UI:** The upload screen naming only the request.
- **Repo placement:** `packages/core/src/permissions/request.ts` (new).
- **Dependencies:** PRM-010, PRM-030, PRM-380.
- **Acceptance:**
  - [ ] The request carries folder, people, due time and scope.
  - [ ] Only create is allowed.
  - [ ] The folder name and items are hidden.
  - [ ] The listing test exists.
  - [ ] Uploader and owner are set.
  - [ ] Replacement is a new version.
  - [ ] The recognition limit is stated.
- **Test plan:** a scope test, a listing test, an upload test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` lists `PERMISSION_IDS` with no upload only grant.
- **Arabic and RTL:** The upload screen is Arabic and the file name keeps its direction.

### PRM-761 Who can be asked

- **Parent / sub-features:** parent PRM-760
- **What it does:** A request goes to a named person or to a link, and a link request is bounded by expiry and a count.
- **Rules and edge cases:**
  - 1. A named request needs an address, and an address outside the workspace is allowed with the outside warning (PRM-742).
  - 2. A link request needs an expiry of at most 30 days and a count of at most 50 uploads, and both are required.
  - 3. A link request cannot be created with neither limit, and the form refuses with a stated error.
  - 4. A test asserts that a link request without an expiry is refused.
  - 5. A link request shows the requester's name and the request text to anyone who opens it, so the text is shown in a preview before creation.
  - 6. A named request expires in 90 days if nobody uploads, and the requester gets one notice.
  - 7. The limits say that a link can be forwarded, so the count is a bound on uploads and not on who uploads.
- **Data:** the expiry and count on a link request.
- **API and events:** none.
- **UI:** The form with both limits.
- **Repo placement:** `packages/core/src/permissions/request.ts` (new).
- **Dependencies:** PRM-760, PRM-742, PRM-029.
- **Acceptance:**
  - [ ] Named requests accept outside addresses with a warning.
  - [ ] A link needs an expiry and a count.
  - [ ] Neither limit is refused.
  - [ ] The refusal test exists.
  - [ ] The text is previewed before creation.
  - [ ] A named request expires in 90 days.
  - [ ] The forwarding limit is stated.
- **Test plan:** a link limit test, a refusal test, an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The form and the preview are Arabic.

### PRM-762 A request for a file the recipient already has

- **Parent / sub-features:** parent PRM-760
- **What it does:** The product tells the requester when the recipient already has access to a copy, so a request does not become a duplicate.
- **Rules and edge cases:**
  - 1. The request screen checks the recipient's existing shares for a file with the same name and size, and shows one line when it finds one.
  - 2. The line names the file and the date it was shared, and offers to use that file instead of a request.
  - 3. The check does not reveal a file the requester cannot see, so it runs over files the requester can read.
  - 4. A test asserts that no suggestion appears for a file the requester cannot read.
  - 5. Using the existing file opens its share settings rather than the request form.
  - 6. The suggestion is a hint and never blocks the request.
  - 7. The limits say that a matching name and size is a guess and not a proof that the files are the same.
- **Data:** none.
- **API and events:** none.
- **UI:** The suggestion line.
- **Repo placement:** `packages/core/src/permissions/request.ts` (new).
- **Dependencies:** PRM-760, PRM-040, PRM-010.
- **Acceptance:**
  - [ ] The check runs over readable files only.
  - [ ] The line names file and date.
  - [ ] It offers the existing file.
  - [ ] The no suggestion test exists.
  - [ ] Using it opens share settings.
  - [ ] It never blocks.
  - [ ] The guess limit is stated.
- **Test plan:** a suggestion test, a hidden file test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-763 A file uploaded to a request is checked

- **Parent / sub-features:** parent PRM-760; children PRM-590
- **What it does:** An upload to a request goes through the same scanning gate as any upload, and the recipient is told the file is waiting rather than accepted.
- **Rules and edge cases:**
  - 1. The file is held until scanned (PRM-590) and the requester sees it as pending.
  - 2. The recipient sees one line saying the upload was received, without a scan result.
  - 3. A file that fails the scan is removed and the requester is told, and the recipient is told the upload did not complete.
  - 4. A test asserts that a pending upload is not readable by the requester.
  - 5. The scan runs on the stored bytes and not on the request metadata.
  - 6. A file that fails does not count against the link's upload count, so a failure does not use up an attempt.
  - 7. The limits say that a clean scan is not a promise about the content's meaning.
- **Data:** the scan state on the upload.
- **API and events:** the upload held event.
- **UI:** The pending state and the one line.
- **Repo placement:** `packages/core/src/permissions/request.ts` (new).
- **Dependencies:** PRM-760, PRM-590, PRM-380.
- **Acceptance:**
  - [ ] Uploads are held until scanned.
  - [ ] The recipient gets one line.
  - [ ] A failed file is removed and both sides are told.
  - [ ] The pending test exists.
  - [ ] The scan reads stored bytes.
  - [ ] A failure does not use a count.
  - [ ] The scan limit is stated.
- **Test plan:** a pending test, a failure test, a count test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Both messages are Arabic.

### PRM-764 Who sees an upload to a request

- **Parent / sub-features:** parent PRM-760
- **What it does:** The uploaded file belongs to the folder's owner, and the recipient keeps no access to it after upload.
- **Rules and edge cases:**
  - 1. The file's owner is the folder's owner and its uploader is recorded.
  - 2. The recipient has no share on the uploaded file, so they cannot read it after the upload completes.
  - 3. The upload screen says so in one line before the upload starts, so the recipient is not surprised.
  - 4. A test asserts that a recipient cannot read the file after uploading it.
  - 5. The recipient can replace their upload until the due time, which is a write to their own upload and not a read of the folder.
  - 6. The recipient's name appears on the file's activity, so the owner knows who sent it.
  - 7. The limits say that the recipient had the file on their device and can keep a copy.
- **Data:** the owner and uploader fields.
- **API and events:** none.
- **UI:** The one line before upload.
- **Repo placement:** `packages/core/src/permissions/request.ts` (new).
- **Dependencies:** PRM-760, PRM-040, PRM-380.
- **Acceptance:**
  - [ ] The owner is the folder owner.
  - [ ] The recipient keeps no share.
  - [ ] The line appears before upload.
  - [ ] The post upload read test exists.
  - [ ] Replacement is allowed until due.
  - [ ] The uploader is on the activity.
  - [ ] The device copy limit is stated.
- **Test plan:** an ownership test, a read test, a replacement test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-765 A request sent to the wrong person

- **Parent / sub-features:** parent PRM-760
- **What it does:** A request can be cancelled, and cancelling ends the upload scope at once.
- **Rules and edge cases:**
  - 1. Cancelling removes the request and its scope, and the upload screen shows the request has ended.
  - 2. A file already uploaded stays, since it is in the folder and the request did not own it.
  - 3. The recipient is not notified of the cancellation, per PRM-614.
  - 4. A test asserts that a cancelled request refuses an upload.
  - 5. The cancellation is recorded with the actor and the time.
  - 6. A link request cancelled invalidates the link at once, and the link shows the ended message.
  - 7. The limits say that a recipient who already opened the link may have the text, and cancelling cannot take that back.
- **Data:** the cancelled state.
- **API and events:** the request cancelled event.
- **UI:** The ended message.
- **Repo placement:** `packages/core/src/permissions/request.ts` (new).
- **Dependencies:** PRM-760, PRM-614, PRM-740.
- **Acceptance:**
  - [ ] Cancelling removes the scope.
  - [ ] Uploaded files stay.
  - [ ] No notice is sent.
  - [ ] The refusal test exists.
  - [ ] Actor and time are recorded.
  - [ ] A link ends at once.
  - [ ] The opened link limit is stated.
- **Test plan:** a cancel test, a link test, a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The ended message is Arabic.

### PRM-766 What the requester sees while waiting

- **Parent / sub-features:** parent PRM-760
- **What it does:** The requester sees whether a request is waiting, uploaded, or expired, and nothing about the recipient's activity.
- **Rules and edge cases:**
  - 1. The request shows one of four states: waiting, uploaded, expired, cancelled.
  - 2. It shows whether the recipient opened the request, per the opened rule (PRM-741), and nothing more.
  - 3. It does not show how many times the recipient opened the screen or how long they spent.
  - 4. A test asserts that the request detail has no open count.
  - 5. An expired request shows the expiry time and offers to send a new one, which is a new request with a new id.
  - 6. A reminder can be sent once, 24 hours before the due time, and the product does not send one on its own.
  - 7. The limits say that a waiting request says nothing about whether the recipient intends to upload.
- **Data:** the request state.
- **API and events:** none.
- **UI:** The request detail.
- **Repo placement:** `packages/core/src/permissions/request.ts` (new).
- **Dependencies:** PRM-760, PRM-741, PRM-614.
- **Acceptance:**
  - [ ] Four states exist.
  - [ ] Opened is shown once.
  - [ ] No open count is shown.
  - [ ] The no count test exists.
  - [ ] An expired request offers a new one.
  - [ ] One reminder at most.
  - [ ] The waiting limit is stated.
- **Test plan:** a state test, a reminder test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The states are Arabic words.

### PRM-767 A request inside a folder that is shared widely

- **Parent / sub-features:** parent PRM-760; children PRM-584
- **What it does:** A request into a widely shared folder warns that the upload will be visible to everyone who can already read that folder.
- **Rules and edge cases:**
  - 1. The request screen shows how many people can read the target folder, using the group count rule (PRM-584).
  - 2. When the count is above zero the screen says the upload will be visible to those people.
  - 3. The warning appears before the request is created and does not block it.
  - 4. A test asserts that the count matches the folder's share list.
  - 5. A request into a folder with no shares shows no warning, since only the owner will see the file.
  - 6. The warning does not name the people, since the requester may not know them.
  - 7. The limits say that the count can change after the request, and a share added later makes the upload visible then.
- **Data:** none.
- **API and events:** none.
- **UI:** The warning with a count.
- **Repo placement:** `packages/core/src/permissions/request.ts` (new).
- **Dependencies:** PRM-760, PRM-584, PRM-040.
- **Acceptance:**
  - [ ] The count is shown before creation.
  - [ ] The warning states visibility.
  - [ ] It does not block.
  - [ ] The count accuracy test exists.
  - [ ] No shares means no warning.
  - [ ] People are not named.
  - [ ] The later share limit is stated.
- **Test plan:** a count test, a warning test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The warning is Arabic with the count in Arabic digits.

### PRM-768 A request that arrives by email

- **Parent / sub-features:** parent PRM-760
- **What it does:** An emailed request link opens an upload screen and asks the recipient to prove the address before uploading, without creating an account.
- **Rules and edge cases:**
  - 1. The link carries a one time token bound to the recipient address, and it works once.
  - 2. Opening the link asks for a code sent to the same address, and a code entry extends the session for 30 minutes.
  - 3. No account is created, and the screen says so.
  - 4. A test asserts that the token cannot be used twice.
  - 5. A forwarded link does not work for another address, since the code goes to the named address.
  - 6. A wrong code three times ends the session and the request shows as opened, per PRM-741.
  - 7. The limits say that an address that forwards mail to another person defeats the check.
- **Data:** the one time token.
- **API and events:** the code sent event.
- **UI:** The code screen.
- **Repo placement:** `packages/core/src/permissions/request.ts` (new).
- **Dependencies:** PRM-760, PRM-761, PRM-741.
- **Acceptance:**
  - [ ] The token is bound and single use.
  - [ ] A code extends the session 30 minutes.
  - [ ] No account is created.
  - [ ] The single use test exists.
  - [ ] A forwarded link fails.
  - [ ] Three wrong codes end the session.
  - [ ] The forwarding limit is stated.
- **Test plan:** a token test, a code test, a forwarding test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The code screen is Arabic and the address stays Latin.

### PRM-769 What a file request cannot promise

- **Parent / sub-features:** parent PRM-760
- **What it does:** The limits are stated, because upload only access is easy to read as safe isolation.
- **Rules and edge cases:**
  - 1. It cannot stop a recipient from learning the folder's name from the request text the requester wrote.
  - 2. It cannot verify that the uploaded file is the file the requester wanted.
  - 3. It cannot keep a forwarded link from being used by someone the requester did not name.
  - 4. It cannot prevent the recipient from keeping a copy of what they uploaded.
  - 5. It cannot hide the upload from people who gain access to the folder later.
  - 6. It cannot stop a recipient from uploading something harmful, and the scan is a filter and not a judgement.
  - 7. Nothing here weakens a permission check, and a conflict between a simpler request flow and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the request help.
- **Repo placement:** `packages/core/src/permissions/request.ts` (new).
- **Dependencies:** PRM-760, PRM-763, PRM-767.
- **Acceptance:**
  - [ ] The folder name limit is stated.
  - [ ] The wanted file limit is stated.
  - [ ] The forwarded link limit is stated.
  - [ ] The copy limit is stated.
  - [ ] The later access limit is stated.
  - [ ] The harmful file limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
