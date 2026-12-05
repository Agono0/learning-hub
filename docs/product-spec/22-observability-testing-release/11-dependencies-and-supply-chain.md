# 22.11 Dependencies and supply chain

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-401..1008 and REL-805. Grounded in the workflows read in the repo: `.github/workflows/ci.yml` runs static, unit, e2e, ui and prod jobs with read-only permissions and a gate job; `.github/workflows/nightly.yml` runs on the cron `30 2 * * *`; `native.yml` and `native-check.yml` pin action SHAs while `ci.yml` uses tags, which is the REL-402 gap restated in REL-805. No dependency audit, licence check or lockfile policy exists in the repo; each entry says what is missing.

### REL-1301 The lockfile is the only source of versions

- **Parent / sub-features:** area 22 release. Children REL-1302 (audit).
- **What it does:** Builds install from the lockfile only, and a change that would resolve a different version fails the job, so two builds of the same commit use the same packages.
- **Rules and edge cases:**
  - 1. Every install in CI uses the frozen lockfile mode, and a test asserts no workflow runs an install without it.
  - 2. A dependency added without a lockfile update fails the job with the package named.
  - 3. A version range in a manifest is allowed, but the resolved version is what the lockfile records, and the review checks the lockfile diff.
  - 4. Two packages depending on different major versions of the same library is reported as a duplicate finding, not silently resolved.
  - 5. The lockfile is committed and never generated in a deploy step.
  - 6. A lockfile change that touches more than 50 packages is flagged in the change description, because a wide change is usually an accident.
  - 7. The check runs in the static job inside its 20 minute timeout and needs only the checkout.
  - 8. The lockfile is compared against the manifests on every run, so a manifest edit without a lock update is caught before install.
- **Data:** none.
- **API and events:** none.
- **UI:** none; CI only.
- **Repo placement:** `packages/core/tests/deps/lockfile.test.ts` (`new`) and the frozen flag in the workflows.
- **Dependencies:** REL-402, REL-805, REL-201.
- **Acceptance:**
  - [ ] Every CI install uses the frozen lockfile mode, enforced by a test.
  - [ ] A manifest edit without a lock update fails.
  - [ ] Duplicate major versions are reported.
  - [ ] A lockfile change over 50 packages is flagged.
- **Test plan:** fixture manifests and lockfiles for each case; a workflow text scan for the frozen flag; a test for the wide change flag.
- **Sources:** our design; the workflow jobs and timeouts are read from `.github/workflows/ci.yml`.
- **Baseline:** `[x]` `scripts/check-supply-chain.mjs` gates unfrozen installs and manifest/lockfile drift, and reports duplicate majors and `lockChangeWidth`; it runs in the static job. `[ ]` the 50 package change flag is not wired to a pull request description.
- **Arabic and RTL:** No user surface.

### REL-1302 A dependency audit that fails on a known bad version

- **Parent / sub-features:** REL-1301. Children REL-1303 (licences).
- **What it does:** A nightly audit checks the resolved dependency set against a known vulnerability list and fails when a listed version is in use, with the package and the advisory named.
- **Rules and edge cases:**
  - 1. The audit runs nightly in the existing nightly workflow, which already runs on the `30 2 * * *` cron, and on demand.
  - 2. A finding names the package, the resolved version, the advisory and the fix version when one exists.
  - 3. A finding above the stated severity blocks the next release gate, and the threshold is one constant.
  - 4. A finding with no fix version is listed as accepted with a written reason and a review date, and the accepted list is capped so it cannot grow forever.
  - 5. The audit reads the lockfile, not the manifests, so it checks what is actually installed.
  - 6. The audit result is stored with the run so a trend is visible, and a run that could not reach the advisory source is recorded as not run rather than clean.
  - 7. The audit never auto-updates a dependency; a fix is a normal reviewed change.
  - 8. A dependency with no advisory source coverage is listed as unchecked, so silence is not mistaken for safety.
- **Data:** `dep_audit_runs` (`new`): ran_at, findings (jsonb), severity_max, state.
- **API and events:** none public. Events: `deps.vulnerable` (`new`).
- **UI:** internal console list.
- **Repo placement:** `packages/core/src/deps/audit.ts` (`new`), job in the nightly workflow.
- **Dependencies:** REL-1301, REL-401, REL-403.
- **Acceptance:**
  - [ ] The audit reads the lockfile, not the manifests.
  - [ ] A finding names the package, version, advisory and fix version.
  - [ ] A run that could not reach the source is recorded as not run.
  - [ ] The accepted list is capped and dated.
