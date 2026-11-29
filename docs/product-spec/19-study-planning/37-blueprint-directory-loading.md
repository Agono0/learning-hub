# 19.37 Blueprint directory loading

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/blueprint/directory.ts` (`DIRECTORY_LIMITS` and `readBlueprintDirectory` read): a host offers a file source with a label, a list and a bounded read; the reader never throws; limits are 50 files, 64 KiB per file and 1 MiB in total; files are sorted by name; the extra files past 50 are skipped with a reason; each failure becomes a skipped record with the file and a reason (could not list, could not read, larger than the limit, total limit reached, not valid JSON, or the first validation issue); valid blueprints are returned with their file name and nothing is registered by the read itself.

### PLN-397 Bounded directory reads

- **Parent / sub-features:** PLN-380.
- **What it does:** A folder of blueprints is read within fixed size limits.
- **Rules and edge cases:**
  - 1. 1. At most 50 files are read.
  - 2. 2. A file larger than 64 KiB is skipped.
  - 3. 3. Once the total passes 1 MiB, further files are skipped.
  - 4. 4. Files are read in name order so results are the same each time.
  - 5. 5. Every skipped file has a reason.
  - 6. 6. The read never throws.
  - 7. 7. The limits can be lowered by the host but not raised past the stored defaults, `[unverified]`.
  - 8. 8. A test offers 60 files and asserts 50 read and 10 skipped with the reason text.
- **Data:** none.
- **API and events:** none.
- **UI:** a skipped list.
- **Repo placement:** `packages/core/src/blueprint/directory.ts:20` and `:52`.
- **Dependencies:** PLN-380.
- **Acceptance:**
  - [ ] The limits are exact.
  - [ ] Skips have reasons.
- **Test plan:** a 60-file test; a size test; a total test.
- **Sources:** `packages/core/src/blueprint/directory.ts:20` to `:100`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Reasons are English, Arabic reasons are a gap.

### PLN-398 One bad file does not stop the rest

- **Parent / sub-features:** PLN-397.
- **What it does:** A broken file is reported and the other files still load.
- **Rules and edge cases:**
  - 1. 1. A file that cannot be read is skipped with the error.
  - 2. 2. A file that is not valid JSON is skipped with not valid JSON.
  - 3. 3. A file that fails validation is skipped with its first issue.
  - 4. 4. A failed listing returns an empty result with one skipped record for the directory.
  - 5. 5. Good files are kept in order.
  - 6. 6. The result lists blueprints and skipped files apart.
  - 7. 7. A skipped file is never deleted.
  - 8. 8. A test offers two good files and one bad JSON and asserts 2 blueprints and 1 skipped.
- **Data:** none.
- **API and events:** none.
- **UI:** a result summary.
- **Repo placement:** `packages/core/src/blueprint/directory.ts:52`.
- **Dependencies:** PLN-397.
- **Acceptance:**
  - [ ] Bad files do not block good ones.
  - [ ] Nothing is deleted.
- **Test plan:** a mixed test; a listing-fail test; a validation-skip test.
- **Sources:** `packages/core/src/blueprint/directory.ts:52` to `:110`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The summary mirrors.

### PLN-399 Reading does not install

- **Parent / sub-features:** PLN-397.
- **What it does:** Reading a folder only validates, and installing is a separate step.
- **Rules and edge cases:**
  - 1. 1. `readBlueprintDirectory` registers nothing.
  - 2. 2. The learner sees the list of valid blueprints first.
  - 3. 3. Installing needs the learner's choice, per PLN-380 area rules.
  - 4. 4. A boot report summarises what was read and what was registered.
  - 5. 5. A blueprint with the same id as an installed one is shown as an update.
  - 6. 6. A third party folder is untrusted, so no blueprint runs before install.
  - 7. 7. The library cap of 50 still applies.
  - 8. 8. A test reads a folder and asserts the library is unchanged.
- **Data:** none.
- **API and events:** none.
- **UI:** a choose-to-install list.
- **Repo placement:** `packages/core/src/blueprint/directory.ts:46` and `:113`.
- **Dependencies:** PLN-397.
- **Acceptance:**
  - [ ] A read installs nothing.
  - [ ] An untrusted folder runs nothing.
- **Test plan:** a no-install test; an update-label test; a cap test.
- **Sources:** `packages/core/src/blueprint/directory.ts:46` to `:124`.
- **Baseline:** `[x]` the read is separate, the boot behaviour `[unverified]`.
- **Arabic and RTL:** The list mirrors.

### PLN-400 A boot report

- **Parent / sub-features:** PLN-397.
- **What it does:** A start-up load reports what was found, skipped and registered.
- **Rules and edge cases:**
  - 1. 1. The boot report lists counts of read, skipped and registered.
  - 2. 2. Each skipped file keeps its reason.
  - 3. 3. The report is shown once per start.
  - 4. 4. A clean start shows nothing.
  - 5. 5. The report is local.
  - 6. 6. It names files, not content.
  - 7. 7. It can be dismissed.
  - 8. 8. A test boots with one skipped file and asserts one report line.
- **Data:** none.
- **API and events:** none.
- **UI:** a one-time notice.
- **Repo placement:** `packages/core/src/blueprint/directory.ts:113` and `:124`.
- **Dependencies:** PLN-397.
- **Acceptance:**
  - [ ] A clean start is silent.
  - [ ] Reasons are kept.
- **Test plan:** a one-line test; a clean test; a dismiss test.
- **Sources:** `packages/core/src/blueprint/directory.ts:113` to `:140`.
- **Baseline:** `[x]` the type exists, the screen `[ ]`.
- **Arabic and RTL:** The notice mirrors.

### PLN-401 Safe file sources

- **Parent / sub-features:** PLN-397.
- **What it does:** A host gives a file source that lists and reads safely and within a limit.
- **Rules and edge cases:**
  - 1. 1. The source has a label, a list and a bounded read.
  - 2. 2. The list returns files and skipped names with reasons.
  - 3. 3. The read stops at the byte limit.
  - 4. 4. The source never follows paths outside its folder, `[unverified]` in the host.
  - 5. 5. A symlink is skipped, `[unverified]`.
  - 6. 6. Only JSON file names are listed.
  - 7. 7. The reader trusts none of it and re-checks sizes.
  - 8. 8. A test uses a fake source that returns 100 KiB for one file and asserts a skip.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/blueprint/directory.ts:27`.
