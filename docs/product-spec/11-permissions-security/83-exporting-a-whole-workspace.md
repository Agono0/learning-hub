# 11.83 Exporting a whole workspace

An export is the largest read the product offers. These entries say who may take one, what it contains, and what happens to the file afterwards.

### PRM-870 An export needs an admin and a confirmation

- **Parent / sub-features:** children PRM-871 (contents), PRM-876 (record), PRM-879 (limits)
- **What it does:** A workspace export needs an admin, a typed workspace name, and a stated reason, and it runs as a recorded job.
- **Rules and edge cases:**
  - 1. The export screen requires the admin to type the workspace name and one line of reason.
  - 2. The job is created with the actor, the time, the scope, and the reason, and it appears in the workspace audit.
  - 3. A second export cannot start while one is running, and the screen shows the running job.
  - 4. A test asserts that a typed name that does not match is refused.
  - 5. The job runs in the background and the admin is told once when it is ready.
  - 6. The reason line is shown to admins only, since it may name a matter.
  - 7. The limits say that an export is a copy of everything the admin can read, and the product cannot un-export it.
- **Data:** the export job row.
- **API and events:** the export started event.
- **UI:** The confirmation with a typed name.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-010, PRM-020, PRM-871.
- **Acceptance:**
  - [ ] The name must be typed.
  - [ ] The job records actor, time, scope and reason.
  - [ ] One job at a time.
  - [ ] The mismatch test exists.
  - [ ] One notice when ready.
  - [ ] The reason is admins only.
  - [ ] The no un-export limit is stated.
- **Test plan:** a confirmation test, a job test, a notice test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no export job.
- **Arabic and RTL:** The screen is Arabic.

### PRM-871 What an export contains

- **Parent / sub-features:** parent PRM-870
- **What it does:** An export contains items the admin can read, their names, their comments, and a manifest, and it never contains permissions of other workspaces.
- **Rules and edge cases:**
  - 1. The export covers items the admin can read at job start, and the set is frozen then.
  - 2. It contains names, bodies, attachment files, comments, and a manifest that maps every file to its item id.
  - 3. It does not contain other workspaces' items, other people's personal items, or any share outside this workspace.
  - 4. A test asserts that an item the admin cannot read is absent from the export.
  - 5. Passwords, tokens, and vault keys are never in an export, and the manifest says what was excluded.
  - 6. Encrypted items are exported decrypted when the admin can open them, and the manifest marks each one.
  - 7. The limits say that the export reflects the moment the job started, and later changes are not included.
- **Data:** the manifest.
- **API and events:** none.
- **UI:** The manifest summary.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-870, PRM-650, PRM-020.
- **Acceptance:**
  - [ ] The item set is frozen at start.
  - [ ] Five content kinds are included.
  - [ ] Other workspaces are excluded.
  - [ ] The absence test exists.
  - [ ] No secrets are included.
  - [ ] Decryption is marked in the manifest.
  - [ ] The snapshot limit is stated.
- **Test plan:** a contents test, an exclusion test, a manifest test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The manifest summary is Arabic and names keep their direction.

### PRM-872 An export of a workspace with encrypted items

- **Parent / sub-features:** parent PRM-870; children ENC-650
- **What it does:** Encrypted items are decrypted on the exporting device, so the export job needs a device with the keys and not only a server.
- **Rules and edge cases:**
  - 1. The job runs on the admin's device for the encrypted part, and the plain part runs where the product chooses.
  - 2. An item the admin cannot open is listed in the manifest as not exported, with the reason.
  - 3. The device must stay open until the encrypted part finishes, and closing it pauses the job.
  - 4. A test asserts that a closed device pauses the job and does not corrupt it.
  - 5. The paused job resumes from the last finished item when the device returns.
  - 6. A job paused for 24 hours is cancelled, and the partial export is removed.
  - 7. The limits say that a large encrypted workspace can need hours on one device, and the product does not split the key work across devices.
- **Data:** the job progress per item.
- **API and events:** none.
- **UI:** The pause state and the resume action.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-870, ENC-650, ENC-560.
- **Acceptance:**
  - [ ] Encrypted parts run on the device.
  - [ ] Unopenable items are listed with a reason.
  - [ ] Closing the device pauses.
  - [ ] The pause test exists.
  - [ ] Resume continues from the last item.
  - [ ] A 24 hour pause cancels.
  - [ ] The single device limit is stated.
