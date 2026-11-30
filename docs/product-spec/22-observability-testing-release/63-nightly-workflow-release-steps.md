# 22.63 Nightly workflow release and probe steps

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `.github/workflows/nightly.yml` lines 600 to 756 (release command, channel pointers, inspection artifact, patch measure job). With 22.60 to 22.62 the whole file is now read. The workflow was not run. Findings: a probable missing line continuation on the channel pointers create call; pointer assets are replaced by delete then upload with a gap; no change list in release notes; the patch size deviation does not fail the probe.

### REL-2847 Nightly release assets and rerun safety

- **Parent / sub-features:** REL-2674
- **What it does:** The release step collects assets and reuses a release when its tag exists.
- **Rules and edge cases:**
  - 1. Assets are the manifest, pointer, updater document, every signature, every patch zip, the installer, its signature and every APK.
  - 2. Each optional file is added only when it exists.
  - 3. If the release for the tag exists the assets are uploaded with clobber, so a rerun replaces files.
  - 4. If not, a prerelease is created with a title of Nightly and the version, the CI commit as target and a fixed notes line that names the commit.
  - 5. The comment says a same day rerun on the same commit must not die on an existing tag.
  - 6. The notes line says fast delta updates and a Windows installer, and no change list, a finding for release notes.
  - 7. The release is marked prerelease, never latest.
  - 8. A check asserts both branches with a fake release list.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:600` to `:623`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:600` to `:623`
- **Baseline:** `[x]` exists, notes `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2848 Channel pointers release creation

- **Parent / sub-features:** REL-2674
- **What it does:** A fixed release holds the stable pointer files that clients poll.
- **Rules and edge cases:**
  - 1. The step runs under the same guard as the release step: not a dry run, not skipped, publish true.
  - 2. If the channel-pointers release is missing it is created with a title and a notes line that says never delete it.
  - 3. The line that sets latest to false follows the notes line with no line continuation backslash, so the shell reads it as its own command and the create call runs without that flag, a defect to confirm by a run, [unverified].
  - 4. With strict shell flags the stray command can stop the step on the first creation, a finding.
  - 5. The notes line says this release holds mutable pointers and per channel signed manifests.
  - 6. Deleting the release would break every client poll.
  - 7. The release is meant to be created once, so the defect may show only on a fresh repository.
  - 8. A check lints the script text for a missing continuation.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:625` to `:637`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:625` to `:637`
- **Baseline:** `[x]` exists, defect `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2849 Channel pointers asset upload

- **Parent / sub-features:** REL-2674
- **What it does:** The step copies the nightly manifest and pointer to fixed names and replaces the old assets.
- **Rules and edge cases:**
  - 1. The manifest is copied to manifest-nightly dot json and its signature file too when present.
  - 2. The asset list holds the pointer and the nightly manifest copy, plus their signatures.
  - 3. The updater document is added only when the native shell changed.
  - 4. A web only night leaves the old updater document, so a hot update is used and no installer download is offered.
  - 5. Each asset is deleted first and then uploaded, and a failed delete is ignored.
  - 6. Between delete and upload a client can find the file missing, a finding.
  - 7. An upload failure after a delete leaves the pointer gone, a finding.
  - 8. A check asserts the list for native and web only nights.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:638` to `:658`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:638` to `:658`
- **Baseline:** `[x]` exists, gap window `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2850 Nightly inspection artifact

- **Parent / sub-features:** REL-2674
- **What it does:** The job uploads its output folders as a workflow artifact even for a dry run.
- **Rules and edge cases:**
  - 1. The artifact is named nightly and the version.
  - 2. It holds the nightly output folder and the Android folder.
  - 3. It errors when no file is found.
  - 4. The step has no condition, so it runs on success only by default and not after a failure, a finding for debugging.
  - 5. No retention is set, so the repository default applies.
  - 6. The folder holds signed manifests and signatures, which are public in a release anyway.
  - 7. The Android folder can be large, a finding for storage.
  - 8. A check asserts the name and the paths.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:660` to `:667`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:660` to `:667`
- **Baseline:** `[x]` exists, failure upload `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2851 Patch measure probe job

- **Parent / sub-features:** REL-2674
- **What it does:** A manual job measures the size of a hot patch for one changed line.
- **Rules and edge cases:**
  - 1. The job runs only for the measure patch input and has a 45 minute limit.
  - 2. It builds the web export, snapshots a baseline manifest with a fake https URL and dummy version and sha values.
  - 3. It edits the root layout by adding a body attribute with the current time and fails if no body tag exists.
  - 4. It rebuilds, then generates a manifest with the baseline as previous.
  - 5. The comment says a zero change build now hashes the same because of a fixed build id, so a real edit is needed.
  - 6. The edit is the worst case because every page embeds the layout, per the comment.
  - 7. The job does not commit the edit and the runner copy is discarded.
  - 8. A check asserts the steps and that no push step exists.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:669` to `:735`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:669` to `:735`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2852 Patch measure report

- **Parent / sub-features:** REL-2674
- **What it does:** The probe reports the patch size against a fifty kilobyte target.
- **Rules and edge cases:**
  - 1. The step reads the first patch of the probe manifest and throws if none exists.
  - 2. The size in kilobytes is the byte size divided by 1024.
  - 3. The file count comes from the zip listing, with zero if the pattern does not match.
  - 4. A size of 50 or less prints a pass line and above prints a deviation line.
  - 5. The line and the file count go to the step summary.
  - 6. The step fails only on a missing patch, never on a deviation, a finding.
  - 7. The target of 50 is stated in the log and in the docs update page named there, which was not read.
  - 8. A check feeds fake sizes and asserts the pass and deviation lines.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:737` to `:756`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:737` to `:756`
- **Baseline:** `[x]` exists, deviation gate `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.
