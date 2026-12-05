# Home-screen widgets (Android built, iOS prepared, Windows not possible)

The widget creator: a widget on the phone's home screen showing today at a glance, plus a settings
page in the app that chooses what it shows and how it looks. This page is the per-platform answer,
with the evidence for each one, then how the Android widget works and how to check it.

Short version:

| Platform       | Home-screen widget                                                                                                           | Verdict here                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **Android**    | Real, shipped in this change: native `AppWidgetProvider` + `RemoteViews`, its own refresh schedule, a config page in the app | **Built.** Needs a device to prove (no Android build on the Linux lane).        |
| **iOS**        | Real, but requires a WidgetKit **Widget Extension target** inside an Xcode project and an **App Group**                      | **Source written, unbuilt, unverified.** This repo has no Xcode project at all. |
| **Windows 11** | Real, but requires an **MSIX-packaged** app plus the **Windows App SDK** widget provider                                     | **Not possible for this app today.** It ships an NSIS installer, not MSIX.      |

## Why each one lands where it does

### Android — native Kotlin, and Tauri gives none of it

A home-screen widget is not a view the app draws: it is a `RemoteViews` tree that the **launcher**
inflates in its own process, described by an `AppWidgetProvider` (a `BroadcastReceiver`) declared in
the manifest with an `appwidget-provider` metadata XML
([App widgets overview](https://developer.android.com/develop/ui/views/appwidgets/overview)).
Tauri exposes a webview; there is no plugin, JS API or Rust API in Tauri 2 that can register an
app widget, and `RemoteViews` only accepts a fixed set of platform views (LinearLayout, TextView,
ImageView…) — no Compose, no web content. So this is Kotlin work inside the generated Android
project, next to the existing `MaxFocusAndroidPlugin` and `MaxUpdatePlugin`.

Two platform facts shaped the design:

- `updatePeriodMillis` **cannot be shorter than 30 minutes**, and `0` disables it entirely
  ([Create an advanced widget](https://developer.android.com/develop/ui/views/appwidgets/advanced)).
  The learner picks a cadence (15/30/60/180 minutes), so the schedule is an
  `AlarmManager.setInexactRepeating` alarm (`StudyWidgetScheduler.kt`) and `updatePeriodMillis` is
  `0`. Inexact on purpose: a home-screen widget does not justify an exact alarm or its permission.
- Android's own "configure" hook is a **configuration Activity** launched by the launcher
  ([Enable users to configure app widgets](https://developer.android.com/develop/ui/views/appwidgets/configuration)).
  The config here lives in the app's settings page instead, because that is what was asked for and
  because it can show a live preview and the learner's real numbers. The consequence, stated
  plainly: the launcher will not offer "Reconfigure" on this widget. A widget placed before anyone
  opens the settings page renders the defaults, and a widget with every row turned off says so in
  words.

### iOS — a Widget Extension target and an App Group, and neither exists here

An iOS widget is a **WidgetKit** extension: a separate target in the Xcode project, built with
SwiftUI, reading shared data through an **App Group** container, because an extension cannot read
the app's own storage
([Creating a widget extension](https://developer.apple.com/documentation/widgetkit/creating-a-widget-extension),
[App Groups entitlement](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.security.application-groups)).

This repository has **no Xcode project**: `apps/native/src-tauri/gen/` contains `android` only, so
there is no iOS app to attach an extension to. The iOS source is therefore prepared and marked
unverified in [`apps/native/widgets/ios/`](../../apps/native/widgets/ios/README.md) — the extension
(`LearningHubWidget.swift`, `LearningHubWidgetsBundle.swift`), the shared-container reader/writer
(`WidgetSnapshot.swift`) and the app-side bridge (`WidgetBridgePlugin.swift`). The README lists the
exact steps a person with a Mac must take: `tauri ios init`, add the Widget Extension target, enable
`group.dev.learninghub.app` on both targets, register the plugin in Rust, build on a device.

**Nothing about iOS is claimed to work.** It has not been compiled once.

### Windows 11 — needs MSIX, and this app ships NSIS

The Windows 11 widget board is fed by a **widget provider** that implements `IWidgetProvider` from
the **Windows App SDK**, and it only works when the app is **packaged as MSIX**: Microsoft's own
walkthrough registers the provider through an MSIX package manifest and adds a Windows Application
Packaging Project to the solution
([Implement a widget provider](https://learn.microsoft.com/en-us/windows/apps/develop/widgets/implement-widget-provider-cs)).

This app is a Tauri 2 app whose Windows bundle target is **`nsis`** and nothing else
(`apps/native/src-tauri/tauri.conf.json`: `"targets": ["nsis"]`), installed per-user, updated by the
NSIS updater. Tauri does not produce MSIX packages, and an unpackaged app cannot register a widget
provider with the board. So on Windows there is nothing to build today, and the settings page says
exactly that instead of offering a switch that does nothing.

What Windows would take, if it is ever wanted:

1. An MSIX packaging pipeline (MSIX Packaging Tool or a Windows Application Packaging Project around
   the built app) — this changes the install and update story, not just the widget.
2. A C#/C++ widget provider DLL implementing `IWidgetProvider`, packaged inside that MSIX, with its
   COM/`uap:Extension` registration in `Package.appxmanifest`.
3. A Windows build machine to produce and sign both. None of that exists in this repo today.

## How the Android widget works

```
apps/web (React)                          Tauri shell (Android)              Launcher
─────────────────                         ─────────────────────              ────────
Settings → Home screen widgets
  │ save  ──invoke widget_save_config──►  widget.rs ─► StudyWidgetPlugin
  │                                            │            │ write config
  │                                            │            ▼
  │                                            │     SharedPreferences ◄──┐
Dashboard snapshot publisher                   │            │             │
  │ publish ─invoke widget_publish─────►       │      repaint ──────────┐ │
                                               │                        ▼ │
                                     StudyWidgetProvider.onUpdate  RemoteViews
                                               ▲                        │
                                     AlarmManager (learner's cadence)   ▼
                                     BOOT_COMPLETED / update / clock ─► widget on
                                                                       the home screen
```

- **Data**: the app publishes a flat snapshot of the dashboard (due count, reviews today, streak,
  XP today, focus minutes, the first agenda row) whenever the dashboard query returns something new
  and on every foreground (`WidgetSnapshotPublisher`). The widget never queries the app's database:
  that database is sqlite-wasm in the webview's OPFS, unreachable from the launcher's process.
- **Config**: rows (up to 3 of reviews due / streak and XP / next up / focus today), accent (5
  presets), theme (system/dark/light), density (compact/comfortable), refresh cadence. Stored in
  SharedPreferences on the device — a widget belongs to one phone's launcher, so it is not an
  account-level setting.
- **Refresh**: `StudyWidgetScheduler` re-arms an inexact repeating alarm at the chosen cadence;
  `StudyWidgetRefreshReceiver` repaints and re-arms after a reboot, an app update, or a clock or
  timezone change.
- **Honest degradation** (`StudyWidgetModel.kt`, unit-tested): no snapshot at all → "Open Learning
  HUB to sync"; every row turned off → "Choose what to show…"; a section the dashboard could not
  read → a dash and "Could not load", never a zero; a snapshot older than 24 hours → the rows stay
  with "Last synced …" underneath.
- **Language**: the widget's words are Android resources in `values/` and `values-ar/`, so it
  follows the **device** language. It cannot see the app's stored locale (it is drawn outside the
  webview), and a widget in the wrong script reads as broken.

### Files

| What                                        | Where                                                                              |
| ------------------------------------------- | ---------------------------------------------------------------------------------- |
| Layout logic, pure and unit-tested          | `gen/android/app/src/main/java/dev/learninghub/app/StudyWidgetModel.kt`            |
| Config + snapshot storage                   | `…/StudyWidgetStore.kt`                                                            |
| `RemoteViews` painting, colours, tap target | `…/StudyWidgetRenderer.kt`                                                         |
| The provider                                | `…/StudyWidgetProvider.kt`                                                         |
| Refresh cadence                             | `…/StudyWidgetScheduler.kt`                                                        |
| Reboot / update / clock receiver            | `…/StudyWidgetRefreshReceiver.kt`                                                  |
| Tauri bridge (Kotlin)                       | `…/StudyWidgetPlugin.kt`                                                           |
| Tauri bridge (Rust)                         | `apps/native/src-tauri/src/widget.rs`                                              |
| Layout, drawables, provider XML, strings    | `gen/android/app/src/main/res/{layout,drawable,xml,values,values-ar}`              |
| Web bridge                                  | `apps/web/src/platform/widgets.ts`                                                 |
| Config model + snapshot shaping             | `apps/web/src/platform/widget-config.ts`, `widget-snapshot.ts`                     |
| Settings page (the creator)                 | `apps/web/app/settings/widgets/page.tsx`, `src/components/WidgetSettingsPanel.tsx` |
| Snapshot publisher                          | `src/components/WidgetSnapshotPublisher.tsx`                                       |
| iOS (unverified)                            | `apps/native/widgets/ios/`                                                         |

## Add a widget and check it

1. Build and install the Android app (`npm run android:build`, or the APK from a release). This
   change has **not** been built here: the lane has no Android SDK, so the first real build is on a
   machine with one.
2. Open the app once so a snapshot is published. Open **Settings → Home screen widgets**, pick the
   rows and the look, tap **Save**. The preview shows the numbers the widget will show.
3. Tap **Add to home screen** (Android 8+; the launcher asks where to put it), or long-press the home
   screen → Widgets → Learning HUB → Today.
4. Check the four honest states:
   - rows match the Today page;
   - turn every row off in the settings page → the widget says "Choose what to show…", not blank;
   - reboot the phone → the widget still shows its numbers and keeps refreshing;
   - leave the app unopened for a day → the widget says "Last synced …" instead of pretending.
5. Resize the widget: three rows at the top, fewer when the cell is short.

## What only a device can prove

- That the widget appears in the launcher's picker and renders at all (no emulator here).
- The alarm actually firing at the chosen cadence on a Doze-managed device (Android batches inexact
  alarms; the widget may repaint less often than asked on a phone that is asleep, which is why the
  last-synced label exists).
- The Arabic widget strings in a right-to-left launcher.
- Light and dark launchers, and a launcher that does not support `requestPinAppWidget` (the button
  then says to add it from the home screen).
