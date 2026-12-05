# 08.403 Ambient focus: the Android permission disclosures and what they leave out

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The screens are `MaxFocusDisclosures`, `AccessibilityDisclosureContent` and `DeviceAdminDisclosureContent` in `apps/web/src/components/MaxFocusDisclosures.tsx`, the bridge is `apps/web/src/platform/accessibility-watcher.ts`, and the native side is `MaxFocusAccessibilityService.kt`, `MaxFocusOverlayService.kt`, `max_focus_accessibility.xml` and `AndroidManifest.xml` under `apps/native/src-tauri/gen/android/app/src/main`. The checklist that should lead to them is AMB-40200.

### AMB-40300 A disclosure that no screen shows

- **Parent / sub-features:** child of AMB-40200, children AMB-40300.1 (the mount), AMB-40300.2 (the order), AMB-40300.3 (limits)
- **What it does:** Records that the composed disclosure component is mounted nowhere in the app, and sets where it must come in the flow.
- **Rules and edge cases:**
  - 1. The disclosure shows before any jump to the system's accessibility settings, as the bridge file comment requires.
  - 2. It shows on the focus page, inside the Max Focus setup, on an Android shell only, as `accessibilityWatcherSupported` decides.
  - 3. On the web and on Windows the component draws nothing, as its test checks with an empty string.
  - 4. The button that opens settings is not reachable without the text above it on the same screen.
  - 5. The acknowledgement is kept as a date in the app's settings, so the screen is not shown at every start but can be opened again.
  - 6. A person who revokes the permission in the system settings sees the screen again when the checklist finds it missing.
  - 7. A test renders the focus page on an Android stub and finds the disclosure before the settings button.
- **Data:** the acknowledgement date.
- **API and events:** `focus_android_open_accessibility_settings`.
- **UI:** the focus page setup; states: not Android, Android unacknowledged, acknowledged.
- **Repo placement:** `apps/web/app/focus/page.tsx` and `apps/web/src/components/MaxFocusDisclosures.tsx`.
- **Dependencies:** AMB-40200.
- **Acceptance:**
  - [ ] Mounted on Android.
  - [ ] Shown before settings.
  - [ ] Nothing on other hosts.
  - [ ] Acknowledgement kept.
  - [ ] Shown again on revoke.
- **Test plan:** component test (Android stub, web), manual script (open the page on an Android device).
- **Sources:** `apps/web/src/components/MaxFocusDisclosures.tsx`, `apps/web/src/platform/accessibility-watcher.ts`, `apps/web/app/focus/page.tsx`.
- **Baseline:** `[x]` the component returns null unless `accessibilityWatcherSupported()` and its only reference outside its own file is `apps/web/tests/max-focus-disclosures.test.ts` and two comments; `[ ]` a search of `apps` for `MaxFocusDisclosures`, the two content components and `openAccessibilitySettings` found no page that renders or calls them, though the search was not run on generated code, at commit 37105ab.
- **Arabic and RTL:** The disclosure text is translated in full, and the layout follows the page direction.

### AMB-40301 A third permission that the text does not name

- **Parent / sub-features:** child of AMB-40300, children AMB-40301.1 (the usage access), AMB-40301.2 (the overlay), AMB-40301.3 (limits)
- **What it does:** Records permissions the app asks for that the two screens do not describe, and sets what each one says.
- **Rules and edge cases:**
  - 1. The manifest lists `PACKAGE_USAGE_STATS` and `SYSTEM_ALERT_WINDOW` beside the device admin and the accessibility service.
  - 2. The overlay service polls `UsageStatsManager` every 2 seconds in a session to read the real foreground package, as `POLL_INTERVAL_MS` is 2000.
  - 3. The source comment says "the disclosure covers it", and the screens never mention usage access or drawing over other apps.
  - 4. A third screen says what usage access does here (reads which app is in front, every 2 seconds, in a session only) and what it never does.
  - 5. A fourth line says what the overlay does: a banner that blocks nothing and takes no touch.
  - 6. Both are optional: without usage access the poll does nothing and without the overlay permission the accessibility overlay is used, as the file says.
  - 7. A test lists the manifest permissions and finds each named by a disclosure.
- **Data:** none.
- **API and events:** none.
- **UI:** two more disclosure blocks; states: unacknowledged, acknowledged.
- **Repo placement:** `apps/web/src/components/MaxFocusDisclosures.tsx`.
- **Dependencies:** AMB-40300.
- **Acceptance:**
  - [ ] Usage access described.
  - [ ] Overlay described.
  - [ ] Both marked optional.
  - [ ] Interval stated.
  - [ ] Manifest test passes.
- **Test plan:** unit (read the manifest, assert each permission has a disclosure), manual script (read the screens on a device).
- **Sources:** `apps/native/src-tauri/gen/android/app/src/main/AndroidManifest.xml`, `apps/native/src-tauri/gen/android/app/src/main/java/dev/learninghub/app/MaxFocusOverlayService.kt`.
- **Baseline:** `[x]` the manifest has `SYSTEM_ALERT_WINDOW` and `PACKAGE_USAGE_STATS` and the overlay file describes the 2 second usage poll and says "the disclosure covers it"; `[ ]` the text in `MaxFocusDisclosures.tsx` names the accessibility and device admin permissions only, at commit 37105ab.
- **Arabic and RTL:** The new text is translated like the rest.

### AMB-40302 "Nothing is recorded" and the line that logs a package

