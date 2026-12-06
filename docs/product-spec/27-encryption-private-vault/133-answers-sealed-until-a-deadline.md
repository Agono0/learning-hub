# 27.133 Answers sealed until a deadline

**Baseline recheck, 2026-12-05, main 02520e002e:** 5 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/server/storage.ts` exists and the import graph reaches it; `apps/web/tests/storage.test.ts` imports it; not driven in a browser.

A learner may hand in an answer that no one can read until a time. These entries say how a seal works and what it proves.

### ENC-1260 A sealed answer is encrypted to the teacher

- **Parent / sub-features:** children ENC-1261, ENC-1262, ENC-1263, ENC-1267
- **What it does:** A sealed answer is encrypted on the learner's device to the teacher's key, and the service holds ciphertext until the deadline.
- **Rules and edge cases:**
  - 1. The answer is encrypted with a fresh key and that key is wrapped to the teacher.
  - 2. The service records the time it received the ciphertext.
  - 3. A test asserts that the service cannot read the answer.
  - 4. The teacher's device can open it at any time, so the seal is a rule of the app.
  - 5. The app hides sealed answers from staff until the deadline.
  - 6. A learner gets a receipt with the hash of the ciphertext and the time.
  - 7. The limits say that a teacher with the key and tools could read it early.
- **Data:** a sealed blob and a receipt.
- **API and events:** answer sealed event.
- **UI:** The submit screen.
- **Repo placement:** `packages/core/src/vault/sealed.ts` (new).
- **Dependencies:** ENC-560, ENC-1261, ENC-1262, ENC-1263, ENC-1267
- **Acceptance:**
  - [ ] Answers are encrypted to the teacher.
  - [ ] The service records the receipt time.
  - [ ] The unreadable test exists.
  - [ ] The seal is stated as an app rule.
  - [ ] Staff views hide early answers.
  - [ ] Receipts hold a hash.
  - [ ] The early read limit is stated.
- **Test plan:** a seal test, a receipt test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` sealing exists for exam packs, not for a learner's answer: `packages/core/src/exam-packs/pack.ts` seals a downloaded pack with its answer key inside (`packages/core/src/exam-packs/types.ts:4`, 22), and records `clockSkewMs` at download (31). Nothing encrypts an answer to a teacher's key.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1261 The receipt

- **Parent / sub-features:** parent ENC-1260
- **What it does:** A receipt proves that a particular ciphertext was received at a time, and does not prove what it holds.
- **Rules and edge cases:**
  - 1. The receipt holds a hash, a time, and the assignment id.
  - 2. The receipt is signed by the service.
  - 3. A test asserts that a changed ciphertext fails the hash.
  - 4. A learner can show the receipt to staff.
  - 5. The receipt holds no answer text.
  - 6. The limits say that a hash proves the file and not the meaning.
- **Data:** a signed receipt.
- **API and events:** receipt issued event.
- **UI:** The receipt view.
- **Repo placement:** `packages/core/src/vault/sealed.ts` (new).
- **Dependencies:** ENC-1260
- **Acceptance:**
  - [ ] The receipt has three facts.
  - [ ] It is signed.
  - [ ] The hash test exists.
  - [ ] Learners can show it.
  - [ ] No text is in it.
  - [ ] The meaning limit is stated.
- **Test plan:** a signature test, a hash test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/sealed-answer.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no receipt for a ciphertext.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1262 Opening at the deadline

- **Parent / sub-features:** parent ENC-1260
- **What it does:** At the deadline the teacher's app opens the answers and shows them, and a late answer is marked.
- **Rules and edge cases:**
  - 1. The app checks server time before opening.
  - 2. A late answer carries a late mark from the receipt time.
  - 3. A test asserts that an answer is not shown before the deadline in the app.
  - 4. A device clock change does not open early.
  - 5. An open is logged by count.
  - 6. The limits say that server time is trusted.
- **Data:** none.
- **API and events:** answers opened event.
- **UI:** The list.
- **Repo placement:** `packages/core/src/vault/sealed.ts` (new).
- **Dependencies:** ENC-1260, ENC-1261
- **Acceptance:**
  - [ ] The app checks server time.
  - [ ] Late answers are marked.
  - [ ] The early test exists.
  - [ ] Clock changes do not open early.
  - [ ] Opens are logged by count.
  - [ ] The trust limit is stated.
- **Test plan:** a time test, a late test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/sealed-answer.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no open-at-deadline path for an answer.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1263 Changing an answer before the deadline

- **Parent / sub-features:** parent ENC-1260
- **What it does:** A learner can replace a sealed answer, and only the newest one is opened.
- **Rules and edge cases:**
  - 1. A replace makes a new ciphertext and a new receipt.
  - 2. The earlier ciphertext is destroyed after 24 hours, our number.
  - 3. A test asserts that only the newest answer is opened.
  - 4. Both receipts stay valid as records.
  - 5. The teacher sees only the newest.
  - 6. The limits say that an earlier ciphertext may exist for a day.
