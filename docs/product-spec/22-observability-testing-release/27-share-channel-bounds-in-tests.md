# 22.27 Tests for share channel bounds

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/share-channels/engine.ts` (see 21.26). This file states the tests the bounds need. The numeric MAX values were not read, so each test reads the constant by import and never hard codes a number, which keeps the test true if the value changes.

### REL-2619 Tests read the constants, not copies

- **Parent / sub-features:** REL-2501 area 22.
- **What it does:** A bound test imports the constant it checks.
- **Rules and edge cases:**
  - 1. 1. A test never writes the number of a bound by hand.
  - 2. 2. A test builds a value at the bound and one above it, using the imported constant.
  - 3. 3. At the bound the manifest is accepted.
  - 4. 4. One above the bound it is refused.
  - 5. 5. The refusal text names the bound kind.
  - 6. 6. The same pattern is used for items, versions, depth, nodes and bytes.
  - 7. 7. A new bound without a test is listed by a coverage check.
  - 8. 8. A test file lists every `MAX_` constant exported and asserts each is used in a test.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/share-channels.test.ts` `[unverified]` whether the file exists.
- **Dependencies:** REL-2501.
- **Acceptance:**
  - [ ] Each bound has an at and over test.
  - [ ] No hard coded number.
- **Test plan:** an at-bound test; an over-bound test; a coverage listing test.
- **Sources:** `packages/core/src/share-channels/engine.ts:57`.
- **Baseline:** `[~]` tests may exist, not opened.
- **Arabic and RTL:** Not applicable.

### REL-2620 A hostile deep document

- **Parent / sub-features:** REL-2619.
- **What it does:** A deeply nested item is refused before it expands in memory.
- **Rules and edge cases:**
  - 1. 1. The depth bound is checked by `measureJson` before parsing finishes into a tree.
  - 2. 2. A document nested far over the bound is refused fast.
  - 3. 3. The refusal does not overflow the stack.
  - 4. 4. The test measures that the refusal time is small, under 1 second.
  - 5. 5. Memory use stays flat in the test, `[unverified]` how measured.
  - 6. 6. A wide document with many nodes is refused by the node bound.
  - 7. 7. A long string is refused by the byte bound.
  - 8. 8. A test builds each of the three hostile documents and asserts the right reason each.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/share-channels.test.ts`.
- **Dependencies:** REL-2619.
- **Acceptance:**
  - [ ] Each hostile shape is refused with its own reason.
  - [ ] No stack overflow.
- **Test plan:** a deep test; a wide test; a long-string test.
- **Sources:** `packages/core/src/share-channels/engine.ts:64`.
- **Baseline:** `[~]` `measureJson` is used in the schema, tests `[unverified]`.
- **Arabic and RTL:** Not applicable.

### REL-2621 Total size across versions

- **Parent / sub-features:** REL-2619.
- **What it does:** Many small versions cannot add up past the cap.
- **Rules and edge cases:**
  - 1. 1. The cap is checked cumulatively across versions.
  - 2. 2. The check stops at the first version that crosses the cap.
  - 3. 3. The message is manifest content exceeds the total size cap.
  - 4. 4. A manifest at exactly the cap is accepted.
  - 5. 5. A manifest one byte over is refused, using the measured size, which is approximate, so the test uses a margin.
  - 6. 6. Content sizes are measured once per item and cached.
  - 7. 7. A test builds many just-under-cap items and asserts refusal on the sum.
  - 8. 8. A test asserts the cache gives the same answer on a second parse.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/share-channels.test.ts`.
- **Dependencies:** REL-2619.
- **Acceptance:**
  - [ ] The sum is capped.
  - [ ] The message is exact.
- **Test plan:** a sum test; a margin test; a cache test.
- **Sources:** `packages/core/src/share-channels/engine.ts:105` to `:117`.
- **Baseline:** `[x]` the check exists, tests `[unverified]`.
- **Arabic and RTL:** Not applicable.

### REL-2622 Schema literal and version tag

- **Parent / sub-features:** REL-2619.
- **What it does:** A manifest of another schema version is refused.
- **Rules and edge cases:**
  - 1. 1. `v` must be the number 2 and `schema` must be lh-share/v2.
  - 2. 2. A manifest with v 1 is refused.
  - 3. 3. A manifest with an unknown schema tag is refused.
  - 4. 4. The refusal says the version is not supported, not a parse error.
  - 5. 5. The learner is told to update the app if the tag is newer.
  - 6. 6. An older tag may be read by a migration, `proposal`, and is refused until one exists.
  - 7. 7. The error does not echo the document.
  - 8. 8. A test feeds v 3 and asserts the update the app message.
- **Data:** none.
- **API and events:** none.
- **UI:** an update the app message.
- **Repo placement:** `packages/core/src/share-channels/engine.ts:91`.
- **Dependencies:** REL-2619.
- **Acceptance:**
  - [ ] Unknown versions are refused plainly.
  - [ ] The document is not echoed.
- **Test plan:** a v1 test; a v3 test; a no-echo test.
- **Sources:** `packages/core/src/share-channels/engine.ts:93`.
- **Baseline:** `[x]` the literals exist.
- **Arabic and RTL:** The message is bilingual.

### REL-2623 Checksum and revision rules under test

- **Parent / sub-features:** REL-2619.
- **What it does:** Revision and checksum behaviours have tests.
- **Rules and edge cases:**
  - 1. 1. A revision is a non-negative integer.
  - 2. 2. A version number is a positive integer.
  - 3. 3. A negative revision is refused.
  - 4. 4. A zero version is refused.
  - 5. 5. A checksum shorter than 4 characters is refused.
  - 6. 6. A changelog over 500 characters is refused.
  - 7. 7. A title over 200 or a description over 1000 is refused.
  - 8. 8. One test per rule asserts the refusal.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/share-channels.test.ts`.
- **Dependencies:** REL-2619.
- **Acceptance:**
  - [ ] Each rule has a test.
  - [ ] Messages name the field.
- **Test plan:** eight one-rule tests.
- **Sources:** `packages/core/src/share-channels/engine.ts:62`, `:80` to `:108`.
- **Baseline:** `[x]` the rules exist, tests `[unverified]`.
- **Arabic and RTL:** Not applicable.

### REL-2624 A publish round trip

- **Parent / sub-features:** REL-2619.
- **What it does:** A published manifest parses back to the same data.
- **Rules and edge cases:**
  - 1. 1. A built manifest serialises to text and parses to an equal manifest.
  - 2. 2. Defaults are filled the same on both sides, for description and changelog.
  - 3. 3. Unknown extra keys are stripped or refused by a stated rule, `[unverified]` which.
  - 4. 4. The round trip keeps Arabic text intact.
  - 5. 5. The round trip keeps item order.
  - 6. 6. The round trip is deterministic for the same input.
  - 7. 7. A failure names the first differing path.
  - 8. 8. A test round trips one deck manifest and one course manifest.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/share-channels.test.ts`.
- **Dependencies:** REL-2619.
- **Acceptance:**
  - [ ] Round trips are equal.
  - [ ] Arabic text survives.
- **Test plan:** a deck round trip; a course round trip; an order test.
- **Sources:** `packages/core/src/share-channels/engine.ts:53` and `:91`.
- **Baseline:** `[ ]` not verified.
- **Arabic and RTL:** A fixed Arabic fixture string is used in the round trip.
