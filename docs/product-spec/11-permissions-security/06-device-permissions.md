# 11.6 Device permissions

**Status:** reachable - `apps/web/app/permissions/page.tsx` exists and the import graph reaches it; `packages/core/tests/permissions-catalog.test.ts` imports it; not driven in a browser.

The catalog in `packages/core/src/permissions/index.ts` is the only place that says why the app asks for a device capability. It defines `PERMISSION_IDS` (`notifications`, `push`, `exact_alarms`, `battery_optimization`), the statuses `granted`, `denied`, `undetermined`, `manual`, `unsupported`, the decisions `ask_now`, `later`, `never`, a three day prompt throttle (`PROMPT_THROTTLE_MS`), and the helpers `nextPermissionToAsk`, `permissionReadiness`, `mergeSnapshot` and `parsePermissionPrefs`. The UI is `apps/web/src/components/PermissionCenter.tsx` with `apps/web/src/components/PermissionNudge.tsx`, bound through `apps/web/src/lib/use-permissions.ts` and `apps/web/src/platform/permissions.ts`, with the page at `apps/web/app/permissions/page.tsx` and tests in `apps/web/tests/permission-center.test.ts`.

Each entry below adds one capability to that catalog or fixes a rule the catalog has to keep. A capability entry is distinct because its platforms, query path, request path, manual steps and denial impact are different.

### PRM-060 The catalog is the only source of permission copy

- **Parent / sub-features:** children PRM-060.1 (single definition), PRM-060.2 (no copy in screens), PRM-060.3 (test guard)
- **What it does:** Every sentence a person reads about a device permission comes from the catalog entry: title, summary, denial impact, grant steps. A screen may not write its own permission copy.
- **Rules and edge cases:**
  - 1. `PERMISSION_CATALOG` is a `Record<PermissionId, PermissionDef>` and every id has an entry; a missing entry fails the type check.
  - 2. Screens read `title`, `summary` and `deniedImpact` from the catalog; a hard-coded permission sentence in a component fails a lint test that greps for the permission ids outside `permissions/`.
  - 3. `deniedImpact` lists concrete feature names, not scare copy, and each item is a feature that exists.
  - 4. A catalog change bumps a `CATALOG_VERSION` constant so the UI can tell that copy changed.
  - 5. The Permission Center renders the whole catalog, including entries that are `unsupported` on the current platform, with the reason.
- **Data:** catalog constant in `packages/core/src/permissions/index.ts`; no table.
- **API and events:** exported through `@learning-hub/core/permissions`.
- **UI:** `apps/web/src/components/PermissionCenter.tsx` renders rows from the catalog; `apps/web/src/components/PermissionNudge.tsx` renders the single highest-impact ask.
- **Repo placement:** core `packages/core/src/permissions/index.ts`, UI `apps/web/src/components/PermissionCenter.tsx`, test `apps/web/tests/permission-center.test.ts`.
- **Dependencies:** PRM-061, PRM-080.
- **Acceptance:**
  - [x] Every `PermissionId` has a catalog entry.
  - [x] No component hard-codes permission copy.
  - [x] `deniedImpact` names features that exist.
  - [x] Unsupported entries render with a reason.
- **Test plan:** unit (catalog completeness), lint (id usage outside the module), UI (Permission Center snapshot), manual script (open the center on web and on Android).
- **Sources:** our design; the file header of `packages/core/src/permissions/index.ts` states the single-source rule as the first design rule.
- **Baseline:** AS-BUILT. `PERMISSION_CATALOG` is a `Record<PermissionId, PermissionDef>` with an entry per id, `CATALOG_VERSION` is exported (rule 4, now 2) and `apps/web/tests/permission-copy.test.ts` is the guard: it reads the Permission Center and the nudge and fails if either repeats a catalog summary or a denial line, or stops reading the catalog. The Center renders every id, including an unsupported one with its reason. Denial impact lines name the reminder features the catalog also lists in `enables`.
- **Arabic and RTL:** Catalog copy is stored as message keys resolved through the i18n catalog in 13, so the Arabic is authored, not machine translated, and each row's icon sits at the leading edge.

