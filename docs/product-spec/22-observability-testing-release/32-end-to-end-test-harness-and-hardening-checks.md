# 22.32 End to end test harness and hardening checks

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `tests/e2e/helpers/setup.ts` (62 lines, read in full), `helpers/test-db.ts` (102 lines, first 50 read), `mcp-args-limit.test.ts` (24 lines, read), `native-ci-hardening.test.ts` (137 lines, read in full) and `apps/mcp/src/tool-kit.ts:21` (`MAX_TOOL_ARGS_BYTES` 1,000,000): each e2e test file copies the local database to a unique file under `data/test-dbs`, points `LEARNING_HUB_DB` at it, closes the handle and deletes the copy and its wal and shm files after the run; the setup also opens the base database and deletes decks whose name contains E2E and cards tagged e2e, then checkpoints it, which means the e2e run edits the developer's own local database, a finding; an MCP tool rejects an argument payload over 1,000,000 bytes before running its handler; the hardening test reads source files as text and asserts Android backup is off, the file provider exposes no external storage, the installer follows only its own session intents, the APK install path is the downloaded update in app data, Rust update commands confine paths by a real containment function and not a lexical prefix, delta apply and download trust only signature verified manifests, the generic downloader cannot create installer trusted names, patch entries are read with a bound from the signed manifest size, package allow lists are sanitised before the bridge, release signing has no built in password and no generated key, the lock file carries patched `url` 2.5.9 and `cookie` 0.18.3 or newer, plugin tools get the same size cap as built ins, and every workflow except `ci.yml` pins actions to a full 40 character commit SHA and has read only top level permissions. These are source text checks and are not a run of the app.

### REL-2649 Each e2e file gets its own database copy

- **Parent / sub-features:** REL-2501 area 22.
- **What it does:** An end to end test file works on a private copy of the database and removes it after.
- **Rules and edge cases:**
  - 1. 1. The copy has a unique name from the suite, the time and a random part.
  - 2. 2. The environment variable `LEARNING_HUB_DB` points at the copy.
  - 3. 3. A test never opens the base database for writes.
  - 4. 4. After the run the handle is closed and the copy and its wal and shm files are deleted.
  - 5. 5. A locked file on Windows is ignored and left for the next run.
  - 6. 6. Two files running together never share a copy.
  - 7. 7. A missing base database gives an empty test database.
  - 8. 8. A test lists the data folder after a run and asserts no leftover copy.
- **Data:** the test database copy.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/helpers/setup.ts:24` to `:62` and `helpers/test-db.ts:22`.
- **Dependencies:** REL-2501.
- **Acceptance:**
  - [ ] Copies are unique.
  - [ ] Copies are removed.
- **Test plan:** a leftover test; a unique-name test; a no-base-write test.
- **Sources:** `tests/e2e/helpers/setup.ts:17` to `:62`.
- **Baseline:** `[~]` copy and cleanup exist, the base write is a finding in the next entry.
- **Arabic and RTL:** Not applicable.

### REL-2650 Finding: the setup edits the base database

- **Parent / sub-features:** REL-2649.
- **What it does:** The setup deletes E2E decks and cards from the developer's own database, which is recorded as a defect.
- **Rules and edge cases:**
  - 1. 1. `setup.ts` opens the base database and deletes decks whose name contains E2E and cards tagged e2e.
  - 2. 2. It then checkpoints the write ahead log.
  - 3. 3. This writes to the real local database before the copy is made.
  - 4. 4. A learner deck named with E2E would be deleted, which is unlikely and still data loss.
  - 5. 5. A safe rule is to copy first and clean only the copy, a proposal.
  - 6. 6. The test database should never be the base file.
  - 7. 7. This is a spec finding, not a verified bug report from a run.
  - 8. 8. A test asserts the base file hash is unchanged after the setup, and it fails today if E2E rows exist.
- **Data:** the base database.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/helpers/setup.ts:13` to `:22`.
- **Dependencies:** REL-2649.
- **Acceptance:**
  - [ ] The finding is recorded.
  - [ ] A fix keeps the base file unchanged.
- **Test plan:** a hash test; a name-with-E2E test; a copy-first test.
- **Sources:** `tests/e2e/helpers/setup.ts:13` to `:22`.
- **Baseline:** `[ ]` the base is edited today.
- **Arabic and RTL:** Not applicable.

### REL-2651 MCP argument size cap

- **Parent / sub-features:** REL-2649.
- **What it does:** A tool call with arguments over 1,000,000 bytes is refused without running.
- **Rules and edge cases:**
  - 1. 1. The cap is `MAX_TOOL_ARGS_BYTES`, 1,000,000.
  - 2. 2. A normal call passes and runs the handler once.
  - 3. 3. A larger call returns an error saying too large.
  - 4. 4. The handler is not called for a refused call.
  - 5. 5. Plugin tools get the same cap as built in tools.
  - 6. 6. The check is on size and not on content.
  - 7. 7. The error is JSON with an error field.
  - 8. 8. A test sends a body of cap plus 1 and asserts a refusal and zero handler calls.
