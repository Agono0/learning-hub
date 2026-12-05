# 16.16 Camera, microphone, photos and notification permission on device

**Status:** reachable - `packages/core/src/capture/voice.ts` exists and the import graph reaches it; `packages/core/tests/capture-voice.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the four operating system permissions the capture and reminder features need, how they are asked for, what happens when they are denied, and how a denial is recovered without a reinstall. Verified anchors: `apps/native/src-tauri/capabilities/default.json` grants `dialog`, `fs:allow-write-file`, `notification:default`, `log:default` and `http:default`, with no camera or microphone plugin, and `packages/core/src/permissions/index.ts` holds our own permission catalog (four ids, five statuses, three decisions, a three day prompt throttle) which these entries extend rather than duplicate. Research: `research/gap7-platform-accessibility-performance.md` (verified), `research/android-platform-07.md` (verified, provisional).

### DVP-001 The four device permissions and their reasons

- **Parent / sub-features:** DVP-000 device permissions. Children DVP-002 request timing, DVP-003 denial, DVP-004 photos, DVP-005 microphone, DVP-006 notifications, DVP-007 settings deep link, DVP-008 audit of what is used.
- **What it does:** Camera, microphone, photo library and notifications each have one plain reason line, shown before the system prompt, and the reason names the feature that needs it.
- **Rules and edge cases:**
  1. Camera is used for scanning a page and for a photo capture; the reason says scanning a page.
  2. Microphone is used for a voice note and for spoken answers; the reason names which one at the moment of asking.
  3. Photo library is used to pick an image to add; the reason says pick an image.
  4. Notifications are used for review reminders and for long running work; the reason names both.
  5. The reason line is shown in our interface before the system prompt, once per permission.
  6. No permission is requested on first launch; each is requested at the moment its feature is used.
  7. The wording is the same on iOS and Android, apart from the platform's own prompt text which we never paraphrase.
- **Data:** our permission catalog gains four device ids with their states, extending `PERMISSION_IDS`.
- **API and events:** `requestDevicePermission(kind)` in the native layer; event `device_permission.asked`.
- **UI:** a reason block above the system prompt and a settings section listing the four with their state.
- **Repo placement:** `packages/core/src/permissions/device.ts` (new, extending `packages/core/src/permissions/index.ts`), `apps/native/src-tauri/` plugins (new), tests `packages/core/tests/device-permissions.test.ts` (new).
- **Dependencies:** ONB-002, CAX-007, CAP-008.
- **Acceptance:**
  - [ ] Each permission has one reason line naming its feature.
  - [ ] No permission is asked at first launch.
  - [ ] The reason appears before the system prompt.
  - [ ] Platform prompt text is never paraphrased.
- **Test plan:** manual fresh install on iOS and Android, check each prompt and its reason line, review of the catalog entries.
- **Sources:** `packages/core/src/permissions/index.ts` (verified catalog), `apps/native/src-tauri/capabilities/default.json` (verified: no camera or microphone plugin today).
- **Baseline:** `[ ]` no device permission is requested today.
- **Arabic and RTL:** the reason block follows interface direction and names Arabic features with their Arabic labels.

### DVP-002 Asking at the right moment

- **Parent / sub-features:** DVP-001.
- **What it does:** Each permission is asked the first time its feature is used, with the feature ready to continue the moment it is granted.
- **Rules and edge cases:**
  1. The scan action asks for camera and opens the camera immediately on grant.
  2. The voice note action asks for microphone and starts recording on grant.
  3. The image pick action asks for photos and opens the picker on grant.
  4. The reminder feature asks for notifications when the user turns a reminder on, not before.
  5. A request is never made from a background task or a timer.
  6. The three day throttle from the permission catalog applies to our reason block, not to the system prompt.
  7. A grant mid flow continues the flow without the user repeating their action.
- **Data:** reads catalog states.
- **API and events:** the request is wrapped so the caller resumes; event `device_permission.granted`.
- **UI:** the feature screen stays behind the prompt and continues on grant.
- **Repo placement:** `apps/web/src/platform/device-permissions.ts` (new), tests `apps/web/tests/device-permission-timing.test.ts` (new).
- **Dependencies:** DVP-001, ONB-002.
- **Acceptance:**
  - [ ] Each feature asks at its own moment and continues on grant.
  - [ ] No request comes from a background task.
  - [ ] The reason block respects the three day throttle.
- **Test plan:** manual run of each flow on two platforms, unit on the throttle.
- **Sources:** `packages/core/src/permissions/index.ts` (verified `PROMPT_THROTTLE_MS`).
- **Baseline:** `[ ]` no request flow exists.
- **Arabic and RTL:** no direction-specific behavior.

### DVP-003 Denied, limited and blocked

- **Parent / sub-features:** DVP-001.
- **What it does:** A denial, a limited photo grant and a system level block each produce a different, honest state with the one action that can help.
- **Rules and edge cases:**
  1. Denied on first ask offers a plain line and a try again later action, and the feature stays visible.
  2. Limited photo access shows the count of selected photos and an action to add more.
  3. Blocked at system level offers open settings, and states that the app cannot ask again.
  4. A denied microphone keeps the voice note entry visible with the reason, rather than hiding it.
  5. A denied camera offers the photo picker as an alternative, because a page can also be photographed from the library.
  6. A denied notification permission never hides the reminder feature; it says reminders will not appear.
  7. The state is re-read on app resume, so a change made in system settings takes effect without a restart.
- **Data:** catalog states per device permission.
- **API and events:** the native layer reports `denied`, `limited`, `blocked` and `granted`; event `device_permission.changed`.
- **UI:** a per permission state block with one action.
- **Repo placement:** `apps/web/src/platform/device-permissions.ts` (extend), tests `apps/web/tests/device-permission-states.test.ts` (new).
- **Dependencies:** DVP-001, DVP-007, CAX-008.
- **Acceptance:**
  - [ ] The four states are distinct and worded differently.
  - [ ] Limited photo access shows its count.
  - [ ] A denied camera offers the picker.
  - [ ] A change in system settings applies on resume.
- **Test plan:** manual denial, limited selection and block on both platforms, resume check.
- **Sources:** `research/android-platform-07.md` (verified, provisional).
- **Baseline:** `[ ]` no denial states exist.
- **Arabic and RTL:** state copy follows interface language.

### DVP-004 Picking photos without full library access

- **Parent / sub-features:** DVP-001.
- **What it does:** Adding an image works with a picker that needs no library permission at all, so the photo permission is only ever needed for a bulk import.
- **Rules and edge cases:**
  1. The default add image action uses the system picker, which returns only the chosen file and needs no permission.
  2. Full library access is requested only for a bulk import the user started, and its reason says so.
  3. A picked image is copied into our storage and the original is never modified.
  4. A picked image keeps its EXIF orientation applied and its location metadata stripped by default.
  5. A very large image is downscaled for display and kept at full size for export.
  6. A picked image over the size cap is refused with the reason.
  7. The picker respects limited access on iOS and shows only selected photos.
- **Data:** attachments as usual; `attachments.exif_stripped` boolean.
- **API and events:** pick through the native layer; event `device_permission.picked_image`.
- **UI:** one add image action with the picker and no permission prompt in the common case.
- **Repo placement:** `apps/web/src/platform/picker.ts` (new), tests `apps/web/tests/photo-picker.test.ts` (new).
- **Dependencies:** DVP-003, INX-006.
- **Acceptance:**
  - [ ] The default add image action needs no permission.
  - [ ] Bulk import is the only path that asks for library access.
  - [ ] Location metadata is stripped by default.
  - [ ] An oversize image is refused with the reason.
- **Test plan:** manual on iOS with no photo permission, check EXIF of an imported image, size cap test.
- **Sources:** `research/gap7-platform-accessibility-performance.md` (verified).
- **Baseline:** `[ ]` no picker integration exists.
- **Arabic and RTL:** the picker follows the system language; no app chrome is involved.

### DVP-005 Microphone and recording states

- **Parent / sub-features:** DVP-001.
- **What it does:** A voice note or a spoken answer shows a recording state that is impossible to miss, stops on interruption, and never records when it says it is not.
- **Rules and edge cases:**
  1. Recording shows a visible indicator, a timer and a stop control, plus a haptic start and stop where available.
  2. An incoming call, an alarm or another app taking the audio session stops recording and keeps what was recorded.
  3. A recording is capped at 30 minutes (proposal) with a line and a clean stop.
  4. A recording is kept in the app's own storage and deleted after transcription if the user chose that.
  5. A permission revoked while the app runs stops recording on the next attempt and explains why.
  6. A screen reader announces start and stop with the duration.
  7. No recording ever starts without a user action in the current session.
- **Data:** `voice_notes` (id, duration, path, transcribed at), migration `055` (placeholder).
- **API and events:** `POST /api/capture/voice`; events `voice.recording_started`, `voice.recording_stopped`.
- **UI:** a recording bar with timer and stop, and an interruption message that keeps the audio.
- **Repo placement:** `packages/core/src/capture/voice.ts` (new), `apps/native/src-tauri/` audio plugin, tests `packages/core/tests/voice-recording.test.ts` (new).
- **Dependencies:** DVP-001, VOX-001, CAX-007.
- **Acceptance:**
  - [ ] The recording state is visible and announced.
  - [ ] An interruption stops and keeps the audio.
  - [ ] The 30 minute cap stops cleanly.
  - [ ] No recording starts without a user action.
- **Test plan:** manual on two platforms with an incoming call, screen reader run, cap test with a shortened limit.
- **Sources:** `research/android-platform-07.md` (verified, provisional).
- **Baseline:** `[ ]` no recording exists.
- **Arabic and RTL:** the recording bar follows interface direction; the timer uses Western digits.

### DVP-006 Notification permission and what happens without it

- **Parent / sub-features:** DVP-001.
- **What it does:** With notifications denied, reminders still exist and are shown in the app, and the app says plainly that they will not appear on the device.
- **Rules and edge cases:**
  1. Reminders are created regardless of the permission and appear in the in-app reminder list.
  2. The reminder settings row shows the permission state and the one action that helps.
  3. A scheduled reminder with no permission is not silently dropped; the in-app list is the fallback.
  4. Notification channels and quiet hours (from the existing notification model) apply only when the permission is granted.
  5. A notification permission granted later enables the next scheduled reminder, not the missed ones.
  6. The permission is never requested during onboarding.
  7. A long running task that finishes without permission shows its result in the app and in the task list.
- **Data:** reads catalog state; reminders unchanged.
- **API and events:** none new.
- **UI:** a reminder settings row with the state and action, and an in-app reminder list.
- **Repo placement:** `apps/web/app/settings/` (extend), `packages/core/src/reminders/index.ts` (extend), tests `packages/core/tests/reminders-no-permission.test.ts` (new).
- **Dependencies:** DVP-001, REM-001, `packages/core/src/notification-center/index.ts`.
- **Acceptance:**
  - [ ] Reminders exist without the permission and appear in the app.
  - [ ] The state and its action show in settings.
  - [ ] A later grant enables future reminders only.
  - [ ] No request happens during onboarding.
- **Test plan:** unit on the fallback path, manual denial and reminder creation, later grant check.
- **Sources:** `packages/core/src/notification-center/index.ts` (verified channels and delivery decisions), `packages/core/src/reminders/index.ts` (verified kinds).
- **Baseline:** `[~]` notifications are granted by the native capability; the denied path is not defined.
- **Arabic and RTL:** copy follows interface language.

### DVP-007 Opening system settings, and coming back

- **Parent / sub-features:** DVP-001.
- **What it does:** The open settings action lands on our app's page in system settings where the platform allows it, and the app re-reads every permission state on return.
- **Rules and edge cases:**
  1. The action opens the app's own settings page, not the settings root, where the platform supports it.
  2. Where it is not supported, the action states the path in words, for example Settings, then Apps, then this app.
  3. On return to the app, all four permission states are re-read once.
  4. A grant made in settings enables the feature without a restart, and the feature's screen updates in place.
  5. A still denied state after returning shows the same block with a line that nothing changed.
  6. The re-read never triggers a system prompt.
  7. The action is available from every denied and blocked state.
- **Data:** none.
- **API and events:** native open settings command; event `device_permission.rechecked`.
- **UI:** an open settings action on each state block.
- **Repo placement:** `apps/native/src-tauri/src/lib.rs` (extend), `apps/web/src/platform/device-permissions.ts` (extend), tests `apps/web/tests/permission-settings-link.test.ts` (new).
- **Dependencies:** DVP-003, DVP-001.
- **Acceptance:**
  - [ ] The action opens the app's settings page where supported.
  - [ ] All states are re-read once on return.
  - [ ] A grant applies without a restart.
  - [ ] A re-read never prompts.
- **Test plan:** manual on iOS and Android, grant and deny in settings, check the in-place update.
- **Sources:** `research/android-platform-07.md` (verified, provisional).
- **Baseline:** `[ ]` no settings link exists.
- **Arabic and RTL:** the path in words uses the platform's own translated settings names.

### DVP-008 Audit of the device permissions we actually use

- **Parent / sub-features:** DVP-001.
- **What it does:** A short audit lists each device permission, the feature that uses it, and whether it is needed at all, and the store listings state the same set.
- **Rules and edge cases:**
  1. The audit has a row per permission with feature, reason line, platforms and status.
  2. A permission with no shipping feature is marked as not used and removed from the manifests.
  3. The audit is checked at each release against the native manifests, and a permission in a manifest without an audit row fails the check.
  4. The store listing text is generated from the audit rows, so they cannot drift.
  5. The audit states that the photo picker needs no permission and that this is deliberate.
  6. Adding a permission requires an audit row and a reason line in the same change.
  7. Removing a feature removes its permission and its audit row together.
- **Data:** none; the audit is a repository document.
- **API and events:** none.
- **UI:** the settings section lists exactly the audit rows.
- **Repo placement:** `docs/security/device-permission-audit.md` (new), release check in `apps/native/tests/manifest-audit.test.ts` (new).
- **Dependencies:** DVP-001, CPA-008.
- **Acceptance:**
  - [ ] Every permission has an audit row.
  - [ ] An unused permission is removed, not documented.
  - [ ] A manifest permission without a row fails the check.
  - [ ] Store text comes from the audit.
- **Test plan:** the check reads the manifests and compares them with the audit rows.
- **Sources:** `apps/native/src-tauri/capabilities/default.json` (verified), `packages/core/src/permissions/index.ts` (verified catalog).
- **Baseline:** `[ ]` no audit exists.
- **Arabic and RTL:** no direction-specific behavior.