- **Test plan:** fixture lockfiles with a known bad version and with none; a test for the not run state; a test that the accepted list is capped.
- **Sources:** our design; the nightly cron is read from `.github/workflows/nightly.yml`.
- **Baseline:** `[x]` `evaluateAudit` in `packages/core/src/deps`: one threshold constant, capped dated acceptances, an unreachable source recorded as not run. `[ ]` no nightly audit job reads the lockfile yet.
- **Arabic and RTL:** Internal only, English.

### REL-1303 Licence check and what it refuses

- **Parent / sub-features:** REL-1302. Children REL-1304 (updates).
- **What it does:** Every dependency's licence is checked against an allow list, and a licence outside it fails the job with the package named, so a licence problem is found before it ships.
- **Rules and edge cases:**
  - 1. The allow list is data in the repository and names licences, not packages.
  - 2. A package with no declared licence fails the job, because an unknown licence is not a permissive one.
  - 3. A package with a dual licence passes when one of the two is allowed, and the check records which one was used.
  - 4. The check reads the lockfile and the installed package metadata, so a transitive dependency is checked as well as a direct one.
  - 5. A licence outside the list is refused in review with the package and its licence named, and an exception requires a written reason and a review date.
  - 6. The check runs in the static job and its result is stored with the run, so a newly added transitive dependency is caught on the next push.
  - 7. The check never edits a licence file or adds an attribution by itself; attribution is a separate, reviewed file.
  - 8. A dev only dependency is checked with the same rule, because a build dependency still ships in the repository history.
- **Data:** the allow list as data.
- **API and events:** none.
- **UI:** none; CI only.
- **Repo placement:** `packages/core/tests/deps/licences.test.ts` (`new`) and the allow list file.
- **Dependencies:** REL-1301, REL-201, REL-403.
- **Acceptance:**
  - [ ] A package with no declared licence fails the job.
  - [ ] Transitive dependencies are checked.
  - [ ] A dual licence records which one was used.
  - [ ] An exception needs a written reason and a review date.
- **Test plan:** fixture metadata for each case; a test that a transitive package is included; a test that an exception without a reason fails review.
- **Sources:** our design; no licence check exists in the repo.
- **Baseline:** `[x]` `supply-chain/licences.json` (licences, not packages, dated exceptions) and `licenceFindings` in `scripts/check-supply-chain.mjs`; a missing licence fails. `[ ]` the result is not stored per run, and the allow list is unreviewed against any legal requirement.
- **Arabic and RTL:** No user surface.

### REL-1304 Updating a dependency on purpose

- **Parent / sub-features:** REL-1303. Children REL-1305 (pinning).
- **What it does:** Dependency updates happen in their own change with their own build and their own test run, so a failure is attributable to one update rather than a batch.
- **Rules and edge cases:**
  - 1. One update per change, except for a set that must move together, which is stated in the change description.
  - 2. The change records the version before and after and the reason, and a security update links the advisory.
  - 3. A major version update runs the full gate (REL-403) and is not merged on a partial run.
  - 4. An update that changes a public API in the app's own code is listed with the call sites changed, so review is not a diff reading exercise.
  - 5. A dependency that has not been updated in 12 months is listed on a monthly report with its age, so neglect is visible without forcing updates.
  - 6. An update that fails the gate is reverted rather than worked around in the same change.
  - 7. The update process never runs unattended merges; a person merges.
  - 8. The report of pending updates is generated from the lockfile, so it cannot list a version that is not installed.
- **Data:** `dep_updates` (`new`): package, from_version, to_version, reason, merged_at.
- **API and events:** none.
- **UI:** internal console monthly report.
- **Repo placement:** `packages/core/src/deps/updates.ts` (`new`).
- **Dependencies:** REL-1302, REL-1303, REL-403.
- **Acceptance:**
  - [ ] A major update requires the full gate.
  - [ ] The change records versions and a reason.
  - [ ] The 12 month report is generated from the lockfile.
  - [ ] A failing update is reverted, not worked around.
