# 11.21 Importing a workspace

An import brings content and people in from another tool. These entries cover mapping the people, reviving nothing that was public elsewhere, and proving the result.

### PRM-250 Import is a job with a report

- **Parent / sub-features:** children PRM-251 (roles), PRM-253 (links), PRM-258 (report)
- **What it does:** An import runs as a job with stages, and it ends with a report that names what was created, what was skipped and why.
- **Rules and edge cases:**
  - 1. Stages: read the archive, map people, create items, create grants, verify, report.
  - 2. The job is owned by the person who started it and is visible only to them and to workspace owners.
  - 3. Each stage records a count and the time it finished.
  - 4. A failure in the item stage stops the job and leaves the created items in a folder marked as an import, so nothing is half-linked to a parent that does not exist.
  - 5. The job can be cancelled between stages, not during one, so a stage's effects are complete or absent.
  - 6. The report is stored with the job and can be downloaded as JSON.
- **Data:** `import_jobs` (new): `id`, `workspace_id`, `started_by`, `stage`, `counts`, `created_at`, `finished_at`.
- **API and events:** `POST /api/workspaces/:id/imports`, `GET /api/imports/:id`; audit `import.started`, `import.finished`.
- **UI:** A job page with stage progress and the report.
- **Repo placement:** `packages/core/src/import/index.ts` (new), `apps/web/src/app/(admin)/imports/` (new).
- **Dependencies:** PRM-070, PRM-073, PRM-115.
- **Acceptance:**
  - [ ] Six stages.
  - [ ] Job visibility is limited to two groups.
  - [ ] Each stage records a count and a time.
  - [ ] A failure leaves a marked import folder.
  - [ ] Cancellation happens between stages only.
  - [ ] The report downloads as JSON.
- **Test plan:** integration test with a failing stage, manual script (run an import and read the report).
- **Sources:** our design.
- **Baseline:** `[ ]` no import job.
- **Arabic and RTL:** Stage names are six fixed Arabic labels and counts use the app's digit style.

### PRM-251 Mapping imported people

- **Parent / sub-features:** children PRM-251.1 (matching), PRM-251.2 (unmatched), PRM-251.3 (roles)
- **What it does:** The import matches people by address, lists everyone it could not match, and never creates an account on their behalf.
- **Rules and edge cases:**
  - 1. Matching uses the primary address, exact and case-insensitive, against existing accounts and workspace members.
  - 2. An unmatched person is listed in the report with their address and the items they authored, and no account or invite is created.
  - 3. An owner can send invites to unmatched addresses after the import, from the report, one action for all.
  - 4. Imported roles map through a fixed table: owner becomes owner only when the archive has exactly one owner, otherwise admin; editor becomes member; commenter and viewer become viewer.
  - 5. A mapped owner that would create a second owner is downgraded to admin and the report says so.
  - 6. A person who is already a member keeps their current role and the report notes the difference from the archive.
- **Data:** `import_people` (new): `job_id`, `address`, `matched_person_id`, `mapped_role`, `unmatched`.
- **API and events:** the import job writes the table; `POST /api/imports/:id/invite-unmatched`; audit `import.invites_sent`.
- **UI:** The people table in the report with a send-invites action.
- **Repo placement:** `packages/core/src/import/people.ts` (new), `apps/web/src/app/(admin)/imports/`.
- **Dependencies:** PRM-250, PRM-012, PRM-002.
- **Acceptance:**
  - [ ] Exact case-insensitive matching on the primary address.
  - [ ] Unmatched people are listed and nothing is created.
  - [ ] One action sends invites to all unmatched.
  - [ ] The role table is fixed.
  - [ ] A second owner is downgraded and reported.
  - [ ] Existing members keep their role and the difference is noted.
- **Test plan:** integration test with a mixed archive, manual script (import and send invites).
- **Sources:** our design.
- **Baseline:** `[ ]` no mapping.
- **Arabic and RTL:** Addresses stay in Latin and role labels are Arabic.

### PRM-252 Imported content keeps its shape

