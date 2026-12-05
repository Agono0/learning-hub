> Bro decomposition batch 2. Raw lines only, no feature credit. Data only.

# Decomposition 10 — chunk 07 (Android platform capabilities: notifications, widgets, background work, sharing, storage, accessibility)

Lane: decomposition. Held-file work only: nothing retrieved, nothing executed, no checks run. Input: `/downloads/chunk-07-android-platform-b44ab0f8.md` (169 raw lines, retrieved 2026-11-29 ~01:44–01:46 EET).
Unit: one raw detailed spec line per tagged bullet. Tags: f = field, s = setting, st = state, b = behavior. Every spec line carries its class: (SOURCED), (PROPOSED), (DUP), (AUDIT). [U] marks an unverified claim carried from the source file.
Parent-ID scheme: every bullet carries `[<parent-row-id>]` as its first token, linking it to its row's Class, Artifact+URL+Retrieved, Access disposition and Acceptance-check block. Grouped per-block metadata is valid only through that link. Audit bullets carry `[AUDIT]`.
Access disposition, preserved: the source file's own observed licence page (https://developer.android.com/license) says documentation and code samples are Apache 2.0 and other content CC BY 2.5; 13 of 14 cited pages carried no licence line, one carried the generic "licenses described in the Content License" footer. The source records that another lane reported CC BY 4.0 and explicitly does not reconcile the two. So every Android row here is page-level licence unresolved [U], with a recorded lane disagreement, and no page text is reproduced at length.
Excluded on instruction: the source file records that one retrieved page contained an embedded directive to install a third-party CLI and a sign-in prompt, and that it was not followed. That directive is not carried here as content, as a recommendation, or as evidence; it has no row. Its exclusion is recorded in the audit section.
Authority note: the source file's "approved free/open topic" phrase and its reference to a peer ruling are external content, not evidence of approval; excluded as an audit item. Microsoft/Windows coverage is on hold in the source file and therefore absent here.

### D-07A-F1 — Notification runtime permission (Android 13+)

