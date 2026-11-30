# 22.41 Worker hardening tests

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/worker/tests/hardening.test.ts` (243 lines, fully read). The code under test (`apps/worker/src/telemetry.ts`, `validation.ts`, `index.ts`) was not read and the tests were not run, so each entry describes what the test asserts, not proven behaviour. Findings: the join validation test asserts status values studying, break and idle only; stats tests refuse out of range numbers instead of clamping; the byte budget test allows two chunks over the cap.

### REL-2704 Credential redaction test

- **Parent / sub-features:** REL-101
- **What it does:** A test shows URL credentials are redacted in one linear pass.
- **Rules and edge cases:**
  - 1. The test redacts the password in `https://bob:hunter2@example.com/x` and keeps the host.
  - 2. A URL with an at sign only in the path is left unchanged.
  - 3. A hostile text of 20000 scheme markers with no at sign is returned unchanged.
  - 4. The hostile case guards against slow backtracking, which the test cannot time, a finding.
  - 5. No timing assertion exists, so a slow regex would pass if it still returned the same text.
  - 6. The user name stays visible and only the password is replaced.
  - 7. The test calls `redactUrlCredentials` only.
  - 8. A proposal adds a time budget to the hostile case.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/hardening.test.ts`:`:23` to `:34`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/worker/tests/hardening.test.ts`:`:23` to `:34`
- **Baseline:** `[x]` test exists, timing `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2705 Whole report sanitization test

- **Parent / sub-features:** REL-102
- **What it does:** A test shows every report field is cleaned, not only message and stack.
- **Rules and edge cases:**
  - 1. The test puts a GitHub token pattern in the error name and expects the redaction tag for GitHub tokens.
  - 2. It puts a password pair in the app version and expects the generic redaction tag.
  - 3. It puts a bearer token in the device ABI field and expects the generic tag.
  - 4. Three fields cover three different patterns.
  - 5. Fields such as component and breadcrumbs are not checked here, a gap.
  - 6. The report is built from the schema parse with defaults.
  - 7. The test calls `sanitizeCrashReport` only.
  - 8. A proposal adds one case per remaining field.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/hardening.test.ts`:`:16` to `:17` and `:36` to `:47`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/worker/tests/hardening.test.ts`:`:16` to `:17` and `:36` to `:47`
- **Baseline:** `[x]` test exists, other fields `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2706 Issue text neutralization test

- **Parent / sub-features:** REL-807
- **What it does:** A test shows mentions, backticks, HTML and fences cannot break out of the issue text.
- **Rules and edge cases:**
  - 1. The title must hold no at sign followed by a letter and no backtick.
  - 2. Outside the template fence the body must hold no mention and no hash followed by a digit.
  - 3. The body must not contain a closing code tag.
  - 4. The body must hold exactly two fence markers, the template's own.
  - 5. The input mixes a mention, an issue reference, a fence, an image link and breadcrumbs as strings and objects.
  - 6. An image link is in the input, but no assertion is made that it is removed, a finding.
  - 7. The 64 character argument is a fake hash for the body template.
  - 8. A proposal asserts that image links are inert.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/hardening.test.ts`:`:49` to `:68`
- **Dependencies:** REL-807
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/worker/tests/hardening.test.ts`:`:49` to `:68`
- **Baseline:** `[x]` test exists, image link `[~]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2707 Report size limit test

- **Parent / sub-features:** REL-101
- **What it does:** A test shows a field over its limit and too many breadcrumbs are refused.
- **Rules and edge cases:**
  - 1. A stack one character over `CRASH_LIMITS.stack` fails the schema.
  - 2. A breadcrumb list one over `CRASH_LIMITS.breadcrumbs` fails the schema.
  - 3. Both cases use the minimum valid fields so the size is the only fault.
  - 4. The limits are read from the exported constant, not hard coded.
  - 5. Other field limits are not tested here, a gap.
  - 6. The test uses `safeParse` and reads only the success flag.
  - 7. The error message is not asserted.
  - 8. A proposal tests each field's limit.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/hardening.test.ts`:`:70` to `:84`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/worker/tests/hardening.test.ts`:`:70` to `:84`
- **Baseline:** `[x]` test exists, other limits `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2708 Capped body reader tests