### PRM-061 Adding a capability to the catalog

- **Parent / sub-features:** children PRM-061.1 (required fields), PRM-061.2 (impact ordering), PRM-061.3 (migration of stored prefs)
- **What it does:** Adding a capability is a fixed checklist: id, title, summary, denial impact, platforms, `canQuery`, `canRequest`, grant steps per platform, enabling features and an impact rank.
- **Rules and edge cases:**
  - 1. `impact` is 1 to 4 and the ordering is asserted: a new entry with a duplicate impact is allowed, but the tie-break is catalog order and a test pins the resulting order.
  - 2. `canQuery: false` forces status `manual` and the UI never shows a fake `granted`.
  - 3. `canRequest: false` means the UI shows the manual steps and no request button.
  - 4. `grantSteps` must cover every platform listed in `platforms` and a test fails when one is missing.
  - 5. Stored prefs from before the new id exist without a decision; `parsePermissionPrefs` fills `undetermined` and keeps the other ids.
  - 6. `enables` names features by their spec id, so a dead feature reference is visible in review.
- **Data:** no table; the shape is `PermissionDef` in `packages/core/src/permissions/index.ts`.
- **API and events:** none.
- **UI:** The new entry appears in the Permission Center at the position its impact rank gives it.
- **Repo placement:** core `packages/core/src/permissions/index.ts`, test `packages/core/tests/permissions-catalog.test.ts` (new).
- **Dependencies:** PRM-060, PRM-062.
- **Acceptance:**
  - [x] Grant steps cover every listed platform.
  - [x] `canQuery: false` yields `manual`.
  - [x] Old stored prefs parse without error.
  - [~] `enables` references real spec ids.
- **Test plan:** unit (field coverage, pref migration), UI (position in the center), manual script (add a test entry and remove it).
- **Sources:** our design; `PermissionDef` in `packages/core/src/permissions/index.ts` is the current shape.
- **Baseline:** AS-BUILT. `packages/core/tests/permissions-catalog.test.ts` asserts grant steps for every platform an entry ships on and that every grant-step key is a known platform, that each entry names features and keeps `impact` inside 1 to 4, that `statusForPermission` returns `manual` for `exact_alarms` whatever the platform reported (rule 2), and that prefs stored before a new id still parse with the old ids kept. Still open: `enables` holds human feature names rather than spec ids, so a dead reference is only visible in review, not by test.
- **Arabic and RTL:** Grant steps are numbered lists; Arabic numbering uses the locale digits and the step text starts with a verb in the imperative form.

### PRM-062 Notifications capability

- **Parent / sub-features:** children PRM-062.1 (status), PRM-062.2 (request), PRM-062.3 (denied state)
- **What it does:** The notifications entry covers local reminders: review due, session start, streak warning. It is queryable and requestable on web, Android, iOS and desktop, and its denial impact names the reminders that stop.
- **Rules and edge cases:**
  - 1. Status comes from `Notification.permission` on web, the Tauri permission check on desktop, and the platform adapter on Android and iOS.
  - 2. A request is offered only when status is `undetermined` and the user's decision is not `never`.
  - 3. A denied status never re-prompts automatically; the row offers `Open system settings` with the platform steps.
  - 4. Denial impact text names: review reminders, focus session end, streak warnings.
  - 5. A granted status that later turns denied in the OS is detected on the next focus event through `onPermissionsMaybeChanged`.
  - 6. The nudge asks for notifications first only when the impact rank puts it first; a tie breaks by catalog order.
- **Data:** catalog entry `notifications` with `canQuery: true`, `canRequest: true`, `platforms: ['web','android','ios','desktop']`, `impact: 1`.
- **API and events:** `requestPermission('notifications')` through `apps/web/src/platform/permissions.ts`.
- **UI:** Permission Center row `Notifications` with a status chip and one action button; the nudge card shows the same summary.
- **Repo placement:** core `packages/core/src/permissions/index.ts`, platform `apps/web/src/platform/permissions.ts`, UI `apps/web/src/components/PermissionCenter.tsx`.
- **Dependencies:** PRM-060, PRM-063, 13.
- **Acceptance:**
  - [ ] Status is read from the platform on every focus.
  - [ ] Denied never re-prompts.
  - [ ] The manual steps open the right settings screen per platform.
  - [ ] Denial impact names the three reminder features.
