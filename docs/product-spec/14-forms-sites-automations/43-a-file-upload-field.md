# 14.43 A file-upload field

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the full contract for a field that takes a file: what may be uploaded, where the bytes live, and how they reach the owner. The lane sketch (`01-forms-publishing-automations-api.md` FRM-006) states the headline rules; this file is the full-template form and keeps FRM-006's ids where they are. Drafts are `21-save-and-resume-a-response.md`; the export rule is FRS-007's family (rule 8 there already states uploads export as references with a separate archive option).

Read in the tree before writing:

- FRM-006's stated rules bind: size and type limits per field, and bytes scanned or served from a separate origin; the scanning approach stays `[unverified]` and is never asserted as fact anywhere in this file.
- 21's file already states draft uploads are held with the draft and are never visible to the owner before submission; this file does not restate it, it cites it.
- The images registry pattern (base64 rows) is for card media; form uploads get their own stated storage because their sizes are a different world.

### FUL-001 The owner adds an upload field with stated types and a stated size

- **Parent / sub-features:** root of 14.43. Children FUL-002 (the bytes), FUL-003 (the owner's side).
- **What it does:** The builder offers the upload field; the owner sets the allowed types and the maximum size; the respondent sees both before choosing a file.
- **Rules and edge cases:**
  - 1. The field config is the allowed type set and the size cap, both stated to the respondent on the field itself, because a refusal after a long upload is a bad surprise that a line of text prevents.
  - 2. Types are chosen from a stated list (documents, images, archives, and the like), never from free-text mime strings, because free-text mime is how executable uploads arrive wearing a spreadsheet's name.
  - 3. The size cap is per file with a stated platform maximum, and the field can allow up to a stated number of files per response.
  - 4. Validation runs on type and size at upload time, before the response is submitted, with the refused file named and the rule it broke, per FFM-003's plain-refusal discipline.
  - 5. Required upload fields behave like any required field (FFM-003), and conditional upload fields follow FFM-004's kept-but-excluded rule.
  - 6. A test configures types and size and asserts the field's stated text.
  - 7. A test uploads a wrong type and an oversize file and asserts the named refusals.
  - 8. A test asserts required and conditional behavior.
- **Data:** the field config in the form document (`new` config).
- **API and events:** part of the builder save route and the upload route (FUL-002). No new events.
- **UI:** the field config and the respondent's upload control with its stated limits.
- **Repo placement:** core `packages/core/src/forms/upload-field.ts` (`new`), tests (`new`).
- **Dependencies:** FRM-006, FFM-003, FFM-004.
- **Acceptance:**
  - [ ] Types and size are configured and stated up front.
  - [ ] Types come from a closed list.
  - [ ] Per-file cap and per-response count.
  - [ ] Named refusals at upload time.
- **Test plan:** a config test; a refusal test per rule; a required test.
- **Sources:** our design; FRM-006's sketch was read in the lane file.
- **Baseline:** `[~]` FRM-006 sketches the rules; the field is `[ ]`.
- **Arabic and RTL:** The stated limits are translated; file names keep their direction.

### FUL-002 The bytes are held apart, scanned or isolated, and never served from the app's own origin

- **Parent / sub-features:** FUL-001. Children FUL-002.1 (storage), FUL-002.2 (serving).
- **What it does:** Uploaded bytes live outside the response row, referenced by it; they are scanned where the platform's stated scanning applies or served from a separate origin, and the response row carries only the reference.
- **Rules and edge cases:**
  - 1. The response row stores a reference per file (name, size, type, hash), never the bytes, so the submissions table stays lean and the bytes' lifecycle is their own.
  - 2. Bytes are held under the draft rules before submission (21's file: held with the draft, invisible to the owner) and attach to the response on submit.
  - 3. Serving goes through a separate origin per FRM-006's stated rule, with the file's stored mime type and a forced download disposition, so an uploaded page can never render as part of the app.
  - 4. The scanning approach remains `[unverified]`: where a scan is not in place, the separate-origin rule is the stated mitigation, and no text anywhere claims a scan that does not exist.
  - 5. Deleting a response deletes its files' bytes in the same act, and the retention schedule (RET-001's family) covers them like any response data.
  - 6. A test submits with files and asserts references on the row and bytes apart.
  - 7. A test downloads and asserts the separate origin, the stored mime and the download disposition.
  - 8. A test deletes the response and asserts the bytes go with it.
- **Data:** `form_uploads(id, response_id, filename, size, mime, hash, storage_key, created_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/forms/:id/upload` (`new`), the download route on the separate origin (`new`). Events `form.upload.received`.
- **UI:** none beyond FUL-001's control.
- **Repo placement:** core `packages/core/src/forms/upload-field.ts` (`new`), storage adapter (`new`), tests (`new`).
- **Dependencies:** FUL-001, FRM-006, RET-001.
- **Acceptance:**
  - [ ] Rows carry references, never bytes.
  - [ ] Draft rules hold before submission.
  - [ ] Separate-origin serving with download disposition.
  - [ ] Scanning is never claimed beyond `[unverified]`.
  - [ ] Deletion and retention cover the bytes.
- **Test plan:** a storage test; a serving test; a deletion test.
- **Sources:** our design; the serving rule follows FRM-006.
- **Baseline:** `[ ]` no upload storage exists.
- **Arabic and RTL:** No user-facing text beyond FUL-001.

### FUL-003 The owner sees a file as a named thing they chose to fetch, and exports stay references-first

- **Parent / sub-features:** FUL-001. Children FUL-003.1 (the inbox), FUL-003.2 (the export).
- **What it does:** The inbox shows each upload as a named file with its size; fetching is a deliberate act; the CSV carries references and the archive option carries the bytes, per FRS-007 rule 8.
- **Rules and edge cases:**
  - 1. The inbox row shows the file name, size and type, with a fetch action per file, because an owner scanning an inbox needs the what before the bytes.
  - 2. Fetching opens the separate-origin download (FUL-002), never an inline preview in the app, because inline is how a crafted file becomes a script's stage.
  - 3. The CSV export carries name and hash per FRS-007 rule 8, with the byte archive as the separate stated option, so a spreadsheet never silently balloons into a drive-filler.
  - 4. The byte archive option states its total size before running and expires like any export link (XAR-001's family), because bytes on a permanent link are bytes lost to the owner.
  - 5. An approval-gated form (APR-001's family) shows pending responses' file names but their bytes fetch only after approval, because pending means not yet accepted, bytes included.
  - 6. A test reads the inbox and asserts names, sizes and the per-file fetch.
  - 7. A test exports CSV and asserts references; a test runs the archive option and asserts its size statement and expiry.
  - 8. A test asserts pending bytes refuse until approval.
- **Data:** the upload rows (FUL-002).
- **API and events:** part of the inbox, download and export routes. No new events.
- **UI:** the inbox file list and the archive option.
- **Repo placement:** core `packages/core/src/forms/upload-field.ts` (`new`), tests (`new`).
- **Dependencies:** FUL-001, FUL-002, FRS-007, APR-001, XAR-001.
- **Acceptance:**
  - [ ] Named files with per-file fetch.
  - [ ] No inline preview, ever.
  - [ ] CSV carries references; bytes are the stated option.
  - [ ] The byte archive states size and expires.
  - [ ] Pending bytes wait for approval.
- **Test plan:** an inbox test; an export test; a pending test.
- **Sources:** our design.
- **Baseline:** `[ ]` no owner-side handling exists.
- **Arabic and RTL:** The file list and options are translated.
