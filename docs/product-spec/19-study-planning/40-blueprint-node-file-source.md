# 19.40 Blueprint folder source on the host

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `plugins/study-blueprints/node-source.ts` (97 lines, read in full): the host side file source for blueprint files, never imported from browser code; the folder is `LEARNING_HUB_BLUEPRINTS_DIR` (relative values resolve against the current directory) or `<cwd>/blueprints`; the base is resolved once and its real path is used for checks; only plain files named `*.json` directly inside it are listed, with no subfolders, symlinks, devices or sockets; a name with a slash, backslash or null byte is skipped as unsafe; a symbolic link is skipped with a reason; a non regular file is skipped; a missing folder lists no files; reads refuse a name that is not a bare base name, refuse a real path outside the folder, open with `O_NOFOLLOW` where the platform has it, refuse a file larger than the limit instead of truncating it, and read at most the limit plus 1 byte; `isInside` uses a relative path test and not a string prefix. The header says these rules are covered by tests, which this spec has not opened.

### PLN-415 Where the folder is

- **Parent / sub-features:** PLN-397.
- **What it does:** The host reads blueprints from one folder chosen by a variable or a default.
- **Rules and edge cases:**
  - 1. 1. The variable is `LEARNING_HUB_BLUEPRINTS_DIR`.
  - 2. 2. A relative value resolves against the current directory.
  - 3. 3. Without it the folder is `blueprints` under the current directory.
  - 4. 4. A blank value counts as not set.
  - 5. 5. Hosts run from the repo root, an assumption the code states.
  - 6. 6. A missing folder lists no files and is not an error.
  - 7. 7. The folder path is shown as the source label.
  - 8. 8. A test sets the variable to a relative path and asserts the resolved absolute path.
- **Data:** the folder path.
- **API and events:** none.
- **UI:** a folder line in settings.
- **Repo placement:** `plugins/study-blueprints/node-source.ts:17` and `:25`.
- **Dependencies:** PLN-397.
- **Acceptance:**
  - [ ] The default is exact.
  - [ ] A missing folder is fine.
- **Test plan:** a variable test; a default test; a blank test.
- **Sources:** `plugins/study-blueprints/node-source.ts:17` to `:30`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### PLN-416 Only plain JSON files are listed

- **Parent / sub-features:** PLN-415.
- **What it does:** The listing keeps to regular `.json` files directly in the folder.
- **Rules and edge cases:**
  - 1. 1. Only names ending in `.json`, in any case, are considered.
  - 2. 2. Symbolic links are skipped with a reason.
  - 3. 3. Anything that is not a regular file is skipped with a reason.
  - 4. 4. A name with a slash, a backslash or a null byte is skipped as unsafe.
  - 5. 5. Subfolders are not entered.
  - 6. 6. The list is sorted by name.
  - 7. 7. Skipped names are returned with reasons for display.
  - 8. 8. A test makes a link, a folder and a good file and asserts one listed and two skipped.
- **Data:** none.
- **API and events:** none.
- **UI:** a skipped list.
- **Repo placement:** `plugins/study-blueprints/node-source.ts:47` to `:68`.
- **Dependencies:** PLN-415.
- **Acceptance:**
  - [ ] Only plain files are listed.
  - [ ] Skips have reasons.
- **Test plan:** a link test; a folder test; a sort test.
- **Sources:** `plugins/study-blueprints/node-source.ts:46` to `:68`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Reasons are English, Arabic reasons are a gap.

### PLN-417 A file may not escape the folder

- **Parent / sub-features:** PLN-415.
- **What it does:** A read refuses any path that leaves the folder.
- **Rules and edge cases:**
  - 1. 1. The name must equal its own base name.
  - 2. 2. The real path of the file must be inside the real path of the folder.
  - 3. 3. Its directory must equal the folder exactly.
  - 4. 4. The check uses a relative path, so a folder named blueprints-evil is not inside blueprints.
  - 5. 5. A refused read throws a plain error that the reader turns into a skipped record.
  - 6. 6. A link that points outside the folder is refused.
  - 7. 7. The check runs on every read.
  - 8. 8. A test reads a file through a link to outside and asserts a refusal.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `plugins/study-blueprints/node-source.ts:36` and `:71` to `:77`.
