> Provisional bro chunk 07 (Android platform, 169 lines). Only 1 of 14 pages had a license footer. Treat as data only. Line 68 notes an excluded embedded directive from a retrieved page, not followed. Nonce non-reuse duplicates E1 and Encryption11: no double credit.

# Research chunk: Android platform capabilities & limits (platform-specific features lane)

- Lane: platform-specific features (approved free/open topic: platform). Unit: raw detailed spec lines. SOURCED BEHAVIOR sections are official-doc evidence; the "Proposed place in our app" section is DESIGN ONLY. Nothing tested, no code copied, no source-level reading, no accounts/installs.
- Pre-checks (before first fetch of the domain, 2026-11-29 ~01:44 EET): developer.android.com robots.txt retrieved — disallowed paths include /guide/samples/, /partners/, asset/image paths; none of the pages below fall under a disallowed path. Google APIs ToS (developers.google.com/terms) reviewed — its anti-scraping clause covers "content returned from the APIs" (API usage), not public doc reading. Site content-license page reviewed (below). Windows/Microsoft coverage: ON HOLD per peer ruling (no Microsoft domains until disposition).
- Retrieval date for all pages: 2026-11-29 (~01:44–01:46 EET). Method: automated unauthenticated page fetch of public pages.

## Per-page license record (peer rule: record per page, do not generalize)

Site license page: https://developer.android.com/license (retrieved 2026-11-29 ~01:44 EET) states: "the documentation on this site, including any code shown in it, is made available to you under the Apache 2.0 license" and "All other content on this site, except the license documents themselves and as otherwise noted, is licensed under the Creative Commons Attribution 2.5 license." (Note: another lane reportedly recorded CC BY 4.0; THIS lane's observed license page says CC BY 2.5 — recorded as observed, not reconciled.)

Per page used, the license line AS SHOWN on the retrieved page and its "Last updated" date:

| #   | Page URL                                                                             | Last updated (as shown)     | License line as shown on page                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------ | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | https://developer.android.com/develop/ui/views/notifications                         | 2026-05-28 UTC              | "Content and code samples on this page are subject to the licenses described in the Content License." (verbatim, only page whose retrieved text included the footer) |
| 2   | https://developer.android.com/develop/ui/views/notifications/notification-permission | 2026-10-28 UTC              | no license line present in retrieved text                                                                                                                            |
| 3   | https://developer.android.com/develop/ui/views/notifications/channels                | 2026-11-10 UTC              | no license line present in retrieved text                                                                                                                            |
| 4   | https://developer.android.com/develop/ui/views/appwidgets                            | 2026-11-10 UTC              | no license line present in retrieved text                                                                                                                            |
| 5   | https://developer.android.com/develop/background-work                                | not shown in retrieved text | no license line present in retrieved text                                                                                                                            |
| 6   | https://developer.android.com/topic/libraries/architecture/workmanager               | not shown in retrieved text | no license line present in retrieved text                                                                                                                            |
| 7   | https://developer.android.com/training/sharing/receive                               | not shown in retrieved text | no license line present in retrieved text                                                                                                                            |
| 8   | https://developer.android.com/training/data-storage                                  | 2026-11-13 UTC              | no license line present in retrieved text                                                                                                                            |
| 9   | https://developer.android.com/guide/topics/ui/accessibility/services                 | 2026-10-23 UTC              | no license line present in retrieved text                                                                                                                            |
| 10  | https://developer.android.com/develop/background-work/services/fgs/service-types     | not shown in retrieved text | no license line present in retrieved text                                                                                                                            |
| 11  | https://developer.android.com/training/monitoring-device-state/doze-standby          | 2026-10-22 UTC              | no license line present in retrieved text                                                                                                                            |
| 12  | https://developer.android.com/training/data-storage/shared/photo-picker              | 2026-11-16 UTC              | no license line present in retrieved text                                                                                                                            |
| 13  | https://developer.android.com/training/data-storage/shared/media                     | 2026-11-12 UTC              | no license line present in retrieved text                                                                                                                            |
| 14  | https://developer.android.com/topic/performance/appstandby                           | 2026-10-28 UTC              | no license line present in retrieved text                                                                                                                            |

