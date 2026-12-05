# 11.55 Files held back until they are scanned

**Status:** reachable - `packages/core/src/security/quarantine.ts` exists and the import graph reaches it; `packages/core/tests/security-quarantine.test.ts` imports it; not driven in a browser.

An upload is not readable the moment it lands. These entries say what the quarantine is, who can touch a held file, and what happens when a scan fails.

### PRM-590 Every upload starts in quarantine

- **Parent / sub-features:** children PRM-591 (uploader view), PRM-593 (outcomes), PRM-599 (limits)
- **What it does:** A new file is stored but not served until a scan returns clean, with no exception for trusted people or small files.
- **Rules and edge cases:**
  - 1. The file row starts in state pending, and the bytes are stored in the object store under a quarantine prefix.
  - 2. No download, preview, or inline render is served for a pending file, including to the uploader.
  - 3. The scan is queued in the same transaction that writes the file row, so a file cannot exist without a queued scan.
  - 4. There is no bypass for workspace owners, admins, or service accounts.
  - 5. A file under 1 KB is still scanned, because size is not a safety signal.
  - 6. A scan that never runs leaves the file pending and the queue health check reports it.
  - 7. The state machine is pending, clean, blocked, unscannable, and each transition is recorded with a time.
- **Data:** the file scan state and its transitions.
- **API and events:** a scan job per upload.
- **UI:** The pending state on the file.
- **Repo placement:** `packages/core/src/security/quarantine.ts` (new).
- **Dependencies:** PRM-120, PRM-593, PRM-591.
- **Acceptance:**
  - [x] Files start pending.
  - [x] Nothing is served while pending.
  - [ ] The scan is queued with the row.
  - [x] No bypass exists for any role.
  - [x] Small files are scanned.
  - [x] A missing scan is reported by the health check.
  - [x] The four states have recorded transitions.
- **Test plan:** an upload fixture test per role, a queue health test, a state machine test.
- **Sources:** our design.
- **Baseline:** `[~]` `file_scan_states` shipped in migration 089 (this slice): state, queue time and recorded transitions. No scanner runs and no upload pipeline queues it yet.
- **Arabic and RTL:** The state labels are short Arabic words.

### PRM-591 What the uploader sees while the scan runs

- **Parent / sub-features:** parent PRM-590
- **What it does:** The uploader sees the file in place with a clear pending label, so they do not re-upload or assume the file vanished.
- **Rules and edge cases:**
  - 1. The file appears in the list with a pending label and its name, size, and upload time.
  - 2. The preview and download controls are disabled with a stated reason, not hidden.
  - 3. The label says the file is being checked and that no one else can open it yet.
  - 4. The label updates in place when the scan finishes, without a page reload.
  - 5. The uploader can delete a pending file, and deletion cancels the scan if it has not started.
  - 6. The uploader cannot rename, move, or share a pending file, because those actions imply it is usable.
  - 7. The label is shown to the uploader only, and other people do not see the file at all until it is clean.
- **Data:** none new.
- **API and events:** none.
- **UI:** The pending label and disabled controls.
- **Repo placement:** `apps/web/src/components/files/pending-file.tsx` (new).
- **Dependencies:** PRM-590, PRM-120, PRM-593.
- **Acceptance:**
  - [ ] The label shows name, size and time.
  - [x] Controls are disabled with a reason.
  - [x] The reason names the check.
  - [ ] The label updates in place.
  - [ ] Delete cancels an unstarted scan.
  - [x] Rename, move and share are refused.
  - [x] Other people do not see the file.
- **Test plan:** a pending view test, a delete test, an update in place test.
- **Sources:** our design.
- **Baseline:** `[~]` `file_scan_states` shipped in migration 089 (this slice); the serve rule and the uploader actions exist, the upload UI does not.
- **Arabic and RTL:** The label is one Arabic sentence and the file name keeps its own script.

### PRM-592 Sharing a file that is still pending

