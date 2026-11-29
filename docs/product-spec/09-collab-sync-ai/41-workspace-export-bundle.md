# 09.41 A whole-workspace export bundle

Repo facts checked at commit 37105ab against `packages/core/src/share-channels/{engine,bounded-body,collections}.ts` (`MAX_ITEMS_PER_VERSION` 10,000, `MAX_VERSIONS_PER_MANIFEST` 200, per-version `checksum`, `MAX_CONTENT_DEPTH` 32, `MAX_CONTENT_NODES` 100,000), COL-051 (export formats), COL-072 (scheduled exports), HIS-050 (a backup rebuilds an account). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

An owner needs to leave the product with the whole workspace: every page, deck, comment, attachment and the settings. A per-page export exists and nothing describes the bundle, so these entries state what the bundle contains, how it is bounded, and who may take it.

### COL-440 What the bundle contains

- **Parent / sub-features:** parent COL-051, children COL-440.1 to COL-440.3
- **What it does:** Lists the parts of a workspace bundle and the form each takes.
- **Rules and edge cases:**
  1. Pages export as Markdown with a JSON sidecar holding ids, dates, authorship and permissions.
  2. Decks export as one file per deck in the deck's own format plus the sidecar.
  3. Comments, activity entries and the settings record export as JSON, one file each.
  4. Attachments export as files under a folder named by attachment id, with the metadata JSON alongside.
  5. The bundle holds a manifest naming every file, its size and its checksum.
  6. A test asserts the manifest covers every file in the bundle.
- **Data:** none.
- **API and events:** `POST /api/workspaces/:id/export-bundle`; event `export.bundle_started`.
- **UI:** an export action on the workspace settings screen with the parts listed.
- **Repo placement:** `packages/core/src/export/bundle.ts` (new).
- **Dependencies:** COL-051, HIS-029, COL-028.
- **Acceptance:**
  - [ ] Pages, decks, comments, activity, settings and attachments are all present.
  - [ ] Each part has the stated form.
  - [ ] The manifest names every file with size and checksum.
  - [ ] A test compares manifest and files.
- **Test plan:** unit tests per part; a manifest completeness test.
- **Sources:** none external.
- **Baseline:** [~] Per-page and per-deck export exist; no bundle over a whole workspace exists.
- **Arabic and RTL:** Files keep their content direction; the manifest is UTF-8 with Western digits.

### COL-441 Who may take the bundle

- **Parent / sub-features:** parent COL-440, children COL-441.1 to COL-441.2
- **What it does:** States the role needed and what a non-owner receives instead.
- **Rules and edge cases:**
  1. Only a workspace owner may request the whole bundle.
  2. A member with edit access may export the pages they can read, as a set, without settings, activity or attachments they cannot open.
  3. A guest may export nothing beyond what copy rules allow (COL-431).
  4. Every bundle request is recorded in the settings record with the requester and the file size.
  5. A bundle request from a member whose role changed mid-request is refused at assembly time.
  6. A test asserts the four role outcomes and the record entry.
- **Data:** none.
- **API and events:** role check in the handler; event `export.bundle_refused` on refusal.
- **UI:** the action is visible to owners only; others see the reason.
- **Repo placement:** `packages/core/src/export/permissions.ts` (new).
- **Dependencies:** COL-440, COL-130, HIS-220.
- **Acceptance:**
  - [ ] Owners can request the bundle.
  - [ ] Editors get a scoped set.
  - [ ] Guests get nothing extra.
  - [ ] Each request is recorded.
- **Test plan:** unit tests per role; a mid-request role change test.
- **Sources:** none external.
- **Baseline:** [ ] No role rule exists for a workspace-wide export.
- **Arabic and RTL:** The refusal reason is Arabic-ready.

### COL-442 Bounds on one bundle

- **Parent / sub-features:** parent COL-440, children COL-442.1 to COL-442.2
- **What it does:** States the caps that keep a bundle inside a single archive.
- **Rules and edge cases:**
  1. At most 10,000 pages and decks per bundle, matching `MAX_ITEMS_PER_VERSION` (proposal to reuse the same cap).
  2. At most 200 versions per page in the sidecar, matching `MAX_VERSIONS_PER_MANIFEST`.
  3. Archive size is capped at 2 GB; a larger workspace is split into numbered parts (proposal).
  4. Content deeper than 32 levels or holding more than 100,000 nodes is exported with a stated truncation marker, matching the engine's own limits.
  5. A workspace over a cap is not silently reduced: the request states which cap was hit and what the bundle leaves out.
  6. A test asserts each cap and the truncation marker.