- **Dependencies:** PLN-397.
- **Acceptance:**
  - [ ] Sizes are re-checked.
  - [ ] Reads are bounded.
- **Test plan:** a fake-source test; a size re-check test; a name-filter test.
- **Sources:** `packages/core/src/blueprint/directory.ts:27` to `:50`.
- **Baseline:** `[x]` the interface exists, host checks `[unverified]`.
- **Arabic and RTL:** Not applicable.

### PLN-402 Sample blueprints

- **Parent / sub-features:** PLN-397.
- **What it does:** The product ships sample blueprints that pass the same validation.
- **Rules and edge cases:**
  - 1. 1. `SAMPLE_BLUEPRINTS` is a list of valid blueprints.
  - 2. 2. Each sample passes validation with no errors.
  - 3. 3. Each sample has a unique id.
  - 4. 4. Samples are installed only by the learner's choice.
  - 5. 5. Sample text is plain.
  - 6. 6. Samples use only the allowed trigger events.
  - 7. 7. A sample change updates its version.
  - 8. 8. A test validates every sample and asserts unique ids.
- **Data:** bundled data.
- **API and events:** none.
- **UI:** a sample picker.
- **Repo placement:** `packages/core/src/blueprint/samples.ts:183`.
- **Dependencies:** PLN-397.
- **Acceptance:**
  - [ ] Every sample is valid.
  - [ ] Ids are unique.
- **Test plan:** a validate-all test; a unique-id test; a trigger test.
- **Sources:** `packages/core/src/blueprint/samples.ts:183`.
- **Baseline:** `[x]` exists, contents not opened.
- **Arabic and RTL:** Sample text is English, Arabic samples are a gap.
