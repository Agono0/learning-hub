# 14.64 A file upload field

Header: repo read at branch head `eb818542` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the file upload answer type: stated limits, honest storage, and safe handling of bytes that came from strangers. The field model is FFM-001's family (FFM-002.4 names the file type); publishing and the response inbox are FRS-001's family; export of uploads is FRS-007 rule 8's reference-plus-archive shape; storage accounting is SBD-001's family (folder 15).

Read in the tree before writing:

- FFM-002.4 names file as a field type; this file gives it its rules. FRS-007 already exports uploads as name and hash with a bytes archive, and this file's storage rules make that shape possible.
- The form is public-facing (FRS-005 owns spam and abuse); an upload field is the heaviest thing a stranger can send us, so limits are server-enforced per ENT-003's rule.

### FFU-001 An upload field states its accepted kinds and its size limit on the form, and the server enforces both

- **Parent / sub-features:** root of 14.64, in FFM-002's field-picker family. Children FFU-002 (storage and counting), FFU-003 (safety of received bytes).
- **What it does:** The owner picks the accepted file kinds and a size limit from stated choices; the respondent sees both before choosing a file, and the server refuses anything outside them.
- **Rules and edge cases:**
  - 1. Accepted kinds are chosen from a stated list of groups (images, documents, spreadsheets, audio, any), rendered on the form as real words ("PDF or image, up to 10 MB"), never as raw MIME strings, because a respondent should not have to read `application/pdf` to know what to send.
  - 2. The size limit is the smaller of the owner's choice and the plan's limit, enforced on the server per ENT-003, because a client-side check on a public form is decoration that any script can walk past.
  - 3. Kind checking reads the bytes, not the extension: a renamed executable is refused with the field's own words per FFM-002, because the extension is the sender's claim and the bytes are the fact.
  - 4. A refused upload tells the respondent which rule it broke (kind or size) and what the field accepts, because "upload failed" on a job application form costs someone a job.
  - 5. Multiple files per field are an owner toggle with a stated maximum count, off by default, because one field quietly becoming an inbox folder is how quotas die (`proposal`).
  - 6. A test uploads inside and outside the kind and size rules and asserts accept and the two stated refusals.
  - 7. A test renames a disallowed kind to an allowed extension and asserts the byte-level refusal.
  - 8. A test submits with the client checks bypassed and asserts the server refuses identically.
- **Data:** field settings on the form schema (kinds, size, count toggle); no new table.
- **API and events:** the response submit path (FRS-001's family) with the field's error codes; an upload staging endpoint (`new`).
- **UI:** the field's settings panel, the stated limits on the form, and the drop zone with its progress.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), upload handling `packages/core/src/forms/uploads.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-002, FRS-001, FRS-005, ENT-003.
- **Acceptance:**
  - [ ] Plain-words limits on the form.
  - [ ] Server-side enforcement of kind and size.
  - [ ] Bytes checked, not extensions.
  - [ ] Stated refusal reasons.
- **Test plan:** a rule test; a renamed-kind test; a bypass test.
- **Sources:** our design.
- **Baseline:** `[ ]` FFM-002.4 names the type; no limits or enforcement exist.
- **Arabic and RTL:** The stated limits and refusals are translated, sizes use the respondent's numerals, and the drop zone mirrors.

### FFU-002 Uploaded bytes are stored once, counted against the workspace's storage, and named as the respondent named them

- **Parent / sub-features:** FFU-001. Children FFU-002.1 (storage), FFU-002.2 (counting and cleanup).
- **What it does:** Each upload is stored once under its content hash, counts against the workspace's plan storage, and keeps the respondent's original filename as display text.
- **Rules and edge cases:**
  - 1. Storage is content-addressed with the respondent's filename kept as a display label, per FRS-007's name-and-hash reference shape, because two respondents sending the same file is one object, and the filename is text, not identity.
  - 2. The bytes count against the workspace's storage the moment the response is accepted, and the breakdown (SBD-001's family) attributes them to the form, because storage that appears later or nowhere is how a plan limit becomes a surprise bill.
  - 3. A response that is deleted or withdrawn frees its bytes on the same path other content frees them, with the archive option in FRS-007 unaffected, because keeping bytes of a response the owner deleted is both a quota lie and a data problem.
  - 4. Filenames render exactly as sent, including Arabic names, per the export family's keep-the-user's-words rule, and unsafe characters are neutralized at render, never by renaming, because the stored name is the respondent's fact.
  - 5. A test uploads the same bytes twice and asserts one stored object.
  - 6. A test deletes a response and asserts the freed count on the breakdown.
  - 7. A test submits an Arabic filename and asserts it round-trips.
- **Data:** the object store with content hash keys; a `form_uploads(response_id, hash, filename, byte_size)` join table (`new`, migration placeholder).
- **API and events:** the storage write path. Event `form.upload.stored`.
- **UI:** the response row's file chip with its name and size.
- **Repo placement:** core `packages/core/src/forms/uploads.ts` (`new`), storage accounting beside SBD-001's family, tests (`new`).
- **Dependencies:** FFU-001, FRS-007, SBD-001.
- **Acceptance:**
  - [ ] One object per unique content.
  - [ ] Immediate, attributed counting.
  - [ ] Deletion frees bytes.
  - [ ] Filenames kept as sent.
- **Test plan:** a dedupe test; a cleanup test; a filename test.
- **Sources:** our design.
- **Baseline:** `[ ]` no upload storage exists.
- **Arabic and RTL:** Filenames keep their direction inside the chip, and sizes are localized.

### FFU-003 Received files are served back defensively: no inline execution, no scanning promises we cannot keep

- **Parent / sub-features:** FFU-001. Children FFU-003.1 (serving), FFU-003.2 (stated limits).
- **What it does:** The owner downloads or previews uploads from the response inbox; every serve forces a safe content disposition, and the product states plainly that it does not scan for malware.
- **Rules and edge cases:**
  - 1. Downloads are served with a forced attachment disposition and a stored content type, never sniffed at serve time, because an upload field is a way to hand the owner a stranger's bytes and the browser must not be invited to execute them.
  - 2. Inline preview exists only for images we have re-encoded ourselves (`proposal`); every other kind is download-only, because rendering a stranger's PDF or HTML inside our origin is a gift to an attacker.
  - 3. The inbox states plainly that files are not scanned for malware, with a one-line "open with care" beside the download, because a scanning service is a paid third-party call we do not make, and pretending otherwise is worse than saying nothing.
  - 4. Access to an upload requires the same permission as reading the response, logged like other reads where the workspace enables read auditing, because the bytes are the response's most personal part.
  - 5. A test asserts the disposition and content type on download.
  - 6. A test without response permission is refused the bytes.
- **Data:** no new storage; the serve path reads FFU-002's table.
- **API and events:** the download endpoint (`new`); audit per the workspace's read-auditing setting.
- **UI:** the file chip's download and the scanning disclaimer.
- **Repo placement:** core `packages/core/src/forms/uploads.ts` (`new`), the download route (`new`), tests (`new`).
- **Dependencies:** FFU-002, FRS-002, FRS-009.
- **Acceptance:**
  - [ ] Forced safe disposition.
  - [ ] Preview only for re-encoded images.
  - [ ] The no-scanning limit is stated.
  - [ ] Permission-checked access.
- **Test plan:** a disposition test; a permission test.
- **Sources:** our design.
- **Baseline:** `[ ]` no upload serving exists.
- **Arabic and RTL:** The disclaimer is translated and the inbox mirrors.