- **Test plan:** unit (status mapping per platform), UI (row states), manual script (deny on Android, check the steps).
- **Sources:** our design; the catalog entry and `PERMISSION_CATALOG` in `packages/core/src/permissions/index.ts` are the current state.
- **Baseline:** `[x]` the `notifications` entry exists in `packages/core/src/permissions/index.ts`.
- **Arabic and RTL:** The status chip words are translated; the platform steps keep Android menu labels in English inside an Arabic sentence with a bidi isolate.

### PRM-063 Push subscription capability

- **Parent / sub-features:** children PRM-063.1 (subscription), PRM-063.2 (unsupported state), PRM-063.3 (endpoint locality)
- **What it does:** Push covers reminders that must arrive while the app is closed. It depends on notifications being granted, and on desktop webviews it reports `unsupported` instead of pretending.
- **Rules and edge cases:**
  - 1. Push is offered only after notifications is granted; the row shows `Needs notifications` with a link to that row.
  - 2. In a desktop webview without a push service the status is `unsupported` and the row says why.
  - 3. The subscription endpoint and its auth keys are device local (`push_subscriptions` in `DEVICE_LOCAL_TABLES`), so they never enter a backup or a sync snapshot.
  - 4. A denied push status keeps local reminders working and the row says so.
  - 5. Resubscribing after the browser rotates the endpoint replaces the row rather than adding a second one.
  - 6. The row shows the number of devices with an active subscription, not the endpoints.
- **Data:** catalog entry `push` with `impact: 2`; `push_subscriptions` stays device local in `packages/db/src/backup.ts`.
- **API and events:** `requestPermission('push')`; the subscription is created in the platform adapter.
- **UI:** Permission Center row `Push notifications` with a dependent state chip.
- **Repo placement:** core `packages/core/src/permissions/index.ts`, platform `apps/web/src/platform/permissions.ts`, db `packages/db/src/backup.ts`.
- **Dependencies:** PRM-062, PRM-050, 13.
- **Acceptance:**
  - [x] Push requires notifications.
  - [x] Unsupported webviews say so.
  - [x] Endpoints never leave the device.
  - [~] Rotation replaces the row.
- **Test plan:** unit (dependency state), UI (dependent chip), manual script (deny notifications, open the push row).
- **Sources:** our design; `push_subscriptions` in `DEVICE_LOCAL_TABLES` in `packages/db/src/backup.ts` is the proof for the locality rule.
- **Baseline:** AS-BUILT. The `push` entry carries `requires: 'notifications'`, `permissionBlockedBy` reports the unmet requirement, and the Permission Center shows a `Needs notifications` chip on the push row and hides its grant button until notifications is granted (rule 1), which the catalog test covers. `push_subscriptions` stays in `DEVICE_LOCAL_TABLES` so an endpoint never enters a backup or a sync snapshot (rule 3). Still open: rotation is not exercised by a test, and the device count on the row comes from the platform adapter, not from a query.
- **Arabic and RTL:** `Needs notifications` is a translated phrase that names the dependency in the same line, so the link text does not stand alone.

### PRM-064 Exact alarms capability

- **Parent / sub-features:** children PRM-064.1 (manual status), PRM-064.2 (fallback), PRM-064.3 (Android version difference)
- **What it does:** Exact alarms let a scheduled review fire at the minute the plan says. Android cannot be queried for it from the app, so the status is always `manual` and the row gives the settings path.
- **Rules and edge cases:**
  - 1. `canQuery: false` and `canRequest: false` for this id, so the status is `manual` on every platform.
  - 2. The row explains the fallback: without exact alarms a reminder fires within a window of up to 15 minutes (`proposal`).
  - 3. The settings path is shown per Android version: `Alarms and reminders` on Android 12 and later, `Special app access` on older releases.
  - 4. The status never flips to `granted` from a manual check, because the app cannot verify it.
  - 5. The row carries a `I turned it on` action that records the user's claim as a decision, not as a status.
  - 6. A reminder that arrives late does not show an error; it shows the scheduled time and the delivered time when they differ by more than five minutes.
