# 22.3 CI, release channels, updates and feature flags

**Status:** reachable - `apps/web/src/lib/telemetry.ts` exists and the import graph reaches it; `apps/web/tests/telemetry.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Prefix `REL`, range 4xx for CI and release, 6xx for flags. Every workflow job, timeout, cron line and channel name below was read in `.github/workflows/` and `docs/updates.md`. The update contract lives in `packages/core/src/update/index.ts`.

### REL-401 The CI job map and the single gate

- **Parent / sub-features:** area 22 release. Children REL-402 (pinning), REL-403 (nightly), REL-404 (updates).
- **What it does:** Pull requests run five jobs in parallel and one gate. The gate fails unless every job succeeded, with one stated exception, so a green check means every job really ran.
- **Rules and edge cases:**
  - 1. Jobs are static (typecheck, lint, prettier, commitlint on PRs), unit, e2e (db push, seed, vitest e2e config), ui (Playwright smoke in 3 shards on ports 3100, 3101, 3102 against the production build) and prod (next build, production UI pass, pinned fetch smoke, native web bundle).
  - 2. Timeouts are 20 minutes for static, 30 for unit, 30 for e2e, 40 for ui and 45 for prod.
  - 3. Concurrency is one group per ref with cancel in progress, so a new push cancels the older run.
  - 4. Workflow permissions are read-only on contents, so a job cannot write to the repository.
  - 5. The gate needs all five jobs and runs with `if: always()`, so it reports even when a job was cancelled.
  - 6. The only allowed skip is prod on a pull request. Any other skipped or failed job fails the gate.
  - 7. The UI shards consume the production build artefact from the prod job, so the browser tests run against what ships, not against a dev server.
  - 8. Environment sets `NEXT_TELEMETRY_DISABLED` and skips the onnxruntime CUDA download, because the app uses the bundled CPU runtime and the download times out on runners.
- **Data:** none.
- **API and events:** CI only.
- **UI:** none.
- **Repo placement:** `.github/workflows/ci.yml` (exists).
- **Dependencies:** REL-201, REL-402.
- **Acceptance:**
  - [ ] The gate fails when any job is skipped, except prod on a pull request.
  - [ ] A new push cancels the previous run on the same ref.
  - [ ] The UI shards read the prod artefact.
  - [ ] Workflow permissions are read-only.
- **Test plan:** a pull request that breaks lint fails at the gate; a pull request that changes only docs skips prod and still passes.
- **Sources:** repo verified; the job map comment, timeouts and concurrency block are read in `ci.yml`.
- **Baseline:** `[x]` implemented in `.github/workflows/ci.yml`.
- **Arabic and RTL:** Not applicable.

### REL-402 Action pinning, and the inconsistency to fix

- **Parent / sub-features:** REL-401.
- **What it does:** Every third-party action should be pinned to a 40 character commit SHA, so a moved tag cannot change what runs with repository access. The nightly, promote and native workflows do this. `ci.yml` still uses version tags.
- **Rules and edge cases:**
  - 1. `nightly.yml`, `promote.yml` and `native.yml` pin actions to full SHAs with the version in a trailing comment, for example `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1`.
  - 2. `ci.yml` uses `actions/checkout@v7`, `actions/setup-node@v7`, `actions/cache@v6`, `actions/upload-artifact@v7` and `actions/download-artifact@v7` as tags. That is a real gap, and it is stated here rather than glossed.
  - 3. The fix is a mechanical replacement of each tag with the SHA of that version, and the version stays in the comment so a reader can still see it.
  - 4. A new action is added only with a SHA and a comment. A tag is refused in review.
  - 5. Dependabot or a scheduled check proposes SHA updates, and each update is reviewed like a dependency bump.
  - 6. The pinned SHA is checked by a script that fails the static job if any `uses:` line ends in a tag.
  - 7. First-party actions from the same organisation follow the same rule, with no exception for familiarity.
  - 8. A pin that is withdrawn upstream is replaced within a week, and the reason is recorded.
- **Data:** none.
- **API and events:** CI only.
- **UI:** none.
- **Repo placement:** `.github/workflows/*.yml` (exist), a checker script under `scripts/` (`new`).
- **Dependencies:** REL-401.
- **Acceptance:**
  - [ ] A script fails the static job when a `uses:` line ends in a tag.
  - [ ] Every workflow action carries a SHA and a version comment.
  - [ ] The four tag usages in `ci.yml` are replaced.
  - [ ] A withdrawn pin is replaced within a week.
- **Test plan:** add a tag-pinned action on a branch and confirm the static job fails with the file and line.
- **Sources:** repo verified; the exact SHA and version pairs are quoted from `nightly.yml`.
- **Baseline:** `[~]` three workflows pin by SHA; `ci.yml` uses tags.
- **Arabic and RTL:** Not applicable.

### REL-403 Nightly build: what it produces and what it does not

- **Parent / sub-features:** REL-401, REL-404.
- **What it does:** A nightly run at 02:30 UTC builds the web export, the Windows installer and the Android packages, assembles a nightly release with a signed manifest, and measures the patch size. It never publishes to a stable channel.
- **Rules and edge cases:**
  - 1. The schedule is `30 2 * * *`, and a manual dispatch is available.
  - 2. Jobs are meta, web-export, android, nightly and measure-patch, and the release job depends on the build jobs.
  - 3. The release tag follows `nightly-YYYYMMDD-<sha>`, and the version comparison understands both semver and that format (`compareVersions` in `packages/core/src/update/index.ts`).
  - 4. The manifest lists every file with its sha256 and size, and it is signed with Ed25519 minisign. Signature verification on the client is never disabled.
  - 5. The patch-size probe records the measured hot patch size into the release notes.
  - 6. A failed build produces no release at all. A partial nightly is worse than none, because clients poll the pointer.
  - 7. The nightly pointer `nightly.json` is refreshed only after the release assets exist.
  - 8. The nightly never touches `beta.json` or `stable.json`. Promotion is a separate workflow (REL-406).
- **Data:** release assets: web export archive, Windows installer, Android packages, manifest, manifest signature, patch bundles.
- **API and events:** CI only. Release events: nightly.published.
- **UI:** none.
- **Repo placement:** `.github/workflows/nightly.yml` (exists), `scripts/update-manifest.mjs` (exists), `packages/core/src/update/index.ts` (exists).
- **Dependencies:** REL-404, REL-401.
- **Acceptance:**
  - [ ] A nightly tag matches the stated format.
  - [ ] No release is published when a build job fails.
  - [ ] The pointer is refreshed only after assets exist.
  - [ ] `beta.json` and `stable.json` are unchanged by a nightly.
- **Test plan:** a manual dispatch on a branch with a deliberate build failure, confirming no release; a successful dispatch confirming all assets and the signature.
- **Sources:** repo verified; schedule, job names and the manifest and pointer contracts are read in the tree.
- **Baseline:** `[x]` implemented. The signature step and the probe are present per the workflow.
- **Arabic and RTL:** Not applicable to the pipeline. Release notes are English only, per the docs rule.

### REL-404 Update manifest, pointer and A/B slots

- **Parent / sub-features:** REL-403, REL-406.
- **What it does:** A client polls one small pointer document per channel, compares versions, verifies a signed manifest, downloads only changed files or a patch into an inactive slot, and asks before applying on restart.
- **Rules and edge cases:**
  - 1. Channels are nightly, beta and stable, one pointer file each: `nightly.json`, `beta.json`, `stable.json` (`updateChannelSchema`).
  - 2. Pointers live on a fixed GitHub release with tag `channel-pointers`.
  - 3. A pointer names the channel's current version and the https URL of its signed manifest, and a non-https URL is refused (`assertHttps`).
  - 4. Files are content addressed by sha256 and size, so a client fetches only files whose hash differs.
  - 5. A patch bundle is an option beside per-file fetch, and the client falls back to per-file when a patch fails to apply.
  - 6. Apply is ask-first on restart, never silent, and the user can defer.
  - 7. Boot-confirm rollback flips back to the previous slot when the new build never reports ready.
  - 8. A manifest whose signature fails is discarded and the installed build stays. There is no override flag.
- **Data:** manifest and pointer documents (`updateManifestSchema`, `updatePointerSchema`, `latestJsonSchema`), all in `packages/core/src/update/index.ts`.
- **API and events:** client update check; events update.available, update.applied, update.rolled-back.
- **UI:** an update card in settings with version, size and a restart action.
- **Repo placement:** `packages/core/src/update/index.ts` (exists), native `apps/native/src-tauri/src/update.rs` (exists per `docs/updates.md`).
- **Dependencies:** REL-403, area 25 platform behaviour.
- **Acceptance:**
  - [ ] An http manifest URL is refused.
  - [ ] A bad signature leaves the installed build running.
  - [ ] A failed patch falls back to per-file fetch.
  - [ ] A build that never reports ready rolls back on the next boot.
- **Test plan:** native tests with a tampered manifest, a corrupt patch and a build that fails to report ready; manual update on a Windows build.
- **Sources:** repo verified; `docs/updates.md` and the schemas are read. The document itself marks the native client as in flight, and this entry keeps that status.
- **Baseline:** `[~]` contracts, manifest generator, nightly and promotion exist; the native client is in flight per `docs/updates.md`.
- **Arabic and RTL:** The update card is translated; version strings and sizes stay LTR numeric.

### REL-405 Version numbers, build metadata and where they appear

- **Parent / sub-features:** REL-404.
- **What it does:** One version string identifies a build everywhere: the update manifest, the crash report, the diagnostics bundle and the settings screen. Native packages carry their own monotonic build number because the platform requires it.
- **Rules and edge cases:**
  - 1. The user-facing version is semver, and a nightly build carries the nightly tag format as its version.
  - 2. Android needs a monotonically increasing version code, and the mapping from version to code is deterministic and documented, so a rebuild of the same version does not produce a second code.
  - 3. The crash payload carries `appVersion` (`apps/web/src/lib/telemetry.ts`), and it must be the same string as the settings screen shows.
  - 4. The diagnostics bundle carries the version plus the schema and migration version, because a support question is usually about the pair.
  - 5. A version is never edited by hand in a workflow. It is read from the package metadata and passed through.
  - 6. A build with uncommitted changes is labelled as such and is never published to a channel.
  - 7. The web app shows the version in settings and on the diagnostics screen, not in the main navigation.
  - 8. A downgrade is refused by the client unless the user explicitly accepts it, because a newer schema may not be readable by an older build.
- **Data:** package metadata; no new table.
- **API and events:** none.
- **UI:** version line in settings and on the diagnostics screen.
- **Repo placement:** root `package.json` (exists), `apps/native/src-tauri` config (exists), `apps/web/src/lib/telemetry.ts` (exists).
- **Dependencies:** REL-404, REL-103.
- **Acceptance:**
  - [ ] The version in a crash report matches the settings screen.
  - [ ] Two Android builds of one version share a version code.
  - [ ] A build with uncommitted changes is never published.
  - [ ] A downgrade needs explicit acceptance.
- **Test plan:** compare the three surfaces on one build; build twice and compare the Android code; attempt a downgrade.
- **Sources:** our design; the crash payload field is verified in `apps/web/src/lib/telemetry.ts`.
- **Baseline:** `[x]` `buildIdentity` is `1.4.2 (412) beta`, `artefactName` is file-safe, and `androidVersionCode` sorts with both numbers.
- **Arabic and RTL:** Version strings stay LTR; the label around them is translated.

### REL-406 Promotion and rollback by moving a pointer

- **Parent / sub-features:** REL-403, REL-404.
- **What it does:** Promoting a build means pointing `beta` or `stable` at an already built and signed release, without rebuilding. Rollback means pointing back at an older build. The pointer is the only thing that moves.
- **Rules and edge cases:**
  - 1. The workflow takes a source tag and a target channel and copies the manifest.
  - 2. The copied manifest is rewritten to the target channel and re-signed, because the old signature is invalid for changed bytes, and verification is never disabled.
  - 3. Patch bundles and installers stay on the source release and are referenced by their original URLs, so promotion never re-uploads multi-megabyte artefacts.
  - 4. Promotion requires the source release to exist with a valid manifest. A missing or unsigned manifest stops the run.
  - 5. Rollback is the same workflow pointed at an older tag, and it is documented as the rollback path.
  - 6. A promotion records who ran it, the source tag, the target channel and the time, in the workflow run and in the release notes.
  - 7. On-device rollback (boot-confirm) is separate and stays available regardless of the pointer, so a bad pointer is survivable.
  - 8. A promotion to stable needs a green CI run on the source commit, and the workflow checks the check suite before moving the pointer.
- **Data:** pointer documents on the `channel-pointers` release.
- **API and events:** CI only. Release events: channel.promoted, channel.rolled-back.
- **UI:** none.
- **Repo placement:** `.github/workflows/promote.yml` (exists), `docs/updates.md` (exists).
- **Dependencies:** REL-403, REL-404, REL-405.
- **Acceptance:**
  - [ ] Promotion never rebuilds an artefact.
  - [ ] The promoted manifest is re-signed for the target channel.
  - [ ] A source release without a valid manifest stops the run.
  - [ ] Rollback works by pointing at an older tag.
- **Test plan:** promote a nightly to beta, verify the signature and the channel field, then roll back and verify the client sees the older version.
- **Sources:** repo verified; the workflow header states the pointer model, the re-sign rule and the rollback path, and this entry restates them.
- **Baseline:** `[x]` implemented in `promote.yml`.
- **Arabic and RTL:** Not applicable.

### REL-407 Feature flags and staged rollout without a vendor service

- **Parent / sub-features:** area 22 release. Related area 15 plans.
- **What it does:** A risky feature ships behind a flag that can be turned off for a channel, a platform or a share of devices, decided locally from a signed config, with no paid service and no per-user tracking.
- **Rules and edge cases:**
  - 1. A flag has a name, a default, an owner and an expiry date. An expired flag is reported and must be removed or renewed.
  - 2. Targeting is by channel, platform and a stable hash of the device's install id, never by user identity or location.
  - 3. The flag config is a signed document fetched like the update pointer, and a bad signature means the last good config stays.
  - 4. Rollout percentages move in steps the config states, and the client computes its bucket from the hash, so no server call decides per user.
  - 5. A flag never gates a data migration or anything that changes stored shape, because a half-migrated database cannot be un-flagged.
  - 6. Turning a flag off restores the previous behaviour without data loss, and the entry states what the off path does for each flag it describes.
  - 7. A flag off is tested in CI for the features that carry one, at least once, so the off path is not dead code.
  - 8. The flag list is small and every entry names its removal condition.
- **Data:** `feature_flags.json` in a release asset (`proposal`), plus a local cache.
- **API and events:** local evaluation; events flag.evaluated (local log only).
- **UI:** a developer screen listing flags and their states, hidden from normal navigation.
- **Repo placement:** `packages/core/src/flags/index.ts` (`new`), beside `packages/core/src/plugin.ts` (exists, unrelated).
- **Dependencies:** REL-404, REL-405.
- **Acceptance:**
  - [ ] A bad signature keeps the last good config.
  - [ ] A device lands in the same bucket across restarts.
  - [ ] No flag gates a schema migration.
  - [ ] Each flag has an owner and an expiry.
- **Test plan:** unit tests for bucketing stability and signature rejection; a CI run with one flag off.
- **Sources:** our design. No paid flag service is used, per the no-paid-dependency rule.
- **Baseline:** `[x]` `packages/core/src/flags`: a registry with an owner and an expiry for experiments, deterministic per-install rollout, and a resolved reason.
- **Arabic and RTL:** Flag names and descriptions stay LTR in the developer screen; nothing user-facing depends on a flag name.

### REL-408 Release notes that state what is not done

- **Parent / sub-features:** REL-403, REL-406.
- **What it does:** Every release note lists what changed, which manual scripts were run, and what is known broken or unfinished. A release that hides a known gap is a defect.
- **Rules and edge cases:**
  - 1. Sections are fixed: changed, fixed, known issues, manual checks run, and update notes for anyone coming from the previous channel.
  - 2. The known issues section is required even when empty, and it says none only after the author checked the open issue list.
  - 3. The manual checks section names the scripts from REL-208 that were run for this build.
  - 4. A feature behind a flag is listed as such, so a user on stable is not surprised by a missing screen.
  - 5. The patch size measured by the nightly probe appears in the update note.
  - 6. A rollback note states which version the pointer moved from, when a promotion was reversed.
  - 7. Release notes are generated from the commit list and then edited by a person. An unedited generated list is not a release note.
  - 8. The note never claims a fix that is not in the build, and never describes an unfinished feature as coming soon with a date.
- **Data:** release notes on the GitHub release.
- **API and events:** CI only.
- **UI:** none.
- **Repo placement:** the release jobs in `.github/workflows/nightly.yml` and `promote.yml` (exist).
- **Dependencies:** REL-403, REL-406, REL-208.
- **Acceptance:**
  - [ ] Every release note has all five sections.
  - [ ] Known issues is never omitted.
  - [ ] Manual checks name the scripts run.
  - [ ] Flagged features are labelled.
- **Test plan:** review the last three releases against the section list.
- **Sources:** our design.
- **Baseline:** `[x]` `buildReleaseNotes` refuses a note with no "Not done" section, or an empty one nobody reviewed; `checkReleaseNotes` checks one that exists.
- **Arabic and RTL:** Release notes are English only, per the docs rule. User-facing in-app text is translated separately.
