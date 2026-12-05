# 25. Platform-specific: iOS and iPadOS

**Status:** reachable - `apps/web/app/layout.tsx` exists and the import graph reaches it; `apps/web/tests/sideload-platform.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. The iOS shell is the same Tauri mobile target as Android (`apps/native`; `mobile.json` grants `haptics:default` for android and iOS). iOS-specific hardening (lock task, sideload, device owner) does not exist on iOS, and these entries say so plainly rather than implying parity. Research: `../research/local-discovery-sync-08.md` section 8 for local network rules (summarized, license unknown).

### PLAT-020 iOS capability envelope

- **Parent / sub-features:** PLAT-000. Children: PLAT-021 to PLAT-028.
- **What it does:** The iOS shell ships the same web app inside the Tauri webview with the mobile capability set; every iOS-only behavior is gated behind `currentPlatform() === 'ios'`.
- **Rules and edge cases:**
  1. Detection follows PLAT-001: `isTauri` plus user-agent sniff (existing pattern; iOS branch exists in `currentPlatform()`).
  2. The mobile capability grants `haptics:default` only (existing `mobile.json`); anything beyond it needs an explicit capability addition with a reason.
  3. iOS features that have no Android counterpart (or vice versa) degrade to hidden UI, never to error states.
  4. Version floor for the app is a product decision recorded here as `unknown`; the Logseq iOS 14 floor is a comparison note only (`../research/gap7-platform-accessibility-performance.md`, candidate distinctness).
- **Data:** None.
- **API and events:** None.
- **UI:** Feature gates per platform.
- **Repo placement:** `apps/native` iOS target (existing), `apps/web/src/platform/permissions.ts` (existing).
- **Dependencies:** PLAT-001.
- **Acceptance:**
  - [ ] iOS-only controls never render on Android, web or desktop.
  - [ ] Every added capability carries a written reason in the capability file.
- **Test plan:** Platform-gate unit tests; iOS simulator smoke run.
- **Sources:** `apps/native/src-tauri/capabilities/mobile.json`, `apps/web/src/platform/permissions.ts` (existing code).
- **Baseline:** [x] Shell and capability exist.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-021 iOS haptics

- **Parent / sub-features:** PLAT-020.
- **What it does:** The same haptic events as Android (PLAT-002) fire through the Tauri haptics plugin on iOS, with the same opt-out and the same patterns.
- **Rules and edge cases:**
  1. The capability already covers iOS (`mobile.json` lists android and iOS, existing).
  2. Patterns and styles match PLAT-002 so behavior is consistent across phones.
  3. Where iOS maps styles differently (its own impact generators), the mapping lives in the plugin; the web layer sends style names only.
  4. The opt-out `user_settings.haptics_enabled` governs iOS identically (existing).
- **Data:** As PLAT-002.
- **API and events:** None.
- **UI:** As PLAT-002.
- **Repo placement:** `apps/web/src/platform/haptics.ts` (existing).
- **Dependencies:** PLAT-002.
- **Acceptance:**
  - [ ] Each event fires on iOS with its named style.
  - [ ] Opt-out silences iOS haptics.
- **Test plan:** Manual device pass per event.
- **Sources:** `apps/web/src/platform/haptics.ts`, `apps/native/src-tauri/capabilities/mobile.json` (existing code).
- **Baseline:** [x] Exists (capability and bridge); device-verified feel is untested.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-022 iOS notifications and focus-time reminders

- **Parent / sub-features:** PLAT-020.
- **What it does:** Local reminders use the Tauri notification plugin on iOS with the same Permission Center model as everywhere.
- **Rules and edge cases:**
  1. Permission requests go through the single adapter (PLAT-003); the catalog ships `notifications` for ios (existing).
  2. iOS provisional or time-sensitive notification features are not used until a specific need is designed; the catalog marks them `unsupported` rather than guessing (design rule matching the existing no-fabricated-status rule).
  3. Reminders fire from the same scheduler (`initReminderScheduler`, existing) with the same quiet-hours rules as other platforms (area 13).
  4. Denied notifications show the manual path to the iOS Settings app through the adapter.
- **Data:** As PLAT-003.
- **API and events:** As PLAT-003.
- **UI:** Permission Center with the iOS settings deep link.
- **Repo placement:** `apps/web/src/platform/permissions.ts`, `reminders.ts` (existing).
- **Dependencies:** PLAT-003.
- **Acceptance:**
  - [ ] Denied state deep links to the iOS Settings app page for the app.
  - [ ] No status is reported that the platform cannot confirm.
- **Test plan:** Manual permission walkthrough; unit tests on the adapter matrix.
- **Sources:** `apps/web/src/platform/permissions.ts`, `packages/core/src/permissions/index.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Rationale copy localized; system dialogs follow the OS locale.