- **Parent / sub-features:** parent PRM-590; children PRM-020
- **What it does:** A pending file cannot be shared, and a share created before the upload cannot point at it.
- **Rules and edge cases:**
  - 1. The share create call refuses a pending file with a stated reason.
  - 2. A folder share that contains a pending file does not grant access to that file until it is clean.
  - 3. A link share created for a folder lists the pending file as unavailable rather than missing, and the file appears when it is clean.
  - 4. A person who has folder access and opens the file while pending sees the pending reason and not a 404.
  - 5. The refusal is the same for every role, and an owner gets no override.
  - 6. A test asserts that a folder share never serves a pending file's bytes.
  - 7. The reason text does not name the scan vendor.
- **Data:** none new.
- **API and events:** the share create refusal.
- **UI:** The unavailable row in a shared folder.
- **Repo placement:** `packages/core/src/security/quarantine.ts` (new).
- **Dependencies:** PRM-020, PRM-590, PRM-010.
- **Acceptance:**
  - [ ] Direct share is refused.
  - [ ] Folder share skips pending files.
  - [ ] Link share shows unavailable, not missing.
  - [ ] A pending open shows the reason, not a 404.
  - [ ] No role override.
  - [ ] The folder bytes test exists.
  - [ ] No vendor name in the text.
- **Test plan:** a share refusal test, a folder access test, a link list test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The unavailable row text is one Arabic sentence.

### PRM-593 The four scan outcomes

- **Parent / sub-features:** parent PRM-590
- **What it does:** Every scan ends in one of four outcomes, and each has one stated consequence.
- **Rules and edge cases:**
  - 1. Clean moves the file to available and the bytes move out of the quarantine prefix.
  - 2. Blocked keeps the file unavailable and marks it as a positive result.
  - 3. Unscannable covers a file the scanner cannot parse, such as an encrypted archive, and the file stays pending with an explanation.
  - 4. Failed covers a scanner error or a timeout, and the file stays pending and is retried on a schedule.
  - 5. A blocked file is never served, even to the uploader, and the only actions are delete and download to a safe review surface.
  - 6. Each outcome records the scanner result code, the duration, and the scanner version.
  - 7. The outcome set is one enum, and a test asserts every value has a UI string and a next step.
- **Data:** the outcome, result code, duration, scanner version.
- **API and events:** a scan result event.
- **UI:** One message per outcome.
- **Repo placement:** `packages/core/src/security/quarantine.ts` (new).
- **Dependencies:** PRM-590, PRM-591, PRM-594.
- **Acceptance:**
  - [ ] Four outcomes with one consequence each.
  - [ ] Clean moves the bytes.
  - [x] Blocked is never served.
  - [x] Unscannable is explained.
  - [ ] Failed is retried on a schedule.
  - [ ] The record has code, duration and version.
  - [x] Every value has a string and a step, tested.
- **Test plan:** a fixture test per outcome, an enum coverage test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each outcome message is a short Arabic sentence.

### PRM-594 When the scanner cannot decide

- **Parent / sub-features:** parent PRM-593
- **What it does:** An unscannable or failed file stays closed rather than opening by default, and the person is told what to do instead.
- **Rules and edge cases:**
  - 1. The default for both is closed, and no timeout opens a file.
  - 2. A failed scan is retried three times with a backoff of one minute, five minutes, and thirty minutes.
  - 3. After the third failure the file becomes unscannable and the person is offered a support path.
  - 4. The person can delete the file, and can ask an admin to review it, and the review is a recorded action with a reason.
  - 5. An admin review that opens a file records the admin, the reason, and the result code, and the file becomes available for that workspace only.
  - 6. A password protected archive is unscannable, and the message says the archive is protected rather than that it is unsafe.
  - 7. The limits state that an unscannable file is not proven safe, only not proven unsafe.
- **Data:** the retry count and the review record.
- **API and events:** the retry schedule.
- **UI:** The unscannable message and the two actions.
- **Repo placement:** `packages/core/src/security/quarantine.ts` (new).
- **Dependencies:** PRM-593, PRM-592, PRM-599.
- **Acceptance:**
  - [ ] Closed by default.
  - [ ] Three retries with the stated backoff.
  - [ ] After three failures it is unscannable with a support path.
  - [ ] Delete and admin review are offered.
  - [ ] An admin review is recorded with actor, reason and code.
  - [ ] A protected archive is described correctly.
  - [ ] The limits state the not proven safe point.
