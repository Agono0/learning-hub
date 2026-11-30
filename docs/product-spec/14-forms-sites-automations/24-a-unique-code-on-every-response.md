# 14.24 A unique code on every response

Header: repo read at branch head `f133ee64` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns giving each submission a short, stated code: a registration number, a ticket code, a reference the respondent can quote. The response inbox is `03-form-publishing-and-responses.md` (FRS-002); the submitter's confirmation is FRS-006; exports are FRS-007.

Read in the tree before writing:

- No response table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- FRS-006 owns what the submitter is told after submitting; the code is one part of that confirmation, and this file states only how the code is made and guaranteed.
- FRS-004 owns the one-submission rule; a code is per submission, never per person, and this file keeps that straight.

### SRL-001 Each submission gets a code that is unique, short and stated in format

- **Parent / sub-features:** root of 14.24. Children SRL-002 (the format and its guarantee), SRL-003 (where the code works).
- **What it does:** When the owner turns it on, every submission receives a code in a stated format, shown to the respondent and stored with the response.
- **Rules and edge cases:**
  - 1. The feature is off by default and on per form; the owner picks the format from stated templates, such as a running number, a number with a prefix, or a date-based code, and the setting shows an example of each.
  - 2. The code is short enough to read over the phone, uses an alphabet stated to avoid look-alike characters, and the format's collision space is stated honestly for the form's expected volume.
  - 3. The code is assigned at submit time in the same transaction as the response (FRS-004), so a retried submission keeps one code and a failed submission burns none.
  - 4. The code is shown on the confirmation (FRS-006) with one line telling the respondent to keep it, and it is in the owner-visible inbox row (FRS-002) and the export (FRS-007).
  - 5. A withdrawn or corrected response (16-withdrawing-and-correcting-responses) keeps its code; a correction never issues a new one, and the record says the code stayed.
  - 6. A test submits twice with retries and asserts one code per submission, none burned, none duplicated.
  - 7. A test corrects a response and asserts the code is unchanged.
  - 8. A test submits at volume and asserts uniqueness holds across the stated space.
- **Data:** `responses.code` (`new` column, unique per form), migration number placeholder.
- **API and events:** part of the submit route. No new events.
- **UI:** the format setting with examples and the code on the confirmation.
- **Repo placement:** core `packages/core/src/forms/codes.ts` (`new`), tests (`new`).
- **Dependencies:** FRS-002, FRS-004, FRS-006, FRS-007.
- **Acceptance:**
  - [ ] Off by default; stated formats with examples.
  - [ ] Short, look-alike-free alphabet with the collision space stated.
  - [ ] Assigned in the submit transaction; retries keep one code.
  - [ ] Shown to the respondent and carried in inbox and export.
  - [ ] Corrections keep the code.
- **Test plan:** a transaction test; a retry test; a correction test; a volume test.
- **Sources:** our design.
- **Baseline:** `[ ]` no code column exists.
- **Arabic and RTL:** The code is Latin-only by design and never mirrored; the keep-it line is translated.

### SRL-002 The running number is per form, gapless only where stated, and never reused

- **Parent / sub-features:** SRL-001. Children SRL-002.1 (the sequence), SRL-002.2 (no reuse).
- **What it does:** For number-based formats the sequence is per form, monotonic, and honest about gaps; a code once issued is never reissued, even after deletions.
- **Rules and edge cases:**
  - 1. The sequence is per form, so two forms never share numbers; the prefix template can carry the form's mark so codes read sensibly out of context.
  - 2. The sequence is monotonic but not promised gapless: a deleted response (retention or a member-data request, DGL-001) leaves a gap, and the owner-facing note says gaps mean deletions, nothing more sinister.
  - 3. A code is never reissued: deleting response 41 does not make the next response 41, and the inbox and export keep referring to the gap by its old number.
  - 4. Concurrent submissions cannot collide or steal ordering meaning: the number says when the response was recorded, and the submit timestamp (FRS-002) remains the sortable truth.
  - 5. Importing responses (06-import-and-migration) assigns codes from the top of the sequence, and the import report states the range it used, so imported and native codes never mix origins silently.
  - 6. A test deletes a response and asserts the gap stays and the note explains it.
  - 7. A test runs concurrent submissions and asserts no collision and timestamp ordering.
  - 8. A test imports responses and asserts the stated range and no origin mixing.
- **Data:** the sequence state per form (`new`).
- **API and events:** part of the submit and import routes. No new events.
- **UI:** the gap note and the import range line.
- **Repo placement:** core `packages/core/src/forms/codes.ts` (`new`), tests (`new`).
- **Dependencies:** SRL-001, FRS-002, DGL-001, MIG-001.
- **Acceptance:**
  - [ ] Sequences are per form.
  - [ ] Gaps are possible and explained.
  - [ ] No code is ever reissued.
  - [ ] Concurrency is safe; timestamps remain the ordering truth.
  - [ ] Imports use a stated fresh range.
- **Test plan:** a gap test; a no-reuse test; a concurrency test; an import test.
- **Sources:** our design.
- **Baseline:** `[ ]` no sequence exists.
- **Arabic and RTL:** The note is translated; codes stay Latin.

### SRL-003 The code works for lookup by the owner, and for nothing the respondent did not agree to

- **Parent / sub-features:** SRL-001. Children SRL-003.1 (lookup), SRL-003.2 (the boundary).
- **What it does:** The owner can find a response by its code instantly; the code never becomes a public lookup key, an access credential, or a way to enumerate responses.
- **Rules and edge cases:**
  - 1. The owner searches by code in the inbox (FRS-002) and lands on the exact response; partial codes match with the results listed, never auto-opened.
  - 2. The code grants no access by itself: there is no public "check your registration" endpoint keyed on the code, because a short code is guessable, and the setting screen states this boundary in one line.
  - 3. Where a respondent-facing lookup is wanted, it uses the response's own access grant (the per-link grant, LNK-001) with the code as a label, never as the secret.
  - 4. The code appears in webhook payloads (WHK-001) and the API as an ordinary field, and integrators are told in the field's description that it is a label, not a credential.
  - 5. Codes are excluded from any public share preview or embed (SIT-006, EMB-001); a published results page never lists them.
  - 6. A test searches by full and partial code and asserts the exact and listed behaviours.
  - 7. A test probes for a public code lookup and asserts none exists.
  - 8. A test asserts codes appear in no share preview or embed.
- **Data:** none new.
- **API and events:** the inbox search. No new events.
- **UI:** the search and the boundary line on the setting screen.
- **Repo placement:** core `packages/core/src/forms/codes.ts` (`new`), tests (`new`).
- **Dependencies:** SRL-001, FRS-002, LNK-001, WHK-001, SIT-006, EMB-001.
- **Acceptance:**
  - [ ] Owner lookup is instant; partial matches list, never auto-open.
  - [ ] No public lookup keyed on the code exists, and the screen says so.
  - [ ] Respondent-facing lookup uses grants, with the code as label only.
  - [ ] Integrators are told the code is a label.
  - [ ] Codes never appear in public surfaces.
- **Test plan:** a search test; a no-endpoint probe; a payload-description test; a public-surface test.
- **Sources:** our design.
- **Baseline:** `[ ]` no lookup exists.
- **Arabic and RTL:** The boundary line is translated.