### PLAT-023 iOS focus sessions without lockdown

- **Parent / sub-features:** PLAT-020.
- **What it does:** Max Focus on iOS runs on the web-layer gates (friction gates, session UI, wake lock where the webview allows) because iOS offers no Lock Task or Device Owner equivalent to a third-party app.
- **Rules and edge cases:**
  1. The native session commands fall back to status-only implementations off Windows (existing `focus.rs` comment); iOS never pretends to hard-lock.
  2. The session UI says plainly that leaving the app is possible and the product relies on the friction design, not enforcement (honesty rule).
  3. Screen time and Apple Family controls are the user's own system tools; the app documents them in a support note (`new`) instead of integrating.
  4. Returning to the app mid-session resumes the session state; no penalty flow punishes a phone call.
- **Data:** Session state as in the existing focus feature.
- **API and events:** Status-only native commands (existing pattern).
- **UI:** Honest capability note on the session start screen for iOS.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs` (existing fallback), support doc (`new`).
- **Dependencies:** PLAT-020, PLAT-006.
- **Acceptance:**
  - [ ] The iOS session start shows the honest capability note.
  - [ ] Leaving and returning resumes the session.
- **Test plan:** Manual session walkthrough on a device.
- **Sources:** `apps/native/src-tauri/src/focus.rs` (existing code comment).
- **Baseline:** [x] Fallback exists; support note is [ ].
- **Arabic and RTL:** The honesty note is localized and reviewed.

### PLAT-024 iOS update path

- **Parent / sub-features:** PLAT-020. Related: PLAT-120.
- **What it does:** The web layer of the app updates over the air through the same signed manifest and slot machinery as other platforms; the native shell updates separately.
- **Rules and edge cases:**
  1. Web assets update through the OTA manifest and slot system (PLAT-121, PLAT-122, existing `update.rs`).
  2. The native shell has no sideload path on iOS (no PackageInstaller equivalent); the sideload bridge reports unsupported off-Android (existing `sideloadSupported()`).
  3. Shell distribution is a release decision recorded as `unknown` here; no paid store account may be assumed as a dependency (LANES.md rule 8), so any store path is noted as an open decision, not a requirement.
  4. A web-layer update that needs a newer shell shows an upgrade notice naming the minimum shell version, never a broken app.
- **Data:** Slot state as PLAT-122; minimum-shell field in the manifest (`unknown`: confirm existing field in `update.rs`).
- **API and events:** None new.
- **UI:** Update notice states web layer or shell.
- **Repo placement:** `apps/native/src-tauri/src/update.rs` (existing), `apps/web/src/platform/updater.ts` (existing).
- **Dependencies:** PLAT-120, PLAT-121, PLAT-122.
- **Acceptance:**
  - [ ] iOS never offers a sideload control.
  - [ ] A shell-too-old update blocks with a clear notice.
- **Test plan:** Unit tests on the support gate; manual OTA run.
- **Sources:** `apps/web/src/platform/sideload.ts` (existing code), `update.rs` (existing).
- **Baseline:** [~] OTA machinery exists; shell distribution decision is open.
- **Arabic and RTL:** Update copy localized.

### PLAT-025 iOS share extension and widgets

- **Parent / sub-features:** PLAT-020. Related: PLAT-009, PLAT-010.
- **What it does:** iOS gets the same capture-in and glance-out features through a share extension and home screen widgets, within iOS extension limits.
- **Rules and edge cases:**
  1. The share extension (new) accepts text, URLs and images into quick capture with the same sanitization as Android (PLAT-009).
  2. Extensions share the container app's local network privilege state (research: extensions share container state, background-assumed types are denied while undetermined), so the extension never initiates discovery (matches DISC-030 rule 5).
  3. Widgets (new) show counts only, no content, matching the Android widget privacy rule.
  4. Extension and widget data passes through the shared app group container (`new`), never through a server.
  5. Capture during a focus session queues silently, same as Android.
- **Data:** App group container storage (`new`).
- **API and events:** None.
- **UI:** Share sheet preview with the capture confirm.
- **Repo placement:** `apps/native` iOS extension targets (`new`).
- **Dependencies:** PLAT-009, PLAT-010, DISC-030.
- **Acceptance:**
  - [ ] A shared link becomes one capture with no network call.
  - [ ] The extension makes no local network calls.
- **Test plan:** Manual share matrix on device; extension network audit.
- **Sources:** `../research/local-discovery-sync-08.md` section 8.4 (extension privilege sharing, summarized); design is ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Extension and widget strings localized.

### PLAT-026 iOS background limits

- **Parent / sub-features:** PLAT-020.
- **What it does:** iOS suspends the app aggressively; the design assumes near-zero background time and puts all durable work in explicit user-visible places.
- **Rules and edge cases:**
  1. No continuous background discovery or sync: discovery starts on foreground open and stops on background (matches DISC-026 rule 7: background operations while undetermined are denied and unrecorded).
  2. Reminders rely on scheduled local notifications, not background execution (PLAT-022).
  3. Long transfers pause on backgrounding and resume on return (LSYN-004), with the session record showing the gap.
  4. State restore after suspension returns route and draft, same contract as PLAT-011.
- **Data:** As PLAT-011.
- **API and events:** None.
- **UI:** No fake spinner across a background gap; sessions show the pause honestly.
- **Repo placement:** App lifecycle handling in the web shell (`unknown`: confirm), session resume `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** PLAT-011, LSYN-004.
- **Acceptance:**
  - [ ] A backgrounded transfer resumes without duplicating chunks.
  - [ ] No background discovery traffic (instrumented test).