- **Parent / sub-features:** children PRM-252.1 (hierarchy), PRM-252.2 (unsupported), PRM-252.3 (attachments)
- **What it does:** The import preserves the page tree, drops what it cannot represent, and lists every dropped thing instead of substituting an approximation.
- **Rules and edge cases:**
  - 1. The page tree is recreated with parents before children, and a missing parent becomes a top-level item with a note.
  - 2. Unsupported blocks are dropped and counted by type in the report, not converted into a generic block.
  - 3. Attachments are imported as files with their original names, and a file over 100 MB (`proposal`) is skipped with a note.
  - 4. Comments are imported with their author when the author matched, and as a note attributed to `imported` when they did not.
  - 5. Item timestamps are kept as import metadata and shown in the item's history, while the created time is the import time.
  - 6. Nothing is imported as a live embed, a script or a form, since those would run in our origin.
- **Data:** `items`, `attachments`, `import_jobs.counts`.
- **API and events:** the import job writes content; audit `import.items_created`.
- **UI:** The report's dropped-items table.
- **Repo placement:** `packages/core/src/import/content.ts` (new).
- **Dependencies:** PRM-250, PRM-071, PRM-074.
- **Acceptance:**
  - [ ] Parents are created before children.
  - [ ] Unsupported blocks are dropped and counted.
  - [ ] Files over the cap are skipped with a note.
  - [ ] Comments keep or lose attribution by match.
  - [ ] Original timestamps appear as metadata.
  - [ ] No embeds, scripts or forms are imported.
- **Test plan:** integration test with a fixture archive containing each case, manual script (inspect an imported tree).
- **Sources:** our design.
- **Baseline:** `[ ]` no importer.
- **Arabic and RTL:** Dropped type names are shown in Latin with an Arabic column heading.

### PRM-253 Imported links are dead

- **Parent / sub-features:** children PRM-253.1 (share links), PRM-253.2 (public), PRM-253.3 (record)
- **What it does:** Share links and public addresses from the source tool are recorded as text and never recreated, so an import cannot revive a public page by accident.
- **Rules and edge cases:**
  - 1. A share link in the archive is stored as a note on the item, with the original address as plain text and no link.
  - 2. A page that was public in the source is imported with sharing off and publishing off, and the report counts them.
  - 3. The report tells the owner that shared and public items need to be shared again deliberately.
  - 4. The note is visible to the item's owners and admins only, since the original address may still be live elsewhere.
  - 5. No redirect is created from the old address, because a redirect would make the old public link point at our content.
  - 6. A test asserts that importing an archive with ten public pages produces zero publications.
- **Data:** item notes; `import_jobs.counts.public_items`.
- **API and events:** the importer writes notes; audit `import.items_created`.
- **UI:** The report section for shared and public items.
- **Repo placement:** `packages/core/src/import/content.ts`, `apps/web/src/app/(admin)/imports/`.
- **Dependencies:** PRM-250, PRM-200, PRM-013.
- **Acceptance:**
  - [ ] Old links are text notes, not links.
  - [ ] Public pages import with sharing and publishing off.
  - [ ] The report counts them.
  - [ ] The note is limited to owners and admins.
  - [ ] No redirect is created.
  - [ ] The ten-page test exists.
- **Test plan:** the zero-publications test in CI, manual script (read the note on an imported item).
- **Sources:** our design.
- **Baseline:** `[ ]` no importer.
- **Arabic and RTL:** The note is Arabic and the original address stays in Latin.

### PRM-254 Imported grants

- **Parent / sub-features:** children PRM-254.1 (source), PRM-254.2 (policy), PRM-254.3 (report)
- **What it does:** Item-level permissions from the source are applied only where the source recorded them per person, and everything else inherits the workspace defaults.
- **Rules and edge cases:**
  - 1. A per-person permission in the archive becomes a direct grant on that item.
  - 2. A workspace-wide or team-wide permission in the archive is not recreated, because the archive cannot show which items it covered.
  - 3. An imported grant that would exceed the target workspace policy is listed in the report and not applied.
  - 4. A grant for an unmatched person is skipped and listed.
  - 5. The count of applied grants and skipped grants appears in the report with reasons.
  - 6. Grants are applied after the items are created, so a failed item stage leaves no orphan grants.
- **Data:** `grants`, `import_jobs.counts`.
- **API and events:** the importer creates grants; audit `import.grants_created`.
- **UI:** The grants section of the report.
- **Repo placement:** `packages/core/src/import/grants.ts` (new).
- **Dependencies:** PRM-251, PRM-107, PRM-142.
- **Acceptance:**
  - [ ] Per-person permissions become grants.
  - [ ] Broad permissions are not recreated.
  - [ ] Over-policy grants are listed, not applied.
  - [ ] Grants for unmatched people are skipped and listed.
  - [ ] Counts and reasons appear.
  - [ ] Grants are created after items.
