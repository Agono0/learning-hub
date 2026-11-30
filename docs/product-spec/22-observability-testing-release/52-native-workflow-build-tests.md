# 22.52 Native apps workflow: triggers, web export and versions

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `.github/workflows/native.yml` lines 1 to 150 (triggers, permissions, the web export job and the start of the Windows job). Lines 150 to 282 (Rust tests, Windows build, Android matrix, release publishing) were not read. The workflow was not run. Findings: a newer push cancels a running build on main, including one that is publishing the latest release; the version stamp has a two minute step, so two builds in the same step get one version; the web export and the shell version are stamped in separate jobs at different minutes; the flavor input is declared but its use was not read.

### REL-2775 Native build triggers

- **Parent / sub-features:** REL-101
- **What it does:** The native apps are built on pushes to main that touch shell code, on version tags and by hand.
- **Rules and edge cases:**
  - 1. The path filter lists the native app, web app, packages, tauri scripts, the static server script, the sqlite wasm script, the package files and this workflow.
  - 2. Tags starting with v also trigger it.
  - 3. A manual run takes a flavor of sideload or play, with sideload as the default.
  - 4. Sideload keeps self update on and play turns it off, per the input text.
  - 5. Tests are in ci.yml and not here, per the comment.
  - 6. Pull requests do not run this workflow, so native check covers them.
  - 7. The permissions are contents read at the top level.
  - 8. A dry run asserts a docs only push does not start the build.
- **Data:** none.
- **API and events:** a CI workflow.
- **UI:** none.
- **Repo placement:** `.github/workflows/native.yml`:`:1` to `:48`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native.yml`:`:1` to `:48`
- **Baseline:** `[x]` exists, flavor use `[ ]` unread.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2776 Native build concurrency

- **Parent / sub-features:** REL-101
- **What it does:** A new push cancels the running native build for the same ref.
- **Rules and edge cases:**
  - 1. The group is native plus the ref name.
  - 2. Cancel in progress is on.
  - 3. A second push to main during a publish step can cancel the publish, leaving a half updated latest release, a finding.
  - 4. The proposal is to cancel only for pull requests and queue runs on main.
  - 5. Branch dispatch runs cancel each other which is fine.
  - 6. The environment variable that skips the CUDA download is set for all jobs.
  - 7. The reason given is that the download times out and only the CPU runtime is used.
  - 8. A review asserts the group and the cancel flag.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/native.yml`:`:50` to `:59`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native.yml`:`:50` to `:59`
- **Baseline:** `[x]` exists, publish cancel `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2777 Web export job

- **Parent / sub-features:** REL-101
- **What it does:** One Linux job builds the web bundle and shares it with the other jobs.
- **Rules and edge cases:**
  - 1. The job has a twenty minute limit on the latest Ubuntu image.
  - 2. It installs Node 24 with the npm cache and runs a clean install without audit.
  - 3. It builds the web bundle for Tauri with an app version set in the environment.
  - 4. The artifact tauri-web-export holds the export folder including hidden files and fails if empty.
  - 5. The comment says one build replaces four and avoids large cache uploads evicting the Rust and Gradle caches.
  - 6. The action versions are pinned by hash.
  - 7. Node 24 is a fixed number and was not checked against the engines field, a finding.
  - 8. A review asserts the artifact name matches the download name.
- **Data:** a web export artifact.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/native.yml`:`:61` to `:94`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native.yml`:`:61` to `:94`
- **Baseline:** `[x]` exists, engines check `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2778 Version stamp formula

- **Parent / sub-features:** REL-102
- **What it does:** The shell version is 0.1 plus a clock based number.
- **Rules and edge cases:**
  - 1. The number is the UTC date as year two digits, month, day, times 1000, plus the minute of the day divided by two.
  - 2. The minute step is two, so two builds in the same two minutes get the same version, a finding.
  - 3. The comment says the formula is shared with the nightly workflow so latest and nightly shells order against each other.
  - 4. The comment says the number never wraps and fits the Android version code rule up to about 991.2 million.
  - 5. For the end of November 2026 the number is near 261 million, derived by hand from the formula.
  - 6. Without the stamp, a latest APK would report 0.1.0 and be refused as a downgrade over a nightly, per the comment.
  - 7. A test can run the formula for fixed dates and compare with the nightly one.
  - 8. A rerun of a failed job later gets a newer version, which is fine.
- **Data:** none.
- **API and events:** a node one liner.
- **UI:** none.
- **Repo placement:** `.github/workflows/native.yml`:`:76` to `:86`, `:125` to `:145`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native.yml`:`:76` to `:86`, `:125` to `:145`
- **Baseline:** `[x]` exists, same minute `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2779 Version stamp in two places

- **Parent / sub-features:** REL-102
- **What it does:** The web export and the shell config are stamped separately.
- **Rules and edge cases:**
  - 1. The web export job stamps the web version file with the time it runs.
  - 2. The Windows job stamps the shell config with the time it runs later.
  - 3. The two numbers differ by the queue time, so the web version and the shell version can differ, a finding.
  - 4. The comment says the web stamp matters so the first update uses the slot hot update.
  - 5. Whether the client compares the two was not read here.
  - 6. The proposal is to compute the stamp once in the web export job and pass it as an output.
  - 7. The same formula is in two places and could drift apart, a finding.
  - 8. A test runs both scripts for one fixed clock and compares the outputs.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/native.yml`:`:84` to `:86`, `:135` to `:145`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native.yml`:`:84` to `:86`, `:135` to `:145`
- **Baseline:** `[~]` two stamps, one source `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2780 Windows job setup

- **Parent / sub-features:** REL-101
- **What it does:** The Windows job installs tools and takes the shared web export.
- **Rules and edge cases:**
  - 1. The job needs the web export job and has a sixty minute limit.
  - 2. It installs Node, the stable Rust toolchain and a cache for the tauri folder.
  - 3. The toolchain is not pinned to a number, a finding.
  - 4. It runs a clean install and downloads the web export into the same folder name.
  - 5. The shell config version is rewritten before the build.
  - 6. The rewritten file is saved with two space indent and a final newline.
  - 7. The Rust tests follow in lines not read.
  - 8. A review asserts the artifact path matches the upload path.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/native.yml`:`:96` to `:150`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native.yml`:`:96` to `:150`
- **Baseline:** `[x]` exists, rest `[ ]` not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
