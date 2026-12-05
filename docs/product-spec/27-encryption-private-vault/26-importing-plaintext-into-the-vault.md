# 27.26 Bringing plaintext into the vault

**Status:** reachable - `packages/core/src/crypto-sync.ts` exists and the import graph reaches it; `packages/core/tests/crypto-sync.test.ts` imports it; not driven in a browser.

Import is the one moment plaintext exists on the device in a file the app did not write. These entries cover what import accepts, how long the staging copy lives, and what the import report may say.

### ENC-250 What an import accepts

- **Parent / sub-features:** children ENC-251 (staging), ENC-253 (duplicates), ENC-259 (refusals)
- **What it does:** Import reads a file the person chooses, on the device, and turns its records into vault records encrypted under the vault key.
- **Rules and edge cases:**
  - 1. Accepted inputs are a Markdown folder, a JSON export in the documented shape, and a zip of Markdown with a manifest; anything else is refused by name before reading content.
  - 2. The file is read on the device; it is never uploaded for parsing, and the app has no endpoint that accepts an import file.
  - 3. A single import is capped at 200 MB and 100,000 records, stated as a proposal, and the refusal names the cap that was hit.
  - 4. The person chooses the target collection before the import starts, and the choice is shown in the summary.
  - 5. Front matter keys that the vault does not know are kept in a `imported_meta` field rather than dropped, so a later mapping can use them.
  - 6. A test asserts that a `.docx` file is refused with the format name and nothing is written.
- **Data:** `import_jobs` (new, device local): `id`, `source_kind`, `source_name`, `byte_size`, `record_count`, `state`, `started_at`.
- **API and events:** none; no server route accepts a file for import.
- **UI:** The import screen with format, size and target collection.
- **Repo placement:** `packages/core/src/vault/import.ts` (new), `apps/native/src-tauri/` (verified area) for file access.
- **Dependencies:** ENC-030, ENC-210.
- **Acceptance:**
  - [ ] Three input kinds are accepted.
  - [ ] Parsing happens on the device only.
  - [ ] The caps are 200 MB and 100,000 records by proposal.
  - [ ] The target collection is chosen first.
  - [ ] Unknown front matter is kept.
  - [ ] The refused-format test exists.
- **Test plan:** unit tests per input kind, a handler audit that no route accepts a file, manual script with a Markdown folder.
- **Sources:** our design.
- **Baseline:** `[~]` the acceptance rules are built in `packages/core/src/vault/import.ts`: `planVaultImport` reads the archive through the bounded reader, `VAULT_IMPORT_LIMITS` caps it, paths that escape the archive are skipped, and `.md`, `.canvas` and everything else become pages, canvases and attachments. Not verified in this read: the preview screen and the exact set of refusals the entry lists.
- **Arabic and RTL:** File names and front matter stay as written; the interface labels are Arabic and right-aligned.

### ENC-251 The staging copy and when it is destroyed

- **Parent / sub-features:** parent ENC-250; children ENC-252 (mapping), ENC-254 (resume)
- **What it does:** While an import runs, the app keeps a staging copy of the parsed plaintext, and it is destroyed at a defined point whether the import succeeds or fails.
- **Rules and edge cases:**
  - 1. The staging file lives in the app's private data directory, named with a random id, and holds parsed records, not the original file.
  - 2. The staging file is encrypted with the device key, so a copy of the directory without the key is not readable.
  - 3. It is destroyed when the import commits, when the person cancels, and when the app starts after a crash with an unfinished job.
  - 4. The original file the person chose is not modified, and the app states that it is still on disk where they put it.
  - 5. A staging file older than 24 hours is deleted at start even if its job row says running, because a job cannot survive that long.
  - 6. A test asserts that a committed import leaves no staging file and that a simulated crash does not either after the next start.