- **Test plan:** integration test with each grant kind, manual script (compare an imported item's sharing).
- **Sources:** our design.
- **Baseline:** `[ ]` no grant import.
- **Arabic and RTL:** Reason labels are four fixed Arabic words.

### PRM-255 Imported history is not our history

- **Parent / sub-features:** children PRM-255.1 (audit), PRM-255.2 (versions), PRM-255.3 (statement)
- **What it does:** Source history is imported as read-only metadata and never as audit events or item versions, so our log only contains what happened here.
- **Rules and edge cases:**
  - 1. The archive's history, where present, is stored as a single metadata blob on the item, capped at 100 entries per item.
  - 2. No audit event is created for a source event, since that would make our log claim things our system did not do.
  - 3. The import itself writes audit events for what it created, with the actor as the person who started it.
  - 4. Item versions start at the import, and the source versions are not recreated.
  - 5. The report and the item metadata both state that history before the import came from another tool.
  - 6. A test asserts that the audit log contains no event whose time predates the import start.
- **Data:** item metadata; `audit_events`.
- **API and events:** the importer writes metadata; audit `import.finished`.
- **UI:** The metadata panel with the statement.
- **Repo placement:** `packages/core/src/import/content.ts`, `apps/web/src/app/(app)/items/[id]/`.
- **Dependencies:** PRM-250, PRM-040, PRM-042.
- **Acceptance:**
  - [ ] History is metadata capped at 100 entries.
  - [ ] No source events become audit events.
  - [ ] Import events name the starter.
  - [ ] Versions start at import.
  - [ ] The statement appears in both places.
  - [ ] The predate test exists.
- **Test plan:** the predate test in CI, manual script (read the metadata panel).
- **Sources:** our design.
- **Baseline:** `[ ]` no importer.
- **Arabic and RTL:** The statement is one Arabic sentence and history entries keep their own direction.

### PRM-256 Import and seats

- **Parent / sub-features:** children PRM-256.1 (count), PRM-256.2 (limit), PRM-256.3 (choice)
- **What it does:** An import that would create more members than the seat limit allows stops before creating any membership and asks the owner what to do.
- **Rules and edge cases:**
  - 1. The people stage computes the number of new memberships before creating any.
  - 2. If the number exceeds the remaining seats, the stage stops and the report lists the people who would not fit.
  - 3. The owner can proceed with the first N by a stated order, which is the order in the archive, or cancel the import.
  - 4. Proceeding creates only the memberships that fit, and the rest are listed as not imported.
  - 5. The decision is recorded with the job.
  - 6. Seats are not purchased automatically, since a purchase needs the owner's own action (PRM-106).
- **Data:** `import_jobs.decision`, `import_jobs.counts`.
- **API and events:** `POST /api/imports/:id/seat-decision`; audit `import.seat_decision`.
- **UI:** A blocking dialog listing the people who would not fit.
- **Repo placement:** `packages/core/src/import/people.ts`, `apps/web/src/app/(admin)/imports/`.
- **Dependencies:** PRM-251, PRM-106, PRM-168.
- **Acceptance:**
  - [ ] The count is computed before creation.
  - [ ] Exceeding seats stops the stage.
  - [ ] Two choices with a stated order.
  - [ ] Only fitting memberships are created.
  - [ ] The decision is recorded.
  - [ ] Nothing is purchased automatically.
- **Test plan:** integration test with a low seat limit, manual script (run an import over the limit).
- **Sources:** our design.
- **Baseline:** `[ ]` no seat check.
- **Arabic and RTL:** The dialog lists names as authored with an Arabic count heading.

### PRM-257 Re-running an import

- **Parent / sub-features:** children PRM-257.1 (dedupe), PRM-257.2 (update), PRM-257.3 (refusal)
- **What it does:** Re-running the same archive does not duplicate content, and a second archive is treated as new content rather than an update.
- **Rules and edge cases:**
  - 1. Each item created by an import records the source id from the archive.
  - 2. A re-run matches source ids and skips items that already exist, counting them as skipped.
  - 3. An item changed in our system since the import is not overwritten, and the report lists it as skipped for conflict.
  - 4. A different archive with the same source ids is refused with a message naming the earlier job.
  - 5. Re-running after a failed stage resumes from that stage rather than from the start.
  - 6. The job history keeps every run with its counts, so a re-run is visible.
- **Data:** `items.import_source_id` (new column), `import_jobs`.
- **API and events:** `POST /api/imports/:id/rerun`; audit `import.rerun`.
- **UI:** The job history with a re-run action.
- **Repo placement:** `packages/core/src/import/index.ts`.
- **Dependencies:** PRM-250, PRM-252, PRM-043.
- **Acceptance:**
  - [ ] Source ids are recorded per item.
  - [ ] Re-runs skip existing items.
  - [ ] Locally changed items are skipped for conflict.
  - [ ] A clashing archive is refused with the earlier job named.
  - [ ] A failed stage resumes.
  - [ ] Every run is kept in history.
- **Test plan:** integration test on the resume case, manual script (run the same archive twice).
- **Sources:** our design.
- **Baseline:** `[ ]` no dedupe.
- **Arabic and RTL:** The refusal sentence names the earlier job by its date.

### PRM-258 The verification stage

- **Parent / sub-features:** children PRM-258.1 (checks), PRM-258.2 (sample), PRM-258.3 (outcome)
- **What it does:** After content is created, the import checks its own result against the archive counts and a random sample before reporting success.
- **Rules and edge cases:**
  - 1. Checks: item count against the archive's stated count, attachment count and total bytes, grant count, and people count.
  - 2. A sample of 20 items is opened and compared on title, parent and block count.
  - 3. A mismatch in any check marks the job `needs_review` rather than `succeeded`, and the report names the check.
  - 4. A `needs_review` job keeps everything it created and offers no automatic rollback, since a rollback could delete a person's work.
  - 5. The owner can delete the import folder in one action, which is the documented rollback.
  - 6. The verification result is recorded with the job and cannot be re-run without a new run.
- **Data:** `import_jobs.verification`.
- **API and events:** `POST /api/imports/:id/verify`; audit `import.verified`.
- **UI:** The report's verification section with each check.
- **Repo placement:** `packages/core/src/import/verify.ts` (new).
- **Dependencies:** PRM-250, PRM-252, PRM-236.
- **Acceptance:**
  - [ ] Four counts are checked.
  - [ ] A 20 item sample is compared.
  - [ ] A mismatch sets `needs_review`.
  - [ ] No automatic rollback.
  - [ ] Deleting the import folder is the rollback.
  - [ ] Verification is recorded and not re-runnable.
- **Test plan:** integration test with a tampered archive, manual script (read the verification section).
- **Sources:** our design.
- **Baseline:** `[ ]` no verification.
- **Arabic and RTL:** Check names are four fixed Arabic labels with pass or fail words.

### PRM-259 Importing into an archived workspace is refused

- **Parent / sub-features:** children PRM-259.1 (rule), PRM-259.2 (message), PRM-259.3 (check)
- **What it does:** An import into an archived workspace is refused, because an import is a write and the workspace is read-only.
- **Rules and edge cases:**
  - 1. The import start is refused with the read-only sentence from PRM-231.
  - 2. An import that is running when the workspace is archived stops at the next stage boundary and is marked `stopped`.
  - 3. The report for a stopped import lists what was created before the stop, and the items stay in the import folder.
  - 4. Restoring the workspace lets the job resume from the stopped stage.
  - 5. A test asserts that an import started on an archived workspace creates no rows.
  - 6. The check runs in the resolver before the import handler, so a stale client cannot bypass it.
- **Data:** `import_jobs.stage`.
- **API and events:** the import route; audit `import.stopped`.
- **UI:** The read-only sentence on the import page.
- **Repo placement:** `packages/core/src/import/index.ts`, `packages/core/src/permissions/index.ts`.
- **Dependencies:** PRM-231, PRM-250, PRM-257.
- **Acceptance:**
  - [ ] Starting is refused with the read-only sentence.
  - [ ] A running import stops at a stage boundary.
  - [ ] Created items stay and are listed.
  - [ ] Resume works after restore.
  - [ ] The no-rows test exists.
  - [ ] The check precedes the handler.
- **Test plan:** the no-rows test in CI, manual script (archive during an import).
- **Sources:** our design.
- **Baseline:** `[ ]` no import.
- **Arabic and RTL:** The read-only sentence is the existing one, reused.