- **Parent / sub-features:** child of AMB-40300, children AMB-40302.1 (the claim), AMB-40302.2 (the log), AMB-40302.3 (limits)
- **What it does:** Records a gap between the screen's words and the service, and sets one honest sentence.
- **Rules and edge cases:**
  - 1. The screen says the service receives package names only and "nothing is recorded or sent anywhere".
  - 2. The service writes the package name of the app it returned from to the device log, in `Logger.info`, and the header comment says "log only".
  - 3. The sentence says nothing is sent anywhere and that the name of an app it brought you back from can appear in the device log.
  - 4. The log entry holds no time stamp beyond the one the log adds, and no screen content.
  - 5. The watch state is kept in private preferences and cleared at the end of a session, as the file comment says.
  - 6. A watcher that is enabled with no session armed does nothing, since it returns when `sessionActive` is false.
  - 7. A test reads the screen text and finds the log sentence.
- **Data:** the watch preferences.
- **API and events:** `focus_android_set_watch_state`.
- **UI:** the accessibility block.
- **Repo placement:** `apps/web/src/components/MaxFocusDisclosures.tsx`.
- **Dependencies:** AMB-40301.
- **Acceptance:**
  - [ ] Log stated.
  - [ ] Never sent stated.
  - [ ] Cleared at session end.
  - [ ] Inert without a session.
  - [ ] Text test passes.
- **Test plan:** unit (the text contains the log sentence), manual script (read the device log after a return).
- **Sources:** `apps/native/src-tauri/gen/android/app/src/main/java/dev/learninghub/app/MaxFocusAccessibilityService.kt`, `apps/web/src/components/MaxFocusDisclosures.tsx`.
- **Baseline:** `[x]` `onAccessibilityEvent` returns when the `sessionActive` flag is false, reads only `TYPE_WINDOW_STATE_CHANGED`, and logs "returned focus from" plus the package, and the XML sets `canRetrieveWindowContent` to false; `[ ]` the screen says "Nothing is recorded", at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.

### AMB-40303 Acknowledging a device admin that nothing records

- **Parent / sub-features:** child of AMB-40300, children AMB-40303.1 (the button), AMB-40303.2 (the callback), AMB-40303.3 (limits)
- **What it does:** Records what the two acknowledgement buttons do, and sets what a person is told.
- **Rules and edge cases:**
  - 1. "Open accessibility settings" calls the acknowledged callback and then opens the settings, so the callback comes first.
  - 2. "I understand what device admin does" calls only its callback and opens nothing.
  - 3. Both callbacks are optional props, and with none given a press leaves no trace.
  - 4. The spec stores the date of each acknowledgement, per permission, and never a text of what was shown.
  - 5. The device admin button is a plain acknowledgement, and the admin itself is granted through the device owner steps on the focus page.
  - 6. The text says that a person can revoke device admin in the system's security settings, and the session then runs at the softer tier.
  - 7. A test presses each button and finds its date stored.
- **Data:** two acknowledgement dates.
- **API and events:** none new.
- **UI:** the two buttons; states: before, after.
- **Repo placement:** `apps/web/src/components/MaxFocusDisclosures.tsx`.
- **Dependencies:** AMB-40300.
- **Acceptance:**
  - [ ] Callback before settings.
  - [ ] Admin button opens nothing.
  - [ ] Dates stored.
  - [ ] No text stored.
  - [ ] Revoke said.
- **Test plan:** component test (press each button), manual script (acknowledge, revoke, reopen).
- **Sources:** `apps/web/src/components/MaxFocusDisclosures.tsx`.
- **Baseline:** `[x]` the first button calls `onAccessibilityAcknowledged?.()` and then `openAccessibilitySettings()`, and the second calls `onDeviceAdminAcknowledged?.()` only; `[ ]` no parent passes either callback, so no acknowledgement is stored anywhere, at commit 37105ab.
- **Arabic and RTL:** The button text is translated.

### AMB-40304 Limits of the disclosures

- **Parent / sub-features:** child of AMB-40300, children AMB-40304.1 (the limits), AMB-40304.2 (the policy), AMB-40304.3 (checks)
- **What it does:** Holds the limits of what the disclosure screens do and promise.
- **Rules and edge cases:**
  - 1. The screens do not grant anything, and the app never asks for a permission without the system's own screen.
  - 2. The spec makes no claim of passing a store review, and the file's mention of a store policy is a design aim.
  - 3. The text says the device admin has the minimum capability, screen lock, and the manifest lists the admin receiver with the bind permission.
  - 4. The text promises no wipe and no location, and the manifest holds no location permission.
  - 5. The text and the code are kept in step by the test of AMB-40301.
  - 6. The screens are shown in the person's language and are not shortened to fit.
  - 7. A test checks that the manifest has no location or wipe permission.
- **Data:** none.
- **API and events:** none.
- **UI:** the disclosure blocks.
- **Repo placement:** `apps/web/src/components/MaxFocusDisclosures.tsx`.
- **Dependencies:** AMB-40301.
- **Acceptance:**
  - [ ] Nothing granted by the app.
  - [ ] No review claim.
  - [ ] Admin scope stated.
  - [ ] No location permission.
  - [ ] Text kept in step.
- **Test plan:** unit (the manifest has no location permission), manual script (read the screens in two languages).
- **Sources:** `apps/web/src/components/MaxFocusDisclosures.tsx`, `apps/native/src-tauri/gen/android/app/src/main/AndroidManifest.xml`.
- **Baseline:** `[x]` the screens carry the never-does list (no factory reset, no wipe, no location access), a search of `AndroidManifest.xml` for location and wipe found nothing, and `max_device_admin.xml` lists the `force-lock` policy only; `[ ]` the manifest of a built package was not checked, at commit 37105ab.
- **Arabic and RTL:** Direction follows the page.