- **Data:** a version list.
- **API and events:** answer replaced event.
- **UI:** The replace button.
- **Repo placement:** `packages/core/src/vault/sealed.ts` (new).
- **Dependencies:** ENC-1260
- **Acceptance:**
  - [ ] Replace makes a new ciphertext.
  - [ ] The old one is destroyed in 24 hours.
  - [ ] The test exists.
  - [ ] Both receipts stay.
  - [ ] The teacher sees the newest.
  - [ ] The day limit is stated.
- **Test plan:** a replace test, a destroy test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/sealed-answer.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no replace-before-deadline path.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1264 Several teachers

- **Parent / sub-features:** parent ENC-1260
- **What it does:** An answer can be sealed to more than one teacher, each with their own wrap.
- **Rules and edge cases:**
  - 1. A wrap is made per teacher.
  - 2. A teacher who leaves has the wrap removed.
  - 3. A test asserts that a removed teacher cannot open later answers.
  - 4. A teacher added later gets a wrap only through an existing teacher.
  - 5. The list of teachers is shown to the learner before submit.
  - 6. The limits say that each teacher can copy the answer.
- **Data:** a wrap per teacher.
- **API and events:** teacher wrap event.
- **UI:** The teacher list.
- **Repo placement:** `packages/core/src/vault/sealed.ts` (new).
- **Dependencies:** ENC-1260, ENC-1261
- **Acceptance:**
  - [ ] Wraps are per teacher.
  - [ ] Removal drops the wrap.
  - [ ] The test exists.
  - [ ] Later teachers need an existing one.
  - [ ] The list is shown.
  - [ ] The copy limit is stated.
- **Test plan:** a wrap test, a list test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/sealed-answer.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no wrap to more than one person.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1265 Large files

- **Parent / sub-features:** parent ENC-1260
- **What it does:** A sealed file is chunked and each chunk is encrypted, and the receipt covers the list of chunk hashes.
- **Rules and edge cases:**
  - 1. Chunks are 1 MB, our number.
  - 2. The receipt holds the hash of the chunk list.
  - 3. A test asserts that a missing chunk fails the receipt check.
  - 4. An upload that stops resumes at the next chunk.
  - 5. The cap is 200 MB.
  - 6. The limits say that sizes are visible.
- **Data:** a chunk list.
- **API and events:** file sealed event.
- **UI:** The upload bar.
- **Repo placement:** `packages/core/src/vault/sealed.ts` (new).
- **Dependencies:** ENC-1260
- **Acceptance:**
  - [ ] Chunks are 1 MB.
  - [ ] The receipt covers the list.
  - [ ] The test exists.
  - [ ] Uploads resume.
  - [ ] The cap is 200 MB.
  - [ ] The size limit is stated.
- **Test plan:** a chunk test, a resume test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` chunking exists for other payloads (`apps/web/src/server/storage.ts:48`); no sealed chunk list with hashes exists.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1266 After the deadline

- **Parent / sub-features:** parent ENC-1260
- **What it does:** After opening, answers become normal items readable by staff and by the learner, and the seal ends.
- **Rules and edge cases:**
  - 1. The answer is re wrapped to the group's staff key.
  - 2. The learner keeps their own copy.
  - 3. A test asserts that the learner can still read their answer.
  - 4. The seal record stays as a short line.
  - 5. Staff access follows the progress rules (PRM-1226).
  - 6. The limits say that the seal does not outlast the deadline.
- **Data:** a staff wrap.
- **API and events:** seal ended event.
- **UI:** The status.
- **Repo placement:** `packages/core/src/vault/sealed.ts` (new).
- **Dependencies:** ENC-1260, PRM-1226
- **Acceptance:**
  - [ ] The answer is re wrapped.
  - [ ] Learners keep a copy.
  - [ ] The test exists.
  - [ ] A seal record stays.
  - [ ] Staff access follows rules.
  - [ ] The end limit is stated.
- **Test plan:** a wrap test, a record test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/sealed-answer.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no transition from a sealed answer to a normal item.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1267 What this cannot promise

- **Parent / sub-features:** parent ENC-1260
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A seal cannot stop a teacher with the key reading early.
  - 2. A seal cannot prove what an answer means.
  - 3. A seal cannot make server time honest.
  - 4. A seal cannot hide sizes.
  - 5. A seal cannot stop copying after opening.
  - 6. A seal cannot outlast the deadline.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/sealed.ts` (new).
- **Dependencies:** ENC-1260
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
- **Baseline:** `[ ]` nothing exists: no limits text for this area.
- **Arabic and RTL:** The limits text is Arabic.