- **Test plan:** Manual background and resume runs; traffic audit.
- **Sources:** `../research/local-discovery-sync-08.md` section 8.4 (summarized); design is ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-027 iPad and large-screen layout rules

- **Parent / sub-features:** PLAT-020.
- **What it does:** On iPad the app uses the extra space deliberately: sidebar navigation, multi-column today view, and drag between panes where it helps.
- **Rules and edge cases:**
  1. Width breakpoints (new, proposal): compact (phone), regular (iPad portrait), expanded (iPad landscape and desktop-class).
  2. The same routes render in all three; no iPad-only feature and no phone-only feature except the platform-gated items in this folder.
  3. Split View and Slide Over render the compact layout without breaking modals (test matrix item).
  4. Pointer and keyboard on iPad follow the desktop shortcut table (PLAT-170).
- **Data:** None.
- **API and events:** None.
- **UI:** Responsive layouts per breakpoint.
- **Repo placement:** `apps/web/app/layout.tsx` (existing), design tokens `packages/core/src/design-tokens.ts` (existing).
- **Dependencies:** PLAT-020, PLAT-170.
- **Acceptance:**
  - [ ] Split View at minimum width keeps every control reachable.
  - [ ] No feature gate keys off screen size.
- **Test plan:** Layout e2e at the three breakpoints; Split View manual run.
- **Sources:** Our design.
- **Baseline:** [~] Responsive app exists; the breakpoint contract is [ ].
- **Arabic and RTL:** Layouts mirror in RTL at every breakpoint.

### PLAT-028 iOS Lockdown Mode and hardened runtimes

- **Parent / sub-features:** PLAT-020.
- **What it does:** The app keeps working under iOS Lockdown Mode and similar hardened settings, degrading only what those modes actually disable.
- **Rules and edge cases:**
  1. Lockdown Mode limits some web technologies; the app must not hard-depend on just-in-time compilation features for core flows (design rule, `unknown` which webview restrictions apply to the Tauri webview, to be tested on device).
  2. A feature that fails under Lockdown Mode fails visibly with an explanation, never as data loss.
  3. Local discovery follows the same privilege prompts (DISC-026); Lockdown Mode does not remove the need to ask.
  4. Testing matrix includes one Lockdown Mode device pass per release (`new` release checklist item).
- **Data:** None.
- **API and events:** None.
- **UI:** Degraded-feature explanation where applicable.
- **Repo placement:** Test matrix `docs/support/ios-lockdown.md` (`new`).
- **Dependencies:** PLAT-020.
- **Acceptance:**
  - [ ] Core flows (notes, review, today) work under Lockdown Mode in the device pass.
  - [ ] Any failure is explained, not silent.
- **Test plan:** Manual Lockdown Mode run per release.
- **Sources:** Comparison note: Obsidian documents a Lockdown Mode exclusion for its app (`../research/obsidian-inventory-05-sync.md` section 1.3, comparison only); our approach is to work within it. Webview specifics `unknown`.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Explanation copy localized.
