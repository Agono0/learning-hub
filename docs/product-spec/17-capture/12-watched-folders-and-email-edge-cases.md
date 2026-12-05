# 17.12 Watched folders, and email-in edge cases

**Status:** reachable - `packages/core/src/capture/addresses.ts` exists and the import graph reaches it; `packages/core/tests/ingest.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover two automatic intake paths: a folder on the user's machine that we read, and the address we give the user for email capture. The basic email-in rules live in 17.4 (EML-001 to EML-005); this file covers the operational edge cases that decide whether automatic intake can be trusted. Verified anchor: `apps/native/src-tauri/capabilities/default.json` grants `dialog:default` and `fs:allow-write-file` only, with no folder read permission, so a watched folder needs a new, narrow grant. Research: `research/obsidian-inventory-18-uri-cli.md` (verified), `research/gap5-templates-clipping-capture-v2.md` (verified).

### WFD-001 A watched folder, chosen by the user

- **Parent / sub-features:** WFD-000 automatic intake. Children WFD-002 read rules, WFD-003 naming, WFD-004 dedupe, WFD-005 failures, WFD-006 removal, WFD-007 email aliases, WFD-008 email edge cases.
- **What it does:** The desktop app can watch one folder the user picks, and every supported file dropped there is captured as a new item.
- **Rules and edge cases:**
  1. The folder is chosen through the system folder picker, and the app stores a handle to that folder only, never a broad filesystem permission.
  2. Watching is off by default and is one toggle with the folder path shown.
  3. Only files directly inside the folder are read, never subfolders, unless the user enables subfolders.
  4. A supported file is imported through the same path as a manual import (INX-004), so the result is identical.
  5. The watched folder is read only; the app never moves, renames or deletes a file there.
  6. Removing the watch stops reading immediately and leaves imported items in place.
  7. A folder that becomes unavailable, for example an unmounted drive, is reported once and retried when it returns.
- **Data:** `watched_folders` (id, handle, path label, include subfolders, created at, last scan at), migration `049` (placeholder).
- **API and events:** native scan loop calls the import route; events `capture.watch_added`, `capture.watch_scan`.
- **UI:** a settings section with the folder, the toggle, the subfolder switch and the last scan time.
- **Repo placement:** `apps/native/src-tauri/src/lib.rs` (extend with a folder read grant and a scan command), `apps/web/src/platform/watch.ts` (new), tests `apps/web/tests/watch.test.ts` (new).
- **Dependencies:** INX-004, WFD-004, NFH-001.
- **Acceptance:**
  - [ ] Only the chosen folder is readable.
  - [ ] Files in subfolders are ignored unless enabled.
  - [ ] The app never modifies the folder.
  - [ ] An unavailable folder is reported once.
- **Test plan:** manual with a temp folder, a subfolder and an unmounted volume, unit on the scan scope.
- **Sources:** `apps/native/src-tauri/capabilities/default.json` (verified: no folder read grant today).
- **Baseline:** `[~]` new. Checked on main: nothing at `packages/core/src/watch/` or `apps/web/src/platform/watch.ts`, and `apps/native/src-tauri/capabilities/default.json` grants `dialog:default`, `dialog:allow-save` and `fs:allow-write-file` with no folder read grant, so the spec's anchor still holds. Built in `packages/core/src/watch/folder.ts` with `packages/core/tests/capture-watch.test.ts` (handle only, off by default, direct children only, read only, removal, one report). Not built: the narrow folder read grant and scan command in `apps/native/src-tauri/src/lib.rs`, `apps/web/src/platform/watch.ts`, and the settings section.
- **Arabic and RTL:** Arabic folder and file names are shown as given; the settings section follows interface direction.

### WFD-002 What gets read, and what is skipped

- **Parent / sub-features:** WFD-001.
- **What it does:** The watch reads the accepted types and skips everything else silently but visibly, so a folder full of unrelated files does not produce noise.
- **Rules and edge cases:**
  1. Accepted types are the intake policy types (INX-004); everything else is skipped without an item.
  2. Skipped files are counted and listed in the last scan summary, capped at the ten most recent.
  3. A hidden file, a temporary file and a file ending in a partial download suffix are always skipped.
  4. A file still being written is skipped and picked up on the next scan once its size and modified time are stable for ten seconds.
  5. A file over the size cap is refused with the reason in the summary.
  6. A file with an accepted extension but unreadable content is refused as damaged, per INX-004 rule 5.
  7. Scans run on a five minute cadence and on folder change events where the platform provides them.
- **Data:** `watched_folders.last_scan_summary` JSON.
- **API and events:** scan results recorded per scan; event `capture.watch_skipped` with counts by reason.
- **UI:** a scan summary with counts by reason and the recent skipped names.
- **Repo placement:** `packages/core/src/watch/scan.ts` (new), tests `packages/core/tests/watch-scan.test.ts` (new).
- **Dependencies:** WFD-001, INX-004.
- **Acceptance:**
  - [ ] Unsupported files create no items and are counted.
  - [ ] A partially written file is picked up once stable.
  - [ ] A hidden or temporary file is always skipped.
  - [ ] The summary lists reasons with counts.
- **Test plan:** unit on the skip rules with a fixture folder, manual copy of a large file in progress, check of the summary.
- **Sources:** our design.
- **Baseline:** `[~]` no watch existed. Built in `packages/core/src/watch/scan.ts` with `packages/core/tests/capture-watch.test.ts` (accepted types, hidden and temporary and partial downloads, the ten second stability window, size cap, damaged, counts by reason, ten most recent names, five minute cadence). Not built: the scan summary UI.
- **Arabic and RTL:** skip reasons are localized; filenames show as given.

### WFD-003 Naming, titles and destination

- **Parent / sub-features:** WFD-001.
- **What it does:** A watched file's name and folder position decide its title, its tags and its destination, by rules the user sets once.
- **Rules and edge cases:**
  1. The title comes from the file's own metadata when present, then from the filename without extension.
  2. A filename convention can map a prefix to a tag, for example a leading `course-` adding the course tag.
  3. A destination folder per watch is set once, and a per file rule can override it.
  4. A template (TPL-001) can be applied to all files from one watch.
  5. A file whose name matches an existing document title still imports; titles are not unique keys.
  6. A filename with a leading date is parsed as the item date when the pattern is unambiguous.
  7. The item keeps the original filename in its detail view for traceability.
- **Data:** `watched_folders.destination_id`, `watched_folders.template_id`, `watched_folders.tag_rules` JSON.
- **API and events:** applied at import; event `capture.watch_imported`.
- **UI:** a rules block in the watch settings with a preview of the resulting title and tags for a sample name.
- **Repo placement:** `packages/core/src/watch/naming.ts` (new), tests `packages/core/tests/watch-naming.test.ts` (new).
- **Dependencies:** WFD-001, TPL-001, CLP-004.
- **Acceptance:**
  - [ ] Metadata title wins over filename.
  - [ ] A prefix rule adds the tag.
  - [ ] The preview matches what import does.
  - [ ] The original filename stays visible.
- **Test plan:** unit on the naming rules with ten sample names, manual preview against a real import.
- **Sources:** our design; template application per TPL-001.
- **Baseline:** `[~]` no naming rules existed. Built in `packages/core/src/watch/naming.ts` with `packages/core/tests/capture-watch.test.ts` (metadata title first, prefix to tag, per file destination override, leading date only when unambiguous, original filename kept, preview matches import). Not built: the rules block with its preview in the watch settings, and template application per TPL-001.
- **Arabic and RTL:** Arabic filenames are parsed and displayed as given, and a date prefix in Arabic-Indic digits is recognized only when the user chose that pattern.

### WFD-004 Never import the same file twice

- **Parent / sub-features:** WFD-001.
- **What it does:** A file that was already captured from the watch is not captured again, and a file whose content changed is updated rather than duplicated.
- **Rules and edge cases:**
  1. Each scanned file's path and content hash are recorded after a successful import.
  2. The same path with the same hash is skipped on later scans with no item and no summary noise.
  3. The same path with a new hash updates the existing document and keeps a revision (INX-007).
  4. A file moved within the watched folder keeps its identity by hash and is not duplicated.
  5. A file deleted from the folder leaves its captured item in place; the watch never deletes.
  6. Two different files with identical content are treated as one document, and the second path is recorded on it.
  7. Re-adding the same folder after removing the watch keeps the record, so nothing doubles.
- **Data:** `watch_file_records` (watch id, path, hash, document id, imported at), migration `049` (placeholder).
- **API and events:** scan compares against records before import; event `capture.watch_duplicate`.
- **UI:** a count of skipped duplicates in the scan summary, and a per document list of source paths.
- **Repo placement:** `packages/core/src/watch/dedupe.ts` (new), tests `packages/core/tests/watch-dedupe.test.ts` (new).
- **Dependencies:** WFD-001, INX-007.
- **Acceptance:**
  - [ ] An unchanged file is skipped silently.
  - [ ] A changed file updates and keeps a revision.
  - [ ] A moved file is not duplicated.
  - [ ] Deleting a file deletes no item.
- **Test plan:** unit on the four cases, manual move and edit of a watched file, check of the revision.
- **Sources:** our design; idempotency rules from INX-007.
- **Baseline:** `[~]` no watch existed. Built in `packages/core/src/watch/dedupe.ts` with `packages/core/tests/capture-watch.test.ts` (path and hash records, silent skip, update with revision, move by hash, no delete on file removal, two paths on one document, records kept on re-add). Not built: `watch_file_records` persistence (migration 049 is a placeholder and this change takes no migration number) and the source path list UI.
- **Arabic and RTL:** paths compare exactly; no normalization that could merge two Arabic names.

### WFD-005 When the watch cannot work

- **Parent / sub-features:** WFD-001.
- **What it does:** A watch that cannot read its folder says so in one line with the reason and the fix, and stops retrying noisily.
- **Rules and edge cases:**
  1. The four reported cases are folder missing, permission revoked, drive unmounted and folder replaced by a file.
  2. Each case shows one line with the reason and one action, choose folder again or pause.
  3. Retries back off to one per hour after three consecutive failures.
  4. A paused watch keeps its records and resumes without reimporting.
  5. A failure never deletes imported items.
  6. The state is shown on the settings row and in one notification at the first failure only.
  7. A watch that has been failing for seven days is turned off with a line explaining why.
- **Data:** `watched_folders.state` text (`active`, `paused`, `failing`, `off`), `watched_folders.failure_count`, `watched_folders.last_error_kind`.
- **API and events:** events `capture.watch_failing`, `capture.watch_paused`.
- **UI:** a state row with the reason and the two actions.
- **Repo placement:** `packages/core/src/watch/health.ts` (new), tests `packages/core/tests/watch-health.test.ts` (new).
- **Dependencies:** WFD-001, CAX-008.
- **Acceptance:**
  - [ ] Each failure case has one line and one action.
  - [ ] Backoff reaches one per hour.
  - [ ] A paused watch resumes without duplicates.
  - [ ] Seven days of failure turns the watch off.
- **Test plan:** unit on the state machine, manual unmount and remount of a volume.
- **Sources:** our design.
- **Baseline:** `[~]` no watch existed. Built in `packages/core/src/watch/health.ts` with `packages/core/tests/capture-watch.test.ts` (four failure lines with one action each, backoff to one retry per hour after three failures, first failure notifies once, seven days turns the watch off, resume without reimporting). Not built: the state row and the notification.
- **Arabic and RTL:** messages follow interface language.

### WFD-006 Removing a watch and cleaning up after it

- **Parent / sub-features:** WFD-001.
- **What it does:** Removing a watch stops reading and offers to remove what it brought in, with the counts stated before anything happens.
- **Rules and edge cases:**
  1. Removing a watch asks one question: keep the items or remove them.
  2. Removing items follows the import removal rules in INX-008, including keeping edited documents.
  3. The file records are deleted with the watch, so re-adding the folder imports the files again as new.
  4. A removed watch leaves no background scan and no stored folder handle.
  5. The confirmation names the item count and the edited count separately.
  6. Removal is available from the watch row and from the batch history.
  7. Removing a watch never touches items that came from email-in or manual capture.
- **Data:** deletes `watched_folders` and `watch_file_records` rows for that watch.
- **API and events:** `DELETE /api/capture/watches/:id?items=keep|remove`; event `capture.watch_removed`.
- **UI:** a removal dialog with two choices and the counts.
- **Repo placement:** `apps/web/src/server/handlers/capture/watches/route.ts` (new), tests `apps/web/tests/watch-remove.test.ts` (new).
- **Dependencies:** WFD-001, INX-008.
- **Acceptance:**
  - [ ] Both choices are offered with counts.
  - [ ] Edited documents are kept and named.
  - [ ] No scan continues after removal.
  - [ ] Other sources are untouched.
- **Test plan:** handler test on both choices, manual removal and re-add of the folder.
- **Sources:** our design.
- **Baseline:** `[~]` no watch existed. Built in `packages/core/src/watch/removal.ts` with `packages/core/tests/capture-watch.test.ts` (keep or remove, counts with edited named separately, edited documents kept, records deleted with the watch, other sources untouched). Not built: the route at `apps/web/src/server/handlers/capture/watches/route.ts` (that directory holds `items/` and `rules/` only today) and the removal dialog.
- **Arabic and RTL:** the dialog follows interface direction.

### WFD-007 Email-in addresses and aliases

- **Parent / sub-features:** WFD-000.
- **What it does:** Each account has one capture address, can create named aliases for different purposes, and can revoke any of them.
- **Rules and edge cases:**
  1. The address is long and random, and the local part is not derived from the user's name or email.
  2. An alias carries a default destination and tags, so a newsletter alias files itself.
  3. Up to ten aliases exist at once, each with a label the user writes.
  4. Revoking an alias stops accepting mail at it immediately, and mail sent to it later is refused with no account hint.
  5. The address is shown with a copy action and a note that anyone with it can add items.
  6. The address is never included in exports or in a shared document.
  7. Changing the main address is possible once per day and shows the old address becoming inactive.
- **Data:** `capture_addresses` (id, account id, local part hash, label, destination, tags, revoked at), migration `049` (placeholder).
- **API and events:** `POST /api/capture/addresses`, `DELETE /api/capture/addresses/:id`; events `capture.address_created`, `capture.address_revoked`.
- **UI:** an addresses section listing each address with its label, destination and a revoke action.
- **Repo placement:** `packages/core/src/capture/addresses.ts` (new), `apps/server/src/routes/` inbound mail handler (extend), tests `packages/core/tests/capture-addresses.test.ts` (new).
- **Dependencies:** EML-001, CAP-001, EML-002.
- **Acceptance:**
  - [ ] The local part is random and not name derived.
  - [ ] An alias applies its destination and tags.
  - [ ] A revoked address refuses mail with no account hint.
  - [ ] The address is never exported.
- **Test plan:** unit on generation and revocation, manual send to a revoked alias, check of an export.
- **Sources:** our design; base email-in rules in EML-001.
- **Baseline:** `[~]` corrected on reading: email-in does not exist on main, despite what this line said. Searched `apps/server/src/routes` (20 route files, none for mail), `apps/web/src/server/handlers/capture` (`items/` and `rules/` only) and `packages/core/src` for message id and address handling, and found no inbound mail handler and no address generation; the email-in rules are spec 17.04 and are not merged. Built here: `packages/core/src/capture/addresses.ts` with `packages/core/tests/capture-watch.test.ts` (random local part with a name-derived check, ten alias cap, revocation with no account hint, alias filing, one change per day, export strip, display warning). The inbound handler now exists (`POST /api/capture/mail/inbound`, off unless its flag is on): it resolves the address by its local part, refuses a revoked one through `inboundRefusal`, files an alias's tags through `aliasFiling`, and persists to `capture_mail_addresses` (migration 619). Still not built: the addresses UI, the alias cap and the one-change-a-day control.
- **Arabic and RTL:** labels accept Arabic text; addresses are Latin and shown left to right inside an RTL page.

### WFD-008 The email edge cases that break intake

- **Parent / sub-features:** WFD-000.
- **What it does:** Newsletters, forwarded threads, HTML-only mail, attachment-only mail and duplicate deliveries each land as one sensible item instead of several broken ones.
- **Rules and edge cases:**
  1. A forwarded thread keeps the newest message as the body and stores the quoted history separately, without treating each quote as a new item.
  2. An HTML-only email converts through the converter with the loss report from CNV-001.
  3. A plain text email is stored as given, with no HTML pass.
  4. An email whose body is empty but which has attachments creates one item per attachment under one parent item.
  5. A duplicate delivery of the same message id creates one item, keyed by the message id.
  6. An email with a tracking pixel or remote images does not fetch remote images by default; the item shows how many were not fetched.
  7. A newsletter with an unsubscribe footer stores the body without the footer when the footer is clearly separated, and keeps the full source in the snapshot.
  8. An email over the size cap is refused with the reason, and the sender receives nothing back.
  9. A reply to the capture address that contains only a signature creates no item.
- **Data:** `capture_items.source_message_id`, `capture_items.remote_images_blocked` integer.
- **API and events:** inbound handler applies the rules; events `capture.email_duplicate`, `capture.email_attachments_split`.
- **UI:** an item line stating how many remote images were not fetched and an action to load them.
- **Repo placement:** `apps/server/src/routes/` inbound mail handler (extend), `packages/core/src/ingest/email-rules.ts` (new), tests `packages/core/tests/email-rules.test.ts` (new).
- **Dependencies:** EML-001, EML-003, CNV-001, WFD-007.
- **Acceptance:**
  - [ ] A forwarded thread is one item with history stored.
  - [ ] A duplicate message id creates one item.
  - [ ] Remote images are not fetched by default and the count is shown.
  - [ ] An empty body with attachments creates a parent and children.
- **Test plan:** unit with eight fixture emails, manual send of a newsletter and a forwarded thread, check of the duplicate case.
- **Sources:** our design; conversion loss reporting per CNV-001.
- **Baseline:** `[~]` corrected as in WFD-007: no email intake exists on main. Built here in `packages/core/src/capture/email-rules.ts` with `packages/core/tests/capture-watch.test.ts` (forwarded history kept apart, HTML-only through the converter, plain text untouched, attachments split under a parent, duplicate message id, remote images blocked with a count, unsubscribe footer stripped from the body, oversize refused without a reply, signature-only creates nothing). Placement deviates from this entry: `packages/core/src/ingest.ts` already exists, so a sibling `ingest/` directory would shadow it, and the module lives at `packages/core/src/capture/email-rules.ts`. The inbound handler now runs `classifyEmail` on every accepted message (an HTML-only body through `plainText`, the unsubscribe footer dropped, an oversize message refused through `oversizeResponse`) and makes a duplicate message id a no-op through the (address, message id) key. Still not built: the remote image action, attachment children (`attachmentSplit`) and the forwarded-chain parse.
- **Arabic and RTL:** an Arabic email body is stored with its own direction and renders right to left inside the item regardless of interface language.