- **Test plan:** a test that the report reads the lockfile; a test that a major update is flagged for the full gate; a review checklist test.
- **Sources:** our design; the gate job is read from `.github/workflows/ci.yml`.
- **Baseline:** `[x]` `staleDependencies`, `reviewUpdate`, `mayMerge` in `packages/core/src/deps`. `[ ]` no monthly report job exists.
- **Arabic and RTL:** Internal only, English.

### REL-1305 Pinning what the build downloads

- **Parent / sub-features:** REL-1304, REL-805. Children REL-1306.
- **What it does:** Anything the build downloads is pinned by hash or commit, so a moving tag cannot change what a build of the same commit produces.
- **Rules and edge cases:**
  - 1. Actions are pinned by commit SHA, as the native workflows already do, and `ci.yml` is brought under the same rule (REL-805).
  - 2. A toolchain version is pinned in one file and used by every job, so two jobs cannot build with different versions.
  - 3. A downloaded binary is verified by a checksum recorded in the repository, and a mismatch fails the job.
  - 4. A container image is referenced by digest, not by tag.
  - 5. The check reads the workflow files and fails on any tag reference, and the allow list starts empty.
  - 6. A pinned version is updated by a normal reviewed change, and the change records the old and new value.
  - 7. The check runs in the static job and names the file and line for each unpinned reference.
  - 8. The rule applies to the nightly and release workflows as well, because a different workflow is not a different policy.
- **Data:** the pinning allow list as data.
- **API and events:** none.
- **UI:** none; CI only.
- **Repo placement:** `packages/core/tests/deps/pinning.test.ts` (`new`).
- **Dependencies:** REL-805, REL-1301, REL-401.
- **Acceptance:**
  - [ ] Every workflow action is pinned and the check proves it.
  - [ ] The toolchain version is in one file.
  - [ ] A downloaded binary has a recorded checksum.
  - [ ] An unpinned reference fails with the file and line.
- **Test plan:** fixture workflows with a tag and a SHA; a checksum mismatch test; a test that the toolchain version appears once.
- **Sources:** the pinning state of `native.yml` and `ci.yml` was read in the repo; the gap is the one REL-402 records.
- **Baseline:** `[~]` native workflows pin SHAs; `ci.yml` uses tags. `[x]` `unpinnedActions` reports every unpinned reference with file and line, as a report and not a gate yet. `[ ]` no checksum, toolchain or digest check.
- **Arabic and RTL:** No user surface.

### REL-1306 Reproducible builds, proven not claimed

- **Parent / sub-features:** REL-1305. Children REL-1307.
- **What it does:** Two builds of the same commit are compared and their output hashes recorded, so a claim of reproducibility is a measurement rather than a sentence in a document.
- **Rules and edge cases:**
  - 1. The check builds the same commit twice in separate jobs and compares the output hashes of the artefacts the app ships.
  - 2. A mismatch names the artefacts that differ, and the run is recorded as not reproducible rather than failing the release silently.
  - 3. Known non deterministic steps, such as a timestamp in a bundle, are listed with the reason and excluded by name, and the list is capped.
  - 4. The check runs nightly rather than on every push, because two builds are expensive, and the result is stored.
  - 5. The web bundle, the worker bundle and the mobile binaries are each compared, and a platform that cannot be compared is listed as not compared.
  - 6. The result page states plainly which artefacts are compared and which are not, so a partial check is not reported as full.
  - 7. A change to the toolchain version is expected to change hashes and the run records that expectation rather than flagging it as a regression.
  - 8. The comparison never modifies an artefact to make hashes match.
- **Data:** `repro_runs` (`new`): commit, artefact, hash_a, hash_b, matched, excluded (jsonb), ran_at.
- **API and events:** none public.
- **UI:** internal console list.
- **Repo placement:** `packages/core/src/deps/repro.ts` (`new`), job in the nightly workflow.
- **Dependencies:** REL-1305, REL-403, REL-801.
- **Acceptance:**
  - [ ] Two builds of one commit are compared and hashes stored.
  - [ ] A mismatch names the artefacts that differ.
  - [ ] The excluded non deterministic steps are listed and capped.
  - [ ] Uncompared artefacts are listed as not compared.