- **Data:** staging file per job, encrypted with the device key; `import_jobs.state`.
- **API and events:** audit `vault.import_staged_cleared` with job id.
- **UI:** The import progress screen states that a temporary copy exists during the run.
- **Repo placement:** `packages/core/src/vault/import.ts` (new).
- **Dependencies:** ENC-250, ENC-020, ENC-230.
- **Acceptance:**
  - [ ] Staging holds parsed records, not the original.
  - [ ] The staging file is encrypted.
  - [ ] Three destruction points exist.
  - [ ] The original is untouched and stated.
  - [ ] The 24 hour sweep exists.
  - [ ] The crash test exists.
- **Test plan:** unit tests for each destruction path, manual script killing the app mid import.
- **Sources:** our design.
- **Baseline:** `[ ]` not in this module: `planVaultImport` returns plain data (`VaultPlan`) and the write is the db layer's, so a staging copy and its destruction are not modelled here. Whether a staging copy exists in the write path was not read.
- **Arabic and RTL:** The staging notice is one Arabic sentence naming the run, not a technical description.

### ENC-252 Mapping a record into the vault shape

- **Parent / sub-features:** parent ENC-250; children ENC-253 (duplicates), ENC-256 (keys)
- **What it does:** Each imported record becomes a vault record with a title, a body, tags and a creation time, and the mapping is stated so a person can predict the result.
- **Rules and edge cases:**
  - 1. Title comes from the first heading, else the file name without extension, and the rule is shown in the preview.
  - 2. Body is the remaining text with the heading removed, keeping line breaks and code fences as they are.
  - 3. Tags come from front matter `tags` and from the folder name, and both are kept with their source recorded.
  - 4. Creation time comes from front matter `created` when present and valid, else the file's modification time, else the import time, and the chosen source is recorded per record.
  - 5. A record with no text after the heading is imported as an empty note rather than skipped, because an empty note is still a file the person had.
  - 6. A test asserts the three creation time fallbacks in order.
- **Data:** imported records use the existing vault record shape; `imported_from` holds source path and time source.
- **API and events:** none.
- **UI:** The preview table with title, tag count and time source per record.
- **Repo placement:** `packages/core/src/vault/import.ts` (new).
- **Dependencies:** ENC-250, ENC-030.
- **Acceptance:**
  - [ ] The title rule has two steps.
  - [ ] Body keeps line breaks and fences.
  - [ ] Tags record their source.
  - [ ] Three time fallbacks are ordered.
  - [ ] Empty notes are imported.
  - [ ] The time fallback test exists.
- **Test plan:** unit tests per rule, manual script importing a mixed folder.
- **Sources:** our design.
- **Baseline:** `[~]` the mapping is built: frontmatter keys map to page id, title, aliases and properties, `A/B.md` becomes a child of `A.md` or of the folder note, a folder with no note gets a placeholder, and links resolve by full path, shortest unique name, alias and title. Not verified: the full property mapping against the entry's list.
- **Arabic and RTL:** Arabic file names and Arabic front matter values are kept as written, and the preview column order is mirrored.

### ENC-253 Finding duplicates without a server

- **Parent / sub-features:** parent ENC-252; children ENC-259 (refusals)
- **What it does:** Import detects records that already exist by comparing content hashes on the device, and offers skip, keep both or replace per record.
- **Rules and edge cases:**
  - 1. The comparison hash is SHA-256 over the normalized body text, computed on the device, and never sent anywhere.
  - 2. A match offers skip (default), keep both, or replace; replace keeps the existing record id so links to it survive.
  - 3. The choice applies to a whole group by default and can be changed per record, and the summary counts each choice.
  - 4. A near match (same title, different body) is shown as a suggestion, not applied, because guessing at merges loses text.
  - 5. Duplicate detection runs against the target collection only, so importing the same file into two collections is allowed.
  - 6. A test asserts that replace keeps the record id and that skip writes nothing.
- **Data:** `content_hash` on imported records for comparison; no server index.
- **API and events:** none.
- **UI:** The duplicate group list with three choices and a count each.
- **Repo placement:** `packages/core/src/vault/import.ts` (new).
- **Dependencies:** ENC-252, ENC-240.
- **Acceptance:**
  - [ ] The hash is SHA-256 over normalized body.
  - [ ] Three choices exist with skip as default.
  - [ ] Replace keeps the id.
  - [ ] Near matches are suggestions only.
  - [ ] Detection is scoped to the target collection.
  - [ ] The id-preserving test exists.
