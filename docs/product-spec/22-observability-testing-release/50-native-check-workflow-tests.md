# 22.50 Native check workflow

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `.github/workflows/native-check.yml` (69 lines, read in full). The workflow was not run, the Rust tests were not read, and `native.yml` was not read in this pass. Findings: the guard runs only on Windows, so a Linux or Mac only compile error is not caught on a pull request; the path filter lists the native script files with a glob, so a new script outside that glob is not watched; the action versions are pinned by hash, which is good, and the comment tags are the only record of the version.

### REL-2763 Native check trigger

- **Parent / sub-features:** REL-101
- **What it does:** The check runs on pull requests that can change the Rust shell.
- **Rules and edge cases:**
  - 1. The trigger is a pull request to main.
  - 2. The path filter lists the native app, all packages, the tauri scripts, the static server script, the sqlite wasm script, the web config, the package files and the two workflow files.
  - 3. Docs only and UI only pull requests do not run it, per the comment.
  - 4. The comment says the main build runs only on main and tags, so a test only compile error could reach main with green checks.
  - 5. That gap let a red Windows build land in an earlier pull request, per the comment.
  - 6. A change to a script outside the tauri glob, such as the android script name pattern, is covered only if it starts with tauri.
  - 7. The permissions are read only.
  - 8. A test or a dry run asserts each listed path starts the job.
- **Data:** none.
- **API and events:** a CI workflow.
- **UI:** none.
- **Repo placement:** Not built on main. `.github/workflows/native-check.yml` does not exist; this entry covers its lines 1 to 25. The restoration is in review as #1424.
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native-check.yml`:`:1` to `:25`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2764 Native check concurrency and limits

- **Parent / sub-features:** REL-101
- **What it does:** Old runs are cancelled and the job has a time limit.
- **Rules and edge cases:**
  - 1. The group name holds the ref, so one run per branch.
  - 2. A new push cancels the running check.
  - 3. The job time limit is thirty minutes.
  - 4. The job runs on the latest Windows image.
  - 5. The runner label is not pinned, so an image change can change results, a finding.
  - 6. The permissions are contents read only.
  - 7. The job has no secrets.
  - 8. A dry run asserts a second push cancels the first.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** Not built on main. `.github/workflows/native-check.yml` does not exist; this entry covers its lines 27 to 42. The restoration is in review as #1424.
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native-check.yml`:`:27` to `:42`
- **Baseline:** `[x]` exists, image pin `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2765 Native check toolchain steps

- **Parent / sub-features:** REL-101
- **What it does:** The job installs the Rust toolchain and a build cache.
- **Rules and edge cases:**
  - 1. The checkout, toolchain and cache steps are pinned by commit hash with the version in a comment.
  - 2. The toolchain is stable and not pinned to a number, so a new Rust release can break the check, a finding.
  - 3. The cache covers the tauri folder and uses the key native-check.
  - 4. The cache key does not include the lock file in the lines read, since the cache action adds its own keys, unverified.
  - 5. No Node install is run, since only the Rust tests run.
  - 6. Hash pins protect against a moved tag.
  - 7. The proposal is a monthly job that bumps the pins.
  - 8. A review asserts each action line has a hash.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** Not built on main. `.github/workflows/native-check.yml` does not exist; this entry covers its lines 43 to 52. The restoration is in review as #1424.
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native-check.yml`:`:43` to `:52`
- **Baseline:** `[x]` exists, toolchain pin `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2766 Web export stub

- **Parent / sub-features:** REL-101
- **What it does:** A stub folder lets the Rust build script find the web export path.
- **Rules and edge cases:**
  - 1. The tauri build reads the frontend dist path from its config, per the comment.
  - 2. That path does not exist on a fresh checkout.
  - 3. The step makes the folder under the web app named dot next tauri.
  - 4. The folder stays empty, so a test that needs real web files cannot pass here.
  - 5. The comment says the stub avoids failing for a reason unrelated to the change.
  - 6. The step uses the Windows shell command for folders.
  - 7. If the config path changes, the stub path must change too, a finding.
  - 8. A review asserts the stub path equals the config path.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** Not built on main. `.github/workflows/native-check.yml` does not exist; this entry covers its lines 54 to 59. The restoration is in review as #1424.
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native-check.yml`:`:54` to `:59`
- **Baseline:** `[x]` exists, path link `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2767 Rust unit test run

- **Parent / sub-features:** REL-101
- **What it does:** The job runs the library tests in the debug profile.
- **Rules and edge cases:**
  - 1. The command runs cargo test on the native manifest with the lib flag.
  - 2. The comment says every test is an inline module and there is no tests folder.
  - 3. A test added in a tests folder would not run, a finding.
  - 4. Debug is used on purpose because the release profile uses link time optimisation and one codegen unit, which is slow.
  - 5. The tests cover pure logic: slot files, sha256, zip unpack and manifest parsing, per the comment.
  - 6. The comment says nothing outside the main file branches on debug assertions.
  - 7. No test count or coverage is printed or checked.
  - 8. A review asserts the command and the lib flag.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** Not built on main. `.github/workflows/native-check.yml` does not exist; this entry covers its lines 61 to 69. The restoration is in review as #1424.
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native-check.yml`:`:61` to `:69`
- **Baseline:** `[x]` exists, tests folder `[ ]`, count `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
