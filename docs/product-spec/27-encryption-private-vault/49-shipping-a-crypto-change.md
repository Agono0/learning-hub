# 27.49 Shipping a change to the crypto code

**Status:** reachable - `packages/core/src/crypto-sync.ts` exists and the import graph reaches it; `packages/core/tests/crypto-sync.test.ts` imports it; not driven in a browser.

Crypto changes fail quietly. These entries make a change prove itself before it reaches a person's vault.

### ENC-480 What counts as a crypto change

- **Parent / sub-features:** children ENC-481 (vectors), ENC-482 (cross version), ENC-483 (review), ENC-489 (limits)
- **What it does:** A change is a crypto change when it touches a primitive, a key path, an envelope field, a stored format, or a random source, and the label is decided by paths rather than by opinion.
- **Rules and edge cases:**
  - 1. The paths are listed in one file: the crypto module, the key registry, the envelope encoder, the store schema, and the random source wrapper.
  - 2. A change touching any listed path gets the crypto label automatically, and the label cannot be removed by the author.
  - 3. A change that adds a dependency inside a listed path is also a crypto change, because a dependency can change behaviour without a diff in the path.
  - 4. A change to a test vector file is a crypto change, because the vectors are the contract.
  - 5. A change to documentation only is not, unless it states a property the code does not have, which the review checks.
  - 6. The label adds the checks in this file to the change's required checks, and the merge is blocked until they pass.
  - 7. The path list is reviewed every six months, and a stale entry is worse than a missing one, so the review is a task (PRM-260).
- **Data:** a path list in the repo and the label rule in the check configuration.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `docs/product-spec/27-encryption-private-vault/crypto-paths.md` (new).
- **Dependencies:** ENC-020, ENC-481, ENC-483.
- **Acceptance:**
  - [ ] The five paths are listed.
  - [ ] The label is automatic and cannot be removed.
  - [ ] A new dependency inside a path is covered.
  - [ ] Vector changes are covered.
  - [ ] Doc only changes are excluded with the review check.
  - [ ] The label adds the required checks.
  - [ ] The six month review is a task.
- **Test plan:** a label test per path, a dependency addition test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: there is no path list and no label rule. The nearest document is this folder's own `02-crypto-primitives.md`, which nothing reads at review time, and there is no `.github/workflows` directory and no `crypto-paths.md`, so a change is not classified by anything today.
- **Arabic and RTL:** Developer facing, English only.

### ENC-481 Test vectors as the contract

- **Parent / sub-features:** parent ENC-480
- **What it does:** Every primitive has fixed vectors in the repo, and a change that alters an output fails against them before anyone argues about it.
- **Rules and edge cases:**
  - 1. Each primitive has vectors for a known input, a known key, and a known output, stored as files with a header naming the primitive and the parameters.
  - 2. The vectors include the key derivation at both configured iteration counts, the envelope encoding, the canonical JSON form, and the base64url encoding.
  - 3. A vector file is never regenerated from the implementation in the same change that alters the implementation, because that would make the test agree with the bug.
  - 4. A vector change requires a second reviewer and a note naming the reason.
  - 5. The test runs on every supported platform, since a platform library can differ.
  - 6. A failure message names the primitive, the input index, and both outputs in full, so the difference is visible without a debugger.
  - 7. The vectors cover a wrong key case and a tampered tag case, so a negative result is also a contract.
- **Data:** vector files per primitive.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/crypto/vectors/` (new).
- **Dependencies:** ENC-020, ENC-480.
- **Acceptance:**
  - [ ] Every primitive has vectors.
  - [ ] The five listed areas are covered.
  - [ ] No regeneration in the same change.
  - [ ] Vector changes need a second reviewer and a note.
  - [ ] The test runs on every platform.
  - [ ] Failure messages name primitive, index, and both outputs.
  - [ ] Negative vectors exist.
- **Test plan:** a vector run per platform in CI, a tampered vector test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/sync-crypto.ts` (181 lines) implements AES-256-GCM with PBKDF2 at 210,000 iterations (`DEFAULT_PBKDF2_ITERATIONS` at `:19`), and `packages/core/src/crypto-sync.ts` (170 lines) holds the synchronous primitives. No vector files exist: there is no `packages/core/src/crypto/` directory at all, so a change that alters an output is caught only by whatever test happens to cover it.
- **Arabic and RTL:** Developer facing, English only.

### ENC-482 Reading data written by the previous version

