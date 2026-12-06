# iOS widget extension — prepared source, **not built or verified**

These files are the iOS half of the home-screen widget. They have never been compiled, run, or
opened in Xcode: this repository has no Xcode project at all (`apps/native/src-tauri/gen/` holds
`android` only), so there is no iOS app to attach an extension to and nothing on the Linux build
machines can produce one. Treat every line here as a starting point that a person with a Mac must
build, fix and verify on a device.

What _is_ verified is the data contract: the snapshot and config JSON these files decode are the
exact objects the web layer publishes (`apps/web/src/platform/widget-snapshot.ts`,
`widget-config.ts`), and the row/empty/stale rules mirror the Android renderer that ships.

## What a person with a Mac has to do

1. **Create the iOS project for the app** (once, in the repo, on a Mac):

   ```bash
   cd apps/native
   npx tauri ios init          # writes src-tauri/gen/apple/… (commit it, as gen/android is committed)
   ```

   That requires Xcode and the iOS Rust targets (`rustup target add aarch64-apple-ios`).

2. **Add the widget extension target.** Open `apps/native/src-tauri/gen/apple/<project>.xcodeproj`:

   - File → New → Target → **Widget Extension**; name it `LearningHubWidgets`; **uncheck** "Include
     Live Activity" and "Include Configuration App Intent".
   - Delete the template's generated files, then add the three files from this folder to that
     target: `LearningHubWidgetsBundle.swift`, `LearningHubWidget.swift`, `WidgetSnapshot.swift`.
   - Set the extension's deployment target to **iOS 17.0 or later** (the view uses
     `containerBackground(for:)`, which iOS 17 requires).
   - Add `WidgetBridgePlugin.swift` to the **app** target (not the extension): it is the half that
     writes the shared container, and only the app runs it.

3. **Enable the App Group on both targets.** Signing & Capabilities → + Capability → App Groups →
   add `group.dev.learninghub.app` to the app target **and** to the extension target. The identifier
   is a constant in `WidgetSnapshot.swift` (`WidgetSharedStore.appGroup`); if it changes, it must
   change in both places, and in the app's provisioning profile. Without it
   `containerURL(forSecurityApplicationGroupIdentifier:)` returns nil and the widget will show
   "Open Learning HUB to sync" forever.

4. **Register the app-side plugin in Rust.** In `apps/native/src-tauri/src/widget.rs`, inside the
   plugin builder, add the iOS branch (the Android branch already registers `StudyWidgetPlugin`):

   ```rust
   #[cfg(target_os = "ios")]
   {
       let handle = api.register_ios_plugin(tauri::plugin::mobile::PluginBuilder::new("WidgetBridgePlugin"))?;
       app.manage(StudyWidgetIos(handle));
   }
   ```

   The exact iOS plugin API depends on the Tauri 2 minor version in `Cargo.toml`; check it against
   the `tauri` crate's iOS plugin docs rather than trusting this snippet. Then mirror the four
   commands (`widget_status`, `widget_save_config`, `widget_publish`, `widget_request_pin`) with
   `run_mobile_plugin` calls, as the Android branch does.

5. **Add the URL scheme** `learninghub` to the app target's Info.plist if you want the widget's tap
   (`widgetURL("learninghub://today")`) to open the app on Today. Without it the tap does nothing.

6. **Build and check on a device**, not the simulator alone:

   ```bash
   npx tauri ios build --export-method development
   ```

   Then: open the app once (so a snapshot is published), long-press the Home Screen → + → Learning
   HUB → Today. Confirm (a) the rows show the numbers from the app, (b) putting the phone in
   airplane mode and reopening the app leaves the widget showing the last numbers with
   "Last synced …" rather than zeros, and (c) turning every row off in Settings → Home screen
   widgets makes the widget say so instead of going blank.

## Honest limits of this source

- `WidgetBridgePlugin` uses `invoke.parseArgs([String: Any].self)` and a dictionary `resolve`; the
  Tauri iOS `Invoke` API differs from the Android one in places. Expect to adjust the argument
  decoding, not the logic.
- `String(localized:)` and the string literals in `LearningHubWidget.swift` are not in a
  `.xcstrings` catalogue yet; a translator has to move them into one before the widget is localised
  for Arabic. Android already ships its Arabic strings (`values-ar/study_widget_strings.xml`).
- iOS decides widget refresh timing itself; `TimelineProvider` asks for the learner's cadence and
  iOS may coalesce or ignore it. The "Last synced …" label is what keeps that honest.
- The OS never tells an app how many of its widgets are placed, so `status` reports `placed: 0` on
  iOS. The settings page prints "Not on the home screen yet" there; that is a platform limit, not a
  bug in this source.