- **Data:** catalog entry `exact_alarms` with `platforms: ['android']`, `canQuery: false`, `impact: 3`.
- **API and events:** `withDecision('exact_alarms', 'ask_now')` records the claim; no status write.
- **UI:** Permission Center row `Exact reminders` with the manual steps and the fallback sentence.
- **Repo placement:** core `packages/core/src/permissions/index.ts`, platform `apps/web/src/platform/permissions.ts`, UI `apps/web/src/components/PermissionCenter.tsx`.
- **Dependencies:** PRM-060, PRM-062, 13.
- **Acceptance:**
  - [ ] The status is never `granted` for this id.
  - [ ] The steps differ by Android version.
  - [ ] The fallback window is stated.
  - [ ] A late reminder shows both times.
- **Test plan:** unit (status always manual), UI (steps by version), manual script (turn it off and watch a reminder arrive late).
- **Sources:** our design; the catalog comment in `packages/core/src/permissions/index.ts` names battery optimization and exact alarms as the unqueryable capabilities.
- **Baseline:** AS-BUILT. The `exact_alarms` entry exists with `canQuery: false` and `canRequest: false`, so `statusForPermission` reports `manual` on every platform and the row never flips to `granted` from a check. `claimManualPermission` stores the person's claim with its time in `prefs.claims` and never in `decisions`, and the Permission Center's `I turned it on` button records it and says in the live region that we cannot verify it. Two catalog tests cover the claim and that a queryable permission refuses one.
- **Arabic and RTL:** Android settings labels stay in the device language; the Arabic sentence around them names the screen in Arabic and keeps the literal label in a code span.

### PRM-065 Battery optimization capability

- **Parent / sub-features:** children PRM-065.1 (manual status), PRM-065.2 (what breaks), PRM-065.3 (no nagging)
- **What it does:** Battery optimization exempts the app from Android's background limits so focus sessions and reminders survive. Like exact alarms it cannot be queried, so the row is manual and honest.
- **Rules and edge cases:**
  - 1. Status is `manual` on Android and `unsupported` elsewhere.
  - 2. What breaks without it: a focus session timer that is paused when the screen turns off, and a reminder that is delayed past its time.
  - 3. The row is offered at most once per install unless the user opens the Permission Center, which is the `never` rule applied to a manual capability.
  - 4. The steps name the battery screen path for the device family the app detected, and fall back to a generic path when detection fails.
  - 5. The app never claims the setting is on; it says `you told us this is on`.
  - 6. A session that was killed by the OS records a `session_interrupted` reason so the next run can explain it.
- **Data:** catalog entry `battery_optimization` with `platforms: ['android']`, `canQuery: false`, `impact: 4`.
- **API and events:** decision recording only.
- **UI:** Permission Center row `Background reliability` with steps and the two breakage sentences.
- **Repo placement:** core `packages/core/src/permissions/index.ts`, `packages/core/src/focus-lock/battery.ts`, UI `apps/web/src/components/PermissionCenter.tsx`.
- **Dependencies:** PRM-064, 08.
- **Acceptance:**
  - [ ] Status is manual or unsupported only.
  - [ ] The two breakages are named.
  - [ ] The row is offered once per install.
  - [ ] Interrupted sessions record a reason.
- **Test plan:** unit (status mapping), UI (row copy), manual script (kill the app mid session and read the reason).
- **Sources:** our design; `packages/core/src/focus-lock/battery.ts` already handles the Android battery path.
- **Baseline:** `[x]` the `battery_optimization` entry exists; `[~]` the interruption reason is not recorded today.
- **Arabic and RTL:** Device family names stay in Latin script; the breakage sentences are translated with the feature names in the product's Arabic names from 13.

### PRM-066 Camera capability