- **Data:** none.
- **API and events:** caps in the exporter; no new event.
- **UI:** the request screen states caps that apply before the bundle is built.
- **Repo placement:** `packages/core/src/export/limits.ts` (new).
- **Dependencies:** COL-440, HIS-029.
- **Acceptance:**
  - [ ] The item cap is 10,000.
  - [ ] The version cap is 200.
  - [ ] A workspace over 2 GB splits into parts.
  - [ ] Truncation is marked, never silent.
- **Test plan:** unit tests per cap; a truncation test; a split test.
- **Sources:** repo constants in `packages/core/src/share-channels/engine.ts`; the 2 GB archive cap and the part split are our proposals.
- **Baseline:** [~] The caps exist in the share-channel engine; no bundle uses them.
- **Arabic and RTL:** Counts use Western digits.

### COL-443 Assembling a bundle over time

- **Parent / sub-features:** parent COL-440, children COL-443.1 to COL-443.2
- **What it does:** States how a bundle is built in the background and what it does about edits made while it runs.
- **Rules and edge cases:**
  1. The bundle is assembled as a background job and the requester is notified when the file is ready (HIS-410).
  2. Each part records the version of each page it wrote.
  3. A page edited during assembly appears at the version read, and the sidecar states that version.
  4. A page created after assembly started is left out and counted.
  5. A page deleted during assembly is left out and counted.
  6. A test asserts the version stamp and the two counts.
- **Data:** export job rows with part boundaries; no new table.
- **API and events:** job queue; events `export.bundle_started`, `export.bundle_ready`.
- **UI:** a job row in the background jobs list with progress by part.
- **Repo placement:** `apps/worker/src/export-bundle.ts` (new).
- **Dependencies:** COL-440, HIS-410, HIS-029.
- **Acceptance:**
  - [ ] The bundle runs as a job with a notification.
  - [ ] Each part records the version written.
  - [ ] Late pages are left out and counted.
  - [ ] Deleted pages are counted.
- **Test plan:** unit tests per rule; a concurrent-edit test.
- **Sources:** none external.
- **Baseline:** [ ] No bundle assembly job exists.
- **Arabic and RTL:** The notification is Arabic-ready.

### COL-444 A bundle is not a backup

- **Parent / sub-features:** parent COL-440, children COL-444.1 to COL-444.2
- **What it does:** States what a bundle cannot do, so nobody treats it as a restore path.
- **Rules and edge cases:**
  1. A bundle cannot be imported back into the product as a workspace.
  2. A bundle holds no session tokens, no sync state and no offline queue.
  3. A bundle from another member's account is not a way around permissions (HIS-440).
  4. The bundle's readme states these three limits in plain words.
  5. An account backup remains the only restore path (HIS-050).
  6. A test asserts the readme text and that no import route accepts a bundle.
- **Data:** none.
- **API and events:** none.
- **UI:** the readme is inside the archive and the limits are stated on the request screen.
- **Repo placement:** `packages/core/src/export/readme.ts` (new).
- **Dependencies:** COL-440, HIS-050, HIS-440.
- **Acceptance:**
  - [ ] No import route accepts a bundle.
  - [ ] Three limits are stated in the readme.
  - [ ] The request screen repeats them.
  - [ ] A test confirms no route.
- **Test plan:** unit test over the readme; a route test.
- **Sources:** none external.
- **Baseline:** [ ] Nothing states the difference between a bundle and a backup.
- **Arabic and RTL:** The readme is English only in the archive; the request-screen text is Arabic-ready.

### COL-445 Delivering a large bundle

- **Parent / sub-features:** parent COL-440, children COL-445.1 to COL-445.2
- **What it does:** States how a multi-part bundle reaches the owner and how long the parts stay available.
- **Rules and edge cases:**
  1. Each part is offered as a download link valid for 7 days (proposal).
  2. Links are single-account: opening one from another account is refused.
  3. The parts list states the part count and the total size before the first download.
  4. An expired link is renewed from the jobs list, which rebuilds the part from the stored bundle.
  5. A bundle is deleted 30 days after it is built (proposal).
  6. A test asserts the expiry, the account binding and the rebuild path.
- **Data:** export file rows with expiry; no new table.
- **API and events:** download handler; event `export.downloaded`.
- **UI:** a parts list with sizes and expiry on each link.
- **Repo placement:** `packages/core/src/export/delivery.ts` (new).
- **Dependencies:** COL-440, COL-443, COL-072.
- **Acceptance:**
  - [ ] Links last 7 days.
  - [ ] A link opened from another account is refused.
  - [ ] The parts list states count and total size.
  - [ ] An expired link can be rebuilt.
- **Test plan:** unit tests per rule; an account-binding test; an expiry test.
- **Sources:** none external; the 7-day and 30-day windows are our proposals.
- **Baseline:** [ ] No delivery or expiry path exists for a multi-part export.
- **Arabic and RTL:** Sizes and dates use Western digits.