- **Test plan:** unit tests for the hash and the three choices, manual script importing the same folder twice.
- **Sources:** our design; `packages/core/src/crypto-sync.ts` provides sha256 (verified).
- **Baseline:** `[~]` and this line was wrong: an import comparison does exist. Attachments are deduplicated by size and fingerprint with the bytes as the final word, and `summarizePlan` counts the files stored once (`dedupedFiles`, around line 693). Not verified: whether the report names each duplicate pair.
- **Arabic and RTL:** Normalized comparison folds the Arabic variants from ENC-241, so a body typed with a different alef still matches.

### ENC-254 An import that is interrupted

- **Parent / sub-features:** parent ENC-251; children ENC-252 (mapping)
- **What it does:** An interrupted import resumes from the last committed batch or is discarded, and the person is told which happened before anything else is written.
- **Rules and edge cases:**
  - 1. Records commit in batches of 500, and each batch is a transaction, so a crash keeps whole batches and drops the rest.
  - 2. On restart the app finds the job, reports how many records landed and how many remain, and offers resume or discard.
  - 3. Resume re-reads the original file, because the staging copy is destroyed at start (ENC-251); if the file has moved, the job is discarded with that reason.
  - 4. Discard deletes the records the job wrote, identified by job id on each record, so a discard is complete and does not touch other records.
  - 5. A resumed job does not re-import the records it already wrote, using the same hash comparison as ENC-253.
  - 6. A test asserts that a job interrupted after two batches leaves exactly 1,000 records and that discard removes all of them.
- **Data:** `imported_job_id` on imported records; `import_jobs.state` values `staged`, `running`, `interrupted`, `committed`, `discarded`.
- **API and events:** audit `vault.import_resumed`, `vault.import_discarded`.
- **UI:** The recovery prompt on next start with three numbers.
- **Repo placement:** `packages/core/src/vault/import.ts` (new).
- **Dependencies:** ENC-251, ENC-252, ENC-253.
- **Acceptance:**
  - [ ] Batches are 500 and transactional.
  - [ ] The restart report has three numbers.
  - [ ] Resume re-reads the original.
  - [ ] Discard deletes by job id only.
  - [ ] Resume skips written records.
  - [ ] The 1,000 record test exists.
- **Test plan:** unit test with a simulated crash between batches, manual script killing the app.
- **Sources:** our design.
- **Baseline:** `[~]` the stale-commit guard is built: `VaultPlan` carries a `fingerprint` taken from the inputs (line 706) and the write refuses a stale one (line 129). Not verified: resuming an interrupted write, which belongs to the db layer.
- **Arabic and RTL:** The three numbers appear in one Arabic sentence with Western digits.

### ENC-255 Attachments inside an import

- **Parent / sub-features:** parent ENC-250; children ENC-257 (report)
- **What it does:** Files referenced by an imported note are imported as encrypted attachments, and text extraction happens after encryption, on the device.
- **Rules and edge cases:**
  - 1. A relative link to a file inside the imported folder is imported as an attachment of that note.
  - 2. A link to a path outside the folder is not followed, and the note keeps the link text with a marker that it was not imported.
  - 3. Each attachment is encrypted with the vault key before it is written, so no plaintext attachment is stored at any point after staging.
  - 4. Text extraction for search (ENC-241) runs on the decrypted bytes in memory and stores only the extracted terms, never a plaintext copy.
  - 5. An attachment over 100 MB is skipped with a named reason and the note still imports.
  - 6. A test asserts that an outside path is not read and that the marker is present.