Failed fetches (URL guesses, not retried blindly; replaced with search-verified URLs): /develop/background-work/background and /develop/background-work/services/foreground-service both returned not-found.

---

## 1. Notifications (sourced behavior)

Sources: pages 1, 2, 3 above.

### Runtime permission (POST_NOTIFICATIONS)

- Android 13 (API 33)+ requires runtime permission `POST_NOTIFICATIONS` for non-exempt notifications, including FGS-related ones. Declared in manifest.
- New installs on Android 13+: notifications OFF by default until granted.
- Dialog outcomes and resulting states (per-setting/per-state):
  - Allow: app can send notifications; all channels allowed; FGS notifications appear in drawer.
  - Don't allow: app cannot send notifications unless exempt; all channels blocked except a few specific roles. If app targets 12L or lower, one "Don't allow" suppresses re-prompting until reinstall or retarget to 33+.
  - Swipe away (no choice): permission state unchanged.
- Prompt timing by targetSdk: targeting 33+ = app controls when the dialog shows; targeting 32 or lower = system shows it when the app starts an activity after creating its first notification channel (typically startup; in single-activity Compose apps, when MainActivity starts).
- Upgrade pre-grant: apps installed pre-13 with an existing notification channel and notifications not explicitly disabled are auto-granted on device upgrade; a restore-onto-new-device case counts as "existing app" and is also pre-granted. User-disabled state persists through upgrade.
- Exemptions: media-session notifications; apps self-managing phone calls (declares MANAGE_OWN_CALLS, implements ConnectionService, registers via registerPhoneAccount()) for CallStyle notifications. If permission denied, FGS notices still show in Task Manager but not the drawer.
- FGS does not require POST_NOTIFICATIONS to launch, but must include a notification when started (as before).

### Channels (Android 8.0/API 26+)

- All notifications must be assigned to a channel; posting without one on targetSdk 26+ fails silently for the user (no notification, system logs error; optional developer toast warning exists).
- Creation: NotificationChannel(unique ID, user-visible name, importance) + optional setDescription() + createNotificationChannel(); recreating an existing channel with original values is a no-op (safe at app start).
- After creation the APP cannot change channel behaviors (importance, lights, vibration); only name and description remain editable. The user has final control in system settings (UI calls channels "categories").
- Five importance levels with user-visible effects and legacy priority mapping: Urgent = IMPORTANCE_HIGH (sound + heads-up; PRIORITY_HIGH/MAX pre-26), High = IMPORTANCE_DEFAULT (sound; PRIORITY_DEFAULT), Medium = IMPORTANCE_LOW (no sound; PRIORITY_LOW), Low = IMPORTANCE_MIN (no sound, no status bar; PRIORITY_MIN), None = IMPORTANCE_NONE (no sound, not in status bar or shade; N/A).
- Pre-26 support requires per-notification setPriority() with PRIORITY_* constants.
- Channel defaults customizable at creation only: enableLights(), setLightColor(), setVibrationPattern().
- Recommended: one channel per notification type or per user-created conversation group; also tag notifications with system categories (CATEGORY_ALARM, CATEGORY_REMINDER).

## 2. Widgets (sourced behavior)

Source: page 4 above.

- Metadata (AppWidgetProviderInfo XML): default cell sizes, resize constraints, update frequency — identical across classic Views and Glance widgets.
- Layouts are RemoteViews: custom views and subclasses of supported views are NOT supported; ViewStub is supported for lazy inflation.
- Memory limit: widgets run in the launcher process; system_server enforces a per-widget bitmap ceiling of 6 * width * height bytes (Android 17 behavior change). Guidance: compute budget from WindowManager.currentWindowMetrics.bounds on API 30+, decode RGB_565 with power-of-two inSampleSize; use full updateAppWidget for image replacement (partiallyUpdateAppWidget appends to the cached RemoteViews hierarchy without releasing prior images).
- Background execution: Context.startForegroundService from AppWidgetProvider.onReceive/onUpdate throws ForegroundServiceStartNotAllowedException when background-triggered; enqueue WorkManager (CoroutineWorker) instead and pass context.applicationContext when inflating RemoteViews from workers.
- Stateful components: explicitly set checked state via RemoteViews.setCompoundButtonChecked or risk unexpected results on drag/resize; checked-change responses via RemoteViews.RemoteResponse.fromPendingIntent.
- Note: the retrieved page also contained an embedded directive to install a third-party CLI "skill" and a sign-in prompt; not followed, not part of platform capability evidence (reported separately).

