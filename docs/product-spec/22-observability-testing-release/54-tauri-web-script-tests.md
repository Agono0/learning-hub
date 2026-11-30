# 22.54 Tauri web build script

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `scripts/tauri-web.mjs` (73 lines, read in full). The script was not run, the Next config that reads the target variable was not read, and no test was read. Findings: the version file is written only on a real build and not when the build is skipped, so the shared export carries the version the earlier job wrote; the dev server port is fixed at 3000; the channel in the version file defaults to nightly even for the latest build, unless the variable is set.

### REL-2787 Web script modes

- **Parent / sub-features:** REL-101
- **What it does:** The script builds or serves the web app for the Tauri shell.
- **Rules and edge cases:**
  - 1. The first argument must be dev or build, otherwise a usage line prints and the exit code is two.
  - 2. The script sets a target variable to tauri for every child process.
  - 3. On Windows child commands go through a shell.
  - 4. A child that exits non zero rejects with the command text and the code.
  - 5. The sqlite wasm vendor script always runs first, in both modes.
  - 6. The script is called by the shell config before dev and before build, per the comment.
  - 7. No timeout is set on any child.
  - 8. A test asserts the usage exit code with a bad mode.
- **Data:** none.
- **API and events:** a node script call.
- **UI:** none.
- **Repo placement:** `scripts/tauri-web.mjs`:`:13` to `:42`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/tauri-web.mjs`:`:13` to `:42`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2788 Web dev mode

- **Parent / sub-features:** REL-101
- **What it does:** Dev mode starts the Next dev server on the host the shell gives.
- **Rules and edge cases:**
  - 1. The host is TAURI_DEV_HOST or localhost.
  - 2. The port is fixed at 3000, so a busy port fails the run, a finding.
  - 3. The Tauri CLI sets the host to the machine's local network address for Android dev, per the comment.
  - 4. The dev server then listens on that address so the device can reach it.
  - 5. That address exposes the dev server to the local network, which is expected for device testing.
  - 6. The proposal is a note on the screen about this.
  - 7. Hot reload works on Windows and on a device, per the comment.
  - 8. A test asserts the host fallback.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/tauri-web.mjs`:`:44` to `:46`, `:10` to `:12`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/tauri-web.mjs`:`:44` to `:46`, `:10` to `:12`
- **Baseline:** `[x]` exists, port `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2789 Web build skip

- **Parent / sub-features:** REL-102
- **What it does:** A flag lets CI reuse an export made by another job.
- **Rules and edge cases:**
  - 1. Either LH_SKIP_WEB_BUILD or TAURI_SKIP_WEB_BUILD set to 1 skips the build.
  - 2. The export folder must exist or the script prints an error and exits one.
  - 3. A folder that exists but is empty passes the check, a finding.
  - 4. The proposal is to check that an index file is inside.
  - 5. A log line says the existing folder is used.
  - 6. The workflow sets the flag after downloading the artifact.
  - 7. The version file is not rewritten in this branch.
  - 8. A test asserts the exit code with a missing folder.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/tauri-web.mjs`:`:47` to `:53`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/tauri-web.mjs`:`:47` to `:53`
- **Baseline:** `[x]` exists, empty folder `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2790 Web build and version file

- **Parent / sub-features:** REL-102
- **What it does:** A real build writes a version file into the export.
- **Rules and edge cases:**
  - 1. The build runs the Next build in the web folder.
  - 2. If LH_APP_VERSION is set a version file is written with the version and a channel.
  - 3. The channel is LH_UPDATE_CHANNEL or nightly, so a latest build without the variable says nightly, a finding.
  - 4. The file is pretty JSON with a final newline.
  - 5. Without the variable no file is written and the shell reports its own version on first boot, per the workflow comment.
  - 6. The folder that receives the file is the Tauri export folder.
  - 7. The file's writing uses a lazy import of the file system module, which is harmless.
  - 8. A test asserts the channel default and the file content.
- **Data:** a version file.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/tauri-web.mjs`:`:54` to `:73`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/tauri-web.mjs`:`:54` to `:73`
- **Baseline:** `[x]` exists, channel default `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
