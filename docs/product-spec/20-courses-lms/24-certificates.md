# 20.24 Certificates

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/db/src/schema.ts` `certificates` (from line 569): `id`, `courseId` with cascade, `code` a short human checkable string, `issuedAt`, `snapshot` JSON of what was achieved at issue time, with the schema comment that re-issue keeps the code and there is one per course. A certificate is a record on the device, not a credential another party verifies. No money, ranking or public listing is involved.

### LMS-229 Issuing a certificate

- **Parent / sub-features:** LMS-223.
- **What it does:** A certificate is issued when the course rules are met, once per course.
- **Rules and edge cases:**
  - 1. 1. The rule for issue is stated on the course page and is checked from stored records.
  - 2. 2. One certificate per course exists, and a second issue returns the same row.
  - 3. 3. The row keeps `code` on re-issue, as the schema comment says.
  - 4. 4. `snapshot` records title, hours and exam score at the moment of issue.
  - 5. 5. A later change to the course does not change the snapshot.
  - 6. 6. A certificate is never issued for a retired course not completed before retirement.
  - 7. 7. Issue is one transaction.
  - 8. 8. A test issues twice and asserts one row and the same code.
- **Data:** `certificates`, existing.
- **API and events:** `POST /api/courses/:id/certificate` (`new`). Events: `certificate.issued` (`new`).
- **UI:** an Issue action.
- **Repo placement:** `packages/db/src/schema.ts`, `packages/core/src/courses/certificate.ts` (`new`).
- **Dependencies:** LMS-223.
- **Acceptance:**
  - [ ] One row per course.
  - [ ] The code survives re-issue.
- **Test plan:** a twice-issue test; a snapshot test; a retired-course test.
- **Sources:** `packages/db/src/schema.ts:569`.
- **Baseline:** `[~]` the table exists, issue rules are `[unverified]`.
- **Arabic and RTL:** The course title in the snapshot keeps its language.

### LMS-230 The certificate code

- **Parent / sub-features:** LMS-229.
- **What it does:** The code is short, readable and checkable by a person.
- **Rules and edge cases:**
  - 1. 1. The code uses a letter set that avoids look-alike characters.
  - 2. 2. The code has a check character so a typo is detected, `proposal`.
  - 3. 3. The code is unique across certificates in the database.
  - 4. 4. The code carries no personal data.
  - 5. 5. Checking a code is done on the device by looking it up, and says found or not found only.
  - 6. 6. A found code shows the course title and date, not the score, unless the learner shares it.
  - 7. 7. Codes are not guessable by counting.
  - 8. 8. A test generates 1000 codes and asserts uniqueness and no look-alike characters.
- **Data:** the existing `code` column.
- **API and events:** none. Events: `certificate.checked` (`new`).
- **UI:** a check field.
- **Repo placement:** `packages/core/src/courses/certificate.ts` (`new`).
- **Dependencies:** LMS-229.
- **Acceptance:**
  - [ ] Codes are unique.
  - [ ] Checking shows title and date only.
- **Test plan:** a uniqueness test; a character-set test; a check-character test.
- **Sources:** `packages/db/src/schema.ts:569`.
- **Baseline:** `[ ]` generation not found `[unverified]`.
- **Arabic and RTL:** A code is Latin letters and digits in both languages and read left to right inside right to left text.

### LMS-231 Showing and printing a certificate

- **Parent / sub-features:** LMS-229.
- **What it does:** A certificate shows as a page the learner can print or save as a file.
- **Rules and edge cases:**
  - 1. 1. The page is made from `snapshot`, so it never reads current course data.
  - 2. 2. It prints on A4 and Letter without clipping.
  - 3. 3. It contains the title, the date, the hours and the code.
  - 4. 4. It contains no score unless the learner chose to include it.
  - 5. 5. A file is saved on the device and never uploaded.
  - 6. 6. Arabic names and titles render right to left with joined letters.
  - 7. 7. A certificate for a deleted course cannot be opened, because the cascade removed it.
  - 8. 8. A test renders both languages and asserts the code and date are present.
- **Data:** none.
- **API and events:** none.
- **UI:** a certificate page and a print view.
- **Repo placement:** `apps/web/src/features/courses/certificate.tsx` (`new`).
- **Dependencies:** LMS-229.
- **Acceptance:**
  - [ ] Printing does not clip.
  - [ ] The score is opt in.
- **Test plan:** a render test; a print-size test; a deleted-course test.
- **Sources:** `packages/db/src/schema.ts:569`.
- **Baseline:** `[ ]` no page found.
- **Arabic and RTL:** The page is bilingual and mirrors by language.

### LMS-232 Certificates and deleted courses

- **Parent / sub-features:** LMS-229.
- **What it does:** Deleting a course deletes its certificate and the learner is warned first.
- **Rules and edge cases:**
  - 1. 1. The cascade at the `courseId` reference removes the certificate with the course.
  - 2. 2. The delete confirm says a certificate exists and will be lost.
  - 3. 3. A learner can save the certificate file before deleting.
  - 4. 4. Retiring a course instead of deleting keeps the certificate.
  - 5. 5. The warning appears only when a certificate exists.
  - 6. 6. A delete without the warning is a defect.
  - 7. 7. A restored backup brings the certificate back with the course.
  - 8. 8. A test deletes a course with a certificate and asserts the warning was shown.
- **Data:** none.
- **API and events:** none.
- **UI:** a confirm dialog line.
- **Repo placement:** `packages/core/src/courses/delete.ts` (`new`).
- **Dependencies:** LMS-229.
- **Acceptance:**
  - [ ] The warning names the certificate.
  - [ ] Retire keeps it.
- **Test plan:** a warning test; a retire test; a restore test.
- **Sources:** `packages/db/src/schema.ts:569`.
- **Baseline:** `[ ]` no warning found.
- **Arabic and RTL:** The dialog mirrors.

### LMS-233 Sharing a certificate

- **Parent / sub-features:** LMS-229.
- **What it does:** A learner can share a certificate and chooses what it shows.
- **Rules and edge cases:**
  - 1. 1. Sharing is an explicit action.
  - 2. 2. The shared content is title, date, hours and code, with score off by default.
  - 3. 3. A shared file has no learner id or device id.
  - 4. 4. A link to the certificate is not created, only a file.
  - 5. 5. A share can be revoked only by deleting the file the learner sent, and the help says so.
  - 6. 6. No ranking or public listing of certificates exists.
  - 7. 7. The share action is counted and the target is not logged.
  - 8. 8. A test shares with defaults and asserts no score field.
- **Data:** none.
- **API and events:** none. Events: `certificate.shared` (`new`).
- **UI:** a share action.
- **Repo placement:** `packages/core/src/courses/certificate.ts` (`new`).
- **Dependencies:** LMS-229.
- **Acceptance:**
  - [ ] The score is opt in.
  - [ ] No link is created.
- **Test plan:** a default-share test; a no-id test; a no-listing test.
- **Sources:** `packages/db/src/schema.ts:569`.
- **Baseline:** `[ ]` not found.
- **Arabic and RTL:** The shared file is bilingual.

### LMS-234 What a snapshot is allowed to hold

- **Parent / sub-features:** LMS-229.
- **What it does:** The snapshot is a small fixed set of facts.
- **Rules and edge cases:**
  - 1. 1. The allowed keys are title, hours, exam score and issue date, `proposal` for the exact list.
  - 2. 2. An unknown key is refused at write.
  - 3. 3. The snapshot is at most 2 KB.
  - 4. 4. Values are text or numbers only.
  - 5. 5. The snapshot never holds a learner name unless the learner added one for display.
  - 6. 6. A name, if added, is stored in the snapshot only and never elsewhere.
  - 7. 7. A snapshot is read only after issue.
  - 8. 8. A test writes an unknown key and an oversize snapshot and asserts both refused.
- **Data:** the existing `snapshot` JSON.
- **API and events:** none.
- **UI:** an optional name field.
- **Repo placement:** `packages/core/src/courses/certificate.ts` (`new`).
- **Dependencies:** LMS-229.
- **Acceptance:**
  - [ ] Unknown keys are refused.
  - [ ] The size limit holds.
- **Test plan:** an unknown-key test; a size test; a read-only test.
- **Sources:** `packages/db/src/schema.ts:569`.
- **Baseline:** `[ ]` no validation found, the column is `Record<string, unknown>`.
- **Arabic and RTL:** A name keeps its own direction.
