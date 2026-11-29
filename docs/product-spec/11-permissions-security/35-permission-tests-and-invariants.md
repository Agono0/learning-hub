# 11.35 Proving the permission layer

Permissions fail silently, so the tests are part of the design. These entries set the invariants, the test shapes and the canaries that would catch a leak before a person does.

### PRM-390 The invariant list

- **Parent / sub-features:** children PRM-391 (properties), PRM-395 (matrix), PRM-399 (limits)
- **What it does:** Six invariants are stated in one file, and every permission change must keep all six true.
- **Rules and edge cases:**
  - 1. Narrowest wins: no rule combination produces a wider answer than the narrowest applicable allow.
  - 2. Deny is final: an explicit deny cannot be overridden by any share, group or link.
  - 3. No widening by delegation: a guest, token or automation never has more than the principal it derives from.
  - 4. Removal is total: a removed member has no access on the next request, on every surface.
  - 5. Explanation matches enforcement: the reason returned by the explanation endpoint is the reason the enforcement used.
  - 6. Read and write agree: an actor who cannot read an item cannot write it, and the reverse is not claimed.
  - 7. A test exists per invariant, named after it, and a change that breaks one fails CI rather than review.
- **Data:** the invariant list as `INVARIANTS` constant with ids.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/permission-invariants.test.ts` (new).
- **Dependencies:** PRM-004, PRM-006, PRM-320, PRM-391.
- **Acceptance:**
  - [ ] Six invariants are listed with ids.
  - [ ] Each has a named test.
  - [ ] Narrowest-wins is tested over combinations.
  - [ ] Deny finality is tested.
  - [ ] Removal is tested per surface.
  - [ ] Explanation parity is tested.
- **Test plan:** the invariant suite in CI, a review checklist item for permission changes.
- **Sources:** our design.
- **Baseline:** `[ ]` no invariant suite exists; `packages/core/src/permissions/index.ts` holds the resolver (verified).
- **Arabic and RTL:** no direction-specific behavior.

### PRM-391 Property tests over role and share combinations

- **Parent / sub-features:** parent PRM-390; children PRM-392 (fuzz)
- **What it does:** A generated set of role, share, group and deny combinations is checked against an independent reference implementation of the rules.
- **Rules and edge cases:**
  - 1. The generator produces at least 10,000 combinations per run, stated as a proposal, and a fixed seed list for reproducibility.
  - 2. The reference implementation is written from the spec text, not from the resolver, so a shared bug is unlikely.
  - 3. A mismatch prints the combination, both answers and the invariant that broke.
  - 4. The property run is part of CI on every permission change and nightly in full.
  - 5. A combination that the reference cannot decide is a spec gap, and the test fails rather than skipping.
  - 6. A test asserts the generator's coverage counts per rule kind.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/permission-properties.test.ts` (new).
- **Dependencies:** PRM-390, PRM-005, PRM-003.
- **Acceptance:**
  - [ ] The generator runs 10,000 combinations by proposal.
  - [ ] The reference is independent.
  - [ ] Failures print the combination.
  - [ ] CI runs it on permission changes.
  - [ ] Undecidable combinations fail.
  - [ ] The coverage test exists.
- **Test plan:** the property suite, plus a seeded run in the nightly job.
- **Sources:** our design.
- **Baseline:** `[~]` a pure resolver exists at `packages/core/src/permissions/index.ts` (verified); no property tests exist.
- **Arabic and RTL:** no direction-specific behavior.

### PRM-392 Fuzzing the share resolver

- **Parent / sub-features:** parent PRM-391; children PRM-393 (canaries)
- **What it does:** Malformed and hostile share payloads are thrown at the resolver, and it must refuse rather than resolve to a wider answer.
- **Rules and edge cases:**
  - 1. The fuzzer mutates real share payloads: truncated tokens, wrong versions, unknown fields, nested groups, cyclic group references.
  - 2. Every malformed payload must produce a refusal, and a refusal is the safe outcome, not an error page.
  - 3. A cyclic group reference is refused with `group_cycle`, and the refusal is not a timeout.
  - 4. The fuzzer runs for 10 minutes per night, stated as a proposal, and a crash is a failure.
  - 5. A payload that resolves to allow without a matching rule is the worst outcome and fails the run loudly.
  - 6. A test asserts that a truncated token is refused and that a cycle is refused by name.
- **Data:** none.
- **API and events:** refusal code `group_cycle`.
- **UI:** none.
- **Repo placement:** `packages/core/tests/share-fuzz.test.ts` (new).
- **Dependencies:** PRM-008, PRM-030..
- **Acceptance:**
  - [ ] Four mutation kinds are covered.
  - [ ] Malformed input refuses.
  - [ ] Cycles are refused by name.
  - [ ] The nightly run is 10 minutes by proposal.
  - [ ] An unexplained allow fails the run.
  - [ ] The cycle test exists.