- **Test plan:** a device test, a pause test, a resume test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The pause state is Arabic.

### PRM-873 Where an export file goes

- **Parent / sub-features:** parent PRM-870
- **What it does:** The export is offered as a download to the admin's device, and the product does not store it in the workspace.
- **Rules and edge cases:**
  - 1. The finished export is available as a download for 24 hours and then removed from the product's storage.
  - 2. The product does not place the export in a workspace folder, since that would be a copy inside the product.
  - 3. The download link works once, and a second use is refused with a stated message.
  - 4. A test asserts that a second download of the same export is refused.
  - 5. The admin can choose a password for the archive, and the product does not keep the password.
  - 6. The archive is a plain zip with the manifest, and the product does not add its own encryption beyond the optional password.
  - 7. The limits say that the product cannot reach a downloaded file, and the admin is responsible for it from that point.
- **Data:** the download token.
- **API and events:** the export ready event.
- **UI:** The one time download.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-870, PRM-871, PRM-520.
- **Acceptance:**
  - [ ] The download lives 24 hours.
  - [ ] No workspace copy is made.
  - [ ] The link works once.
  - [ ] The second use test exists.
  - [ ] A password can be set and is not kept.
  - [ ] The archive is a plain zip.
  - [ ] The responsibility limit is stated.
- **Test plan:** a download test, a token test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The download screen is Arabic.

### PRM-874 An export of a workspace that is being archived

- **Parent / sub-features:** parent PRM-870; children PRM-850
- **What it does:** An export can run in an archived workspace, since it is a read, and the export is the way to take a copy before deletion.
- **Rules and edge cases:**
  - 1. An admin can start an export in an archived workspace, and the job is recorded the same way.
  - 2. The archive's read only rule does not block the job, since the job writes outside the workspace.
  - 3. The export is the documented step before a workspace deletion, and the deletion screen offers it.
  - 4. A test asserts that an export runs while archived.
  - 5. The deletion screen shows whether an export was completed in the last 30 days, and it does not block deletion on it.
  - 6. The export record stays after the workspace is deleted, so the fact of an export survives.
  - 7. The limits say that a completed export is the only copy after a deletion, and the product cannot verify that the admin kept it.
- **Data:** the export record.
- **API and events:** none.
- **UI:** The deletion screen export line.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-870, PRM-850, PRM-876.
- **Acceptance:**
  - [ ] An export runs while archived.
  - [ ] Read only does not block it.
  - [ ] The deletion screen offers it.
  - [ ] The archived export test exists.
  - [ ] The last 30 days line is shown.
  - [ ] The record survives deletion.
  - [ ] The only copy limit is stated.
- **Test plan:** an archived test, a deletion screen test, a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-875 An export that someone else asked for

- **Parent / sub-features:** parent PRM-870
- **What it does:** A member who needs a copy asks an admin, and the request reaches the admins with the reason the member wrote.
- **Rules and edge cases:**
  - 1. The request is available to any member and goes to the admins with one line.
  - 2. The member writes a reason, and the admins see it.
  - 3. The admins can decline with one line, and the member is told once.
  - 4. A test asserts that a member cannot start an export directly.
  - 5. An approved request lets the admin start the job with the member's reason attached, and the record names both people.
  - 6. A member request does not repeat within 30 days, so admins are not flooded.
  - 7. The limits say that the admin decides what the member gets, and the product does not scope an export to one person's items.
- **Data:** the request row.
- **API and events:** the export requested event.
- **UI:** The request form.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-870, PRM-040, PRM-614.
- **Acceptance:**
  - [ ] Any member can request.
  - [ ] A reason is required.
  - [ ] A decline is told once.
  - [ ] The direct start refusal test exists.
  - [ ] An approved job records both people.
  - [ ] A 30 day limit applies.
  - [ ] The scope limit is stated.
- **Test plan:** a request test, a decline test, a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The form is Arabic.

### PRM-876 The record of an export

- **Parent / sub-features:** parent PRM-870
- **What it does:** Every export is recorded with the actor, the scope, the item count, the reason, and the outcome, and the record outlives the workspace.
- **Rules and edge cases:**
  - 1. The record has the actor, the time, the scope, the item count, the reason, and the outcome.
  - 2. The record holds no item names, so the audit is not a second copy of the workspace.
  - 3. The record is kept for a year after the workspace is deleted, per the audit rule (PRM-420).
  - 4. A test asserts that the record has no item names.
  - 5. The record is readable by admins and by the person who requested it, if any.
  - 6. A failed export records the failure reason and the count of items finished.
  - 7. The limits say that the record shows an export happened and not what the admin did with the file.