- **Parent / sub-features:** children PRM-066.1 (prompt timing), PRM-066.2 (in-app capture), PRM-066.3 (denied path)
- **What it does:** The camera is used to scan a page, a book cover or a handwritten card. It is requested only when the person taps the scan action, never during onboarding, and the fallback is importing an image from the file system.
- **Rules and edge cases:**
  - 1. No prompt before the first tap on a capture action.
  - 2. On web the request uses `getUserMedia` with `video` only; audio is never requested alongside video.
  - 3. A denied status shows `Import an image instead` and keeps the rest of the capture screen usable.
  - 4. The captured frame is processed on the device; no frame is uploaded unless the person starts an OCR or AI action that says it uploads.
  - 5. The stream is stopped when the capture screen closes, including on navigation away and on tab hide.
  - 6. A second capture screen opened while a stream is live reuses the stream instead of requesting again.
- **Data:** catalog entry `camera` with `platforms: ['web','android','ios','desktop']`, `impact: 3`, and `enables: ['capture.scan']`.
- **API and events:** `requestPermission('camera')`; the stream lives in the capture component.
- **UI:** Permission Center row `Camera` with the import fallback named; the capture screen shows a permission panel in place of the preview when denied.
- **Repo placement:** core `packages/core/src/permissions/index.ts`, capture component `apps/web/src/components/CaptureCamera.tsx` (new), platform `apps/web/src/platform/permissions.ts`.
- **Dependencies:** PRM-060, PRM-069, 17.
- **Acceptance:**
  - [ ] No prompt before the first tap.
  - [ ] Audio is never requested with the camera.
  - [ ] Denied keeps the import path.
  - [ ] The stream stops on close and on tab hide.
- **Test plan:** unit (request shape), UI (denied panel), manual script (deny the camera, capture from a file).
- **Sources:** our design; the catalog shape comes from `packages/core/src/permissions/index.ts`.
- **Baseline:** `[ ]` no `camera` id in `PERMISSION_IDS` today.
- **Arabic and RTL:** The capture overlay mirrors its controls, the preview is not flipped for Arabic, and the permission panel text is translated with the fallback action at the leading edge.

### PRM-067 Microphone capability

- **Parent / sub-features:** children PRM-067.1 (prompt timing), PRM-067.2 (recording indicator), PRM-067.3 (denied path)
- **What it does:** The microphone records a spoken answer, a voice note or a lecture. It is requested on the first record tap, shows a recording indicator while live, and offers text entry when denied.
- **Rules and edge cases:**
  - 1. No prompt before the first tap on record.
  - 2. The request asks for `audio` only and never for video.
  - 3. A visible indicator with a stop control is present for the whole recording, and the recording stops when the tab hides.
  - 4. The audio file stays local unless the person starts a transcription that says it uploads.
  - 5. A denied status offers `Type instead` and keeps the answer box usable.
  - 6. Two recordings cannot run at once; a second tap stops the first with a toast that says so.
- **Data:** catalog entry `microphone` with `impact: 3`, `enables: ['capture.voice','review.speak']`.
- **API and events:** `requestPermission('microphone')`.
- **UI:** Permission Center row `Microphone`; the record button shows a red dot with elapsed time while live.
- **Repo placement:** core `packages/core/src/permissions/index.ts`, component `apps/web/src/components/VoiceRecorder.tsx` (new), platform `apps/web/src/platform/permissions.ts`.
- **Dependencies:** PRM-060, PRM-066, 17.
- **Acceptance:**
  - [ ] No prompt before the first tap.
  - [ ] Only audio is requested.
  - [ ] The indicator is visible while recording.
  - [ ] Denied keeps text entry.
- **Test plan:** unit (request shape), UI (indicator), manual script (deny the microphone, answer by typing).
- **Sources:** our design.
- **Baseline:** `[ ]` no `microphone` id today.
- **Arabic and RTL:** The elapsed time uses locale digits; the indicator sits at the trailing edge in both directions so it never covers the record button.

### PRM-068 Clipboard capability

