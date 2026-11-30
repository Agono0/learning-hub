# 11.117 Answers collected from people outside the workspace

A form can take answers from anyone with the link. These entries say who reads the answers and what an answerer can cause.

### PRM-1186 An answer is data and not access

- **Parent / sub-features:** children PRM-1187, PRM-1188, PRM-1189, PRM-1193
- **What it does:** A person who submits an answer gains no right to the form, the workspace, or other answers.
- **Rules and edge cases:**
  - 1. A submit creates one answer row and nothing else.
  - 2. The submitter receives a receipt that shows only their own answer if the form allows it.
  - 3. A test asserts that a submit grants no role.
  - 4. An answer cannot set any field except the form's own fields.
  - 5. A submit with extra fields drops them.
  - 6. The form owner can see all answers, and others see them only if the form's audience allows.
  - 7. The limits say that anyone with the link can submit.
- **Data:** an answer row with a form id and a time.
- **API and events:** answer submitted event.
- **UI:** The thank you screen.
- **Repo placement:** `packages/core/src/permissions/responses.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1187, PRM-1188, PRM-1189, PRM-1193
- **Acceptance:**
  - [ ] A submit creates one row.
  - [ ] Receipts show own answers only.
  - [ ] The role test exists.
  - [ ] Only form fields are set.
  - [ ] Extra fields drop.
  - [ ] The audience rule holds.
  - [ ] The link limit is stated.
- **Test plan:** a submit test, a field test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no forms module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1187 Who reads the answers

- **Parent / sub-features:** parent PRM-1186
- **What it does:** Answers are readable by the form owner and by people the owner adds to a results audience, and by no one else.
- **Rules and edge cases:**
  - 1. The results audience is separate from the form's editors.
  - 2. An editor of the form is not a reader of answers unless added.
  - 3. A test asserts that an editor without results access sees no answers.
  - 4. A results reader sees answers and cannot edit the form.
  - 5. The audience can be narrowed to one person.
  - 6. A change applies at once.
  - 7. The limits say that a reader can copy answers.
- **Data:** a results audience.
- **API and events:** results audience changed event.
- **UI:** The results setting.
- **Repo placement:** `packages/core/src/permissions/responses.ts` (new).
- **Dependencies:** PRM-1186
- **Acceptance:**
  - [ ] The audiences are separate.
  - [ ] Editors need results access.
  - [ ] The editor test exists.
  - [ ] Readers cannot edit.
  - [ ] The audience can be one.
  - [ ] Changes are immediate.
  - [ ] The copy limit is stated.
- **Test plan:** an audience test, a role test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1188 Files uploaded by an answerer

- **Parent / sub-features:** parent PRM-1186
- **What it does:** An uploaded file is held, scanned, and readable only by the results audience.
- **Rules and edge cases:**
  - 1. The file is stored apart and tied to the answer.
  - 2. The file is not opened by the service.
  - 3. A test asserts that the file link fails for a non reader.
  - 4. A file waits for the scan before a reader can open it (see the held file entries).
  - 5. A file over 25 MB, our number, is refused.
  - 6. A type list limits uploads to those the form names.
  - 7. The limits say that a clean scan is not proof of safety.
- **Data:** a file row with a scan state.
- **API and events:** upload held event.
- **UI:** The file chip.
- **Repo placement:** `packages/core/src/permissions/responses.ts` (new).
- **Dependencies:** PRM-1186
- **Acceptance:**
  - [ ] Files are tied to answers.
  - [ ] The service does not open them.
  - [ ] The link test exists.
  - [ ] Scans come first.
  - [ ] The cap is 25 MB.
  - [ ] Types are limited.
  - [ ] The scan limit is stated.
- **Test plan:** a link test, a scan test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1189 Spam and floods

- **Parent / sub-features:** parent PRM-1186
- **What it does:** A form limits submits per device and shows the owner what was blocked.
- **Rules and edge cases:**
  - 1. A device may submit 10 answers an hour, our number.
  - 2. A blocked submit gets a stated retry answer.
  - 3. A test asserts that the 11th submit in an hour is refused.
  - 4. A hidden field trap rejects programs that fill every field.
  - 5. The owner sees counts of blocked submits.
  - 6. A form can require a sign in to submit.
  - 7. The limits say that patient programs can still submit.
- **Data:** counters per device token.
- **API and events:** submit throttled event.
- **UI:** The blocked count.
- **Repo placement:** `packages/core/src/permissions/responses.ts` (new).
- **Dependencies:** PRM-1186
- **Acceptance:**
  - [ ] The rate is 10 per hour.
  - [ ] The retry answer is stated.
  - [ ] The test exists.
  - [ ] A trap field exists.
  - [ ] Counts are shown.
  - [ ] Sign in can be required.
  - [ ] The patient limit is stated.
- **Test plan:** a rate test, a trap test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1190 Editing an answer after submit

- **Parent / sub-features:** parent PRM-1186
- **What it does:** An answerer can edit their answer through a private link until the form closes, and the link is the only proof.
- **Rules and edge cases:**
  - 1. The edit link holds a random value of at least 128 bits.
  - 2. The link is shown once and can be emailed to the answerer.
  - 3. A test asserts that the link fails after the close.
  - 4. An edit keeps the earlier version for the owner.
  - 5. The owner can disable edits.
  - 6. A lost link cannot be recovered by the service.
  - 7. The limits say that whoever holds the link can edit.
- **Data:** a link hash per answer.
- **API and events:** answer edited event.
- **UI:** The edit page.
- **Repo placement:** `packages/core/src/permissions/responses.ts` (new).
- **Dependencies:** PRM-1186
- **Acceptance:**
  - [ ] The link has 128 bits.
  - [ ] It is shown once.
  - [ ] The close test exists.
  - [ ] Versions are kept.
  - [ ] Edits can be disabled.
  - [ ] Lost links are lost.
  - [ ] The holder limit is stated.
- **Test plan:** a link test, a version test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1191 Answers and personal data

- **Parent / sub-features:** parent PRM-1186
- **What it does:** A form that asks for personal data shows a notice and a deletion path.
- **Rules and edge cases:**
  - 1. The form owner writes a purpose line that the answerer sees before submit.
  - 2. An answerer can ask for deletion through the receipt page.
  - 3. A test asserts that the purpose line shows on every form with a personal field.
  - 4. A deletion request is a task for the owner, and the answer stays until the owner acts.
  - 5. A form cannot be published with a personal field and no purpose line.
  - 6. The limits say that the service cannot decide what the owner does with the data.
- **Data:** a purpose line.
- **API and events:** deletion asked event.
- **UI:** The purpose line.
- **Repo placement:** `packages/core/src/permissions/responses.ts` (new).
- **Dependencies:** PRM-1186, PRM-1030
- **Acceptance:**
  - [ ] A purpose line shows.
  - [ ] Deletion can be asked.
  - [ ] The test exists.
  - [ ] Requests are tasks.
  - [ ] Publishing needs the line.
  - [ ] The owner limit is stated.
- **Test plan:** a notice test, a publish test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The purpose line follows the form language.

### PRM-1192 Deleting answers

- **Parent / sub-features:** parent PRM-1186
- **What it does:** The owner can delete one answer or all, and deletion is final after the trash period.
- **Rules and edge cases:**
  - 1. Deleted answers go to the trash for 30 days, our number.
  - 2. A form owner can delete without the trash for personal data requests.
  - 3. A test asserts that a final deletion removes files and rows.
  - 4. The results audience is told only by a count.
  - 5. Deleting the form deletes its answers after the trash period.
  - 6. The limits say that exports already made stay.
- **Data:** a trashed time.
- **API and events:** answers deleted event.
- **UI:** The delete dialog.
- **Repo placement:** `packages/core/src/permissions/responses.ts` (new).
- **Dependencies:** PRM-1186
- **Acceptance:**
  - [ ] The trash lasts 30 days.
  - [ ] Final deletion exists.
  - [ ] The test exists.
  - [ ] Readers see a count.
  - [ ] Form deletion follows.
  - [ ] The export limit is stated.
- **Test plan:** a trash test, a final test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1193 What this cannot promise

- **Parent / sub-features:** parent PRM-1186
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A form cannot stop a person from sharing the link.
  - 2. A form cannot tell who answered.
  - 3. A form cannot judge if an upload is safe.
  - 4. A form cannot recall an export.
  - 5. A form cannot stop a patient program.
  - 6. A form cannot decide how an owner uses answers.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/responses.ts` (new).
- **Dependencies:** PRM-1186
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
