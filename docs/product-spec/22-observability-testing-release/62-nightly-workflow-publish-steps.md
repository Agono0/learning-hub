# 22.62 Nightly workflow publish steps

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `.github/workflows/nightly.yml` lines 429 to 600 (APK map, manifest call, unchanged detection, pointer and latest document, signing, dry run, start of the release step). Lines 600 to 756 were not read. The workflow was not run. Findings: the unchanged check ignores the Android map; an empty installer signature only warns; patch zips and the updater document are not signed here; a dry run uploads nothing.

### REL-2840 Nightly Android packages map

- **Parent / sub-features:** REL-2674
- **What it does:** The publish job downloads the APKs and builds the packages map for the manifest.
- **Rules and edge cases:**
  - 1. Both steps run only when requires native is true.
  - 2. All artifacts that match apk dash star are downloaded and merged into one folder.
  - 3. A missing folder ends the script with success and writes no map file.
  - 4. Each file named Learning-HUB dash the ABI dot apk becomes a platform key of android dash the ABI.
  - 5. An ABI named universal maps to android dash universal.
  - 6. Each entry has a release download URL for the tag, a sha256 of the file bytes and the byte size.
  - 7. The map is written to dist/nightly/android-packages.json and the platform names are printed.
  - 8. A check asserts the key rule and the URL shape for a fake file list.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:430` to `:469`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:430` to `:469`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2841 Nightly manifest generation call

- **Parent / sub-features:** REL-2674
- **What it does:** The publish job calls the manifest script with values from earlier jobs.
- **Rules and edge cases:**
  - 1. The full package URL is built from the repository, the tag and the installer name.
  - 2. Arguments are the export folder, the output path, the nightly channel, the version, the short sha as build sha, the shell version as minimum native version, the requires native flag and the package size.
  - 3. The Android map is added only when its file exists.
  - 4. Every file that matches dist/prev/manifest dash star is added as a previous manifest.
  - 5. The glob order is text order, so ten or more files would sort the tenth before the second, a finding, though at most five exist.
  - 6. The short sha has seven characters, which the parser accepts as its minimum.
  - 7. The script is run with strict shell flags so any error fails the job.
  - 8. A check asserts the argument list for a case with and without Android and previous files.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:471` to `:502`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:471` to `:502`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2842 Nightly unchanged build detection

- **Parent / sub-features:** REL-2674
- **What it does:** The job skips publishing when the file list matches the last release and the shell did not change.
- **Rules and edge cases:**
  - 1. The check compares path, sha256 and size of every file in the current and the first previous manifest.
  - 2. It runs only when a first previous manifest exists and the current manifest does not require native.
  - 3. Both lists are sorted before the compare so order does not matter.
  - 4. A match sets skip to true and prints an unchanged line.
  - 5. A native change always publishes, even when files are equal.
  - 6. Android package entries and the minimum native version are not part of the compare, a finding.
  - 7. The skip output is written to the step output file.
  - 8. A check runs the script on two fake manifests for equal, changed and native cases.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:504` to `:521`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:504` to `:521`
- **Baseline:** `[x]` exists, compare scope `[~]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2843 Nightly pointer and latest json

- **Parent / sub-features:** REL-2674
- **What it does:** The job writes a channel pointer and the Windows updater document.
- **Rules and edge cases:**
  - 1. The pointer has the channel, the version, the manifest URL, the publish time and a notes line.
  - 2. The notes line gives the file count and patch count and uses an em dash glyph in the source, which this spec does not copy.
  - 3. The Windows updater document has the shell version, the same notes, the time and one platform entry for windows x86_64.
  - 4. The platform entry has the installer URL and the signature read from the installer signature file.
  - 5. When the signature file is missing the document is written with an empty signature and only a warning is printed, a finding.
  - 6. The step is skipped when the build is unchanged.
  - 7. The publish time is the clock at that moment.
  - 8. A check asserts both documents for a fake manifest and fails on an empty signature.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:523` to `:562`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:523` to `:562`
- **Baseline:** `[x]` exists, empty signature `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2844 Nightly signing step

- **Parent / sub-features:** REL-2674
- **What it does:** The job signs the manifest and the pointer with the Tauri signer.
- **Rules and edge cases:**
  - 1. The step is skipped when the build is unchanged.
  - 2. With no signing key it exits with a warning for a dry run, a patch measure run or a run that may not publish.
  - 3. With no key on a real publish it fails with an error that refuses an unsigned nightly.
  - 4. With a key it signs manifest.json and nightly.json with the password from the secret, or an empty password.
  - 5. The key and password are read from the job environment and are not echoed by the step.
  - 6. The latest document and the patch zips are not signed here; the patches are covered by the sha256 in the signed manifest, a design note to confirm.
  - 7. The signer is run through npx, so its version follows the lockfile.
  - 8. A check asserts the three branches by running the step text with and without a key.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:564` to `:579`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:564` to `:579`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2845 Nightly dry run listing

- **Parent / sub-features:** REL-2674
- **What it does:** A dry run lists what would be published and shows the start of the manifest.
- **Rules and edge cases:**
  - 1. The step runs only when the dry run flag is true.
  - 2. It prints the release tag and a long listing of the output folder.
  - 3. It prints the first two thousand characters of the manifest.
  - 4. A dry run builds the installer and APKs anyway, so it still costs build time.
  - 5. The step does not check whether signing happened.
  - 6. No artifact is uploaded in a dry run in the lines read, so the listing in the log is the only record, a finding.
  - 7. The manifest head could carry nothing private, as it holds only paths, hashes and URLs.
  - 8. A check asserts the condition and the head size.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:581` to `:588`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:581` to `:588`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2846 Nightly release creation guard

- **Parent / sub-features:** REL-2674
- **What it does:** The release step runs only for a real, changed, allowed build.
- **Rules and edge cases:**
  - 1. The condition needs the dry run flag false, the skip flag not true and the publish flag true.
  - 2. The tag name comes from meta and the target is the CI commit sha.
  - 3. The asset list starts with the manifest, the pointer and the updater document.
  - 4. Every signature file and every patch zip in the output folder is added when it exists.
  - 5. The step uses strict shell flags.
  - 6. The lines after 600 hold the release command and were not read here.
  - 7. A branch dispatch that is not main never reaches this step because publish is false.
  - 8. A check asserts the condition for each flag combination.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:590` to `:600`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:590` to `:600`
- **Baseline:** `[x]` exists, rest `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.