- **Test plan:** a retry timing test, an admin review test, a protected archive test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The two action labels are short Arabic phrases.

### PRM-595 When a clean file replaces a blocked one

- **Parent / sub-features:** parent PRM-593; children PRM-120
- **What it does:** A new version is a new file for scanning purposes, and the old verdict never carries over.
- **Rules and edge cases:**
  - 1. Replacing a file's content creates a new scan and the file returns to pending.
  - 2. The old version keeps its own outcome and stays available or blocked as it was, per the version history rules (PRM-120).
  - 3. A clean verdict is never reused for a different set of bytes, and the scan record is keyed to a content hash.
  - 4. Two uploads with the same content hash share one scan result within a workspace.
  - 5. A file that was blocked and then replaced with clean content becomes available, and the blocked version stays blocked in history.
  - 6. The person is told that replacing the content started a new check.
  - 7. A test asserts that a hash match across workspaces does not share a verdict, because workspace policy may differ.
- **Data:** a scan record keyed by content hash and workspace.
- **API and events:** the replace flow triggers a scan.
- **UI:** The new check message.
- **Repo placement:** `packages/core/src/security/quarantine.ts` (new).
- **Dependencies:** PRM-120, PRM-593, PRM-590.
- **Acceptance:**
  - [ ] A replace returns the file to pending.
  - [ ] Old versions keep their own outcome.
  - [ ] The scan record is keyed by content hash.
  - [ ] Same hash shares a result within a workspace.
  - [ ] A blocked version stays blocked in history.
  - [ ] The new check message is shown.
  - [ ] No cross workspace verdict sharing, tested.
- **Test plan:** a replace test, a hash reuse test, a cross workspace test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The message is one Arabic sentence.

### PRM-596 A positive result after the file was already shared

- **Parent / sub-features:** parent PRM-593; children PRM-480
- **What it does:** A late positive blocks the file everywhere at once and tells the people who could have opened it.
- **Rules and edge cases:**
  - 1. The file moves to blocked and every download and preview path refuses it from the next request.
  - 2. Share links that pointed at it show a blocked message, not a 404, and the link is not deleted.
  - 3. The uploader and the item owner are notified, and the notice names the file and one action to replace or delete it.
  - 4. People who downloaded the file before the result are not notified by default, and the limits say why: the product cannot know what happened to a copy.
  - 5. A workspace admin can request that the people with access be listed, and the list comes from the audit log (PRM-040).
  - 6. The blocked state is recorded with the time of the verdict, not the time of the upload.
  - 7. A test asserts that a cached preview is not served after a block, and the cache key includes the scan state.
- **Data:** the verdict time on the file row.
- **API and events:** a block event.
- **UI:** The blocked message and the owner notice.
- **Repo placement:** `packages/core/src/security/quarantine.ts` (new).
- **Dependencies:** PRM-593, PRM-480, PRM-040.
- **Acceptance:**
  - [ ] All paths refuse from the next request.
  - [ ] Links show blocked and are kept.
  - [ ] Uploader and owner are notified with one action.
  - [ ] Prior downloaders are not notified, and the limits say why.
  - [ ] An admin can list people with access from the audit log.
  - [ ] The verdict time is recorded.
  - [ ] The cache key includes the scan state, tested.
- **Test plan:** a late verdict test, a cache test, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The blocked message and the notice are Arabic sentences.

### PRM-597 Scanning attachments inside an archive