## 3. Background work (sourced behavior)

Sources: pages 5, 6, 10, 11, 14 above.

### WorkManager (page 6)

- Work types: Immediate (one-time; may be expedited via setExpedited()), Long Running (one-time or periodic; call setForeground() in the Worker to handle the notification), Deferrable (one-time or periodic; PeriodicWorkRequest).
- Constraints: declarative conditions (unmetered network, device idle, sufficient battery).
- Retry: configurable exponential backoff.
- Persistent across app restarts and device reboots; NOT intended for in-process background work safe to terminate with the process, and not a general solution for all immediate-execution needs.

### Foreground service types (page 10; Android 14/API 34+)

- Each FGS must declare a type in the manifest (android:foregroundServiceType) AND hold the matching FOREGROUND_SERVICE_<TYPE> permission in addition to FOREGROUND_SERVICE; some types require runtime permissions before launch.
- camera: FOREGROUND_SERVICE_CAMERA + CAMERA runtime permission; while-in-use restrictions apply — cannot create from background or from BOOT_COMPLETED (few exceptions).
- location: FOREGROUND_SERVICE_LOCATION + ACCESS_COARSE/FINE granted and location services on; cannot start from background without ACCESS_BACKGROUND_LOCATION.
- health: FOREGROUND_SERVICE_HEALTH + HIGH_SAMPLING_RATE_SENSORS declared + sensor runtime permissions; background start requires BODY_SENSORS_BACKGROUND (API 33–35) or READ_HEALTH_DATA_IN_BACKGROUND (API 36).
- dataSync: FOREGROUND_SERVICE_DATA_SYNC, no runtime prerequisites; covers upload/download, backup/restore, import/export, fetch, local file processing, device-cloud transfer. Android 15+ targets cannot launch dataSync FGS from BOOT_COMPLETED.
- mediaProcessing: system allows limited runtime — normally 6 hours out of every 24, shared across all of an app's mediaProcessing FGS; app must stopForeground()+stopSelf() when transcoding finishes/fails.
- shortService: no type-specific permission (FOREGROUND_SERVICE still required); ~3-minute timeout from startForeground(); no sticky support; cannot start other FGS; timeout expiry → Service.onTimeout() → brief window to stop, then cached state, then ANR (message names FOREGROUND_SERVICE_TYPE_SHORT_SERVICE); onTimeout doesn't exist on Android 13 and lower (no timeout/ANR there); re-calling startForeground while visible or exempt extends by another 3 minutes; otherwise ForegroundServiceStartNotAllowedException.

### Doze (page 11)

- Entry conditions: unplugged, stationary, screen off for a period. Applies to all apps on Android 6.0+ regardless of targetSdk.
- Restrictions in Doze: network access suspended; wake locks ignored; standard AlarmManager alarms (incl. setExact() and setWindow()) deferred to next maintenance window; no Wi-Fi scans.
- Maintenance windows: periodically the system exits Doze briefly to run deferred syncs/jobs/alarms and allow network; windows become less frequent over longer inactivity. Device movement/screen/charger exits Doze.
- Escape hatches: setAndAllowWhileIdle()/setExactAndAllowWhileIdle() fire in Doze but no more than once per 9 minutes per app; setAlarmClock() fires normally (system exits Doze shortly before).
- FCM recommended for downstream messaging; guidance: include sufficient payload so subsequent network access is unnecessary. (Page notes FCM v1 high-priority vs v2 RemoteNotification/BackgroundSync split; v1 deprecated.)

### App Standby Buckets (page 14; Android 9/API 28+)

