# 22.56 Update manifest script

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `scripts/update-manifest.mjs` lines 1 to 482, read in full. The script and its tests were not run, and no export was hashed. Findings: patch names clash for equal versions; the zip is built in memory; the write is not atomic; build sha length is checked at parse and not at generate; a symlinked directory skip is stated by the code but was not tested.

### REL-2795 Hash tree

- **Parent / sub-features:** REL-2674
- **What it does:** The manifest generator hashes every regular file of a web export.
- **Rules and edge cases:**
  - 1. Files are walked recursively and listed with forward slash relative paths.
  - 2. Each entry has a lowercase hex sha256 and a byte size, read as a stream.
  - 3. Entries are sorted by path with plain string order so output is the same on every run.
  - 4. Symlinks and other non regular entries are skipped, and a symlinked directory is skipped too, a finding to confirm.
  - 5. An empty directory throws and no empty manifest is emitted.
  - 6. The file named version.json at the export root is skipped because it changes every build.
  - 7. The skip tests the full relative path, so a version.json in a subfolder is still hashed.
  - 8. A test builds a small tree and asserts order, skip and empty failure.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/update-manifest.mjs`:`:55` to `:110`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/update-manifest.mjs`:`:55` to `:110`
- **Baseline:** `[x]` exists, symlink case `[~]`.
- **Arabic and RTL:** No user text; log lines are English and for operators only.

### REL-2796 Diff manifests

- **Parent / sub-features:** REL-2674
- **What it does:** The generator finds files that are new or changed against a previous manifest.
- **Rules and edge cases:**
  - 1. A file is changed when its path is absent in the previous manifest or its sha256 or size differs.
  - 2. A previous manifest with no files list counts as empty, so every file is changed.
  - 3. Deleted files are never in the result by design.
  - 4. Deletions are left to the client, which reconciles against the full manifest.
  - 5. The compare is exact so a case only path change counts as a new file.
  - 6. The result keeps the order of the next file list.
  - 7. The function reads no disk and has no side effect.
  - 8. A test covers add, change, same, and a missing files list.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/update-manifest.mjs`:`:111` to `:125`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/update-manifest.mjs`:`:111` to `:125`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; log lines are English and for operators only.

### REL-2797 Patch bundle build

- **Parent / sub-features:** REL-2674
- **What it does:** The generator zips only the changed files into one patch bundle.
- **Rules and edge cases:**
  - 1. Each path is rejected when it has a backslash or a null byte.
  - 2. Each path is resolved and must stay under the export root; an escape throws.
  - 3. A previous manifest is data and can name hostile paths, which is why the check exists.
  - 4. File bytes are read whole into memory, so a very large export is a finding.
  - 5. An empty bundle throws unless the caller allows it.
  - 6. A deletion only release allows an empty bundle.
  - 7. The zip keeps export relative paths as names.
  - 8. A test asserts the escape error, the empty error and the allow flag.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/update-manifest.mjs`:`:126` to `:150`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/update-manifest.mjs`:`:126` to `:150`
- **Baseline:** `[x]` exists, memory limit `[ ]`.
- **Arabic and RTL:** No user text; log lines are English and for operators only.

### REL-2798 Patch name and base URL

- **Parent / sub-features:** REL-2674
- **What it does:** Patch files get a safe name and a URL under the full package folder.
- **Rules and edge cases:**
  - 1. The bundle digest is sha256 of its bytes, lowercase hex.
  - 2. The base URL is the full package URL up to its last slash, with the slash kept.
  - 3. A base is derived only when the last slash is after the scheme, else null.
  - 4. A null base then fails the https check, so a bad package URL stops the run.
  - 5. The version in a patch name has every character outside letters, digits, dot, underscore and dash replaced with a dash.
  - 6. The name is patch, from version, to version, with a zip suffix.
  - 7. Two previous manifests with the same version give the same name and the second overwrites the first on write, a finding.
  - 8. A test covers the base, the name and the clash.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/update-manifest.mjs`:`:151` to `:172`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/update-manifest.mjs`:`:151` to `:172`