- **Parent / sub-features:** parent PRM-593
- **What it does:** An archive is scanned as its contents up to a stated limit, and beyond that it is unscannable rather than trusted.
- **Rules and edge cases:**
  - 1. The scanner expands an archive up to 100 entries and 200 MB of expanded size.
  - 2. Beyond either limit the file is unscannable with the reason being size, not safety.
  - 3. A nested archive inside an archive is expanded one level only, matching the nesting rule for groups (PRM-585).
  - 4. A positive inside an archive blocks the whole archive and records the entry name that matched.
  - 5. The entry name is recorded in the audit row and never shown to a person outside the workspace.
  - 6. A file that is not an archive is scanned as one stream and the expansion rules do not apply.
  - 7. A test asserts that a zip bomb stops at the size limit and does not consume memory beyond it.
- **Data:** the expansion limits and the matching entry name.
- **API and events:** none.
- **UI:** The unscannable reason for size.
- **Repo placement:** `packages/core/src/security/quarantine.ts` (new).
- **Dependencies:** PRM-593, PRM-594, PRM-585.
- **Acceptance:**
  - [ ] The entry and size limits are stated.
  - [ ] Exceeding either gives unscannable with a size reason.
  - [ ] One level of nesting only.
  - [ ] A positive blocks the whole archive.
  - [ ] The entry name stays internal.
  - [ ] A plain file bypasses expansion.
  - [ ] The zip bomb test exists.
- **Test plan:** a nested archive test, a size limit test, a bomb test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The size reason is one Arabic sentence.

### PRM-598 What a scan result is not allowed to change

- **Parent / sub-features:** parent PRM-590
- **What it does:** A scan result changes availability only, and never permissions, ownership, or the audit retention of the file.
- **Rules and edge cases:**
  - 1. A clean result does not grant access to anyone, and the share rules alone decide who reads the file.
  - 2. A blocked result does not delete the file, change its owner, or remove its audit rows.
  - 3. A blocked result does not revoke a share, so the share is still there if the file is replaced with clean content.
  - 4. The scan never moves a file between workspaces, and a positive in one workspace does not affect the same bytes in another.
  - 5. A person who was denied by the scan is told it was the scan, not their permissions, so they do not ask for a role change.
  - 6. The scan record is readable by workspace admins and not by other members.
  - 7. A test asserts that permissions for a file are identical before and after a scan in both directions.
- **Data:** the scan record's visibility.
- **API and events:** none.
- **UI:** The denial reason distinguishing the scan from permissions.
- **Repo placement:** `packages/core/src/security/quarantine.ts` (new).
- **Dependencies:** PRM-590, PRM-593, PRM-010.
- **Acceptance:**
  - [ ] A clean result grants nothing.
  - [ ] A blocked result deletes nothing and keeps rows.
  - [ ] Shares survive a block.
  - [ ] No cross workspace effect.
  - [ ] The denial names the scan.
  - [ ] The record is admin readable only.
  - [ ] The permission equality test exists.
- **Test plan:** a permission equality test both ways, a denial reason test, a visibility test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The denial line is one Arabic sentence.

### PRM-599 What scanning cannot promise

- **Parent / sub-features:** parent PRM-590
- **What it does:** The limits are stated, because a clean label is easy to read as a safety guarantee.
- **Rules and edge cases:**
  - 1. A clean result means the scanner found nothing, not that the file is safe.
  - 2. It cannot cover a file the scanner cannot parse, and those stay closed.
  - 3. It cannot reach an archive beyond the expansion limits.
  - 4. It cannot recall a copy already downloaded, and the product does not claim to.
  - 5. It cannot detect a file that becomes dangerous later, because the bytes do not change after the scan.
  - 6. It cannot replace the person's own judgement about a file from an unknown sender, and the help says so once.
  - 7. Nothing here weakens a permission check, and a conflict between a convenient upload and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the files help.
- **Repo placement:** `packages/core/src/security/quarantine.ts` (new).
- **Dependencies:** PRM-590, PRM-594, PRM-597.
- **Acceptance:**
  - [ ] The found nothing limit is stated.
  - [ ] The unparsable limit is stated.
  - [ ] The archive limit is stated.
  - [ ] The downloaded copy limit is stated.
  - [ ] The later danger limit is stated.
  - [ ] The judgement point is stated once.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
