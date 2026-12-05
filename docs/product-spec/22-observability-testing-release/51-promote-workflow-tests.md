# 22.51 Promote channel workflow

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `.github/workflows/promote.yml` lines 1 to 163 (read in full). The workflow was not run, the client update code and the `updatePointerSchema` were not read, and `nightly.yml` was read only by other entries. Findings: the pointer asset is deleted before the new one is uploaded, so a failed upload leaves a channel with no pointer; the source manifest's signature is not checked before it is changed and signed again; the source release is checked only for a file named manifest.json; the step that deletes an asset ignores errors.

### REL-2768 Promote workflow inputs and guard

- **Parent / sub-features:** REL-101
- **What it does:** A manual run moves a channel pointer to an existing signed release.
- **Rules and edge cases:**
  - 1. The inputs are a source tag, a channel of beta or stable, and optional notes.
  - 2. The job runs only from main or a tag starting with v.
  - 3. A run from a feature branch is skipped, so it cannot move production pointers.
  - 4. Runs are never cancelled once started.
  - 5. The job has write access to contents and a fifteen minute limit.
  - 6. The signing key and its password come from secrets in the job environment.
  - 7. The inputs reach the steps through environment variables and not through script text, which avoids script injection.
  - 8. A dry run asserts a feature branch dispatch does nothing.
- **Data:** none.
- **API and events:** a CI workflow.
- **UI:** none.
- **Repo placement:** `.github/workflows/promote.yml`:`:27` to `:78`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/promote.yml`:`:27` to `:78`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2769 Promote source validation

- **Parent / sub-features:** REL-101
- **What it does:** The source release must exist and carry a manifest.
- **Rules and edge cases:**
  - 1. The first step views the release by tag and prints its tag name.
  - 2. The second step lists the asset names and checks that manifest.json is among them.
  - 3. A match on the text manifest.json also matches a name that contains it, a finding.
  - 4. The shell stops on the first error.
  - 5. A missing release stops the run before anything is changed.
  - 6. The check does not read the manifest's channel or version.
  - 7. The check does not verify the manifest signature, a finding.
  - 8. A dry run asserts a tag with no manifest fails.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/promote.yml`:`:90` to `:95`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/promote.yml`:`:90` to `:95`
- **Baseline:** `[x]` exists, signature check `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2770 Promote downloads

- **Parent / sub-features:** REL-101
- **What it does:** The manifest and the nightly pointer are taken from the source release.
- **Rules and edge cases:**
  - 1. The manifest is saved as manifest.json in a work folder.
  - 2. The source pointer is saved from the asset named nightly.json.
  - 3. A source release with no nightly.json fails the download, so a release not made by the nightly job cannot be promoted, a finding.
  - 4. The pointer file is used only for the notes fallback.
  - 5. The signature files are not downloaded.
  - 6. Without them the old signature is never compared, which matches the plan to sign again.
  - 7. The folder is under dist and is not saved as an artifact.
  - 8. A dry run asserts a missing pointer asset fails with a clear step name.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/promote.yml`:`:97` to `:103`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/promote.yml`:`:97` to `:103`
- **Baseline:** `[x]` exists, optional pointer `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2771 Promote manifest and pointer rewrite

- **Parent / sub-features:** REL-101
- **What it does:** The manifest channel is changed and a new pointer is written.
- **Rules and edge cases:**
  - 1. The channel must be beta or stable or the script throws.
  - 2. The new manifest is the old one with the channel field replaced and is saved under the channel name.
  - 3. The pointer holds channel, version, manifest URL, published time and notes.
  - 4. The notes are the input, else the source pointer notes, else a default line.
  - 5. The manifest URL points at the channel pointers release.
  - 6. The published time is the time of the run, not of the build.
  - 7. Patch bundles and installers keep their original URLs, so nothing large is copied.
  - 8. A test of the script text asserts the fields and the notes order.
- **Data:** a new manifest and pointer.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/promote.yml`:`:105` to `:127`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/promote.yml`:`:105` to `:127`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2772 Promote signing

- **Parent / sub-features:** REL-101
- **What it does:** The new files are signed and an unsigned promotion is refused.
- **Rules and edge cases:**
  - 1. If the signing key secret is empty the step prints an error and exits one.
  - 2. The error says an unsigned pointer would move the channel to a manifest every client refuses.
  - 3. The signer is the tauri signer from the dev dependencies.
  - 4. Both the manifest and the pointer are signed.
  - 5. The password defaults to empty when not set.
  - 6. The key is passed on the command line, which may show in a process list on the runner, a finding.
  - 7. The proposal is to pass the key through a file or an environment variable if the signer allows it.
  - 8. A dry run asserts a missing key fails before any upload.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/promote.yml`:`:129` to `:138`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/promote.yml`:`:129` to `:138`
- **Baseline:** `[x]` exists, key passing `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2773 Promote pointer upload

- **Parent / sub-features:** REL-101
- **What it does:** The signed files replace the channel's assets on the pointers release.
- **Rules and edge cases:**
  - 1. The release is created if missing, with a note not to delete it and not marked latest.
  - 2. For each of four files the old asset is deleted and the new one uploaded.
  - 3. A delete error is ignored.
  - 4. A failed upload after the delete leaves that channel with no pointer, a finding.
  - 5. The four files are the pointer, its signature, the manifest and its signature.
  - 6. A client could read a new pointer with an old signature in the gap between steps, a finding.
  - 7. The proposal is to upload with clobber and to upload the signature before the pointer.
  - 8. A dry run asserts the upload order once the proposal is built.
- **Data:** release assets.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/promote.yml`:`:140` to `:155`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/promote.yml`:`:140` to `:155`
- **Baseline:** `[~]` window of no pointer, order `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2774 Promote summary and rollback

- **Parent / sub-features:** REL-101
- **What it does:** The run prints the version now in the channel.
- **Rules and edge cases:**
  - 1. The summary reads the version from the new pointer file.
  - 2. It prints the channel, the version and the source tag.
  - 3. It prints the pointer URL for the channel.
  - 4. Rollback is the same workflow with an older tag, per the header comment.
  - 5. A rollback to an older version may go below the version some clients already installed, and the client rule was not read.
  - 6. The summary does not print the signature check result.
  - 7. The run has no step that fetches the public pointer URL afterwards, a finding.
  - 8. A proposal step downloads the public pointer and compares the version.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/promote.yml`:`:157` to `:163`, `:24` to `:25`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `.github/workflows/promote.yml`:`:157` to `:163`, `:24` to `:25`
- **Baseline:** `[x]` exists, public check `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