- **Parent / sub-features:** parent ENC-480; children ENC-350
- **What it does:** A new version must read data written by the last shipped version, and the test keeps a fixture written by that version.
- **Rules and edge cases:**
  - 1. The repo keeps a fixture store written by the previous release, with its key material in a test only file, and a test opens it.
  - 2. The fixture is never regenerated with the new code, so it stays a genuine older artefact.
  - 3. A change that cannot read the fixture fails the check, and the author must either fix it or write a migration with its own test.
  - 4. The migration path has its own fixture, written by the version being migrated from, and a test that the migrated store opens and matches.
  - 5. The fixture is refreshed at each release with one written by the release being replaced, so the window is always one version.
  - 6. The fixture contains the awkward cases: an item with many versions, a shared item, an item with a large body, and an item whose author left.
  - 7. The fixture is small enough to keep in the repo, under 2 MB, and a test asserts the size.
- **Data:** a fixture store and its test only key material.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/testdata/previous-release/` (new).
- **Dependencies:** ENC-350, ENC-480, ENC-380.
- **Acceptance:**
  - [ ] The previous release fixture exists and opens in a test.
  - [ ] It is never regenerated with new code.
  - [ ] A failure needs a fix or a migration with a test.
  - [ ] The migration has its own fixture.
  - [ ] The fixture refreshes at each release.
  - [ ] The four awkward cases are present.
  - [ ] The 2 MB size assertion exists.
- **Test plan:** an open fixture test, a migration fixture test, a size test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no fixture store exists. There is no `packages/core/src/vault/testdata/` directory, so nothing keeps a payload written by the last shipped version and nothing can prove a new reader still reads it.
- **Arabic and RTL:** Developer facing, English only.

### ENC-483 Review rules for crypto changes

- **Parent / sub-features:** parent ENC-480
- **What it does:** A crypto change needs a reviewer who has read the design note, and the reviewer's checklist is short and specific.
- **Rules and edge cases:**
  - 1. The change needs two approvals, one from a person on the crypto reviewers list.
  - 2. The checklist is five items: the random source, the key lifetime, the error paths, the vector coverage, and the migration or fixture.
  - 3. The author writes a design note in the change description, at most 10 lines, naming what property changes and why.
  - 4. A change that alters a stored format also states the read path for existing data in the note.
  - 5. A change that removes a check, such as a tag verification, cannot be approved without an entry in the decisions folder.
  - 6. The reviewers list has at least three people, so a review is never blocked on one person's holiday.
  - 7. The checklist result is recorded in the change, not in a chat, so a later reader sees what was checked.
- **Data:** a reviewers list and the checklist text.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `docs/product-spec/27-encryption-private-vault/crypto-review.md` (new).
- **Dependencies:** ENC-480, ENC-481, ENC-482.
- **Acceptance:**
  - [ ] Two approvals with one from the list.
  - [ ] The five checklist items exist.
  - [ ] The design note is capped at 10 lines.
  - [ ] Format changes state the read path.
  - [ ] Removing a check needs a decisions entry.
  - [ ] The list has at least three people.
  - [ ] The checklist result is in the change.
- **Test plan:** a review checklist test in the change template, a reviewers list test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no review rule and no `crypto-review.md`. The pull request template at `.github/pull_request_template.md` has no crypto section, so a crypto change is reviewed like any other.
- **Arabic and RTL:** Developer facing, English only.

### ENC-484 Fuzzing the parsers

- **Parent / sub-features:** parent ENC-480
- **What it does:** The envelope parser and the store reader are fuzzed on every change, because a malformed input is the attacker's first move.
- **Rules and edge cases:**
  - 1. Both parsers have a fuzz target that takes bytes and returns success or a typed error, and never panics or hangs.
  - 2. The fuzz run in CI is 10 minutes per target per change, and a nightly run is one hour per target.
  - 3. A crash, a hang over 2 seconds, or an untyped error fails the check.
  - 4. The corpus starts from the vector files and from the previous release fixture, so it begins near real inputs.
  - 5. A found case is minimised and added to the corpus before the fix merges.
  - 6. The parser rejects a length field that disagrees with the body, and a fuzz case covers that specifically.
  - 7. The fuzz targets are built without network access, so a target cannot call out.
- **Data:** a fuzz corpus and two targets.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/crypto/fuzz/` (new).
- **Dependencies:** ENC-480, ENC-481, ENC-482.
- **Acceptance:**
  - [ ] Both targets exist and never panic or hang.
  - [ ] The 10 minute and 1 hour runs exist.
  - [ ] The three failure kinds are defined.
  - [ ] The corpus starts from vectors and the fixture.
  - [ ] Found cases are minimised and added.
  - [ ] The length mismatch case is covered.
  - [ ] Targets run without network.
