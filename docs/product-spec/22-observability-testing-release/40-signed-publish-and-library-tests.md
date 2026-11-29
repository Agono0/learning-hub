# 22.40 Signed publish and library tests

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `apps/worker/tests/signed.test.ts` (575 lines; the publish authentication tests, the verified id helper tests and the library attribution tests read through their test names and key assertions; the study room part is covered in 21.44): anonymous and registered publish, 401, 403 and 503 fail closed answers, audience pinned to the expected host, body limits as 4xx, verified ids only from a signed digest, replay returns the stored row and anonymous ids never look verified. The worker code was not read and the tests were not run here.

### REL-2698 Anonymous and registered publish

- **Parent / sub-features:** REL-2686 area 22.
- **What it does:** A publish is either labelled Anonymous or tied to a registered alias.
- **Rules and edge cases:**
  - 1. An anonymous publish is labelled Anonymous and not verified.
  - 2. Caller set fields such as the id, downloads and rating are ignored, so an id chosen as item evil is not used.
  - 3. Downloads start at 0 and the rating starts at 5 in the test, `[unverified]` as defaults.
  - 4. A registered key publishes under its registered alias and is marked verified.
  - 5. A replay of the same signed request returns the same item id and inserts once.
  - 6. A replay does not change the stored downloads.
  - 7. Library size is 1 after both.
  - 8. The tests assert these values.
- **Data:** the library table, a fake D1 in the test.
- **API and events:** the library publish route with 401, 403, 503 and 4xx answers.
- **UI:** a library publish screen.
- **Repo placement:** `apps/worker/tests/signed.test.ts`:`:98` to `:144`.
- **Dependencies:** REL-2698.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/worker/tests/signed.test.ts`:`:98` to `:144`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Aliases may be Arabic and are shown right to left.

### REL-2699 Bad credentials fail closed

- **Parent / sub-features:** REL-2698.
- **What it does:** A credential that fails is refused and never becomes an anonymous publish.
- **Rules and edge cases:**
  - 1. Invalid credentials answer 401 and the library stays empty.
  - 2. A valid signature from an unregistered key answers 403.
  - 3. With no identity store a credentialed request answers 503, not anonymous.
  - 4. With no trusted host configured a credentialed request answers 503 and the library stays empty.
  - 5. An anonymous request still answers 200 in that case.
  - 6. The expected host setting pins the audience and not the request host, so a mismatch answers 401.
  - 7. No refusal says which part failed beyond its code.
  - 8. The tests assert the codes and the library size.
- **Data:** the library table, a fake D1 in the test.
- **API and events:** the library publish route with 401, 403, 503 and 4xx answers.
- **UI:** a library publish screen.
- **Repo placement:** `apps/worker/tests/signed.test.ts`:`:145` to `:259`.
- **Dependencies:** REL-2698.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/worker/tests/signed.test.ts`:`:145` to `:259`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Aliases may be Arabic and are shown right to left.

### REL-2700 Body limits

- **Parent / sub-features:** REL-2698.
- **What it does:** Oversize bodies and invalid items are refused with 4xx.
- **Rules and edge cases:**
  - 1. An oversize body is refused with a client error.
  - 2. An invalid item is refused with a client error.
  - 3. Nothing is inserted for a refused request.
  - 4. The size limit applies before parsing.
  - 5. The exact limits were not read in this entry, `[unverified]`.
  - 6. A refusal message names the field, `[unverified]`.
  - 7. The screen shows a short fix message.
  - 8. The tests assert the 4xx.
- **Data:** the library table, a fake D1 in the test.
- **API and events:** the library publish route with 401, 403, 503 and 4xx answers.
- **UI:** a library publish screen.
- **Repo placement:** `apps/worker/tests/signed.test.ts`:`:261` to `:345`.
- **Dependencies:** REL-2698.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/worker/tests/signed.test.ts`:`:261` to `:345`.
- **Baseline:** `[x]` tests exist, the limits `[unverified]`.
- **Arabic and RTL:** Aliases may be Arabic and are shown right to left.

### REL-2701 Verified ids come only from a signed digest

- **Parent / sub-features:** REL-2698.
- **What it does:** The item id tells whether the author was verified.
- **Rules and edge cases:**
  - 1. A verified id is item plus 32 hex characters derived from a signed request digest.
  - 2. The legacy shape item with a time stamp and four letters is not verified.
  - 3. An invalid id and an undefined id are not verified.
  - 4. An unsigned client cannot choose a digest shaped id or overwrite a verified row.
  - 5. Twenty five anonymous publishes give 25 rows and none has a verified shaped id.
  - 6. The verified row keeps its title and author after an anonymous attempt.
  - 7. The id is the proof, and the flag follows it.
  - 8. The tests assert these facts.
- **Data:** the library table, a fake D1 in the test.
- **API and events:** the library publish route with 401, 403, 503 and 4xx answers.
- **UI:** a library publish screen.
- **Repo placement:** `apps/worker/tests/signed.test.ts`:`:489` to `:545`.
- **Dependencies:** REL-2698.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/worker/tests/signed.test.ts`:`:489` to `:545`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Aliases may be Arabic and are shown right to left.

### REL-2702 A replay returns the stored row

- **Parent / sub-features:** REL-2698.
- **What it does:** A signed replay never changes what was stored.
- **Rules and edge cases:**
  - 1. A replay returns the stored author and content.
  - 2. A changed alias in the replay is ignored.
  - 3. The id is the same as the first.
  - 4. No second row is inserted.
  - 5. Downloads are not reset.
  - 6. A stored row is changed only through its own rules, `[unverified]`.
  - 7. The learner can see who published a row.
  - 8. The test asserts equal id, author and title.
- **Data:** the library table, a fake D1 in the test.
- **API and events:** the library publish route with 401, 403, 503 and 4xx answers.
- **UI:** a library publish screen.
- **Repo placement:** `apps/worker/tests/signed.test.ts`:`:546` to `:575`.
- **Dependencies:** REL-2698.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/worker/tests/signed.test.ts`:`:546` to `:575`.
- **Baseline:** `[x]` test exists.
- **Arabic and RTL:** Aliases may be Arabic and are shown right to left.

### REL-2703 Anonymous ids look anonymous

- **Parent / sub-features:** REL-2698.
- **What it does:** Anonymous ids can be told from verified ones.
- **Rules and edge cases:**
  - 1. Every anonymous id in many samples is not digest shaped.
  - 2. So an anonymous publish can never collide with a verified id.
  - 3. The check ran over 25 samples in the test.
  - 4. The id carries no personal data.
  - 5. The library screen shows Anonymous, and a verified mark for signed rows.
  - 6. The mark is not a rank.
  - 7. No price is attached to library rows.
  - 8. The test asserts 25 rows with no verified shape.
- **Data:** the library table, a fake D1 in the test.
- **API and events:** the library publish route with 401, 403, 503 and 4xx answers.
- **UI:** a library publish screen.
- **Repo placement:** `apps/worker/tests/signed.test.ts`:`:531` to `:545`.
- **Dependencies:** REL-2698.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/worker/tests/signed.test.ts`:`:531` to `:545`.
- **Baseline:** `[x]` test exists.
- **Arabic and RTL:** Aliases may be Arabic and are shown right to left.