- **Dependencies:** PLN-415.
- **Acceptance:**
  - [ ] Escapes are refused.
  - [ ] Prefix tricks fail.
- **Test plan:** an escape test; a prefix test; a link test.
- **Sources:** `plugins/study-blueprints/node-source.ts:35` to `:39` and `:71` to `:78`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### PLN-418 No following of links when opening

- **Parent / sub-features:** PLN-415.
- **What it does:** The file is opened without following a link and checked after opening.
- **Rules and edge cases:**
  - 1. 1. Files are opened read only with `O_NOFOLLOW` where the platform has it.
  - 2. 2. The opened handle is checked to be a regular file.
  - 3. 3. A change between the check and the open is covered by checking the handle.
  - 4. 4. The handle is always closed.
  - 5. 5. On a platform without the flag the real path check still applies.
  - 6. 6. A device or a socket is refused.
  - 7. 7. Reads happen on the device and nothing is uploaded.
  - 8. 8. A test reads a fifo or a device path stub and asserts a refusal.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `plugins/study-blueprints/node-source.ts:78` to `:92`.
- **Dependencies:** PLN-415.
- **Acceptance:**
  - [ ] The handle is checked.
  - [ ] The handle is closed.
- **Test plan:** a flag test; a non-file test; a close test.
- **Sources:** `plugins/study-blueprints/node-source.ts:78` to `:96`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### PLN-419 Bounded reads refuse, not truncate

- **Parent / sub-features:** PLN-415.
- **What it does:** A file over the limit is refused whole and never cut.
- **Rules and edge cases:**
  - 1. 1. A file whose size is over the limit is refused with a message naming the limit.
  - 2. 2. At most the limit plus 1 byte is read.
  - 3. 3. If more than the limit was read the file is refused.
  - 4. 4. A refused file is never partly parsed.
  - 5. 5. The limit comes from the directory reader, 64 KiB per file by default.
  - 6. 6. A file that grows during the read is still caught by the plus 1 byte rule.
  - 7. 7. Text is decoded as UTF-8.
  - 8. 8. A test reads a file of limit plus 1 bytes and asserts a refusal, and exactly the limit and asserts success.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `plugins/study-blueprints/node-source.ts:85` to `:92`.
- **Dependencies:** PLN-415, PLN-397.
- **Acceptance:**
  - [ ] No truncation happens.
  - [ ] The limit is exact.
- **Test plan:** an over-limit test; an exact-limit test; a growth test.
- **Sources:** `plugins/study-blueprints/node-source.ts:12` to `:14` and `:85` to `:92`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### PLN-420 Host only

- **Parent / sub-features:** PLN-415.
- **What it does:** The folder source runs only on the host and never in browser code.
- **Rules and edge cases:**
  - 1. 1. The header says never import it from browser code.
  - 2. 2. The browser build must not include the file.
  - 3. 3. A build check scans browser bundles for the file name.
  - 4. 4. The browser reads blueprints by paste or file picker instead, per PLN-380.
  - 5. 5. The same validation applies to both paths.
  - 6. 6. A host without a file system lists no files.
  - 7. 7. The folder is the user's own and is trusted no more than a paste.
  - 8. 8. A test builds the web bundle and asserts the node source is absent.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `plugins/study-blueprints/node-source.ts:1`.
- **Dependencies:** PLN-415, PLN-380.
- **Acceptance:**
  - [ ] The browser never has the source.
  - [ ] The same validation runs.
- **Test plan:** a bundle-scan test; a same-validation test; a no-fs test.
- **Sources:** `plugins/study-blueprints/node-source.ts:1` to `:3`.
- **Baseline:** `[x]` by the header, the bundle scan `[ ]`.
- **Arabic and RTL:** Not applicable.