- **Test plan:** a fuzz run in CI, a hang detection test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no fuzz targets and no `packages/core/src/crypto/fuzz/`. The envelope parser (`encryptedSyncEnvelopeSchema` at `packages/core/src/sync-crypto.ts:35`) is validated by zod on every read, which is a parser but not a fuzzed one.
- **Arabic and RTL:** Developer facing, English only.

### ENC-485 A canary vault

- **Parent / sub-features:** parent ENC-480
- **What it does:** A synthetic vault runs the new build end to end before release, and its results are compared to the previous build's.
- **Rules and edge cases:**
  - 1. The canary vault is generated with a fixed seed, so the same items exist on every run.
  - 2. The run covers create, save, version, share, search, export, and a restore from a previous release fixture.
  - 3. Each step's output is a hash of the decrypted result, and the hashes are compared to the previous build's stored hashes.
  - 4. A difference is a failure unless the change's design note predicted it, in which case the stored hashes are updated in the same change with a note.
  - 5. The run happens on each supported platform, and a platform difference is reported separately from a build difference.
  - 6. The canary uses a key derivation setting that is fast enough for CI and states that it does not test the default cost, which is measured elsewhere (ENC-360).
  - 7. The run fails if any step takes more than three times its previous duration, which catches a silent slowdown.
- **Data:** stored step hashes per build and a seed.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/canary/` (new).
- **Dependencies:** ENC-480, ENC-482, ENC-360.
- **Acceptance:**
  - [ ] The seed is fixed.
  - [ ] The seven steps are covered.
  - [ ] Hashes are compared to the previous build.
  - [ ] A predicted difference updates hashes in the same change.
  - [ ] Platform differences are reported separately.
  - [ ] The fast derivation caveat is stated.
  - [ ] The three times duration rule exists.
- **Test plan:** a canary run in CI, a predicted difference test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no canary vault and no `packages/core/src/vault/canary/`, so no build is compared end to end against the previous one.
- **Arabic and RTL:** Developer facing, English only.

### ENC-486 Rolling out a crypto change

- **Parent / sub-features:** parent ENC-480; children ENC-350
- **What it does:** A crypto change reaches devices in a stated order, and a device that cannot handle the new format is never left unable to read its own data.
- **Rules and edge cases:**
  - 1. The writer change ships at least one release after the reader change, so a new format is only written once every supported client can read it.
  - 2. The minimum supported client version is stated in the release notes for any format change.
  - 3. A device below the minimum is prompted to update before it can write, and it can still read.
  - 4. The rollout is by percentage, with a hold if the canary's error rate rises, and the hold is automatic rather than a person watching.
  - 5. A rolled back build must still read data written by the rolled forward build, which the two release rule guarantees.
  - 6. The rollout state is visible on a dashboard with the version mix, so a person can see how much of the fleet is on the new reader.
  - 7. The format version is in the envelope, so a reader can tell which rule to apply without guessing.
- **Data:** a format version field in the envelope and a rollout state.
- **API and events:** none.
- **UI:** The update prompt for a device below the minimum.
- **Repo placement:** `packages/core/src/vault/rollout.ts` (new).
- **Dependencies:** ENC-350, ENC-482, ENC-485.
- **Acceptance:**
  - [ ] The writer ships a release after the reader.
  - [ ] The minimum version is in the release notes.
  - [ ] A low device can read but not write.
  - [ ] The rollout holds automatically on error rate.
  - [ ] A rollback still reads new data.
  - [ ] The dashboard shows the version mix.
  - [ ] The format version is in the envelope.
- **Test plan:** a two release fixture test, a rollback read test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no rollout order and no `packages/core/src/vault/rollout.ts`. Nothing states which devices get a new format first or what a device that cannot read it does.
- **Arabic and RTL:** The update prompt is one Arabic sentence with the action as a button.

### ENC-487 A crypto change that goes wrong

- **Parent / sub-features:** parent ENC-480; children ENC-330
- **What it does:** A shipped change that turns out to weaken something has a stated response, and it does not depend on the author being available.
- **Rules and edge cases:**
  - 1. The response is: stop the rollout, publish what changed, ship a fix or a rotation, and tell the affected people what it means for them.
  - 2. The rotation path is the key rotation rules (ENC-330), and the response names which rotation is needed for which kind of weakness.
  - 3. A weakness that only affects new writes is fixed by a reader and a rotation of the affected item keys, not a full vault rotation.
  - 4. The notice to people says what was affected and what they should do, in one sentence each, and never claims that nothing happened.
  - 5. The record of the incident is written in the decisions folder with the change id, the finding, and the fix.
  - 6. The test that would have caught it is added before the fix ships, so the same class of change fails next time.
  - 7. The response is a checklist in the repo, so it can be followed by someone who did not write the code.
- **Data:** an incident record and the checklist.
- **API and events:** none.
- **UI:** The notice to people.
- **Repo placement:** `docs/product-spec/27-encryption-private-vault/crypto-incident.md` (new).
- **Dependencies:** ENC-330, ENC-480, ENC-486.
- **Acceptance:**
  - [ ] The four response steps are stated.
  - [ ] The rotation mapping is named.
  - [ ] The new writes case is scoped.
  - [ ] The notice claims nothing was fine when it was not.
  - [ ] The incident record has the three fields.
  - [ ] The catching test ships before the fix.
  - [ ] The checklist is in the repo.
- **Test plan:** a checklist review, a rotation mapping test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no response plan and no `crypto-incident.md`, so a shipped change that weakens something has no stated path that works without its author.
- **Arabic and RTL:** Each notice sentence is separate so the order survives translation.

### ENC-488 Keeping the crypto code small

- **Parent / sub-features:** parent ENC-480
- **What it does:** The crypto surface stays small on purpose, so it can be read in one sitting and reviewed properly.
- **Rules and edge cases:**
  - 1. The crypto module is at most 2,000 lines, excluding vectors and tests, and a check fails above that.
  - 2. It has no dependency outside the platform's own crypto library and the standard library, and a check lists the imports.
  - 3. A new dependency needs a decisions entry and a second reviewer, because a dependency is the easiest way to widen the surface.
  - 4. The module exposes a small set of functions, and each one has a doc comment stating its input, output, and the property it provides.
  - 5. A function that is only used once is inlined rather than exported, so the public set stays small.
  - 6. The line count and the export list are printed by the check, so a reviewer sees growth rather than discovering it.
  - 7. The module never contains branching on environment or platform, which belongs in a caller, so the code reads the same everywhere.
- **Data:** a line count limit and an export list.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/crypto/` (new).
- **Dependencies:** ENC-480, ENC-483.
- **Acceptance:**
  - [ ] The 2,000 line limit is enforced.
  - [ ] The import list is checked.
  - [ ] A new dependency needs a decision and a second reviewer.
  - [ ] Every exported function has a doc comment with the three parts.
  - [ ] Single use functions are inlined.
  - [ ] The check prints the line count and exports.
  - [ ] No platform branching inside the module.