- **Parent / sub-features:** children PRM-068.1 (read), PRM-068.2 (write), PRM-068.3 (notice)
- **What it does:** Reading the clipboard happens only on an explicit paste action, and writing happens only when the person copies something. The app never reads the clipboard in the background, and a paste that needs a grant explains it.
- **Rules and edge cases:**
  - 1. A paste action calls the clipboard read once; no interval, no focus listener.
  - 2. A browser that requires a grant shows the paste prompt; the app does not retry in a loop.
  - 3. Clipboard content is never stored unless the person saves it as a card, and then it is stored as content, not as clipboard history.
  - 4. Copying a share link writes the URL and nothing else.
  - 5. A clipboard write that fails shows `Copy failed, select the text instead` and keeps the text selectable.
  - 6. The catalog entry exists only on platforms that require a runtime grant; elsewhere the row says `no permission needed` and is not in the catalog.
- **Data:** catalog entry `clipboard` with `platforms: ['android','ios']` and `impact: 4`.
- **API and events:** `navigator.clipboard` on web; the platform adapter on mobile.
- **UI:** Permission Center row `Clipboard` only where a grant exists; the paste button shows an inline error when refused.
- **Repo placement:** core `packages/core/src/permissions/index.ts`, platform `apps/web/src/platform/permissions.ts`, component `apps/web/src/components/PasteButton.tsx` (new).
- **Dependencies:** PRM-060, PRM-069, 17.
- **Acceptance:**
  - [ ] Clipboard reads happen only on an explicit action.
  - [ ] No background read exists.
  - [ ] A refused paste shows an inline error.
  - [ ] The row exists only where a grant is required.
- **Test plan:** unit (no interval or listener on the clipboard), UI (row presence per platform), manual script (deny the paste prompt).
- **Sources:** our design; the lane brief asks for clipboard entries only where a platform needs a runtime grant.
- **Baseline:** `[ ]` no `clipboard` id today.
- **Arabic and RTL:** Copied Arabic text keeps its direction when pasted; the failure sentence is translated and does not name the OS dialog title.

### PRM-069 File and folder access capability

- **Parent / sub-features:** children PRM-069.1 (picker scope), PRM-069.2 (broad access refusal), PRM-069.3 (persistence)
- **What it does:** File access uses the system picker per file or per folder. The app never asks for broad storage access, and a picked handle is kept only when the person chose a folder for the vault or an export destination.
- **Rules and edge cases:**
  - 1. Imports use the picker, so no storage permission is requested on web.
  - 2. On Android the app requests a document tree only when the person chooses a folder for exports or the private vault, and the request names the purpose.
  - 3. A stored folder handle is dropped when the OS revokes it, and the export screen then asks for the folder again.
  - 4. Broad storage permission is never requested; a manifest entry for it fails a review checklist item.
  - 5. A file picked for import is read once, copied into the database, and the handle is discarded.
  - 6. An export writes one file per action, never a directory sweep.
- **Data:** catalog entry `files` with `platforms: ['android','ios','desktop']` and `impact: 4`; stored handles in `folder_handles(id, uri, purpose, granted_at)` (device local), migration `064`.
- **API and events:** picker through the platform adapter.
- **UI:** Permission Center row `Files and folders` with the purpose text; the export screen shows the current folder and a `Change` action.
- **Repo placement:** core `packages/core/src/permissions/index.ts`, platform `apps/web/src/platform/permissions.ts`, page `apps/web/app/settings/storage/page.tsx` (new).
- **Dependencies:** PRM-060, PRM-066, 15.
- **Acceptance:**
  - [ ] Imports use the picker.
  - [ ] Broad storage permission is never requested.
  - [ ] A revoked handle is dropped and re-asked.
  - [ ] Exports write one file per action.
- **Test plan:** unit (handle lifecycle), UI (purpose text), manual script (revoke the folder in OS settings, export again).
- **Sources:** our design; the lane brief asks for file access entries only where a runtime grant exists.
- **Baseline:** `[ ]` no `files` id today; `folder_handles` does not exist.
- **Arabic and RTL:** Folder names may be Arabic; the path display isolates each segment so an Arabic folder name inside a Latin path renders in order.