- **Data:** attachments per ENC-190; `import_skipped_reason` on the note.
- **API and events:** none.
- **UI:** The report lists skipped attachments with the reason.
- **Repo placement:** `packages/core/src/vault/import.ts` (new), `packages/core/src/vault/attachments.ts` (verified area).
- **Dependencies:** ENC-250, ENC-190, ENC-241.
- **Acceptance:**
  - [ ] Relative links are imported.
  - [ ] Outside paths are not followed.
  - [ ] Encryption happens before write.
  - [ ] Extraction stores terms only.
  - [ ] The 100 MB skip is named.
  - [ ] The outside-path test exists.
- **Test plan:** unit tests for link resolution, manual script importing a folder with images.
- **Sources:** our design.
- **Baseline:** `[~]` attachments are handled: `MAX_ATTACHMENT_BYTES` and `mimeForName` from `vault/mime.ts`, an oversize file is skipped with the reason recorded, and an embed of an attachment becomes an image block. Not verified: the entry's rules on attachment limits in the preview.
- **Arabic and RTL:** Arabic file names resolve by their bytes, and the marker text is Arabic.

### ENC-256 Keys for imported records

- **Parent / sub-features:** parent ENC-252; children ENC-251 (staging)
- **What it does:** Imported records are encrypted under the current vault key and current epoch, so an import never writes a record the rotation cannot reach.
- **Rules and edge cases:**
  - 1. Import reads the vault key at the moment of the batch commit, so a rotation mid import applies to later batches.
  - 2. A rotation that happens during an import does not require restarting the job; the next batch uses the new key.
  - 3. Imported records carry the search tokens of their epoch (ENC-243), so they are findable by the same lookup as any other record.
  - 4. The import never writes a record encrypted under a key the device does not hold, which would be unreadable even to its author.
  - 5. A failed encryption for one record fails the batch, and the job stops rather than continuing past an unreadable record.
  - 6. A test asserts that a record imported after a rotation opens with the new key and has new-epoch tokens.
