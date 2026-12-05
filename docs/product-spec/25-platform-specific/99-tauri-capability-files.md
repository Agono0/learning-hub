# 25. Platform: Tauri capability files as implemented

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries document the shipped Tauri permission configuration and generated mobile project, so platform feature entries elsewhere in this folder stay consistent with what the shell actually grants. Every baseline below was read in code.

### PLAT-922 Tauri capability file set

- **Parent / sub-features:** PLAT-000; governed by PLAT-129 (capability minimalism and audit).
- **What it does:** The Tauri shell's entire permission surface is three JSON files: `default.json` (shared by every platform), `desktop.json` (windows, macOS, linux only) and `mobile.json` (android, iOS only). Each file is scoped to the `main` window and lists the exact plugin permissions the webview backend may use. Anything not listed there is denied by the runtime.
- **Rules and edge cases:**
  1. `default.json` grants exactly `core:default`, `dialog:default`, `dialog:allow-save`, `fs:allow-write-file`, `notification:default`, `log:default` and a scoped `http:default`; its description states the intent (save dialogs, writing the picked file, outbound HTTP for the user's configured AI provider, notifications, logging) and that intent text is part of the audited contract.
  2. `desktop.json` adds `window-state:default` (geometry persistence) and `updater:default` (shell self-updater) and declares `platforms: ["windows", "macOS", "linux"]`, so mobile builds never carry updater or window-state permissions.
  3. `mobile.json` adds only `haptics:default` and declares `platforms: ["android", "iOS"]`, so desktop builds never carry haptics.
  4. Adding a permission requires naming the user-facing feature it serves in the file's description and passing the minimalism audit (PLAT-129); a permission without a named feature is rejected in review.
  5. Widening a grant (for example `fs:allow-write-file` to broader fs scopes) is a security-relevant change and requires a note in the release's platform section.
  6. All three files scope to `windows: ["main"]`; a second window gets its own capability entry rather than a widened shared file.
- **Data:** the three JSON files are the data; no schema change.
- **API and events:** Tauri runtime enforcement; no app-level routes or events.
- **UI:** no direct surface; denied-permission failures surface through the calling feature's error state.
- **Repo placement:** `apps/native/src-tauri/capabilities/default.json`, `desktop.json`, `mobile.json` (all verified at 37105ab).
- **Dependencies:** PLAT-129; PLAT-130 (HTTP scope), PLAT-042 (window state), PLAT-041 (updater), PLAT-002 (haptics).
- **Acceptance:**
  - [ ] The three files contain only the permissions listed in rules 1 to 3.
  - [ ] `desktop.json` and `mobile.json` platform arrays stay disjoint.
  - [ ] Every granted permission traces to a named feature in the file description or an entry in this folder.
  - [ ] A webview call to an unlisted plugin fails closed at runtime.
  - [ ] A change to any capability file fails CI without a matching spec or audit note.
- **Test plan:** CI check diffing granted permissions against this entry's lists; manual script calling a denied plugin from the webview console.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `apps/native/src-tauri/capabilities/default.json`, `desktop.json`, `mobile.json`.
- **Arabic and RTL:** no direction-specific behavior.

### PLAT-923 Webview outbound HTTP permission boundary

- **Parent / sub-features:** PLAT-130; enforced by PLAT-922.
- **What it does:** The `http:default` permission in `default.json` currently allows the webview backend to reach any `http://` or `https:` URL, with six URL patterns covering host-only and host-plus-port forms. This is the widest grant in the capability set and the one most likely to need tightening as features grow.
- **Rules and edge cases:**
  1. The current allowlist is verbatim: `https://**`, `http://**`, `https://*`, `http://*`, `https://*:*`, `http://*:*`; any tightening must keep every pattern a shipped feature still needs, listed per feature in this entry's history.
  2. Plain-HTTP reach exists for two user-configured cases only: self-hosted WebDAV sync URLs (DISC-352) and future LAN sync peers (folder 26); both require the destination to come from explicit user configuration, never from remote content.
  3. HTTPS reach exists for the user's configured AI provider, the four cloud sync providers (DISC-349 through DISC-352), update feeds and notification services; each consumer names its endpoint set in its own entry.
  4. When a per-feature allowlist replaces the wildcard, loopback (127.0.0.1 and localhost) stays allowed for the extension pairing server (PLAT-047) and channel sync loopback opt-in (DISC-357).
  5. The grant is re-audited on every capability change per PLAT-129; the audit records which features exercised outbound HTTP since the last release.
- **Data:** the allowlist array inside `default.json`; no schema change.
- **API and events:** Tauri HTTP plugin enforcement; blocked requests fail at the plugin boundary.
- **UI:** no direct surface; a blocked request surfaces as the calling feature's network error.
- **Repo placement:** `apps/native/src-tauri/capabilities/default.json` (`http:default` block, verified at 37105ab).
- **Dependencies:** PLAT-130, PLAT-129, PLAT-922, PLAT-047; DISC-349, DISC-350, DISC-351, DISC-352, DISC-357.
- **Acceptance:**
  - [ ] The current wildcard state is documented and marked for tightening.
  - [ ] Plain-HTTP requests succeed only for user-configured destinations once tightened.
  - [ ] Loopback stays reachable after any tightening.
  - [ ] Every shipped feature that performs outbound HTTP names its endpoints in its spec entry.
  - [ ] Removing a feature removes its endpoint justification in the same change.
- **Test plan:** CI audit listing the allowlist; integration test with a tightened candidate allowlist proving each shipped flow still works.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `apps/native/src-tauri/capabilities/default.json` (wildcard grant exists today).
- **Arabic and RTL:** no direction-specific behavior.

### PLAT-924 Generated Android project contract

- **Parent / sub-features:** PLAT-001; built by 18-signing-and-distribution entries.
- **What it does:** The Android app builds from a checked-in, Tauri-generated Gradle project under `apps/native/src-tauri/gen/android` (Kotlin DSL, `build.gradle.kts`, wrapper included). The equivalent iOS generated project does not exist yet; only iOS app icons are present under `src-tauri/icons/ios`.
- **Rules and edge cases:**
  1. `gen/android` is generated by Tauri's Android tooling and checked in; hand edits belong in the documented extension points (app module Gradle files, manifest) and must survive a regeneration.
  2. Regenerating the project (`tauri android init` or equivalent) is a deliberate, reviewed operation; regeneration diffs are reviewed line by line because generated changes can silently drop hand edits.
  3. Kotlin or Java source that must persist lives in the generated app's source tree and is treated as hand-written code under review, not as disposable scaffolding.
  4. The Gradle wrapper (`gradlew`, `gradlew.bat`, `gradle/` wrapper files) ships with the project so CI and new machines build without a system Gradle.
  5. iOS support is a known gap: the entry point is generating `gen/ios` with matching capability scoping (`mobile.json` already declares iOS) before any iOS feature entry in this folder can claim a baseline beyond `[ ]`.
  6. Android build failures caused by stale generated state are fixed by regeneration plus re-application of hand edits, never by committing local build output.
- **Data:** none; build configuration only.
- **API and events:** Gradle build; no runtime routes or events.
- **UI:** no direct surface.
- **Repo placement:** `apps/native/src-tauri/gen/android/` (verified at 37105ab, includes `build.gradle.kts`, `settings.gradle`, `gradlew`, `app/`); `apps/native/src-tauri/icons/ios/` (icons only, verified).
- **Dependencies:** PLAT-001, PLAT-922, PLAT-232 (signing and distribution).
- **Acceptance:**
  - [ ] A clean checkout builds the Android app with the checked-in wrapper and no system Gradle.
  - [ ] A regeneration diff shows only intended changes.
  - [ ] Hand-written Kotlin under the generated tree is covered by review like any other source.
  - [ ] The missing `gen/ios` is tracked as the blocker for iOS builds.
  - [ ] No build output directories are committed.
- **Test plan:** CI Android build from clean checkout; regeneration drill per release train.
- **Sources:** code and tree as read at 37105ab (verified).
- **Baseline:** [~] Android generated project exists at `apps/native/src-tauri/gen/android/`; iOS generated project absent (only `apps/native/src-tauri/icons/ios/`).
- **Arabic and RTL:** Android resources localize; RTL layout support follows the platform entries in 01-android.

### PLAT-925 Tauri plugin grant purposes

- **Parent / sub-features:** PLAT-922.
- **What it does:** Each granted plugin permission exists for exactly one user-facing capability. This entry is the lookup table from permission to purpose, so removing a feature also removes its grant and an orphan grant is an audit finding.
- **Rules and edge cases:**
  1. `dialog:allow-save` and `fs:allow-write-file` exist for backup export and file export flows: the user picks a destination in the save dialog and the shell writes exactly that file; read access is deliberately not granted.
  2. `notification:default` exists for focus and reminder notifications (PLAT-022-class); no other feature may post shell notifications without updating this entry.
  3. `log:default` exists for diagnostics logging (folder 22-class rules); log content rules live in the diagnostics entries.
  4. `window-state:default` exists for window geometry persistence (PLAT-042-class); it stores geometry only, not content.
  5. `updater:default` exists for the shell self-updater (PLAT-041-class); it is desktop-only because mobile updates flow through store and sideload paths (PLAT-007, PLAT-024).
  6. `haptics:default` exists for review-grading haptic feedback on mobile (PLAT-002, PLAT-021); the mobile capability description names this use.
  7. `core:default` is the runtime baseline; nothing feature-specific may hide in it.
- **Data:** permission-to-purpose mapping as listed; maintained inside this entry.
- **API and events:** Tauri runtime enforcement; no routes.
- **UI:** no direct surface.
- **Repo placement:** `apps/native/src-tauri/capabilities/default.json`, `desktop.json`, `mobile.json` (all verified at 37105ab).
- **Dependencies:** PLAT-922, PLAT-129; feature entries named per rule.
- **Acceptance:**
  - [ ] Every granted permission appears in this entry with a named purpose.
  - [ ] Every purpose names at least one spec entry or shipped feature.
  - [ ] Removing a feature removes its grant and its row here in the same change.
  - [ ] An audit finds no orphan grants.
- **Test plan:** audit script cross-checking capability files against this entry; review checklist item.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `apps/native/src-tauri/capabilities/` (grants exist as listed).
- **Arabic and RTL:** no direction-specific behavior.