- Five dynamic buckets: Active, Working set, Frequent, Rare, Restricted, plus a special "never" bucket (installed but never run; severe restrictions). Assignment may use an on-device ML preloaded app; fallback is recency. Manufacturers set their own criteria; apps should not try to influence assignment. Query via UsageStatsManager.getAppStandbyBucket().
- Restrictions apply only on battery power; none while charging. Bucket determines job frequency and alarm frequency; Rare also limits internet access.
- Active bucket triggers: activity launch, long-running FGS, user interactions (e.g., tapping the app's notification). Minimal restrictions; Android 16 (API 36)+ gives active-bucket background jobs a generous runtime quota (JobScheduler, WorkManager, DownloadManager jobs).
- Restricted bucket (added Android 12/API 31, lowest priority): on Android 13+ the system places an app there after 8 days without user interaction (45 days on 12/12L); device-off time doesn't count; exemptions exist.
- Doze-exemption-list apps are exempt from bucket restrictions.

## 4. Share targets (sourced behavior)

Source: page 7 above.

- Receiving shares: manifest intent-filter with android.intent.action.SEND (single) / SEND_MULTIPLE, category DEFAULT, and data mimeType per type; activity must be android:exported="true". Compose Navigation path: navDeepLink matching action+MIME routes to the destination; payload read from EXTRA_TEXT / EXTRA_STREAM.
- MIME registration table (receiver → typical sender types): text/* ← text/plain, text/rtf, text/html, text/json; image/* ← image/jpg, image/png, image/gif; video/* ← video/mp4, video/3gp; application/pdf for files. Caution: avoid registering _/_ unless the app truly handles any content.
- Direct Share targets: deep links to a specific activity (e.g., a conversation), surfaced in the Sharesheet.
- UX guidance: let the user confirm and edit shared content before the app uses it (especially text).

## 5. File access (sourced behavior)

Sources: pages 8, 12, 13 above.

### Storage categories and permission matrix (page 8)

- App-specific storage (internal getFilesDir()/getCacheDir(), external getExternalFilesDir()/getExternalCacheDir()): no permissions ever for internal; none for external on Android 4.4+; not visible to other apps; deleted on uninstall. Internal storage recommended for sensitive data and required-reliability data (external can be removed).
- Media (MediaStore): permission needs by version — Android 11+ READ_EXTERNAL_STORAGE for OTHER apps' files; Android 10 READ_ or WRITE_EXTERNAL_STORAGE; Android 9 and lower: permissions for all files. Other apps can access via READ_EXTERNAL_STORAGE. Survives uninstall.
- Documents and other files: Storage Access Framework (system picker), no permissions; survives uninstall.
- Preferences (Jetpack Preferences): no permissions; private; deleted on uninstall.
- Local database (Room): no permissions; private; deleted on uninstall.
- WRITE_EXTERNAL_STORAGE has no effect when targeting Android 11+ (purpose-based/scoped model). MANAGE_EXTERNAL_STORAGE (Android 11+) grants broad write access outside app-specific dirs and MediaStore; most apps should not need it.

### Media store detail (page 13)

- Own media files: Android 10+ needs no storage permission to access/modify media the app owns (incl. MediaStore.Downloads).
- Other apps' media: declare READ_MEDIA_IMAGES / READ_MEDIA_VIDEO / READ_MEDIA_AUDIO (Android 13+ granular set; READ_EXTERNAL_STORAGE with maxSdkVersion 29 for older; WRITE_EXTERNAL_STORAGE maxSdkVersion 29). Files must be in the standard collections (MediaStore.Images/Video/Audio).
- Google Play policy restricts READ_MEDIA_IMAGES/READ_MEDIA_VIDEO to specific use cases; photo picker recommended instead.
- MediaStore.Files under scoped storage shows only the app's own photos/videos/audio.
- Media-management (bulk edit/delete) flow: createWriteRequest() normally shows a confirmation dialog; ACTION_REQUEST_MANAGE_MEDIA sends the user to the Media management apps settings screen.
- Android 16+ (target SDK 36+): when a user limits access to selected media, photos the app owns appear pre-selected in the picker; deselecting revokes the app's access to those items.

### Photo picker (page 12)

- System UI granting access to ONLY user-selected images/videos (no broad library permission); sorted newest-first; supports eligible cloud media providers.
- Integration: androidx.activity 1.7.0+ activity result contracts — PickVisualMedia (single), with PickVisualMediaRequest filters: ImageAndVideo, ImageOnly, VideoOnly, or a specific MIME type (e.g. GIFs).
- Availability fallback: isPhotoPickerAvailable(); when unavailable the library invokes ACTION_OPEN_DOCUMENT (supported Android 4.4+).
- Access lifetime: by default, granted access lasts until device restart or app stop; persist longer with takePersistableUriPermission(FLAG_GRANT_READ_URI_PERMISSION).

## 6. Accessibility services (sourced behavior)

Source: page 9 above.

- Definition: an app that enhances the UI to assist users with disabilities; runs in the background and communicates with the system to inspect screen content and interact with apps on the user's behalf. Examples: screen readers (TalkBack), Switch Access, voice control.
- Explicit caution in the docs: an accessibility service is a specialized tool, NOT a standard way to make your own app accessible; build one only for a general-purpose assistive tool. (Making an app accessible to services uses standard accessibility APIs.)
- Implementation: extend AccessibilityService; override onAccessibilityEvent (system calls it for configured events: focus change, button click, etc.); related controllers observed on the page include FingerprintGestureController, AccessibilityButtonController, GestureDescription.
- Manifest: declare the service with android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE" (only the system can bind) and android:exported="true"; declare a ServiceSettingsActivity for the settings affordance.

## 7. Offline storage (sourced behavior)

Covered by the storage matrix in section 5 (page 8): the on-device, no-permission, survives-reboot options are internal app-specific files, Jetpack Preferences (key-value), and Room (structured relational). Selection criteria stated on the page: data size (internal storage is limited), reliability needs (internal always available), data kind (private vs shareable vs structured >2 columns), privacy (internal storage, preferences, or database for sensitive data; internal hides data from users). Physical locations: internal (smaller, always available) vs external (includes removable volumes, represented as paths like /sdcard; not always accessible). Manifest installLocation="preferExternal" exists for very large APKs. Guidance: no hardcoded paths; avoid predictable filenames that reveal content.

## 8. Proposed place in our app (DESIGN ONLY — not sourced behavior, not approved, not implemented)

- Learning Hub is a Tauri app; Android gives the tightest capability envelope in this lane. Design notes only:
  - Notification architecture: one channel per learning-notification type (review reminders, streak, sync status) created defensively at startup (no-op re-creation), importance mapped per type; handle all three POST_NOTIFICATIONS dialog outcomes including the swipe-away no-change state and the targetSdk≤32 one-deny lockout.
  - Background sync of the learning database: WorkManager periodic with constraints (unmetered + battery OK) as the primary path; dataSync FGS only for user-initiated large transfers; design around the 9-minute while-idle alarm cap and bucket-based job throttling (rare bucket = strict + limited internet) so sync degrades gracefully.
  - Widget: a review-queue Glance widget; respect the 6*width*height bitmap ceiling; no FGS launches from widget broadcasts — WorkManager only.
  - Capture: register ACTION_SEND for text/* (links, passages) and image/* (page photos) with an edit-before-save sheet, mirroring the docs' confirm-and-edit guidance.
  - Files: keep the vault in internal app-specific storage + Room; use the photo picker (no permission) for image attachments; SAF for import/export of user-visible documents.
  - Accessibility: do NOT build an accessibility service for Learning Hub itself; use standard accessibility APIs so TalkBack works (the docs' own caution).
- No Microsoft/Windows row this chunk: Windows coverage is on hold per peer ruling.

## 9. Gaps

- Exact minimum periodic interval for PeriodicWorkRequest (documented elsewhere as 15 minutes) is NOT on the fetched WorkManager page: [U], not stated here as fact.
- Widget update-frequency minimum (updatePeriodMillis lower bound) not on the fetched widget page: [U].
- Exact alarm permission (SCHEDULE_EXACT_ALARM / USE_EXACT_ALARM) details: mentioned only indirectly via Doze; dedicated page not fetched. [U]
- Notification rate limits / posting caps, badge behavior per launcher, bubbles, conversation notifications: not fetched. [U]
- Full FGS type list: camera, connectedDevice, dataSync, health, location, mediaProcessing, shortService extracted; other types (mediaPlayback, phoneCall, microphone, specialUse, systemExempted, remoteMessaging, mediaProjection) exist on the same page but were not extracted in detail. [U] for their specifics.
- Accessibility service capability flags (canRetrieveWindowContent etc.) not extracted in detail. [U]
- Battery-saver-specific restrictions and the Power management resource limits page (per-bucket numeric quotas): linked but not fetched. [U]
