# 22.53 Native apps workflow: Windows and Android jobs

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `.github/workflows/native.yml` lines 147 to 282 (Windows tests, installer build and upload, the Android matrix, keystore guard, build and artifact upload). With 22.52 the whole file is now read. The workflow was not run and the Cargo test modules were not read. Findings: the Windows job runs the Rust tests in the release profile while the pull request check runs them in debug, so the two can differ in time and in what compiles; the three ABI jobs may all try to create the latest release at once; the keystore guard also stops a play flavor build; secrets reach only the steps that need them.

### REL-2781 Windows tests and installer

- **Parent / sub-features:** REL-101
- **What it does:** The Windows job runs the Rust tests then builds a signed installer.
- **Rules and edge cases:**
  - 1. The tests run with the release profile on the tauri manifest, per the comment so the update and lock tests are really executed.
  - 2. The pull request check runs the same tests in the debug profile, a finding about two profiles.
  - 3. The installer step receives the signing key and its password as secrets.
  - 4. The step sets a flag to skip the web build, since the export is already downloaded.
  - 5. The build command is the app build script of the repo.
  - 6. The artifact windows holds the exe and sig files from the nsis folder and fails if empty.
  - 7. A missing signing key was not checked in these lines, so an unsigned installer may be built, unverified.
  - 8. A review asserts the artifact paths match the bundle output.
- **Data:** installer and signature files.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/native.yml`:`:147` to `:166`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native.yml`:`:147` to `:166`
- **Baseline:** `[x]` exists, key check `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2782 Android ABI matrix

- **Parent / sub-features:** REL-101
- **What it does:** Three ABIs build in parallel and one failure does not cancel the others.
- **Rules and edge cases:**
  - 1. The matrix lists arm64 v8a, armeabi v7a and x86 64 with their Rust and tauri targets.
  - 2. Fail fast is off, per the comment.
  - 3. Each job has a sixty minute limit and needs the web export job.
  - 4. Each job has content write access for the release step.
  - 5. The job name shows the ABI.
  - 6. The Rust cache key includes the ABI.
  - 7. The universal APK is not built here, though the script names a universal file, a finding.
  - 8. A review asserts the three target names.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/native.yml`:`:168` to `:190`, `:213` to `:220`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native.yml`:`:168` to `:190`, `:213` to `:220`
- **Baseline:** `[x]` exists, universal `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2783 Android keystore guard

- **Parent / sub-features:** REL-102
- **What it does:** The job fails early when the signing key secret is missing.
- **Rules and edge cases:**
  - 1. The guard step reads the keystore secret into a variable.
  - 2. An empty value prints an error and exits one.
  - 3. The error says sideload updates need a stable signing key and points to the docs.
  - 4. The comment says a new key makes every installed sideload APK refuse an update.
  - 5. The guard runs for the play flavor too, though that flavor may use another signing path, a finding.
  - 6. The guard step runs before any install, so it fails fast.
  - 7. The decode itself happens later in the build script, as the comment says.
  - 8. A dry run asserts a missing secret stops the job in the first step.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/native.yml`:`:192` to `:206`, `:259` to `:262`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native.yml`:`:192` to `:206`, `:259` to `:262`
- **Baseline:** `[x]` exists, play flavor `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2784 Android toolchain setup

- **Parent / sub-features:** REL-101
- **What it does:** Java 21, Rust targets and caches are set up per ABI.
- **Rules and edge cases:**
  - 1. Java is Temurin 21 with a Gradle cache keyed on the gradle files.
  - 2. The comment says Gradle cannot run on very new JDKs.
  - 3. Node 24 and the npm cache are used.
  - 4. The Rust toolchain is stable with only the ABI's target.
  - 5. The cache key is android plus the ABI.
  - 6. The web export is downloaded into the same folder as in the Windows job.
  - 7. The shell version is stamped again in each ABI job with the same formula, so the three ABIs can get different versions if the minute step passes between jobs, a finding.
  - 8. A review asserts the three APKs share one version once the proposal is built.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/native.yml`:`:208` to `:257`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native.yml`:`:208` to `:257`
- **Baseline:** `[x]` exists, per ABI version `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2785 Android build step secrets

- **Parent / sub-features:** REL-102
- **What it does:** The build step receives the secrets it needs and nothing more.
- **Rules and edge cases:**
  - 1. The NDK path comes from the runner's latest NDK variable.
  - 2. The update flavor comes from the input, with sideload as the default.
  - 3. The keystore password, the base64 keystore and the key password are passed as secrets.
  - 4. The release token is the job token and lets the post build step publish.
  - 5. The skip web build flag is set.
  - 6. The command passes the tauri target for the ABI.
  - 7. A step that echoes the environment would leak secrets, and none is present in these lines.
  - 8. A review asserts no secret appears in a log line.
- **Data:** none.
- **API and events:** a build command.
- **UI:** none.
- **Repo placement:** `.github/workflows/native.yml`:`:264` to `:282`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native.yml`:`:264` to `:282`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2786 Android release publish race

- **Parent / sub-features:** REL-102
- **What it does:** Each ABI job may try to create and fill the latest release.
- **Rules and edge cases:**
  - 1. The build script views the release and creates it if missing.
  - 2. Three jobs run at the same time on main, so two may try to create the release together, a finding.
  - 3. A create error only warns in the script, and the upload step follows.
  - 4. The upload uses clobber, so jobs replace same named files and not each other's files.
  - 5. The final upload step of the workflow keeps one artifact per ABI.
  - 6. A run for a branch skips the release and keeps artifacts only.
  - 7. The proposal is to create the release in a first job and let the matrix only upload.
  - 8. A dry run on main asserts three APKs end up on latest.
- **Data:** none.
- **API and events:** release commands in the build script.
- **UI:** none.
- **Repo placement:** `.github/workflows/native.yml`:`:264` to `:282`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/native.yml`:`:264` to `:282`
- **Baseline:** `[~]` race `[ ]` proposal.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
