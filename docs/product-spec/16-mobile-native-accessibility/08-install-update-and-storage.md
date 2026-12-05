# 16.8 Install, update, storage and uninstall

**Status:** reachable - `apps/web/app/settings/about/page.tsx` exists and the import graph reaches it; `apps/web/tests/sideload-platform.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. The native updater commands exist in `apps/native/src-tauri/src/lib.rs`: `update_confirm_boot_ready`, `update_download_file`, `update_fetch_channel_pointer`, `update_fetch_verified_manifest`, `update_download_android_apk`, `update_android_device_info`, `update_install_android_apk`, `update_apply_delta_patch`, `update_get_slot_status` (verified). `apps/web/src/platform/updater.ts`, `update-progress.ts`, `sideload.ts` and `pwa.ts` exist. Research: none specific; the update mechanics are our own design around verified commands.

### UPD-001 PWA install prompt with an honest offer

- **Parent / sub-features:** UPD-000 install. Children UPD-002 native install, UPD-003 storage.
- **What it does:** The web app offers installation at a useful moment, explains what installation changes, and never blocks the app behind the prompt.
- **Rules and edge cases:**
  1. The prompt appears only after the user has completed one meaningful action, not on first load.
  2. The prompt states that install adds offline support and a home screen icon, and that nothing else changes.
  3. Dismissing hides the prompt for 30 days (proposal) and a settings row can install later.
  4. The installed app is detected and the prompt never appears again.
  5. Installation works without a network once the shell is cached.
- **Data:** `install_prompt_state(dismissed_at, installed_at)` per device.
- **API and events:** `beforeinstallprompt` where available; event `pwa.installed`.
- **UI:** bottom sheet with two buttons, and a settings row.
- **Repo placement:** `apps/web/src/platform/pwa.ts` (existing), `apps/web/src/ui/InstallPrompt.tsx` (new), tests `apps/web/tests/install-prompt.test.ts` (new).
- **Dependencies:** A11-006, PRF-012.
- **Acceptance:**
  - [ ] The prompt never appears on first load.
  - [ ] Dismissing hides it for 30 days.
  - [ ] An installed app never sees it.
  - [ ] The settings row can install later.
- **Test plan:** e2e with a stubbed event, manual install on Android and iOS, screenshot of the sheet.
- **Sources:** our design; `pwa.ts` exists and is verified.
- **Baseline:** `[~]` `pwa.ts` exists; the prompt is `[ ]`.
- **Arabic and RTL:** the sheet mirrors and the copy is translated.

### UPD-002 Native install: APK variants and desktop installers

- **Parent / sub-features:** UPD-001.
- **What it does:** The Android build ships three variants, and the desktop builds ship an installer per platform, each with a stated purpose and a size.
- **Rules and edge cases:**
  1. The Android variants are a universal build and per-ABI builds, with the recommended one preselected by device ABI.
  2. The desktop installers are per platform and per architecture, with a checksum shown on the download page.
  3. The download page states what each variant costs in size.
  4. A user is never offered a build that does not match the device.
  5. Every download links to the release notes for that version.
- **Data:** release metadata from the release channel pointer.
- **API and events:** native `update_fetch_channel_pointer` (existing).
- **UI:** download page with a recommended build and an "other builds" expander.
- **Repo placement:** `apps/web/app/download/page.tsx` (new), `apps/web/src/platform/sideload.ts` (existing), tests `apps/web/tests/download-page.test.ts` (new).
- **Dependencies:** UPD-004.
- **Acceptance:**
  - [ ] The recommended build matches the device ABI.
  - [ ] Each variant shows its size.
  - [ ] Checksums are shown.
  - [ ] Release notes are linked.
- **Test plan:** device detection test, manual on three platforms, link check.
- **Sources:** our design; the channel pointer command is verified.
- **Baseline:** `[~]` `sideload.ts` exists; the download page is `[ ]`.
- **Arabic and RTL:** build names stay Latin and the page copy is translated.

### UPD-003 Storage usage view and cleanup actions

- **Parent / sub-features:** UPD-000.
- **What it does:** Settings shows storage used by category (documents, attachments, audio, ink, cache) with a cleanup action per category, and never deletes content without an explicit choice.
- **Rules and edge cases:**
  1. Categories are shown with a size and an item count.
  2. Cache cleanup is safe and immediate; content cleanup lists what will be deleted first.
  3. An attachment referenced by an unsynced item is never offered for cleanup.
  4. A total over 80 percent of the device quota shows a warning line.
  5. Sizes are recomputed at most once per minute.
- **Data:** size index per category in the local database.
- **API and events:** `POST /api/storage/cleanup` with a category.
- **UI:** storage section with bars and per category actions.
- **Repo placement:** `apps/web/src/lib/storage-usage.ts` (new), page `apps/web/app/settings/storage/page.tsx` (new), tests `apps/web/tests/storage-usage.test.ts` (new).
- **Dependencies:** PRF-012, VOX-003.
- **Acceptance:**
  - [ ] Five categories show size and count.
  - [ ] Cache cleanup is immediate.
  - [ ] Unsynced attachments are never offered.
  - [ ] The 80 percent warning appears.
- **Test plan:** unit on the size index, e2e cleanup, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no storage view exists.
- **Arabic and RTL:** sizes use locale units and the bars mirror.

### UPD-004 Update channels and version visibility

- **Parent / sub-features:** UPD-000, DSK-010.
- **What it does:** The app shows its version, build and channel in settings and in the about dialog, and switching channel is explicit with a warning.
- **Rules and edge cases:**
  1. Version text includes semantic version, build number and commit short hash.
  2. Channels are stable and nightly, with nightly described as possibly broken.
  3. Switching to nightly requires a confirmation that names the risk.
  4. Switching back to stable installs the newest stable, which may be older than the nightly.
  5. The channel is stored per device, not per account.
- **Data:** channel and version in the native preferences store.
- **API and events:** native channel pointer fetch.
- **UI:** about dialog and settings row with a channel picker.
- **Repo placement:** `apps/web/src/platform/updater.ts` (existing), page `apps/web/app/settings/about/page.tsx` (new), tests `apps/web/tests/update-channel.test.ts` (new).
- **Dependencies:** DSK-010.
- **Acceptance:**
  - [ ] Version, build and hash are shown.
  - [ ] Switching to nightly needs a confirmation.
  - [ ] Switching back installs the newest stable.
  - [ ] The channel is per device.
- **Test plan:** unit on version formatting, manual channel switch on a test build.
- **Sources:** our design; the updater module is verified.
- **Baseline:** `[~]` `updater.ts` exists; the about page is `[ ]`.
- **Arabic and RTL:** version strings stay LTR inside an RTL dialog.

### UPD-005 Delta patch update with full fallback

- **Parent / sub-features:** UPD-000, DSK-010.
- **What it does:** A small update downloads a delta patch, verifies it, and applies it; when the patch fails, the app downloads the full package once and says so.
- **Rules and edge cases:**
  1. The manifest names the base version each patch applies to; a mismatch skips the patch.
  2. Patch size over 30 percent of the full package is skipped in favour of the full package (proposal).
  3. A patch that fails verification is deleted and the full package is downloaded once.
  4. Applying a patch never runs while the app is in the foreground during an exam.
  5. The slot status command reports which slot is active after a patch.
- **Data:** slot status from `update_get_slot_status` (existing).
- **API and events:** existing native commands; event `update.patch.applied`.
- **UI:** update banner that says "small update" or "full update" with the size.
- **Repo placement:** `apps/native/src-tauri/src/update.rs` (existing), `apps/web/src/platform/update-progress.ts` (existing), tests `apps/native/src-tauri/tests/delta_patch.rs` (new).
- **Dependencies:** UPD-004.
- **Acceptance:**
  - [x] Patch and slot commands exist.
  - [ ] A base version mismatch skips the patch.
  - [ ] A failed patch falls back to the full package once.
  - [ ] An exam blocks the apply.
- **Test plan:** unit on the manifest check, manual with a staged patch, failure injection.
- **Sources:** our design; the commands are verified code.
- **Baseline:** `[~]` commands exist; the rules are `[ ]`.
- **Arabic and RTL:** the banner says which kind of update and the sizes use locale units.

### UPD-006 Android APK update through the sideload path

- **Parent / sub-features:** UPD-002, UPD-005.
- **What it does:** An Android build not installed from a store updates by downloading the APK, verifying it, and handing it to the installer, with device info checks before download.
- **Rules and edge cases:**
  1. The app reads device ABI, Android version and installer source before choosing a build.
  2. A build for a lower Android version is refused with the required version.
  3. The APK signature is verified against the bundled certificate before install.
  4. The installer is launched with the file URI through the platform file provider, not a world readable path.
  5. A user who cancels the system install sees the app unchanged and no partial state.
- **Data:** device info from `update_android_device_info` (existing).
- **API and events:** `update_download_android_apk` and `update_install_android_apk` (existing).
- **UI:** update sheet with size, version and an install button.
- **Repo placement:** `apps/native/src-tauri/src/update.rs` (existing), `apps/web/src/platform/sideload.ts` (existing), tests `apps/native/src-tauri/tests/apk_update.rs` (new).
- **Dependencies:** UPD-005.
- **Acceptance:**
  - [x] Device info and APK install commands exist.
  - [ ] A lower Android version is refused with the required version.
  - [ ] Signature verification happens before install.
  - [ ] A cancelled install leaves no partial state.
- **Test plan:** device test on two Android versions, unit on the version check, manual cancel.
- **Sources:** our design; the commands are verified code.
- **Baseline:** `[~]` commands exist; the rules are `[ ]`.
- **Arabic and RTL:** the sheet mirrors and the version string stays LTR.

### UPD-007 Boot readiness and crash rollback

- **Parent / sub-features:** UPD-005.
- **What it does:** After an update the app marks itself boot ready once the shell renders; two failed boots roll back to the previous version and tell the user.
- **Rules and edge cases:**
  1. `update_confirm_boot_ready` is called after the first successful home render, not at process start.
  2. A boot attempt counter increments on start and resets after a ready signal.
  3. Two failed attempts switch the active slot back and show a dialog naming the version restored.
  4. A rollback keeps user data intact and does not run migrations backwards.
  5. The rollback is reported in diagnostics with the previous and current version.
- **Data:** boot attempt counter and slot status.
- **API and events:** `update_confirm_boot_ready` and `update_get_slot_status` (existing); event `update.rolled_back`.
- **UI:** rollback dialog with the restored version and a link to the release notes.
- **Repo placement:** `apps/native/src-tauri/src/update.rs` (existing), tests `apps/native/src-tauri/tests/boot_rollback.rs` (new).
- **Dependencies:** UPD-005.
- **Acceptance:**
  - [x] The ready command exists.
  - [ ] Ready is signalled after the home render.
  - [ ] Two failed boots roll back.
  - [ ] A rollback never runs migrations backwards.
- **Test plan:** fault injection on a test build, unit on the counter, manual.
- **Sources:** our design; the command is verified code.
- **Baseline:** `[~]` the command exists; the policy is `[ ]`.
- **Arabic and RTL:** the dialog is translated and the version stays LTR.

### UPD-008 Offline first run after install

- **Parent / sub-features:** UPD-001.
- **What it does:** A freshly installed app with no network still opens, explains that it is offline, and lets the user create a local account state so nothing typed is lost when the network returns.
- **Rules and edge cases:**
  1. The shell, the offline page and the local database are usable without a network.
  2. Creating a first document offline is allowed and syncs later.
  3. Sign-in requires a network; the app says so and offers a local-only mode note.
  4. A local document created before sign-in is attached to the account on first sign-in with a confirmation.
  5. Nothing in the first run shows a blocking spinner.
- **Data:** local documents with `pending_account` flag.
- **API and events:** none.
- **UI:** offline first run screen with two paths: sign in or start locally.
- **Repo placement:** `apps/web/app/offline.html` (existing), `apps/web/src/lib/first-run.ts` (new), tests `apps/web/tests/offline-first-run.test.ts` (new).
- **Dependencies:** PRF-012, area 12.
- **Acceptance:**
  - [ ] The app opens offline after install.
  - [ ] A local document can be created offline.
  - [ ] A pre-sign-in document is attached with a confirmation.
  - [ ] No blocking spinner appears.
- **Test plan:** install then airplane mode test, e2e, manual.
- **Sources:** our design; `offline.html` exists.
- **Baseline:** `[~]` offline page exists; the first run flow is `[ ]`.
- **Arabic and RTL:** the offline screen follows the stored locale and is bilingual.

### UPD-009 Uninstall and data removal expectations

- **Parent / sub-features:** UPD-000, area 15.
- **What it does:** The app states what uninstalling removes and what stays on the server, and offers an export before uninstall.
- **Rules and edge cases:**
  1. The help page lists device data, local database, cache and downloaded audio as removed.
  2. Server data stays until the account deletes it, and the page says how.
  3. An export action is offered from the same page.
  4. A reinstall after uninstall signs in and restores server data without local cache.
  5. A deleted account cannot be restored, and the page says so plainly.
- **Data:** none.
- **API and events:** none.
- **UI:** help page with a short list and an export button.
- **Repo placement:** `apps/web/app/help/uninstall/page.tsx` (new), tests `apps/web/tests/uninstall-page.test.ts` (new).
- **Dependencies:** area 15 export.
- **Acceptance:**
  - [ ] The page lists what is removed and what stays.
  - [ ] An export action exists on the page.
  - [ ] The page states that account deletion is permanent.
  - [ ] Reinstall restores server data.
- **Test plan:** manual uninstall and reinstall on Android, page review.
- **Sources:** our design.
- **Baseline:** `[ ]` no uninstall page exists.
- **Arabic and RTL:** the page is translated and the list mirrors.

### UPD-010 Release notes inside the app

- **Parent / sub-features:** UPD-004.
- **What it does:** After an update the app shows a short, honest release note with what changed and a link to the full notes, and it never shows marketing copy as a changelog.
- **Rules and edge cases:**
  1. The note comes from the release metadata for the installed version.
  2. At most 5 bullets, each one sentence.
  3. A nightly build is labeled nightly and lists the commit subjects.
  4. The note appears once per version and can be reopened from the about page.
  5. A version with no notes shows "no notes for this build" rather than an empty panel.
- **Data:** release metadata from the channel pointer.
- **API and events:** none.
- **UI:** dialog after update and a section on the about page.
- **Repo placement:** `apps/web/src/ui/ReleaseNotes.tsx` (new), tests `apps/web/tests/release-notes.test.ts` (new).
- **Dependencies:** UPD-004.
- **Acceptance:**
  - [ ] Notes match the installed version.
  - [ ] At most 5 bullets.
  - [ ] Nightly notes list commit subjects.
  - [ ] Missing notes show the stated line.
- **Test plan:** unit on the note formatter, manual after a staged update.
- **Sources:** our design.
- **Baseline:** `[ ]` no release notes surface exists.
- **Arabic and RTL:** commit subjects stay LTR inside the translated dialog.