- **Data:** the export record.
- **API and events:** the record write.
- **UI:** The export history list.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-870, PRM-420, PRM-875.
- **Acceptance:**
  - [ ] Six fields are recorded.
  - [ ] No item names are stored.
  - [ ] The record outlives the workspace by a year.
  - [ ] The no names test exists.
  - [ ] Admins and the requester can read it.
  - [ ] A failure records a reason and a count.
  - [ ] The what happened after limit is stated.
- **Test plan:** a record test, a names scan test, a retention test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The history list is Arabic.

### PRM-877 An export of one folder

- **Parent / sub-features:** parent PRM-870
- **What it does:** An admin can export a folder instead of the whole workspace, and the scope is recorded so a partial export is not mistaken for a full one.
- **Rules and edge cases:**
  - 1. The scope choice is the whole workspace or one folder, and the folder option is available to anyone who can read it.
  - 2. A folder export contains that folder's items and not the subfolders, and the screen says so before it starts.
  - 3. The record marks the scope as partial and names the folder.
  - 4. A test asserts that a folder export leaves out subfolder items.
  - 5. A folder export can run without the workspace admin role when the person can read the folder, and the record names them.
  - 6. A partial export shows a warning that it is not a full copy, on the download screen.
  - 7. The limits say that two folder exports do not make a workspace export, since items outside both are missing.
- **Data:** the scope on the record.
- **API and events:** none.
- **UI:** The scope choice and the partial warning.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-870, PRM-876, PRM-040.
- **Acceptance:**
  - [ ] Two scope choices exist.
  - [ ] Subfolders are excluded and the screen says so.
  - [ ] The record marks partial scope.
  - [ ] The exclusion test exists.
  - [ ] A reader can export a folder.
  - [ ] The partial warning appears.
  - [ ] The two folder limit is stated.
- **Test plan:** a scope test, an exclusion test, a warning test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The warning is Arabic.

### PRM-878 An export that fails partway

- **Parent / sub-features:** parent PRM-870
- **What it does:** A failed export is removed rather than handed over half done, since a partial archive that looks complete is worse than none.
- **Rules and edge cases:**
  - 1. A failure removes the partial archive and keeps the record with the count finished.
  - 2. The admin is told once with the failure reason and the finished count.
  - 3. The admin can retry, and the retry is a new job with a new record.
  - 4. A test asserts that no download is offered for a failed job.
  - 5. A job that fails on one item records the item id in the record and not its name.
  - 6. A retry does not reuse the first job's progress, since the item set may have changed.
  - 7. The limits say that a repeatedly failing item blocks a full export, and a folder export that leaves it out is the workaround.
- **Data:** the failure reason and count.
- **API and events:** the export failed event.
- **UI:** The failure notice.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-870, PRM-872, PRM-876.
- **Acceptance:**
  - [ ] The partial archive is removed.
  - [ ] One notice with a reason and count.
  - [ ] A retry is a new job.
  - [ ] The no download test exists.
  - [ ] The failing item id is recorded.
  - [ ] No progress is reused.
  - [ ] The workaround is stated.
- **Test plan:** a failure test, a retry test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic.

### PRM-879 What an export cannot promise

- **Parent / sub-features:** parent PRM-870
- **What it does:** The limits are stated, because an export is often treated as a backup.
- **Rules and edge cases:**
  - 1. It cannot act as a backup, since it is a point in time copy and nothing restores from it automatically.
  - 2. It cannot include an item the exporting person cannot read, and a full copy may need several people.
  - 3. It cannot verify that the admin kept the file, and the record stops at the download.
  - 4. It cannot be un-exported, and a copy outside the product is out of reach.
  - 5. It cannot split the encrypted work across devices, so a large encrypted workspace takes hours on one device.
  - 6. It cannot produce a partial archive that looks complete, since a failure removes the archive.
  - 7. Nothing here weakens a permission check, and a conflict between a faster export and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the export help.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-870, PRM-872, PRM-878.
- **Acceptance:**
  - [ ] The not a backup limit is stated.
  - [ ] The readability limit is stated.
  - [ ] The no verification limit is stated.
  - [ ] The no un-export limit is stated.
  - [ ] The single device limit is stated.
  - [ ] The partial archive limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