- **Test plan:** the fuzz job in nightly CI, a seeded run for reproduction.
- **Sources:** our design; `packages/core/src/share/index.ts` defines the share payload version (verified).
- **Baseline:** `[~]` share parsing exists in `packages/core/src/share/index.ts`; no fuzz job exists (verified).
- **Arabic and RTL:** no direction-specific behavior.

### PRM-393 Canary items

- **Parent / sub-features:** parent PRM-390; children PRM-394 (regressions)
- **What it does:** A test workspace holds canary items with distinctive strings, and any appearance of those strings in a response to the wrong actor fails the build.
- **Rules and edge cases:**
  - 1. Canaries cover a denied item, a trashed item, a guest-invisible item, a cross-workspace item and a held item.
  - 2. The strings are generated per run so a stale fixture cannot pass by accident.
  - 3. Every response in the test suite is scanned for the strings, including error bodies and logs written during the test.
  - 4. A hit prints the route and the actor, and fails the suite.
  - 5. The canaries live in a fixture builder, so a new route gets them by using the builder rather than by remembering.
  - 6. A test asserts that a deliberate leak in a fixture route is caught, so the scanner itself is tested.
- **Data:** fixture builder with generated canary strings.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/canary.test.ts` (new), `packages/core/tests/fixtures/permissions.ts` (new).
- **Dependencies:** PRM-390, PRM-380, PRM-330.
- **Acceptance:**
  - [ ] Five canary kinds exist.
  - [ ] Strings are generated per run.
  - [ ] Responses and logs are scanned.
  - [ ] A hit names the route and actor.
  - [ ] The builder is the default fixture path.
  - [ ] The scanner self-test exists.
- **Test plan:** the canary suite, plus a negative test that plants a leak.
- **Sources:** our design.
- **Baseline:** `[ ]` no canary fixture exists.
- **Arabic and RTL:** Canary strings include an Arabic sample so a direction-specific leak is also caught.

### PRM-394 Regressions from real incidents

- **Parent / sub-features:** parent PRM-393; children PRM-390 (invariants)
- **What it does:** Every permission incident becomes a permanent test case, named after the incident, and the case cannot be deleted.
- **Rules and edge cases:**
  - 1. The case file lists incidents by id with a one-line description and the test that covers it.
  - 2. A fix without a case is not accepted, and the review checklist says so.
  - 3. A case that stops being reachable (the route was removed) is marked retired rather than deleted.
  - 4. The suite runs on every change, not only on permission changes, because regressions cross areas.
  - 5. A case never contains a real person's data; it reproduces the shape with fixtures.
  - 6. A test asserts that every listed incident id has a test that currently runs.
- **Data:** `INCIDENT_CASES` list with ids.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/permission-incidents.test.ts` (new).
- **Dependencies:** PRM-393, PRM-390.
- **Acceptance:**
  - [ ] Each incident has an id and a description.
  - [ ] A fix needs a case.
  - [ ] Retired cases stay listed.
  - [ ] The suite runs on every change.
  - [ ] No real person's data appears.
  - [ ] The coverage test exists.
- **Test plan:** the incident suite, a review checklist item.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** no direction-specific behavior.

### PRM-395 The matrix test that is never skipped

- **Parent / sub-features:** parent PRM-390; children PRM-391 (properties)
- **What it does:** Every permission id is exercised for every role, and the matrix is a checked file, so a new permission cannot ship without its row.
- **Rules and edge cases:**
  - 1. The matrix is generated from `PERMISSION_IDS` and the role list, so a new id appears automatically and fails until answered.
  - 2. Each cell is allow, deny or conditional, and a conditional cell names the condition.
  - 3. The matrix file is compared to the code's behavior in CI, in both directions.
  - 4. The test is marked as required in CI settings, and the review checklist forbids skipping it.
  - 5. A cell with no answer fails with the permission id and the role, not with a generic message.
  - 6. A test asserts that adding a fake permission id makes the matrix test fail.
- **Data:** `permission-matrix.md` generated and checked in.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/permission-matrix.test.ts` (new).
- **Dependencies:** PRM-003, PRM-002..
- **Acceptance:**
  - [ ] The matrix derives from the id list.
  - [ ] Cells are allow, deny or conditional.
  - [ ] Comparison runs both directions.
  - [ ] The test is required in CI.
  - [ ] An unanswered cell names both values.
  - [ ] The new-id test exists.
- **Test plan:** the matrix suite, a manual check that CI marks it required.
- **Sources:** our design; `packages/core/src/permissions/index.ts` exports `PERMISSION_IDS` (verified).
- **Baseline:** `[~]` `PERMISSION_IDS` exists in `packages/core/src/permissions/index.ts`; no matrix test exists (verified).
- **Arabic and RTL:** no direction-specific behavior.

### PRM-396 Testing the cache and its invalidation

- **Parent / sub-features:** parent PRM-390; children PRM-397 (search)
- **What it does:** The cache tests assert that every invalidation trigger removes what it must and nothing more, and that no path serves an entry past its ceiling.
- **Rules and edge cases:**
  - 1. Each of the five triggers (PRM-311) has a test that writes, invalidates and reads back the new answer.
  - 2. A test asserts that a trigger does not clear unrelated workspaces.
  - 3. A clock-injected test asserts the 60 second ceiling.
  - 4. A test asserts that a mutation resolves fresh even with a warm cache.
  - 5. A test asserts that a failed invalidation rolls back the write.
  - 6. A test asserts the key tuple for a guest and a member as PRM-310 describes.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/permissions-cache.test.ts` (new).
