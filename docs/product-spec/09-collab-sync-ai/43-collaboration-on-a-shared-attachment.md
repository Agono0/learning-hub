# 09.43 Working together on a shared attachment

**Status:** reachable - `packages/db/src/schema.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`taskAttachments` with type, value, title, created_at), `packages/db/src/sync.ts` (`sha:` blob identity in `mergeBackup`), COL-110 to COL-117 (attachment model, upload limits, who can open, preview, replacing, deleting, offline, export), HIS-242 (attachment metadata sync). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Two members annotating one shared file is the common case in a study workspace: a marked-up PDF, a screenshot with a comment, a deck's source spreadsheet. Nothing states who may annotate, what happens when the file is replaced under the annotations, or how annotations sync. These entries state it.

### COL-460 Annotations on a shared attachment

- **Parent / sub-features:** parent COL-110, children COL-460.1 to COL-460.3
- **What it does:** Adds comments pinned to a spot on an attachment and states what they attach to.
- **Rules and edge cases:**
  1. An annotation holds the attachment id, a page or time position, the author and the text.
  2. An annotation attaches to the attachment version it was made on, not to the attachment id alone.
  3. A member with read access can annotate; a guest with view-only access cannot.
  4. An annotation on a PDF page beyond the page count of the current version is shown as out of range and is not deleted.
  5. Annotations follow the attachment into export when the export format carries them, and are listed in the sidecar when it does not (COL-117).
  6. A test asserts the version binding and the out-of-range case.
- **Data:** annotation rows (attachment id, version, position, author, text); no new table.
- **API and events:** `POST /api/attachments/:id/annotations`; event `attachment.annotated`.
- **UI:** a side panel of annotations with position markers.
- **Repo placement:** `packages/core/src/attachments/annotations.ts` (new).
- **Dependencies:** COL-110, COL-112, COL-117.
- **Acceptance:**
  - [ ] Annotations bind to a version.
  - [ ] Read access may annotate, view-only may not.
  - [ ] Out-of-range positions are kept and marked.
  - [ ] Export carries or lists them.
- **Test plan:** unit tests per rule; a version test; an export test.
- **Sources:** none external.
- **Baseline:** [ ] Attachments have no annotation model.
- **Arabic and RTL:** Annotation text follows its own direction; page numbers use Western digits.

### COL-461 Replacing the file under annotations

- **Parent / sub-features:** parent COL-460, children COL-461.1 to COL-461.2
- **What it does:** States what happens to annotations when the file is replaced.
- **Rules and edge cases:**
  1. A replacement creates a new version and keeps the old one (COL-114).
  2. Annotations stay on their own version and are not moved to the new one.
  3. The viewer shows annotations of the version being viewed, with a switch to older versions.
  4. The member who replaced the file is told how many annotations sit on the old version.
  5. A replacement that keeps the same byte identity (`sha:`) is not a new version and moves nothing.
  6. A test asserts the version switch and the same-bytes case.
- **Data:** none.
- **API and events:** replace path; no new event.
- **UI:** a version selector next to the annotation panel.
- **Repo placement:** `packages/core/src/attachments/versions.ts` (new).
- **Dependencies:** COL-460, COL-114, HIS-242.
- **Acceptance:**
  - [ ] Annotations stay on their version.
  - [ ] The viewer switches versions with its annotations.
  - [ ] The replacer is told the old-version count.
  - [ ] Same bytes create no version.
- **Test plan:** unit tests per rule; a same-bytes test.
- **Sources:** none external.
- **Baseline:** [~] Replacing a file exists; annotations do not.
- **Arabic and RTL:** The count sentence uses Western digits.

### COL-462 Several members uploading at once

- **Parent / sub-features:** parent COL-460, children COL-462.1 to COL-462.2
- **What it does:** States how concurrent uploads of the same file name are handled.
- **Rules and edge cases:**
  1. Two members uploading a file with the same name produce two attachments, never one overwritten.
  2. Each upload records its uploader and its time.
  3. An upload identical in bytes to an existing attachment is kept separately and the UI offers to link the two instead of duplicating storage (proposal).
  4. The upload cap and validation rules apply per upload (COL-111).
  5. A partial upload is discarded and never appears as an attachment.
  6. A test asserts two attachments for two uploads and the discard of a partial one.
- **Data:** none.
- **API and events:** upload path; no new event.
- **UI:** duplicate notice with a link action.
- **Repo placement:** `packages/core/src/attachments/upload-race.ts` (new).
- **Dependencies:** COL-460, COL-111.
- **Acceptance:**
  - [ ] Same-name uploads stay separate.
  - [ ] Uploader and time are recorded.
  - [ ] Identical bytes offer a link, not a merge.
  - [ ] A partial upload is discarded.
- **Test plan:** unit tests per rule; a concurrency test; a partial test.
- **Sources:** none external; the identical-bytes link is our proposal.
- **Baseline:** [ ] No rule exists for concurrent uploads of the same name.
- **Arabic and RTL:** File names keep their own direction.

### COL-463 An attachment on a page two members edit

- **Parent / sub-features:** parent COL-460, children COL-463.1 to COL-463.2
- **What it does:** States what happens when one member deletes the page holding a shared attachment while another is annotating it.
- **Rules and edge cases:**
  1. Deleting the page moves the attachment to the workspace trash with the page (HIS-252).
  2. An annotation made after the page went to trash is refused with a message naming the trash state.
  3. Restoring the page restores the attachment and its annotations.
  4. An attachment referenced by two pages is not trashed until both pages are gone.
  5. Trash retention applies and states the days left (HIS-203).
  6. A test asserts the refusal message and the two-reference case.
- **Data:** reference counts per attachment; no new table.
- **API and events:** trash path; no new event.
- **UI:** an annotation attempt on a trashed page shows the trash line.
- **Repo placement:** `packages/core/src/attachments/trash.ts` (new).
- **Dependencies:** COL-460, HIS-252, HIS-203.
- **Acceptance:**
  - [ ] The attachment follows its page to trash.
  - [ ] Late annotations are refused with the trash state.
  - [ ] Restore brings both back.
  - [ ] A shared reference delays trashing.
- **Test plan:** unit tests per rule; a two-reference test.
- **Sources:** none external.
- **Baseline:** [ ] Attachment trash follows the page only; no rule covers annotations.
- **Arabic and RTL:** The trash line is Arabic-ready.

### COL-464 Annotations and offline work

- **Parent / sub-features:** parent COL-460, children COL-464.1 to COL-464.2
- **What it does:** States how annotations made offline reach the workspace and what a conflict looks like.
- **Rules and edge cases:**
  1. An annotation made offline is queued with its version and position (HIS-034).
  2. If the attachment gained a new version meanwhile, the queued annotation stays on its own version and the member is told once.
  3. Two annotations at the same position are both kept and shown in time order.
  4. An annotation on a deleted attachment is dropped and counted when the queue drains.
  5. Text of an annotation made offline is never lost by a failed drain; it stays queued with a retry count.
  6. A test asserts the version-pinned drain and the dropped count.
- **Data:** offline queue rows of kind annotation.
- **API and events:** queue drain; no new event.
- **UI:** the queue list shows annotation entries with their version.
- **Repo placement:** `packages/core/src/attachments/offline-annotations.ts` (new).
- **Dependencies:** COL-460, HIS-034, COL-116.
- **Acceptance:**
  - [ ] Offline annotations queue with version and position.
  - [ ] A new version does not move them.
  - [ ] Same-position annotations are both kept.
  - [ ] A deleted target drops the entry and counts it.
- **Test plan:** unit tests per rule; a drain-failure test.
- **Sources:** none external.
- **Baseline:** [ ] Annotations do not exist, so nothing queues them.
- **Arabic and RTL:** Queued text keeps its own direction.

### COL-465 Who may remove someone else's annotation

- **Parent / sub-features:** parent COL-460, children COL-465.1 to COL-465.2
- **What it does:** States removal rights and what a removal leaves behind.
- **Rules and edge cases:**
  1. The author can remove their own annotation.
  2. A workspace owner can remove any annotation and the removal is recorded with the owner's name.
  3. A member with edit access cannot remove another member's annotation.
  4. A removal keeps a tombstone with author, position and time so the thread stays readable (COL-028).
  5. A removed annotation's replies stay and state that the parent was removed.
  6. A test asserts the three role outcomes and the tombstone.
- **Data:** tombstone rows; no new table.
- **API and events:** `DELETE /api/attachments/:id/annotations/:aid`; event `attachment.annotation_removed`.
- **UI:** a remove action with the reason recorded for owner removals.
- **Repo placement:** `packages/core/src/attachments/annotation-rights.ts` (new).
- **Dependencies:** COL-460, COL-028, COL-214.
- **Acceptance:**
  - [ ] Authors remove their own.
  - [ ] Owners remove any, recorded.
  - [ ] Editors cannot remove others'.
  - [ ] A tombstone remains.
- **Test plan:** unit tests per role; a reply-after-removal test.
- **Sources:** none external.
- **Baseline:** [ ] No annotation removal rules exist.
- **Arabic and RTL:** The tombstone line is Arabic-ready.
