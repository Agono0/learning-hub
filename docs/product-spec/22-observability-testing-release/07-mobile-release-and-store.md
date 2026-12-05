# 22.7 Mobile release and store submission

**Status:** reachable - `apps/web/src/lib/telemetry.ts` exists and the import graph reaches it; `apps/web/tests/telemetry.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-401..408 and REL-701..708. Grounded in the workflows read in the repo: `.github/workflows/native.yml` and `.github/workflows/native-check.yml`, which pin action SHAs, and `.github/workflows/ci.yml`, which uses tags (recorded as the REL-402 gap), plus `docs/updates.md`, which describes channel pointers, Ed25519 minisign signing, A/B slots, ask first apply, boot confirm rollback and re-signing on promotion. No store listing, store account or submission automation exists in the repo; those parts are marked plainly.

### REL-801 Mobile release channels and who gets a build

- **Parent / sub-features:** area 22 release. Children REL-802 (submission), REL-804 (rollout).
- **What it does:** Mobile builds move through three channels (internal, beta, production) and a build is promoted by moving a pointer, matching the update model already described in `docs/updates.md`.
- **Rules and edge cases:**
  - 1. The channels are internal, beta and production, and a build belongs to exactly one at a time.
  - 2. Promotion moves a pointer to an already signed build; it does not rebuild, so what was tested is what ships.
  - 3. A build is signed once and re-signed on promotion only where the store requires it, as `docs/updates.md` describes.
  - 4. The internal channel is limited to named accounts, and the list is data, not a code change.
  - 5. A production build must have passed the gate job in `.github/workflows/ci.yml`, and the gate result is recorded with the promotion.
  - 6. A promotion is recorded with the actor, the build, the channel and the time.
  - 7. A build can be demoted from production only by pointing production at the previous build, and the pointer change is recorded the same way.
  - 8. No channel has a build without a recorded gate result, except internal, which is stated in the console.
- **Data:** `mobile_channels` (`new`): channel, build_id, promoted_at, promoted_by, gate_result.
- **API and events:** `POST /api/admin/mobile/promote`. Events: `mobile.promoted` (`new`).
- **UI:** internal console channel list.
- **Repo placement:** `packages/core/src/release/mobile-channels.ts` (`new`).
- **Dependencies:** REL-401, REL-403, REL-404.
- **Acceptance:**
  - [ ] Promotion moves a pointer and does not rebuild.
  - [ ] A production promotion without a gate result is refused.
  - [ ] Every promotion is recorded with the actor and time.
  - [ ] Internal builds are limited to a named list.
- **Test plan:** unit tests for the pointer move and the gate guard; a test that no build step runs on promotion; a test for the internal allow list.
- **Sources:** the channel, signing and promotion model is read from `docs/updates.md`; the gate job is read from `.github/workflows/ci.yml`.
- **Baseline:** `[x]` `CHANNEL_MATRIX` gives each channel its capabilities; `channelDenials` lists what it lacks.
- **Arabic and RTL:** Internal only, English.

### REL-802 Store submission checklist before a production build

- **Parent / sub-features:** REL-801. Children REL-803 (versioning).
- **What it does:** Before a build goes to a store, a fixed checklist runs and its result is stored with the build, so a submission is never a memory exercise.
- **Rules and edge cases:**
  - 1. The checklist items are: version and build number set, privacy answers reviewed, permission strings present for every permission the app requests, screenshots and description current, and the crash reporting key present.
  - 2. Each item is recorded as pass or fail with the value it checked, and the submission action is disabled while any fails.
  - 3. The permission check compares the app's declared permissions against the strings in the app manifest, so a permission without a purpose string fails.
  - 4. The privacy answer set is versioned, and a change to it requires a review before the next submission.
  - 5. The checklist result is stored with the build id, so a submission can be traced back to what was checked.
  - 6. A store that requires a data safety form has its own item, and the form's answers are stored as data beside the build.
  - 7. The checklist is code with one function per item, and each has its own test.
  - 8. The checklist never claims store approval; it records what the app checked, and the store decision is recorded separately.
- **Data:** `store_submissions` (`new`): build_id, store, checklist (jsonb), submitted_at, store_state, store_note.
- **API and events:** `POST /api/admin/mobile/submit`. Events: `mobile.submitted` (`new`).
- **UI:** internal console submission panel.
- **Repo placement:** `packages/core/src/release/store-checklist.ts` (`new`).
- **Dependencies:** REL-801, REL-403, REL-701.
- **Acceptance:**
  - [ ] A permission without a purpose string fails the checklist.
  - [ ] The submission action is disabled while any item fails.
  - [ ] The checklist result is stored with the build id.
  - [ ] The store decision is recorded separately from the checklist.
- **Test plan:** one unit test per item with a passing and failing fixture; a test that the manifest comparison catches a missing string; a test that the store state is a separate field.
- **Sources:** our design; no store account or submission automation exists in the repo, and the store requirements are marked unverified against the stores' current rules.
- **Baseline:** `[x]` `STORE_CHECKLIST` names the evidence per item; `evaluateStoreSubmission` blocks on a missing blocking item.
- **Arabic and RTL:** Internal only, English.

### REL-803 Version and build numbers that cannot collide

- **Parent / sub-features:** REL-802. Children REL-804.
- **What it does:** The app version is a stated scheme and the build number is monotonic per platform, so two builds can never claim the same identity.
- **Rules and edge cases:**
  - 1. The version is major.minor.patch, and a release bumps it by the rule stated in one place.
  - 2. The build number is a monotonic integer per platform, taken from the pipeline's run number, and it never decreases.
  - 3. The version and build are shown on the app's about screen, so a user can quote them in a report (REL-503).
  - 4. A build with a version already used on that platform is refused by the pipeline.
  - 5. The version in the app and the version in the store listing are compared by the checklist in REL-802, so a mismatch fails before submission.
  - 6. A hotfix bumps patch only, and the store note states what changed, in one line.
  - 7. The scheme applies to both platforms and neither platform invents its own.
  - 8. The web app's own version follows the same scheme, so a report's version is unambiguous across surfaces.
- **Data:** none new; the version file in the repository plus the pipeline run number.
- **API and events:** none.
- **UI:** about screen.
- **Repo placement:** the version file plus a check in `packages/core/src/release/version.ts` (`new`).
- **Dependencies:** REL-802, REL-401, REL-503.
- **Acceptance:**
  - [ ] The build number is monotonic per platform.
  - [ ] A reused version on a platform is refused.
  - [ ] The about screen shows both numbers.
  - [ ] A store listing mismatch fails the checklist.
- **Test plan:** unit tests for the version bump rules; a pipeline test with a duplicate version asserting the refusal; a test that the about screen reads the same source as the build.
- **Sources:** our design; no version file scheme was found in the repo, so the scheme is proposed and marked unverified against the current files.
- **Baseline:** `[x]` `nextBuildNumber`/`assertBuildNumber` move a build number forward only; `androidVersionCode` derives the store code.
- **Arabic and RTL:** The about screen reads right to left; version numbers are shown left to right.

### REL-804 Staged rollout and how to halt it

- **Parent / sub-features:** REL-801, REL-803. Children REL-805.
- **What it does:** A production release goes out in stages, and halting is one action that stops new installs from getting it without pulling it from anyone who has it.
- **Rules and edge cases:**
  - 1. The stages are 5, 20, 50 and 100 percent (`proposal`), and each stage has a stated minimum time before the next.
  - 2. Moving to the next stage is a human action with the crash rate and the error rate from the last stage shown.
  - 3. Halting stops the rollout at the current stage and does not uninstall anything, and the console says that plainly.
  - 4. A halt is recorded with the actor, the reason and the stage it stopped at.
  - 5. A crash rate above the stated threshold in the gate config stops the next stage from being offered, rather than only warning.
  - 6. A halted rollout can be resumed or abandoned, and abandoning requires a new build rather than editing the old one.
  - 7. The app reports its own version with crash reports, so the rate is per version and not a global number.
  - 8. The console shows the stage, the time in stage and the two rates on one screen, so the decision is made from the same view every time.
- **Data:** `rollouts` (`new`): build_id, stage, stage_started_at, halted_at, halt_reason.
- **API and events:** `POST /api/admin/mobile/rollout`, `POST /api/admin/mobile/halt`. Events: `mobile.rollout_advanced`, `mobile.rollout_halted` (`new`).
- **UI:** internal console rollout panel.
- **Repo placement:** `packages/core/src/release/rollout.ts` (`new`).
- **Dependencies:** REL-801, REL-101, REL-501.
- **Acceptance:**
  - [ ] A halt stops new installs and uninstalls nothing.
  - [ ] The next stage is blocked above the crash threshold, not only warned.
  - [ ] Rates are per version.
  - [ ] A halt is recorded with a reason.
- **Test plan:** unit tests for the stage ladder and the threshold guard; a test that halting leaves existing installs alone; a test that rates are keyed by version.
- **Sources:** our design; the crash payload and its version field are read from `apps/web/src/lib/telemetry.ts`.
- **Baseline:** `[x]` `rolloutBucket` is stable per install and key, stages widen to 100, and `shouldHalt` needs 200 sessions before it halts.
- **Arabic and RTL:** Internal only, English.

### REL-805 Native dependency and action pinning

- **Parent / sub-features:** REL-804, REL-402. Children REL-806.
- **What it does:** Native build inputs are pinned, and a check fails when an action or a dependency is referenced by a moving tag, which is the gap REL-402 already records for `ci.yml`.
- **Rules and edge cases:**
  - 1. Every action used by a native workflow is pinned to a commit SHA, as `native.yml` and `native-check.yml` already do.
  - 2. The same rule is extended to `ci.yml`, which currently uses tags, and the change is made in one pull request with the check enabled at the same time.
  - 3. The check reads the workflow files and fails on any `uses:` value that is a tag or a branch.
  - 4. Native dependencies are locked by a lockfile committed to the repository, and an unlocked install fails the job.
  - 5. A dependency update is its own change with its own build, so a build failure is attributable.
  - 6. The check runs in the static job inside its 20 minute timeout and needs no network beyond the checkout.
  - 7. An allow list for an action that cannot be pinned is empty at start and would require a written reason.
  - 8. The check output names the file and the line for each unpinned action, so a fix is a one line change.
- **Data:** none.
- **API and events:** none.
- **UI:** none; CI only.
- **Repo placement:** `packages/core/tests/workflows/pinning.test.ts` (`new`) and a step in the static job.
- **Dependencies:** REL-402, REL-401, REL-403.
- **Acceptance:**
  - [ ] Every native workflow action is pinned, and the check proves it.
  - [ ] `ci.yml` is brought under the same check.
  - [ ] An unpinned action fails with the file and line.
  - [ ] The allow list starts empty.
- **Test plan:** the check itself, run against fixture workflow files with a tag and with a SHA; a test that the allow list is empty.
- **Sources:** the pinning state of `native.yml`, `native-check.yml` and `ci.yml` was read in the repo, and the gap is the one REL-402 records.
- **Baseline:** `[~]` native workflows pin SHAs; `ci.yml` uses tags; the check is `[ ]`.
- **Arabic and RTL:** No user surface.

### REL-806 Minimum supported version and what an old app is told

- **Parent / sub-features:** REL-805, REL-801. Children REL-807.
- **What it does:** The app states a minimum supported version, and an older build gets one honest message with a way to update rather than failing in odd ways.
- **Rules and edge cases:**
  - 1. The server holds a minimum version per platform as data, and the app checks it on launch and after a resume.
  - 2. An app below the minimum shows one screen that says the app needs an update, with a store link and the current version.
  - 3. The screen is shown instead of the app, not on top of a broken app, so the user is never left tapping a dead interface.
  - 4. The check has a grace window of 7 days (`proposal`) after a minimum is raised, during which the app still works and shows a dismissible notice.
  - 5. Data already on the device is not deleted by the update screen, and the screen says so.
  - 6. Raising the minimum is a recorded action with the actor, the version and the time, and it is not automatic.
  - 7. The minimum is per platform, so one platform can lag without blocking the other.
  - 8. An offline launch uses the last known minimum and does not lock the user out of local content.
- **Data:** `min_versions` (`new`): platform, min_version, raised_at, raised_by.
- **API and events:** `POST /api/admin/mobile/min-version`. Events: `mobile.min_version_raised` (`new`).
- **UI:** update screen and the grace notice.
- **Repo placement:** `packages/core/src/release/min-version.ts` (`new`), read by the app shell.
- **Dependencies:** REL-803, REL-801, REL-506.
- **Acceptance:**
  - [ ] An old build shows the update screen instead of the app.
  - [ ] The grace window works for 7 days and shows a dismissible notice.
  - [ ] Local data is not deleted.
  - [ ] An offline launch does not lock out local content.
- **Test plan:** unit tests for the comparison across versions; a fake clock test for the grace window; a test that the offline path reads the stored minimum.
- **Sources:** our design; the version source is the scheme proposed in REL-803.
- **Baseline:** `[x]` `checkVersionSupport` gives an unsupported build a target version and a channel; an unknown platform is reported as unknown.
- **Arabic and RTL:** The update screen is translated and reads right to left; the store link opens the right store per platform.

### REL-807 Crash reports and what a stack trace may contain

- **Parent / sub-features:** REL-806, REL-504. Children REL-808.
- **What it does:** Crash reports carry a stack trace and a sanitised context, and the report path is tested so a card body cannot reach it.
- **Rules and edge cases:**
  - 1. The report carries the app version, the platform, the stack trace and the sanitised context from `apps/web/src/lib/telemetry.ts`.
  - 2. The sanitiser strips long strings and context keys, and the crash path uses those functions rather than a copy.
  - 3. A test builds a crash payload from a fixture with card text in the context and asserts the text is absent from the payload.
  - 4. Reports are deduplicated within 60 seconds, matching the existing window in `apps/web/src/lib/telemetry.ts`, so a crash loop does not flood.
  - 5. The report carries no user identifier beyond a per install random value that is not stable across reinstalls.
  - 6. The worker handler in `apps/worker/src/telemetry.ts` stores the report and never logs the context body.
  - 7. A report from a build older than the minimum still arrives, because a crash on an old build is exactly what the team needs to see.
  - 8. The report path is rate limited per install to 20 reports an hour (`proposal`).
- **Data:** existing telemetry storage; no new table.
- **API and events:** existing telemetry endpoint.
- **UI:** none.
- **Repo placement:** the existing telemetry path plus `packages/core/tests/telemetry/crash.test.ts` (`new`).
- **Dependencies:** REL-504, REL-101, REL-806.
- **Acceptance:**
  - [ ] A crash payload built from card text carries no card text, enforced by a test.
  - [ ] The 60 second dedupe applies.
  - [ ] The worker does not log the context body.
  - [ ] Old builds still report.
- **Test plan:** the fixture test above; a dedupe test with a fake clock; a test that the worker's log call receives no context.
- **Sources:** `CrashReportPayload`, `sanitizeString`, `sanitizeContext` and the 60 second window are read from `apps/web/src/lib/telemetry.ts`; the handler is read from `apps/worker/src/telemetry.ts`.
- **Baseline:** `[~]` the payload, sanitiser and dedupe exist; the tests and the rate limit are `[ ]`.
- **Arabic and RTL:** No user surface.

### REL-808 What a beta build may never do

- **Parent / sub-features:** REL-807, REL-801. Children none.
- **What it does:** A beta build is marked, points at the beta backend, and cannot touch production data, so a tester's experiment cannot damage a real account.
- **Rules and edge cases:**
  - 1. A beta build has a visible mark on every screen, so a screenshot from a tester is never mistaken for a release.
  - 2. It reads and writes only the beta backend, and the base URL is a build time constant rather than a runtime setting.
  - 3. It cannot sign in to a production account, and an attempt says the account is not available in this build.
  - 4. Its telemetry goes to a separate dataset and is never mixed with production crash rates used in REL-804.
  - 5. A beta build cannot be promoted to production; promotion requires a build made for the production channel (REL-801).
  - 6. A beta build states its expiry date, after which it refuses to start, so a stale tester build is not used by mistake.
  - 7. The beta backend holds test data only, and the file states that no real user data is copied into it.
  - 8. The channel is part of the crash report, so a beta crash is never counted against a production rate.
- **Data:** none new; the channel is a build constant and a telemetry field.
- **API and events:** none.
- **UI:** the channel mark on every screen.
- **Repo placement:** `packages/core/src/release/channel.ts` (`new`).
- **Dependencies:** REL-801, REL-807, REL-506.
- **Acceptance:**
  - [ ] The channel mark is present on every screen in a beta build.
  - [ ] The base URL is a build constant.
  - [ ] A beta build cannot be promoted to production.
  - [ ] Beta telemetry is in a separate dataset.
- **Test plan:** a test that the base URL is read from the build constant only; a test that promotion refuses a beta build; a screenshot check for the mark on a sample of screens.
- **Sources:** our design; the channel concept follows the channel pointers in `docs/updates.md`.
- **Baseline:** `[x]` `betaGuard` refuses the four irreversible actions, and a beta build has no store-submission capability.
- **Arabic and RTL:** The channel mark is a short Latin label shown left to right on every screen, including RTL screens.