- **Parent / sub-features:** REL-2203
- **What it does:** Tests show the body reader stops at the cap and counts bytes.
- **Rules and edge cases:**
  - 1. A stream of 1024 byte chunks with a cap of 4096 must return null and be cancelled.
  - 2. The test allows at most two chunks over the cap, so the bound is cap plus 2048.
  - 3. A body of exactly 65536 bytes is accepted and one byte more gives null.
  - 4. A test asserts `CRASH_LIMITS.bodyBytes` equals 65536.
  - 5. Three euro signs make nine bytes, and 2000 of them make 6000 bytes: a cap of 5000 refuses and 6000 accepts.
  - 6. Bytes are counted, not characters.
  - 7. The stream test uses a zero high water mark so reads are pulled one at a time.
  - 8. A proposal tests a stream that errors midway.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/hardening.test.ts`:`:86` to `:130`
- **Dependencies:** REL-2203
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/worker/tests/hardening.test.ts`:`:86` to `:130`
- **Baseline:** `[x]` tests exist, stream error `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2709 Oversize and error leak tests for crash intake

- **Parent / sub-features:** REL-2204
- **What it does:** Tests show an oversized report gets 413 and a GitHub failure text is not echoed.
- **Rules and edge cases:**
  - 1. A body of 200000 characters gets status 413 and no outbound fetch happens.
  - 2. A request that declares a content length of 10 but sends a large body also gets 413.
  - 3. The declared length is not trusted, a rule the second case proves.
  - 4. A GitHub 500 with a secret text gives a response that does not contain that text.
  - 5. The tests replace the global fetch and restore it afterward.
  - 6. The restore is called at the end of each test and not in a finally block, so a failed assertion could leak the stub, a finding.
  - 7. The token is a fake value in the env object.
  - 8. A proposal moves the restore to an after each hook.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/hardening.test.ts`:`:132` to `:167`
- **Dependencies:** REL-2204
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/worker/tests/hardening.test.ts`:`:132` to `:167`
- **Baseline:** `[x]` tests exist, restore `[~]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2710 Stats sync validation tests

- **Parent / sub-features:** REL-2201
- **What it does:** Tests show invalid stats are refused, never clamped, and never reach the database.
- **Rules and edge cases:**
  - 1. A normal payload with id, alias, weekly XP, streak and level is accepted.
  - 2. Twelve bad payloads are refused: null, an array, an id with a space, an id of 65 characters, a numeric alias, a blank alias, a string XP, a float XP, a negative XP, an XP of one trillion, a NaN streak and a level of zero.
  - 3. The title says the cases are refused instead of clamped.
  - 4. A route call with a huge XP returns 400 and the database run is never called.
  - 5. A body that is not JSON also returns 400.
  - 6. A database that throws gets a generic 500 whose text has no database error name.
  - 7. The database is a stub that records calls only.
  - 8. A proposal tests the exact upper bound of XP.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/hardening.test.ts`:`:170` to `:221`
- **Dependencies:** REL-2201
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/worker/tests/hardening.test.ts`:`:170` to `:221`
- **Baseline:** `[x]` tests exist, upper bound `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2711 Join participant validation test

- **Parent / sub-features:** REL-2201
- **What it does:** A test shows which join participants are valid.
- **Rules and edge cases:**
  - 1. A participant with id, alias, status, streak and cards reviewed is valid.
  - 2. The three statuses studying, break and idle are valid, taken from the shared participant schema.
  - 3. The status away is refused.
  - 4. An id with angle brackets is refused.
  - 5. An alias of 201 characters is refused.
  - 6. A negative streak, an avatar of 17 characters and a string card count are refused.
  - 7. A null input is refused.
  - 8. A test asserts the exact alias limit of 200 and avatar limit of 16 as the boundary pairs shown.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/hardening.test.ts`:`:223` to `:242`
- **Dependencies:** REL-2201
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/worker/tests/hardening.test.ts`:`:223` to `:242`
- **Baseline:** `[x]` test exists. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
