# 22.60 Nightly workflow header and meta job

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `.github/workflows/nightly.yml` lines 1 to 200 (header, triggers, meta job, start of the web export job). Lines 200 to 756 were not read in this entry. The workflow was not run. Findings: queued runs are never cancelled; a first run has no native change check; diff errors are hidden; the native path list is a copy of another workflow filter.

### REL-2826 Nightly purpose and no empty update rule

- **Parent / sub-features:** REL-2674
- **What it does:** The nightly workflow builds web, Windows and Android, signs a manifest and publishes a prerelease.
- **Rules and edge cases:**
  - 1. The header lists three jobs: meta, android and nightly, and the file also holds a web export job read below.
  - 2. A night whose web export is identical to the last release and whose native shell did not change publishes nothing.
  - 3. The pointer then stays put so clients are never offered an empty update.
  - 4. The header ties a docs only change to zero published bytes.
  - 5. Promotion to beta or stable moves a pointer to an existing release and never rebuilds.
  - 6. A real publish without the signing key secrets fails closed because an unsigned manifest would be refused by every client.
  - 7. Dry runs and patch size probes may build unsigned.
  - 8. A check asserts the header claims against the job conditions.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:1` to `:33`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:1` to `:33`
- **Baseline:** `[x]` exists, claims checked in part `[~]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2827 Nightly triggers and inputs

- **Parent / sub-features:** REL-2674
- **What it does:** The workflow starts from a cron, a finished CI run on main and a manual dispatch.
- **Rules and edge cases:**
  - 1. The cron fires daily at 02:30 UTC.
  - 2. The comment states hosted cron ran eight to ten hours late and calls it a backstop.
  - 3. A completed CI run on main is the timely path and a red or cancelled CI publishes nothing.
  - 4. The manual run has a dry run flag and a patch measure flag, both false by default.
  - 5. The dry run builds and lists artifacts but creates no tag or release.
  - 6. The patch measure flag builds twice with a one line change and reports the hot patch size.
  - 7. The token is read only by default and only the publish job writes.
  - 8. A check asserts the three triggers and both inputs.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:34` to `:66`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:34` to `:66`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2828 Nightly concurrency and environment

- **Parent / sub-features:** REL-2674
- **What it does:** Runs of the nightly queue and are never cancelled.
- **Rules and edge cases:**
  - 1. The group key uses the ref name, so runs on main queue behind one another.
  - 2. Cancel in progress is off, so a running publish is never cut off.
  - 3. Queueing can delay a release behind a long run, a finding.
  - 4. The same CUDA download skip as in CI is set at the workflow level.
  - 5. The skip comment gives the reason and the claim is not tested here.
  - 6. No timeout applies at the workflow level; each job sets its own.
  - 7. The meta job limit is ten minutes and the web export limit is twenty.
  - 8. A check asserts the group and the cancel flag.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:64` to `:75`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:64` to `:75`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2829 Nightly meta job guard

- **Parent / sub-features:** REL-2674
- **What it does:** The meta job runs only for trusted triggers and arms the later jobs.
- **Rules and edge cases:**
  - 1. The job is skipped for a patch measure run.
  - 2. For a CI completion it needs a success, a push event and the same repository, so a fork or pull request run never arms the signing jobs.
  - 3. A skipped meta cascades through every later guard on its result.
  - 4. The checkout uses the exact commit CI proved green and the full history.
  - 5. On a workflow run the sha is the head of the triggering run and not the default branch tip.
  - 6. The job exports eight outputs: version, tag, short sha, shell version, native version, requires native, previous tag and publish.
  - 7. The web export job repeats an explicit check of the meta result, because a custom if removes the implicit one.
  - 8. A check asserts the condition text and the output list.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:76` to `:101`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:76` to `:101`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2830 Nightly version, tag and shell version

- **Parent / sub-features:** REL-2674
- **What it does:** The meta step builds the version, the tag and a clock based shell version.
- **Rules and edge cases:**
  - 1. The version is the UTC date and the first seven characters of the sha.
  - 2. The tag is nightly dash that version.
  - 3. The shell version is 0.1 and a patch made of the date as YYMMDD times 1000 plus the minute of the day divided by two.
  - 4. The comment says this formula is shared with the native workflow and cannot wrap.
  - 5. Two builds in the same two minute tick tie, and the comment calls that harmless.
  - 6. The comment states Android version code limits are respected, and the check is a figure for the far future, [unverified] here.
  - 7. Leading zeros are forced to base ten in the shell math.
  - 8. A check computes the formula for fixed dates and asserts order across days.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:103` to `:128`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:103` to `:128`
- **Baseline:** `[x]` exists, formula test `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2831 Nightly publish flag and previous tag

- **Parent / sub-features:** REL-2674
- **What it does:** The meta step decides whether a run may publish and finds the last nightly tag.
- **Rules and edge cases:**
  - 1. A manual run from a branch other than main or a version tag sets publish to false.
  - 2. Scheduled and CI triggered runs target main and may publish.
  - 3. The previous tag is the newest release tag that starts with nightly dash among the last thirty releases.
  - 4. An empty previous tag means none was found.
  - 5. With no previous tag the native change flag stays false, a finding for a first run.
  - 6. All eight values are written to the output file and one summary line is printed.
  - 7. The release list needs the token and the read right only.
  - 8. A check asserts the case branch for main, version tags and other refs.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:129` to `:163`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:129` to `:163`
- **Baseline:** `[x]` exists, first run `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2832 Nightly native change detection

- **Parent / sub-features:** REL-2674
- **What it does:** A diff against the previous tag decides whether the native shell must be rebuilt.
- **Rules and edge cases:**
  - 1. The diff compares the previous tag and head over a fixed path list.
  - 2. The list holds the native app folder, the database package, three Tauri scripts, the sqlite vendor script, the root package files and the native workflow file.
  - 3. Markdown files are excluded from the diff.
  - 4. Any non empty result sets requires native to true.
  - 5. The comment says an older shorter list missed build script changes and shipped a nightly with no rebuilt APKs.
  - 6. Errors from the diff are discarded, so a missing tag looks like no change, a finding.
  - 7. The list must match the native workflow path filter, and nothing checks that they stay equal, a finding.
  - 8. A check compares the two path lists and fails when they differ.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml`:`:142` to `:152`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/nightly.yml`:`:142` to `:152`
- **Baseline:** `[x]` exists, list sync check `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.