- **Dependencies:** PRM-310, PRM-313..
- **Acceptance:**
  - [ ] Five trigger tests exist.
  - [ ] Unrelated workspaces are asserted clean.
  - [ ] The ceiling is clock-injected.
  - [ ] Fresh resolution on mutation is asserted.
  - [ ] Rollback on failed invalidation is asserted.
  - [ ] The key tuple test exists.
- **Test plan:** the cache suite in CI, a nightly run with a longer ceiling fuzz.
- **Sources:** our design.
- **Baseline:** `[ ]` no cache tests exist.
- **Arabic and RTL:** no direction-specific behavior.

### PRM-397 Testing the search filter

- **Parent / sub-features:** parent PRM-396; children PRM-393 (canaries)
- **What it does:** Search tests assert that the result set, the totals and the suggestions match the readable set exactly, for every role and state.
- **Rules and edge cases:**
  - 1. For each role, a fixture with readable and hidden matches asserts the exact result ids.
  - 2. A test asserts the total and each facet against the readable count.
  - 3. A test asserts identical responses for denied and nonexistent queries (PRM-385).
  - 4. A test asserts that a removed member's next query returns nothing from that workspace.
  - 5. A test asserts that a suggestion never names a hidden title.
  - 6. A test asserts the trashed-item visibility rule.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/search-permissions.test.ts` (new).
- **Dependencies:** PRM-380, PRM-381..
- **Acceptance:**
  - [ ] Result ids are asserted per role.
  - [ ] Totals and facets are asserted.
  - [ ] Denied and nonexistent are identical.
  - [ ] Removal is asserted.
  - [ ] Suggestions are asserted.
  - [ ] Trash visibility is asserted.
- **Test plan:** the search permission suite, plus the canary scan.
- **Sources:** our design.
- **Baseline:** `[ ]` no search tests exist.
- **Arabic and RTL:** Fixtures include Arabic queries so normalization is covered in the same suite.

### PRM-398 When the permission layer itself fails

- **Parent / sub-features:** parent PRM-390; children PRM-399 (limits)
- **What it does:** If the permission layer errors or times out, every surface refuses rather than falling back to a permissive default.
- **Rules and edge cases:**
  - 1. A resolver error produces a refusal with `permission_unavailable` and a 503 status where a status is meaningful.
  - 2. No surface has a fallback that allows on error, and a code check enforces that the resolver's error path returns a deny.
  - 3. Cached allows are not used as a fallback when the layer is down, because a stale allow is the failure mode this rule prevents.
  - 4. The refusal is logged once per route per minute, so an outage does not produce a log flood.
  - 5. A test injects a resolver failure on every route class and asserts a refusal.
  - 6. A test asserts the log rate cap.
- **Data:** none.
- **API and events:** refusal code `permission_unavailable`.
- **UI:** The unavailable state with a retry, not an empty page.
- **Repo placement:** `packages/core/src/permissions/index.ts` (verified), `apps/web/tests/permission-failure.test.ts` (new).
- **Dependencies:** PRM-313, PRM-160..
- **Acceptance:**
  - [ ] Errors refuse with a named code.
  - [ ] No permissive fallback exists.
  - [ ] Cached allows are not a fallback.
  - [ ] Logging is capped per route per minute.
  - [ ] Every route class is tested.
  - [ ] The log cap test exists.
- **Test plan:** the failure injection suite, a manual check of the unavailable state.
- **Sources:** our design.
- **Baseline:** `[ ]` no failure handling is specified in code today.
- **Arabic and RTL:** The unavailable state is one Arabic sentence with a retry button.

### PRM-399 What the tests cannot prove

- **Parent / sub-features:** parent PRM-390
- **What it does:** The spec states what a passing suite does not establish, so a green build is not read as a proof of safety.
- **Rules and edge cases:**
  - 1. A passing suite does not prove the spec is right; it proves the code matches the spec.
  - 2. It does not cover a route nobody wrote a test for, and the canary scan only covers routes the suite touches.
  - 3. It does not cover a permission that a future feature reads without using the resolver.
  - 4. It does not cover a person with legitimate access who misuses it.
  - 5. It does not cover a compromised account whose credentials are valid.
  - 6. A test asserts the limits text lists these five points and that the contributor guide links to it.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/permission-invariants.test.ts` (new).
- **Dependencies:** PRM-390, PRM-393, PRM-395.
- **Acceptance:**
  - [ ] Spec-versus-code is stated.
  - [ ] Untested routes are stated.
  - [ ] Direct reads around the resolver are stated.
  - [ ] Legitimate misuse is stated.
  - [ ] Compromised accounts are stated.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, a read-through with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The five limits are Arabic sentences for the contributor guide.