- **Data:** `key_epoch` on imported records, same as other records.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/import.ts` (new).
- **Dependencies:** ENC-252, ENC-243, ENC-088.
- **Acceptance:**
  - [ ] The key is read per batch.
  - [ ] Rotation mid import needs no restart.
  - [ ] Tokens carry the current epoch.
  - [ ] No record is written under an unheld key.
  - [ ] A failed encryption stops the job.
  - [ ] The rotation test exists.
- **Test plan:** unit test with a rotation injected between batches, a manual script rotating keys during an import.
- **Sources:** our design.
- **Baseline:** `[ ]` not in this module: the plan carries ids and content and nothing about keys. Key handling for imported records was not read here.
- **Arabic and RTL:** no direction-specific behavior.

### ENC-257 What the import report says, and what it never says

- **Parent / sub-features:** parent ENC-250; children ENC-258 (shared device)
- **What it does:** The report gives counts and named reasons, and it never contains record text, titles or paths, so it can be shared for support without leaking content.
- **Rules and edge cases:**
  - 1. The report contains counts per outcome, cap and format refusals by code, and the duration.
  - 2. It never contains a title, a body, a tag, a file path or a front matter value.
  - 3. The support bundle that a person can attach includes the report and not the records, and the screen says so before the bundle is made.
  - 4. The report is written to the device only; it is not uploaded automatically, even with diagnostics on.
  - 5. Error codes are the same taxonomy used elsewhere (ENC-120), so a code means the same thing in both places.
  - 6. A test asserts that a report generated from a fixture with distinctive words contains none of them.
- **Data:** report file on the device, counts only.
- **API and events:** none.
- **UI:** The summary screen and the attach-to-support action with its statement.
- **Repo placement:** `packages/core/src/vault/import.ts` (new).
- **Dependencies:** ENC-250, ENC-120, ENC-140.
- **Acceptance:**
  - [ ] Counts, codes and duration only.
  - [ ] No title, body, tag, path or front matter.
  - [ ] The bundle statement appears before it is made.
  - [ ] Nothing is uploaded automatically.
  - [ ] Codes come from the shared taxonomy.
  - [ ] The no-distinctive-words test exists.
- **Test plan:** unit test over a fixture with marker words, manual read of a generated report.
- **Sources:** our design.
- **Baseline:** `[~]` a report exists: `summarizePlan` returns the counts, `unresolvedLinks` returns the links that point at nothing, and `VaultIssue` carries skip reasons. Not verified: the entry's exact list of what the report may never say.
- **Arabic and RTL:** The report is a fixed English set of labels with numbers, because it is a support artifact; the screen around it is Arabic.

### ENC-258 Import on a shared device

- **Parent / sub-features:** parent ENC-257; children ENC-251 (staging)
- **What it does:** On a shared device the import is allowed but the staging copy and the report are removed at sign-out like everything else, and the person is warned that the source file remains.
- **Rules and edge cases:**
  - 1. Import is available in a shared profile, because refusing it would block a legitimate use with no gain.
  - 2. The staging file and the report are deleted at sign-out with the rest of the profile data (ENC-130).
  - 3. The warning names the source file path and says the app does not delete it, because deleting a file the person chose is not the app's decision.
  - 4. In kiosk mode import is refused, because a kiosk has no persistent vault to import into.
  - 5. The sign-out checklist lists the import report among removed items so nothing is assumed.
  - 6. A test asserts that after sign-out no report file remains.
- **Data:** none new.
- **API and events:** audit `vault.import_refused` with reason `kiosk`.
- **UI:** The warning before the import starts and the sign-out checklist.
- **Repo placement:** `packages/core/src/vault/import.ts` (new).
- **Dependencies:** ENC-257, ENC-130, ENC-230.
- **Acceptance:**
  - [ ] Import works in a shared profile.
  - [ ] Staging and report are deleted at sign-out.
  - [ ] The warning names the source path.
  - [ ] Kiosk mode refuses import.
  - [ ] The checklist lists the report.
  - [ ] The report deletion test exists.
- **Test plan:** unit test for the kiosk refusal, manual script on a shared machine.
- **Sources:** our design.
- **Baseline:** `[ ]` not in this module: nothing in the planner reads the device or the account, so import on a shared device is not modelled here.
- **Arabic and RTL:** The warning is two Arabic sentences, the second naming the path as written.

### ENC-259 Import refusals and the honest limits

- **Parent / sub-features:** parent ENC-250; children ENC-253 (duplicates)
- **What it does:** Import refuses in named ways and states what it cannot protect, so nobody believes an import is cleaner than it is.
- **Rules and edge cases:**
  - 1. Refusal codes: `format_unsupported`, `too_large`, `too_many_records`, `source_unreadable`, `target_locked`, `kiosk`.
  - 2. `target_locked` means the vault is locked, and the import waits for an unlock rather than holding plaintext until then.
  - 3. Import cannot remove the original file, cannot know whether a cloud provider kept a copy of it, and says both.
  - 4. Import cannot protect against a screen recorder or a keyboard logger on a compromised device, and the security page says so in the same place as the rest of the vault limits.
  - 5. A record that fails to parse is reported by index and reason and does not stop the job unless more than 10 percent fail, stated as a proposal.
  - 6. A test asserts each refusal code and that the 10 percent rule stops the job with the reason.
- **Data:** refusal codes as a constant `IMPORT_REFUSALS`.
- **API and events:** none.
- **UI:** The refusal message per code and the limits section.
- **Repo placement:** `packages/core/src/vault/import.ts` (new).
- **Dependencies:** ENC-250, ENC-120, ENC-210.
- **Acceptance:**
  - [ ] Six refusal codes exist.
  - [ ] A locked target waits for unlock.
  - [ ] The original file limits are stated.
  - [ ] Device compromise limits are stated.
  - [ ] The 10 percent rule is a proposal.
  - [ ] The refusal code test exists.
- **Test plan:** unit tests per code, manual read of the limits section with a reviewer.
- **Sources:** our design.
- **Baseline:** `[~]` refusals are built: `VaultReadError`, `ArchiveLimitError` from the bounded reader, and per-path skip reasons. Not verified: the limits text the entry asks for.
- **Arabic and RTL:** Each refusal maps to one Arabic sentence, and the limits section uses Arabic headings with Latin format names.