- **Test plan:** a line count check, an import list check, a doc comment check.
- **Sources:** our design.
- **Baseline:** `[~]` the surface is small by accident rather than by rule: `packages/core/src/sync-crypto.ts` is 181 lines and `packages/core/src/crypto-sync.ts` is 170, and `packages/core/src/private-vault/` holds the key ring and its primitives in separate modules. No size limit and no import rule is enforced anywhere, so nothing stops the next module from importing a primitive directly.
- **Arabic and RTL:** Developer facing, English only.

### ENC-489 What this process cannot promise

- **Parent / sub-features:** parent ENC-480
- **What it does:** The limits are stated, because a process is not a proof.
- **Rules and edge cases:**
  - 1. Vectors prove that outputs match, not that the design is sound, and a wrong design can have consistent vectors.
  - 2. Fuzzing finds the cases it reaches, and a parser can still have a bug outside the corpus and the time budget.
  - 3. The previous release fixture proves one version back, not every version ever shipped.
  - 4. The canary proves the steps it runs, not the paths a person takes in a real vault.
  - 5. The review process depends on the reviewers, and two approvals are not a proof.
  - 6. The rollout order prevents a reading failure, not a design failure, which is why the incident checklist exists.
  - 7. Nothing here replaces an outside review for a change to a primitive, and the process says when one is required.
- **Data:** none new.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `docs/product-spec/27-encryption-private-vault/crypto-review.md` (new).
- **Dependencies:** ENC-481, ENC-484, ENC-485.
- **Acceptance:**
  - [ ] The vectors limit is stated.
  - [ ] The fuzzing limit is stated.
  - [ ] The one version back limit is stated.
  - [ ] The canary limit is stated.
  - [ ] The review limit is stated.
  - [ ] The rollout limit is stated.
  - [ ] The outside review rule is stated.
- **Test plan:** a copy review of the limits text, a process document test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: no limits text, because there is no process to state limits for.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