- **Test plan:** a fixture comparison with a matched and a mismatched artefact; a test that the exclusion list is capped; a test that the report states what was not compared.
- **Sources:** our design; the nightly cron is read from `.github/workflows/nightly.yml`.
- **Baseline:** `[x]` `compareBuilds` in `packages/core/src/deps`: names differing artefacts, capped exclusions, states what was not compared. `[ ]` no nightly double build exists.
- **Arabic and RTL:** Internal only, English.

### REL-1307 What a dependency may never do at runtime

- **Parent / sub-features:** REL-1306, REL-901. Children REL-1308.
- **What it does:** A short list states the runtime rules a package must not break, and a review checks them, so a convenient library cannot quietly send user content somewhere.
- **Rules and edge cases:**
  - 1. A dependency must not send user content to a third party, and a package that does is refused in review with its name.
  - 2. A dependency must not add a tracking or analytics call, and the review checks the installed package for network calls at import time.
  - 3. A dependency must not read the file system outside its own paths, and a native addon requires a written reason.
  - 4. A dependency that runs code at install time is listed and reviewed, and the list is kept so an update that adds a post install step is visible.
  - 5. The rules are checked by review plus a scan of the lockfile for the listed categories, and the scan is not claimed to be complete.
  - 6. A package that fails a rule is refused even when it is the only option, and the alternative is built in house or the feature is dropped.
  - 7. The list is data with a test, so changing it is a visible decision.
  - 8. The scan result is recorded per run, and a package that could not be scanned is listed as unscanned rather than clean.
- **Data:** `dep_rules_scans` (`new`): package, rule, result, ran_at.
- **API and events:** none.
- **UI:** internal console list.
- **Repo placement:** `packages/core/src/deps/rules.ts` (`new`).
- **Dependencies:** REL-1303, REL-901, REL-504.
- **Acceptance:**
  - [ ] Each rule is in the list with a test.
  - [ ] A package that runs code at install is listed.
  - [ ] The scan is not claimed to be complete in its own output.
  - [ ] An unscanned package is listed as unscanned.
- **Test plan:** fixture packages per rule; a test that the install time list is populated; a test that the output carries the not complete statement.
- **Sources:** our design; the third party rule restates REL-504 and REL-901.
- **Baseline:** `[x]` `evaluateScans` and `newInstallScripts` in `packages/core/src/deps`. `[ ]` no lockfile scan feeds it, and the scan is not claimed to be complete.
- **Arabic and RTL:** Internal only, English.

### REL-1308 When the registry is unavailable

- **Parent / sub-features:** REL-1307, REL-908. Children none.
- **What it does:** A build that cannot reach the registry fails with a stated message rather than half installing, and a deploy never depends on a live registry.
- **Rules and edge cases:**
  - 1. A failed install fails the job with the package and the reason, and the job does not continue with a partial tree.
  - 2. A deploy uses artefacts built earlier from a lockfile, and never installs from the registry at deploy time.
  - 3. A cached package store is used when available, and the cache is keyed on the lockfile hash so a stale cache cannot serve a different version.
  - 4. A registry outage is recorded on the console with the job names affected, so a red pipeline has a stated cause.
  - 5. The build retries a failed fetch at most twice, so an outage does not multiply load.
  - 6. A cached build that succeeds during an outage is marked as cache served, so the result is not mistaken for a fresh resolution.
  - 7. The rule applies to the nightly and release workflows as well as the push pipeline.
  - 8. No job falls back to a different registry, because a fallback registry is a different supply chain.
- **Data:** none new.
- **API and events:** none.
- **UI:** internal console.
- **Repo placement:** the workflow settings plus `packages/core/src/deps/registry.ts` (`new`).
- **Dependencies:** REL-1301, REL-1306, REL-403.
- **Acceptance:**
  - [ ] A failed install fails the job with the package and reason.
  - [ ] A deploy never installs from the registry.
  - [ ] The cache is keyed on the lockfile hash.
  - [ ] A cache served build is marked as such.
- **Test plan:** a job test with a failing fetch; a test that the deploy job has no install step; a test that the cache key is the lockfile hash.
- **Sources:** our design; the deploy path is read from `.github/workflows/promote.yml` and the gate in `ci.yml`.
- **Baseline:** `[x]` `mayRetryFetch`, `cacheKeyFor`, `describeInstall` in `packages/core/src/deps`. `[ ]` the workflows do not use them; `ci.yml` caches by its own key.
- **Arabic and RTL:** Internal only, English.
