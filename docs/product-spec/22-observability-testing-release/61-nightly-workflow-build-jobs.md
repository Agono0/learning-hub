# 22.61 Nightly workflow build jobs

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `.github/workflows/nightly.yml` lines 165 to 428 (web export, Android, publish job guard and Windows build, previous manifest download). Lines 1 to 164 are in 22.60 and lines 429 to 756 were not read. The workflow was not run. Findings: the shell version step is copied three times and one copy may do nothing; job level secrets reach every step; the installer pick assumes one file; manifest download errors are hidden.

### REL-2833 Nightly web export job

- **Parent / sub-features:** REL-2674
- **What it does:** The web export job builds the Tauri web bundle once and uploads it for later jobs.
- **Rules and edge cases:**
  - 1. The job needs meta, requires a meta success and is skipped for a patch measure run.
  - 2. It has a twenty minute limit and checks out the commit CI proved green.
  - 3. It uses Node 24, installs with the offline preferring ci command and caches the Next build folders with a source hash key.
  - 4. It sets the app version from the meta version and runs the web tauri command.
  - 5. The export folder is uploaded as the artifact tauri-web-export with hidden files and an error when empty.
  - 6. The artifact has no retention setting in the lines read, so the repository default applies, a finding.
  - 7. The same artifact feeds the Android and Windows jobs so all builds wrap one export.
  - 8. A check asserts the artifact name and the empty folder error.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:165` to `:225`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:165` to `:225`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2834 Bake shell version step

- **Parent / sub-features:** REL-2674
- **What it does:** Three jobs copy a step that writes the shell version into the native config.
- **Rules and edge cases:**
  - 1. The step reads the native tauri config file, sets the version field from the meta output and writes it back with two space indent.
  - 2. It prints the version with an arrow glyph.
  - 3. The same step text appears in the web export, Android and Windows jobs, three copies, a finding.
  - 4. The web export job bakes the version but uploads only the web folder, so that bake has no effect on the artifact, a finding to confirm.
  - 5. The step edits a tracked file in the runner copy only and nothing is committed.
  - 6. A parse failure of the config stops the job.
  - 7. The step runs on bash in all three jobs, including Windows.
  - 8. A check asserts the three copies are identical and the field written.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:200` to `:212`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:200` to `:212`
- **Baseline:** `[x]` exists, duplicate `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2835 Nightly Android job guard and matrix

- **Parent / sub-features:** REL-2674
- **What it does:** The Android job builds three ABIs only when the native shell changed.
- **Rules and edge cases:**
  - 1. The job needs meta and the web export and runs only on a meta success and requires native true.
  - 2. It has a sixty minute limit.
  - 3. The matrix holds arm64-v8a, armeabi-v7a and x86_64 with a Rust target and a Tauri target each.
  - 4. Fail fast is off so one ABI failing does not stop the others.
  - 5. The checkout uses the same commit as the other jobs, so APKs wrap the export of that commit.
  - 6. A keystore secret check runs first and fails the job with an error that points to the update docs.
  - 7. The check tests that the secret is non empty and nothing is printed.
  - 8. A check asserts the matrix and the three targets.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:227` to `:260`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:227` to `:260`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2836 Nightly Android build steps

- **Parent / sub-features:** REL-2674
- **What it does:** Each ABI job sets up tools, downloads the export and builds an APK.
- **Rules and edge cases:**
  - 1. Node 24, Java 21 from Temurin with a Gradle cache, the stable Rust toolchain with the ABI target and a Rust cache keyed by ABI are set up.
  - 2. The web export artifact is downloaded into the same folder it came from.
  - 3. The shell version is baked as in the other jobs.
  - 4. The build runs the Android build command with the Tauri target and skips the web build.
  - 5. The build gets the sideload channel flavor, the app version, the NDK path and three signing secrets from secrets, never printed.
  - 6. The APK is uploaded as apk dash the ABI with an error if the file is missing.
  - 7. The upload path uses a wildcard folder and a fixed file name with the ABI.
  - 8. A check asserts the secret names are used only as env values.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:262` to `:324`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:262` to `:324`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2837 Nightly publish job guard

- **Parent / sub-features:** REL-2674
- **What it does:** The publish job runs after the others unless one failed.
- **Rules and edge cases:**
  - 1. The job needs meta, web export and Android and gets the contents write right.
  - 2. It runs always but not when cancelled, needs a meta success and no failure among the needed jobs and is skipped for a patch measure run.
  - 3. A skipped Android job is not a failure, so a web only night still publishes.
  - 4. The job runs on Windows and has a sixty minute limit.
  - 5. The two signing secrets and the token are set as job level environment values.
  - 6. The checkout takes the full history and the exact CI commit.
  - 7. Job level secrets are visible to every step of the job, a finding.
  - 8. A check asserts the condition text and the permission.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:326` to `:348`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:326` to `:348`
- **Baseline:** `[x]` exists, secret scope `[~]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2838 Nightly Windows build and installer name

- **Parent / sub-features:** REL-2674
- **What it does:** The publish job builds the Windows installer and renames it to match its URL.
- **Rules and edge cases:**
  - 1. Node, Rust and the Rust cache are set up and the export artifact is downloaded.
  - 2. The shell version is baked and the app build command runs with the web build skipped.
  - 3. The first installer file in the NSIS output folder is taken, which depends on the folder holding one file, a finding.
  - 4. Spaces in its name are replaced with dots because release uploads do the same and a different name would give a 404.
  - 5. A signature file next to it is renamed too when present.
  - 6. Name, path and size are written as step outputs and the size comes from a byte count.
  - 7. The rename keeps the manifest and latest pointer URLs exact.
  - 8. A check asserts the name rule with a name that has two spaces.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:350` to `:413`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:350` to `:413`
- **Baseline:** `[x]` exists, one file assumption `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2839 Nightly previous manifests download

- **Parent / sub-features:** REL-2674
- **What it does:** The job fetches up to five earlier manifests to build patches against.
- **Rules and edge cases:**
  - 1. It lists up to twenty releases and keeps the first five tags that start with nightly dash.
  - 2. Each manifest is downloaded to a numbered file under dist/prev.
  - 3. A failed download is skipped and the counter moves only on success, so numbering has no gaps.
  - 4. Errors from a download are hidden, so a missing manifest is silent except the final count line, a finding.
  - 5. The order is newest first as the release list gives it, matching the generator rule of newest first.
  - 6. A rerun of the same tag may list its own release among the five, a finding to confirm.
  - 7. A final line prints the count.
  - 8. A check asserts the count and the order with a fake release list.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:415` to `:428`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:415` to `:428`
- **Baseline:** `[x]` exists, rerun case `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.