- **Baseline:** `[x]` exists, clash `[ ]`.
- **Arabic and RTL:** No user text; log lines are English and for operators only.

### REL-2799 Generate manifest

- **Parent / sub-features:** REL-2674
- **What it does:** The generator builds the manifest object and patch list for one build.
- **Rules and edge cases:**
  - 1. Version, build sha and minimum native version must be non empty strings.
  - 2. The channel must be nightly, beta or stable.
  - 3. The full package URL and the patch base must be https.
  - 4. The manifest holds version 1, channel, version, sha, created time, minimum native version, the requires native flag, files, patches and the package URL.
  - 5. The created time is the clock unless given, so two runs differ.
  - 6. Package size, when given, must be a positive integer.
  - 7. At most five previous manifests are used and a build with no change and no deletion adds no patch.
  - 8. A test asserts the shape, the limit of five and the identical build skip.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/update-manifest.mjs`:`:173` to `:258`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/update-manifest.mjs`:`:173` to `:258`
- **Baseline:** `[x]` exists, unsigned by design.
- **Arabic and RTL:** No user text; log lines are English and for operators only.

### REL-2800 Android packages map and writer

- **Parent / sub-features:** REL-2674
- **What it does:** The generator checks the Android packages map and writes the outputs.
- **Rules and edge cases:**
  - 1. Every key must start with android-.
  - 2. Each entry needs an https URL, a 64 character lowercase hex sha256 and a positive integer size.
  - 3. The result is a clean copy with only those three fields.
  - 4. The manifest is written as indented JSON with a final newline.
  - 5. Patch zips are written next to the manifest and the folder is created if missing.
  - 6. The write is not atomic, so a crash can leave a manifest without its patches, a finding.
  - 7. The manifest is unsigned and signing is a separate step.
  - 8. A test covers a bad key, a bad hash, a bad size and the written files.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/update-manifest.mjs`:`:259` to `:272`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/update-manifest.mjs`:`:259` to `:272`
- **Baseline:** `[x]` exists, atomic write `[ ]`.
- **Arabic and RTL:** No user text; log lines are English and for operators only.

### REL-2801 Argument parser

- **Parent / sub-features:** REL-2674
- **What it does:** The script parses its flags and rejects bad values at the flag.
- **Rules and edge cases:**
  - 1. Unknown flags fail before any value is read.
  - 2. A flag takes a value after it or after an equals sign.
  - 3. The prev flag repeats and keeps order.
  - 4. The requires native flag alone means true and a following value of true sets it.
  - 5. The build sha must be seven to forty characters at parse time but generate only checks non empty, a finding.
  - 6. The created time must parse as a date.
  - 7. The patch base gets a trailing slash when missing.
  - 8. A test covers each flag and each error.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/update-manifest.mjs`:`:273` to `:386`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/update-manifest.mjs`:`:273` to `:386`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; log lines are English and for operators only.

### REL-2802 Required options and main

- **Parent / sub-features:** REL-2674
- **What it does:** The entry point checks required flags, runs the build and prints a summary.
- **Rules and edge cases:**
  - 1. Dir, out, version, build sha, minimum native version and full package URL are required.
  - 2. A missing one throws before any file is written.
  - 3. An android packages path is read as JSON and then validated.
  - 4. The summary prints the version, channel, file count and size in kilobytes.
  - 5. One line per patch prints its size and URL.
  - 6. When no patch exists a line says there are no changed files.
  - 7. The script runs main only when started directly, so tests can import it.
  - 8. On error the message prints and the exit code is 1; none of this was run in this pass.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/update-manifest.mjs`:`:387` to `:482`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/update-manifest.mjs`:`:387` to `:482`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; log lines are English and for operators only.