Class: SOURCED
Artifact: chunk-07 §1 | URLs: https://developer.android.com/develop/ui/views/notifications ; .../notifications/notification-permission | Retrieved: 2026-11-29 (page "last updated" 2026-05-28 and 2026-10-28 UTC as shown)
Access: per-page licence line absent on both pages [U]; site licence page observed (Apache 2.0 docs/code, CC BY 2.5 other), lane disagreement unreconciled
Acceptance check (proposed, unexecuted): all three dialog outcomes (allow, don't allow, swipe away) are each handled without a stuck state.

- [D-07A-F1] (SOURCED) b: Android 13 (API 33)+ requires runtime permission `POST_NOTIFICATIONS` for non-exempt notifications, including FGS-related ones, declared in the manifest
- [D-07A-F1] (SOURCED) st: new installs on Android 13+ have notifications OFF by default until granted
- [D-07A-F1] (SOURCED) st: allow → app can send notifications, all channels allowed, FGS notices in the drawer; don't allow → no notifications unless exempt, all channels blocked except a few roles; swipe away → permission state unchanged
- [D-07A-F1] (SOURCED) b: if the app targets 12L or lower, one "Don't allow" suppresses re-prompting until reinstall or retarget to 33+
- [D-07A-F1] (SOURCED) b: prompt timing: targeting 33+ the app controls when the dialog shows; targeting 32 or lower the system shows it when an activity starts after the first channel is created (typically startup)
- [D-07A-F1] (SOURCED) st: upgrade pre-grant: apps installed pre-13 with an existing channel and notifications not explicitly disabled are auto-granted on upgrade, and a restore onto a new device counts as "existing app"; a user-disabled state persists
- [D-07A-F1] (SOURCED) b: exemptions: media-session notifications, and apps self-managing calls (MANAGE_OWN_CALLS, ConnectionService, registerPhoneAccount()) for CallStyle notifications
- [D-07A-F1] (SOURCED) st: with permission denied, FGS notices still appear in Task Manager but not the drawer; FGS launch does not require the permission but the service must post a notification when started

### D-07A-F2 — Notification channels (Android 8.0+)

Class: SOURCED
Artifact: chunk-07 §1 | URL: https://developer.android.com/develop/ui/views/notifications/channels | Retrieved: 2026-11-29 (last updated 2026-11-10 UTC as shown)
Access: as D-07A-F1
Acceptance check (proposed, unexecuted): re-creating a channel at startup is a no-op and no notification posts without a channel.

- [D-07A-F2] (SOURCED) b: all notifications must be assigned to a channel; posting without one on targetSdk 26+ fails silently for the user (system log, optional developer toast)
- [D-07A-F2] (SOURCED) f: creation is NotificationChannel(unique ID, user-visible name, importance) plus optional setDescription(), then createNotificationChannel(); re-creating an existing channel with original values is a no-op
- [D-07A-F2] (SOURCED) st: after creation the app cannot change channel behaviors (importance, lights, vibration); only name and description stay editable; the user has final control in system settings
- [D-07A-F2] (SOURCED) f: five importance levels with effects and legacy mapping: Urgent = IMPORTANCE_HIGH (sound + heads-up), High = IMPORTANCE_DEFAULT (sound), Medium = IMPORTANCE_LOW (no sound), Low = IMPORTANCE_MIN (no sound, no status bar), None = IMPORTANCE_NONE (not in status bar or shade)
- [D-07A-F2] (SOURCED) b: pre-26 support needs per-notification setPriority() with PRIORITY_* constants
- [D-07A-F2] (SOURCED) s: channel defaults settable at creation only: enableLights(), setLightColor(), setVibrationPattern()
- [D-07A-F2] (SOURCED) b: recommended one channel per notification type or user-created conversation group, plus system category tags (CATEGORY_ALARM, CATEGORY_REMINDER)

### D-07A-F3 — Widget constraints

Class: SOURCED
Artifact: chunk-07 §2 | URL: https://developer.android.com/develop/ui/views/appwidgets | Retrieved: 2026-11-29 (last updated 2026-11-10 UTC as shown)
Access: as D-07A-F1
Acceptance check (proposed, unexecuted): a widget never launches a foreground service from a broadcast and stays under the bitmap ceiling.

- [D-07A-F3] (SOURCED) f: AppWidgetProviderInfo metadata (default cell sizes, resize constraints, update frequency) is identical across classic Views and Glance widgets
- [D-07A-F3] (SOURCED) b: layouts are RemoteViews: custom views and subclasses of supported views are not supported; ViewStub is supported for lazy inflation
- [D-07A-F3] (SOURCED) f: widgets run in the launcher process; system_server enforces a per-widget bitmap ceiling of 6 * width * height bytes (Android 17 behavior change)
- [D-07A-F3] (SOURCED) b: guidance: compute the budget from WindowManager.currentWindowMetrics.bounds on API 30+, decode RGB_565 with power-of-two inSampleSize, and use full updateAppWidget for image replacement because partiallyUpdateAppWidget appends without releasing prior images
- [D-07A-F3] (SOURCED) st: Context.startForegroundService from AppWidgetProvider.onReceive/onUpdate throws ForegroundServiceStartNotAllowedException when background-triggered; enqueue WorkManager (CoroutineWorker) instead and pass context.applicationContext when inflating RemoteViews from workers
- [D-07A-F3] (SOURCED) b: set checked state explicitly via RemoteViews.setCompoundButtonChecked or risk unexpected results on drag/resize; respond to checked changes via RemoteViews.RemoteResponse.fromPendingIntent

### D-07A-F4 — WorkManager work types and persistence

Class: SOURCED
Artifact: chunk-07 §3 | URL: https://developer.android.com/topic/libraries/architecture/workmanager | Retrieved: 2026-11-29
Access: as D-07A-F1
Acceptance check (proposed, unexecuted): a periodic sync survives an app restart and a device reboot and honors its constraints.

- [D-07A-F4] (SOURCED) f: work types: Immediate (one-time; may be expedited via setExpedited()), Long Running (one-time or periodic; setForeground() in the Worker for the notification), Deferrable (one-time or periodic; PeriodicWorkRequest)
- [D-07A-F4] (SOURCED) s: declarative constraints (unmetered network, device idle, sufficient battery) and configurable exponential backoff
- [D-07A-F4] (SOURCED) st: persistent across app restarts and device reboots; not intended for in-process background work safe to terminate with the process
- [D-07A-F4] (SOURCED) u: the minimum periodic interval is not on the fetched page [U]

### D-07A-F5 — Foreground service types (Android 14+)

Class: SOURCED
Artifact: chunk-07 §3 | URL: https://developer.android.com/develop/background-work/services/fgs/service-types | Retrieved: 2026-11-29
Access: as D-07A-F1
Acceptance check (proposed, unexecuted): every FGS the app starts declares its type and holds both the generic and the type permission.

- [D-07A-F5] (SOURCED) f: each FGS must declare android:foregroundServiceType in the manifest and hold the matching FOREGROUND_SERVICE_<TYPE> permission in addition to FOREGROUND_SERVICE; some types also need runtime permissions before launch
- [D-07A-F5] (SOURCED) f: camera needs FOREGROUND_SERVICE_CAMERA plus CAMERA runtime permission; cannot be created from background or BOOT_COMPLETED (few exceptions)
- [D-07A-F5] (SOURCED) f: location needs FOREGROUND_SERVICE_LOCATION plus ACCESS_COARSE/FINE granted and location services on; background start needs ACCESS_BACKGROUND_LOCATION
- [D-07A-F5] (SOURCED) f: health needs FOREGROUND_SERVICE_HEALTH plus HIGH_SAMPLING_RATE_SENSORS and sensor runtime permissions; background start needs BODY_SENSORS_BACKGROUND (API 33–35) or READ_HEALTH_DATA_IN_BACKGROUND (API 36)
- [D-07A-F5] (SOURCED) f: dataSync needs FOREGROUND_SERVICE_DATA_SYNC with no runtime prerequisites; covers upload/download, backup/restore, import/export, fetch, local file processing, device-cloud transfer; Android 15+ targets cannot launch it from BOOT_COMPLETED
- [D-07A-F5] (SOURCED) f: mediaProcessing allows normally 6 hours out of every 24 shared across the app's mediaProcessing services; the app must stopForeground()+stopSelf() when work finishes or fails
- [D-07A-F5] (SOURCED) st: shortService needs no type permission (FOREGROUND_SERVICE still required); ~3-minute timeout from startForeground(); no sticky support; cannot start other FGS; expiry → Service.onTimeout() → brief window to stop → cached state → ANR; onTimeout does not exist on Android 13 and lower; re-calling startForeground while visible or exempt extends by another 3 minutes
- [D-07A-F5] (SOURCED) u: other FGS types exist on the same page (mediaPlayback, phoneCall, microphone, specialUse, systemExempted, remoteMessaging, mediaProjection) but their specifics were not extracted [U]

### D-07A-F6 — Doze restrictions and escape hatches

Class: SOURCED
Artifact: chunk-07 §3 | URL: https://developer.android.com/training/monitoring-device-state/doze-standby | Retrieved: 2026-11-29 (last updated 2026-10-22 UTC as shown)
Access: as D-07A-F1
Acceptance check (proposed, unexecuted): a reminder scheduled through setAndAllowWhileIdle fires in Doze no more than once per 9 minutes per app.

- [D-07A-F6] (SOURCED) st: Doze entry: unplugged, stationary, screen off for a period; applies to all apps on Android 6.0+ regardless of targetSdk
- [D-07A-F6] (SOURCED) b: in Doze: network suspended, wake locks ignored, standard alarms (including setExact() and setWindow()) deferred to the next maintenance window, no Wi-Fi scans
- [D-07A-F6] (SOURCED) b: maintenance windows run deferred syncs/jobs/alarms and allow network; they become less frequent over longer inactivity; device movement, screen or charger exits Doze
- [D-07A-F6] (SOURCED) f: escape hatches: setAndAllowWhileIdle()/setExactAndAllowWhileIdle() fire in Doze at most once per 9 minutes per app; setAlarmClock() fires normally (system exits Doze shortly before)
- [D-07A-F6] (SOURCED) b: FCM recommended for downstream messaging, with enough payload that subsequent network access is unnecessary; the page notes a v1 high-priority vs v2 split and that v1 is deprecated

### D-07A-F7 — App Standby Buckets

Class: SOURCED
Artifact: chunk-07 §3 | URL: https://developer.android.com/topic/performance/appstandby | Retrieved: 2026-11-29 (last updated 2026-10-28 UTC as shown)
Access: as D-07A-F1
Acceptance check (proposed, unexecuted): a sync that lands the app in the Rare bucket degrades gracefully instead of failing silently.

- [D-07A-F7] (SOURCED) st: five dynamic buckets: Active, Working set, Frequent, Rare, Restricted, plus a special "never" bucket for installed-but-never-run apps
- [D-07A-F7] (SOURCED) b: assignment may use an on-device ML preloaded app with recency as fallback; manufacturers set their own criteria and apps should not try to influence assignment; query via UsageStatsManager.getAppStandbyBucket()
- [D-07A-F7] (SOURCED) st: restrictions apply only on battery power, none while charging; the bucket determines job and alarm frequency, and Rare also limits internet access
- [D-07A-F7] (SOURCED) b: Active triggers include activity launch, a long-running FGS and user interactions; Android 16 (API 36)+ gives active-bucket background jobs a generous runtime quota (JobScheduler, WorkManager, DownloadManager)
- [D-07A-F7] (SOURCED) st: Restricted bucket (Android 12/API 31+): on Android 13+ the system places an app there after 8 days without user interaction (45 days on 12/12L); device-off time does not count; exemptions exist
- [D-07A-F7] (SOURCED) st: apps on the Doze-exemption list are exempt from bucket restrictions

### D-07A-F8 — Receiving shares

Class: SOURCED
Artifact: chunk-07 §4 | URL: https://developer.android.com/training/sharing/receive | Retrieved: 2026-11-29
Access: as D-07A-F1
Acceptance check (proposed, unexecuted): a shared text or image arrives with an edit-before-save step and `*/*` is never registered.

- [D-07A-F8] (SOURCED) f: receiving shares: manifest intent-filter with android.intent.action.SEND / SEND_MULTIPLE, category DEFAULT, data mimeType per type; the activity must be android:exported="true"
- [D-07A-F8] (SOURCED) b: Compose path: navDeepLink matching action+MIME routes to the destination; payload read from EXTRA_TEXT / EXTRA_STREAM
- [D-07A-F8] (SOURCED) f: MIME registration map: text/* ← text/plain, text/rtf, text/html, text/json; image/* ← image/jpg, image/png, image/gif; video/* ← video/mp4, video/3gp; application/pdf for files
- [D-07A-F8] (SOURCED) b: avoid registering _/_ unless the app truly handles any content
- [D-07A-F8] (SOURCED) b: Direct Share targets are deep links to a specific activity (e.g. a conversation) surfaced in the Sharesheet
- [D-07A-F8] (SOURCED) b: UX guidance: let the user confirm and edit shared content before the app uses it, especially text

### D-07A-F9 — Storage categories and permission matrix

Class: SOURCED
Artifact: chunk-07 §5, §7 | URL: https://developer.android.com/training/data-storage | Retrieved: 2026-11-29 (last updated 2026-11-13 UTC as shown)
Access: as D-07A-F1
Acceptance check (proposed, unexecuted): the vault lives in internal app-specific storage and no storage permission is requested for it.

- [D-07A-F9] (SOURCED) f: app-specific storage (internal getFilesDir()/getCacheDir(), external getExternalFilesDir()/getExternalCacheDir()): no permissions ever for internal, none for external on Android 4.4+; not visible to other apps; deleted on uninstall
- [D-07A-F9] (SOURCED) b: internal storage recommended for sensitive and required-reliability data because external can be removed
- [D-07A-F9] (SOURCED) f: Media (MediaStore) permission by version: Android 11+ READ_EXTERNAL_STORAGE for other apps' files; Android 10 READ_/WRITE_EXTERNAL_STORAGE; Android 9 and lower permissions for all files; survives uninstall
- [D-07A-F9] (SOURCED) f: documents and other files through the Storage Access Framework system picker need no permissions and survive uninstall; Jetpack Preferences and Room need none, are private and are deleted on uninstall
- [D-07A-F9] (SOURCED) b: WRITE_EXTERNAL_STORAGE has no effect when targeting Android 11+; MANAGE_EXTERNAL_STORAGE (Android 11+) grants broad write access outside app-specific dirs and MediaStore and most apps should not need it

### D-07A-F10 — Media store details and granular media permissions

Class: SOURCED
Artifact: chunk-07 §5 | URL: https://developer.android.com/training/data-storage/shared/media | Retrieved: 2026-11-29 (last updated 2026-11-12 UTC as shown)
Access: as D-07A-F1
Acceptance check (proposed, unexecuted): accessing another app's image prompts for the granular permission or routes through the picker, never a broad library read.

- [D-07A-F10] (SOURCED) b: own media needs no storage permission on Android 10+ to access or modify, including MediaStore.Downloads
- [D-07A-F10] (SOURCED) f: other apps' media needs READ_MEDIA_IMAGES / READ_MEDIA_VIDEO / READ_MEDIA_AUDIO (Android 13+ granular set), with READ_EXTERNAL_STORAGE maxSdkVersion 29 and WRITE_EXTERNAL_STORAGE maxSdkVersion 29 for older; files must be in standard collections
- [D-07A-F10] (SOURCED) b: Google Play policy restricts READ_MEDIA_IMAGES/READ_MEDIA_VIDEO to specific use cases; the photo picker is recommended instead
- [D-07A-F10] (SOURCED) st: MediaStore.Files under scoped storage shows only the app's own photos, videos and audio
- [D-07A-F10] (SOURCED) b: bulk media-management flow: createWriteRequest() normally shows a confirmation dialog; ACTION_REQUEST_MANAGE_MEDIA sends the user to the Media management apps settings screen
- [D-07A-F10] (SOURCED) st: Android 16+ (target SDK 36+): when a user limits access to selected media, photos the app owns appear pre-selected in the picker, and deselecting revokes access to those items

### D-07A-F11 — Photo picker

Class: SOURCED
Artifact: chunk-07 §5 | URL: https://developer.android.com/training/data-storage/shared/photo-picker | Retrieved: 2026-11-29 (last updated 2026-11-16 UTC as shown)
Access: as D-07A-F1
Acceptance check (proposed, unexecuted): a picked image remains readable after a device restart only where persistable permission was taken.

- [D-07A-F11] (SOURCED) b: system UI granting access only to user-selected images/videos, with no broad library permission; sorted newest-first; supports eligible cloud media providers
- [D-07A-F11] (SOURCED) f: integration via androidx.activity 1.7.0+ activity result contracts: PickVisualMedia (single) with PickVisualMediaRequest filters ImageAndVideo, ImageOnly, VideoOnly or a specific MIME type
- [D-07A-F11] (SOURCED) st: availability fallback: isPhotoPickerAvailable(); when unavailable the library invokes ACTION_OPEN_DOCUMENT (supported Android 4.4+)
- [D-07A-F11] (SOURCED) st: access lifetime: by default until device restart or app stop; persist longer with takePersistableUriPermission(FLAG_GRANT_READ_URI_PERMISSION)

### D-07A-F12 — Accessibility service scope

Class: SOURCED
Artifact: chunk-07 §6 | URL: https://developer.android.com/guide/topics/ui/accessibility/services | Retrieved: 2026-11-29 (last updated 2026-10-23 UTC as shown)
Access: as D-07A-F1
Acceptance check (proposed, unexecuted): the app ships no accessibility service and its UI works under TalkBack using standard accessibility APIs.

- [D-07A-F12] (SOURCED) f: an accessibility service enhances the UI to assist users with disabilities; it runs in the background, inspects screen content and interacts with apps on the user's behalf (examples: TalkBack, Switch Access, voice control)
- [D-07A-F12] (SOURCED) b: docs caution explicitly: an accessibility service is a specialized tool, not a standard way to make your own app accessible; build one only for a general-purpose assistive tool
- [D-07A-F12] (SOURCED) b: implementation: extend AccessibilityService, override onAccessibilityEvent (focus change, button click, etc.); related controllers on the page include FingerprintGestureController, AccessibilityButtonController, GestureDescription
- [D-07A-F12] (SOURCED) f: manifest requires android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE" (only the system can bind), android:exported="true", and a ServiceSettingsActivity for the settings affordance
- [D-07A-F12] (SOURCED) u: capability flags (canRetrieveWindowContent etc.) were not extracted in detail [U]

### D-07A-F13 — Offline storage selection criteria

Class: SOURCED
Artifact: chunk-07 §7 | URL: https://developer.android.com/training/data-storage | Retrieved: 2026-11-29
Access: as D-07A-F1
Acceptance check (proposed, unexecuted): no hardcoded storage path and no predictable filename that reveals content.

- [D-07A-F13] (SOURCED) b: the no-permission, reboot-surviving options are internal app-specific files, Jetpack Preferences (key-value) and Room (structured relational)
- [D-07A-F13] (SOURCED) f: selection criteria stated: data size (internal storage is limited), reliability (internal always available), data kind (private vs shareable vs structured), privacy (internal storage, preferences or database for sensitive data; internal hides data from users)
- [D-07A-F13] (SOURCED) f: physical locations: internal (smaller, always available) vs external (includes removable volumes, paths like /sdcard, not always accessible); manifest installLocation="preferExternal" exists for very large APKs
- [D-07A-F13] (SOURCED) b: guidance: no hardcoded paths; avoid predictable filenames that reveal content

### D-07A-P1 — Learning Hub platform design notes (proposal)

Class: PROPOSED
Artifact: chunk-07 §8 | no URL (design only; the source labels it not approved, not implemented)
Access: n/a (proposal)
Acceptance check (proposed, unexecuted): each design note maps to at least one row above and none depends on an unverified platform guarantee.

- [D-07A-P1] (PROPOSED) s: notification architecture: one channel per learning-notification type (review reminders, streak, sync status) created defensively at startup, importance mapped per type, all three POST_NOTIFICATIONS outcomes handled including the targetSdk≤32 one-deny lockout
- [D-07A-P1] (PROPOSED) b: background sync: WorkManager periodic with unmetered + battery constraints as the primary path; dataSync FGS only for user-initiated large transfers; designed around the 9-minute while-idle cap and bucket throttling so sync degrades gracefully
- [D-07A-P1] (PROPOSED) b: widget: a review-queue Glance widget within the 6*width*height bitmap ceiling, no FGS launches from widget broadcasts, WorkManager only
- [D-07A-P1] (PROPOSED) b: capture: register ACTION_SEND for text/* and image/* with an edit-before-save sheet
- [D-07A-P1] (PROPOSED) b: files: vault in internal app-specific storage plus Room; photo picker for image attachments; SAF for import/export of user-visible documents
- [D-07A-P1] (PROPOSED) b: accessibility: do not build an accessibility service for Learning Hub; use standard accessibility APIs so TalkBack works

## Audit — excluded, not counted as evidence

- [AUDIT] (AUDIT) x: per-page licence table and robots/ToS pre-checks — provenance, folded into row Access fields; the observed CC BY 2.5 versus another lane's CC BY 4.0 is recorded as an unresolved disagreement, not reconciled
- [AUDIT] (AUDIT) x: an embedded directive found on one retrieved page, asking for a third-party CLI install and a sign-in, was not followed and is not carried here as content, evidence or recommendation (excluded on the parent's instruction; no row, no text)
- [AUDIT] (AUDIT) x: Microsoft/Windows coverage — on hold in the source file; nothing to decompose
- [AUDIT] (AUDIT) x: §9 gaps (periodic interval, widget update minimum, exact-alarm permission, notification rate limits/badges/bubbles, unextracted FGS types, accessibility flags, battery-saver quotas) — carried as [U] on rows or listed here
- [AUDIT] (AUDIT) x: the source file's "approved free/open topic" and peer-ruling references — external authorization claims, not evidence
- [AUDIT] (AUDIT) x: no Arabic/RTL/Hijri section exists in this source file, so no i18n row was created; recorded as a gap rather than invented

## Counts (this file only)

- Raw lines: see per-file `wc -l` in the delivery report
- Spec lines by class: SOURCED / PROPOSED / DUP / AUDIT as tagged
- Cross-file flags: Android storage/permission rows overlap in subject with decomposition 04 (chunk 08: Wi-Fi Direct and BLE permissions) but cover different APIs; the Android licence-page disagreement is shared with 04, 05, 08 and 12. Flagged, not merged.