- **Data:** none.
- **API and events:** the MCP tool wrapper.
- **UI:** none.
- **Repo placement:** `apps/mcp/src/tool-kit.ts:21` and `tests/e2e/mcp-args-limit.test.ts:1`.
- **Dependencies:** REL-2649.
- **Acceptance:**
  - [ ] The cap is exact.
  - [ ] A refused call runs nothing.
- **Test plan:** a normal test; an over-cap test; a plugin test.
- **Sources:** `tests/e2e/mcp-args-limit.test.ts:1` to `:24` and `native-ci-hardening.test.ts:104` to `:108`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### REL-2652 Android shell checks

- **Parent / sub-features:** REL-2649.
- **What it does:** Tests assert the Android shell keeps data private and installs only its own update.
- **Rules and edge cases:**
  - 1. 1. The manifest sets allow backup to false.
  - 2. 2. The file provider paths expose no external storage kind.
  - 3. 3. The main activity follows installer status intents only for its own sessions.
  - 4. 4. The install step accepts only the downloaded update file in app data, checked by canonical path.
  - 5. 5. The checks read source text and do not run the app.
  - 6. 6. A passing text check is not proof of runtime behaviour.
  - 7. 7. A device test of the install path is a proposal.
  - 8. 8. A test mutates the manifest text to allow backup and asserts the check fails.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/native-ci-hardening.test.ts:10` to `:36`.
- **Dependencies:** REL-2649.
- **Acceptance:**
  - [ ] All four checks exist.
  - [ ] The limit of a text check is stated.
- **Test plan:** a manifest test; a provider test; a mutation test.
- **Sources:** `tests/e2e/native-ci-hardening.test.ts:10` to `:36`.
- **Baseline:** `[x]` exists, a device test `[ ]`.
- **Arabic and RTL:** Not applicable.

### REL-2653 Update trust checks

- **Parent / sub-features:** REL-2649.
- **What it does:** Tests assert that updates are applied only from signed, listed and bounded sources.
- **Rules and edge cases:**
  - 1. 1. Delta apply and APK download trust only signature verified manifests.
  - 2. 2. A verified registry remembers a manifest only after its signature passes.
  - 3. 3. The generic downloader cannot mint installer trusted file names.
  - 4. 4. A patch must be listed in the verified manifest by url, hash and size.
  - 5. 5. Patch zip entries are read with a bound taken from the signed size.
  - 6. 6. Paths are confined by a containment function and not a lexical prefix check.
  - 7. 7. The web caller passes the manifest APK size as the total and not a transport length.
  - 8. 8. A test removes the verified check from a copy of the source text and asserts the check fails.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/native-ci-hardening.test.ts:38` to `:72`.
- **Dependencies:** REL-2649.
- **Acceptance:**
  - [ ] Each trust check exists.
  - [ ] Bounds come from the signed manifest.
- **Test plan:** a verified test; a listed-patch test; a bounded-read test.
- **Sources:** `tests/e2e/native-ci-hardening.test.ts:23` to `:72`.
- **Baseline:** `[x]` exists as text checks.
- **Arabic and RTL:** Not applicable.

### REL-2654 Workflow and signing checks

- **Parent / sub-features:** REL-2649.
- **What it does:** Tests assert that workflows are pinned and read only and that no signing secret is in the repo.
- **Rules and edge cases:**
  - 1. 1. Every workflow except `ci.yml` pins each action to a 40 character commit SHA.
  - 2. 2. Each such workflow has a top level permissions block with no write grant.
  - 3. 3. A dependency update bot keeps pinned actions current.
  - 4. 4. Release signing has no built in password and no generated key.
  - 5. 5. A missing signing config stops the build with a clear message.
  - 6. 6. The lock file carries `url` 2.5.9 or newer and `cookie` 0.18.3 or newer.
  - 7. 7. `ci.yml` is excluded from these checks by a comment saying another change owns it, so it is unchecked here, a finding.
  - 8. 8. A test adds an unpinned action to a copy and asserts the check fails.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/e2e/native-ci-hardening.test.ts:74` to `:137`.
- **Dependencies:** REL-2649.
- **Acceptance:**
  - [ ] Pinning is enforced for five minus one workflows.
  - [ ] `ci.yml` is listed as a gap.
- **Test plan:** a pin test; a permissions test; a lock-version test.
- **Sources:** `tests/e2e/native-ci-hardening.test.ts:74` to `:137`.
- **Baseline:** `[x]` exists, `ci.yml` coverage `[ ]`.
- **Arabic and RTL:** Not applicable.
