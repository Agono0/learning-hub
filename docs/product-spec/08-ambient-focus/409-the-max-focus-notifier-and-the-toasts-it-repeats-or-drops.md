# 08.409 Ambient focus: the max focus notifier and the toasts it repeats or drops

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The watcher is `apps/web/src/lib/use-max-focus-notifier.tsx` (162 lines), mounted once in `Providers`. The gate is `evaluateDelivery` in `packages/core/src/notification-center/index.ts`. The sender is `deliverLocalNotification` in `apps/web/src/platform/permissions.ts`. Lane 25 holds the contract for the watcher as a whole (PLAT-992: one app-wide watcher, a shared tag, the gate on every send), and this file does not repeat it. This file records the edge cases of the edge detector and the gate that PLAT-992 does not state. The session record and its release are `407-the-desktop-session-file-and-the-release-that-trusts-the-webview.md`. All claims are a reading of the code and nothing was run.

### AMB-40900 An engaged toast that fires again on every reload

- **Parent / sub-features:** child of AMB-40800, children AMB-40900.1 (the edge), AMB-40900.2 (the first read), AMB-40900.3 (the tag)
- **What it does:** Sets when the "Max Focus engaged" notice is sent.
- **Rules and edge cases:**
  - 1. `maxFocusNotificationDecision` returns `engaged` when the previous state is empty and the next one is a session, and `unlocked` for the reverse. The previous state starts as null in a ref on every mount.
  - 2. A person who reloads the app, opens a second window or restarts the desktop shell in the middle of a locked session has a fresh ref. The first poll that returns the active session is read as a new engage, so the toast "Max Focus engaged, locked until 14:10" shows again for a session that began an hour ago.
  - 3. The decision does not compare session ids. It only asks whether the previous state exists. The session id is in the state, and never read by the edge test.
  - 4. The engaged toast is the only one sent with `requireInteraction`, so on the web it stays on screen until the person closes it. A repeat after a reload is a second sticky toast with the same tag, and the browser replaces the first, so the person sees it jump back.
  - 5. The first observation is stored to the local storage of the session (a session id for the last announced session), and the toast is sent only when the id differs (a proposal).
  - 6. A lock that is active when the app opens shows a quiet banner in the app, and not a toast.
  - 7. A test mounts the hook with an active session on the first read, and expects no toast when that id was announced before.
- **Data:** the last announced session id on this device (proposal).
- **API and events:** none new. The poll is `GET /api/focus/max`.
- **UI:** the toast on the web, the plain notice on native.
- **Repo placement:** `apps/web/src/lib/use-max-focus-notifier.tsx`.
- **Dependencies:** AMB-40700, PLAT-992.
- **Acceptance:**
  - [ ] A reload does not repeat the engaged toast.
  - [ ] The test compares session ids.
  - [ ] The id is kept on the device.
  - [ ] An already active lock shows a quiet banner.
  - [ ] A test mounts with a session already active.
- **Test plan:** unit (the decision function with two different session ids), component test (mount with an active lock, count sends), manual script (start a session, reload the page twice).
- **Sources:** `apps/web/src/lib/use-max-focus-notifier.tsx`.
- **Baseline:** `[x]` the null start of the ref, the edge test that ignores ids and the `requireInteraction` rule for engaged as read; `[ ]` a session id memory and a banner. The repeat after reload is a reading, not run.
- **Arabic and RTL:** The toast text is translated, and the time uses the locale's clock format.

### AMB-40901 Two sessions back to back that raise no notice

- **Parent / sub-features:** child of AMB-40900, children AMB-40901.1 (the poll), AMB-40901.2 (the swap), AMB-40901.3 (the gap)
- **What it does:** Sets what the watcher says when one session ends and another begins between two polls.
- **Rules and edge cases:**
  - 1. The watcher polls every 10 seconds (`refetchInterval: 10000`). Each poll is one observation of the lock.
  - 2. If a session ends and the next one begins inside one interval, the two polls both show a session. Previous exists and next exists, so the decision is null: no "unlocked" for the first, and no "engaged" for the second. The new session's end time is never announced.
  - 3. A new session id with the same previous state is the only sign, and the code ignores it (the same cause as AMB-40900).
  - 4. A session that begins and ends between two polls (a 5 second test lock, or a release on the first screen) is never seen. No notice at all is sent for it.
  - 5. While the app is in the background, the browser slows its timers, and a mobile web view may stop them. A lock that ended while the app was hidden is announced when the app returns, and not when the lock ended. The wording "The lock lifted" then reads as news that is old (a reading, not run).
  - 6. The decision compares ids and reports `swapped`, which sends a new engaged notice for the new session.
  - 7. The unlock notice carries the time it was observed. If that is more than a poll late, the body says "ended earlier" and not "lifted".
- **Data:** none stored.
- **API and events:** none new.
- **UI:** the toast.
- **Repo placement:** `apps/web/src/lib/use-max-focus-notifier.tsx`.
- **Dependencies:** AMB-40900.
- **Acceptance:**
  - [ ] A swap of sessions sends one notice.
  - [ ] The notice names a late unlock.
  - [ ] A very short session is not lost.
  - [ ] The poll rate is stated.
  - [ ] A test covers two sessions in one interval.
- **Test plan:** unit (the decision function with two ids), manual script (end one session and start another within five seconds).
- **Sources:** `apps/web/src/lib/use-max-focus-notifier.tsx`.
- **Baseline:** `[x]` the 10 second poll, the null result for two active reads and the missing id test as read; `[ ]` a swap result and a late unlock text. Background timer behavior is a reading, not run.
- **Arabic and RTL:** None beyond the translated text.

### AMB-40902 A safety notice that quiet hours and a daily cap can remove

- **Parent / sub-features:** child of AMB-40900, children AMB-40902.1 (the gate), AMB-40902.2 (the cap), AMB-40902.3 (the log)
- **What it does:** Sets which prefs can stop the lock notices.
- **Rules and edge cases:**
  - 1. The notices go through `evaluateDelivery('max_focus', ...)`. The gate returns a suppress result when the master switch is off, when Do Not Disturb has not ended, when the channel is off, when the time is inside quiet hours and when `deliveredToday` has reached `dailyCap` (default 8, from 1 to 30).
  - 2. A Max Focus session usually starts and ends around the same time as other focus notices, so a person who gets eight notices by noon (reminders, breaks, nudges) gets no "engaged" and no "unlocked" notice in the afternoon. The cap is shared by every channel.
  - 3. Quiet hours also remove them. A night session that starts at 23:00 inside quiet hours sends nothing at the start and nothing at the end.
  - 4. The unlock notice is the one that tells the person the lock is gone, and is also the one that is the more likely to be late in the day, when the cap is used up.
  - 5. Every decision is logged by a POST to `/api/notifications/log` with a catch that drops errors. Whether suppressed rows count toward `deliveredToday` was not read (unverified). If they do, each suppressed notice pushes the cap closer.
  - 6. The `max_focus` channel is exempt from the cap and from quiet hours for the unlock notice, and keeps the master switch and channel switch (a proposal, to be confirmed by the user before it is built, since it changes what the settings page promises).
  - 7. The settings page names the channel "Max Focus lock" and says it fires on engage and unlock. It does not say that quiet hours and the cap can remove it.
- **Data:** none new.
- **API and events:** `POST /api/notifications/log`.
- **UI:** the notification settings page.
- **Repo placement:** `packages/core/src/notification-center/index.ts`, `apps/web/src/lib/use-max-focus-notifier.tsx`.
- **Dependencies:** AMB-40901.
- **Acceptance:**
  - [ ] The settings text names the limits.
  - [ ] The unlock notice is exempt from the cap.
  - [ ] The cap rule for suppressed rows is stated.
  - [ ] A test covers the gate at the cap.
  - [ ] A user decision is recorded before the exemption is built.
- **Test plan:** unit (`evaluateDelivery` at 8 delivered and at quiet hours), manual script (set a cap of 1 and run two sessions).
- **Sources:** `packages/core/src/notification-center/index.ts`, `apps/web/src/lib/use-max-focus-notifier.tsx`.
- **Baseline:** `[x]` the five suppress results, the default cap of 8, the shared cap and the swallowed log error as read; `[ ]` an exemption and a settings sentence. Which rows `countNotificationsOnDay` counts was not read.
- **Arabic and RTL:** The settings text is translated. Quiet hours are shown in the local clock format.

### AMB-40903 A tag and a sticky toast that native hosts do not honor

- **Parent / sub-features:** child of AMB-40900, children AMB-40903.1 (the web), AMB-40903.2 (the native), AMB-40903.3 (the OS flag)
- **What it does:** Sets how the delivery differs by host.
- **Rules and edge cases:**
  - 1. On the web `deliverLocalNotification` builds a `Notification` with the tag and the `requireInteraction` flag, so the unlock toast replaces the engaged one, and the engaged one stays until it is closed.
  - 2. On a native host (the desktop shell or the phone app) the same function calls the plugin's `sendNotification` with a title and a body only. The tag and the flag are dropped, so the engaged and the unlocked notices are two separate notices that both stay in the tray, and the engaged one is not sticky. The code comment in the notifier says "native hosts send their plain equivalent" so this is the intended behavior, and the "one persistent toast" rule of PLAT-992 does not hold there.
  - 3. If the permission is not granted, the function returns false and the notifier does nothing more. There is no in-app fallback, so a person who refused notifications gets no signal that the lock engaged or lifted other than the focus page.
  - 4. The channel has a `defaultViaOs: true` setting, and `deliverViaOs` in core reads it. The notifier never calls `deliverViaOs`. A person who sets this channel to in-app only still gets an OS notice (a reading, not run).
  - 5. The toast text says "Exits need your PIN and a written reason". The lock needs the PIN only when one is set. Whether a session can start with no PIN was recorded in AMB-39200, so that sentence must be conditional.
  - 6. The notifier reads `viaOs`, and shows an in-app toast when it is false or when the permission is missing.
  - 7. On native, the engaged notice is removed when the unlock notice is sent, where the plugin allows it (unverified for each platform).
- **Data:** none.
- **API and events:** none new.
- **UI:** the OS notice and an in-app toast.
- **Repo placement:** `apps/web/src/platform/permissions.ts`, `apps/web/src/lib/use-max-focus-notifier.tsx`.
- **Dependencies:** AMB-40902.
- **Acceptance:**
  - [ ] The notifier reads the `viaOs` setting.
  - [ ] A missing permission shows an in-app toast.
  - [ ] The PIN sentence is conditional.
  - [ ] Native shows one notice at a time.
  - [ ] A test covers viaOs off.
- **Test plan:** unit (the sender with a denied permission and with the tag on and off), manual script on the desktop shell (start and end a session, count notices in the tray).
- **Sources:** `apps/web/src/platform/permissions.ts`, `apps/web/src/lib/use-max-focus-notifier.tsx`, `packages/core/src/notification-center/index.ts`.
- **Baseline:** `[x]` the tag and flag on the web path, the plain native call, the `false` return without permission, the unused `deliverViaOs` and the fixed PIN sentence as read; `[ ]` a `viaOs` read, an in-app fallback and a conditional sentence. Nothing was run on a native host.
- **Arabic and RTL:** The notice title and body are translated, and a time inside the body uses the locale format.

### AMB-40904 Narrow limits of the watcher itself

- **Parent / sub-features:** child of AMB-40903, children AMB-40904.1 (the poll), AMB-40904.2 (the mode), AMB-40904.3 (the effect)
- **What it does:** Holds the small limits left in the hook.
- **Rules and edge cases:**
  - 1. The watcher treats a lock as a session only when `active` is true and the `mode` is `max`. A lock in another mode is read as no session, so a change of mode in a running session is announced as an unlock.
  - 2. The effect depends on `next`, a new object on every render, so it runs on each render of the provider. The edge test returns null when nothing changed, and the `prevRef` write on each run is correct. The cost is small, and the dependency list says nothing true.
  - 3. A failed poll keeps the last good data (the query library default), so a server that is down looks like a steady session. An unlock during the outage is announced when the poll recovers.
  - 4. The prefs fetch is done once per decision, with a catch that falls back to the defaults. A prefs error means the defaults apply, so a person who muted the channel is notified once during a prefs outage (a reading, not run).
  - 5. The poll runs on every page, including pages that do not need the lock (the settings page), at 10 second intervals, on the user's device. The cost is one small request.
  - 6. The effect depends on a stable key made from the session id and the end time.
  - 7. A prefs error means no notice, and the log row says so.
- **Data:** none.
- **API and events:** `GET /api/focus/max`, `GET /api/notifications/prefs`.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/use-max-focus-notifier.tsx`.
- **Dependencies:** AMB-40903.
- **Acceptance:**
  - [ ] The effect has a stable key.
  - [ ] A prefs error does not notify a muted person.
  - [ ] A mode change is not an unlock.
  - [ ] The poll cost is stated.
  - [ ] A test covers a prefs failure.
- **Test plan:** component test (a failing prefs call with the channel muted), manual script (stop the server mid session and bring it back).
- **Sources:** `apps/web/src/lib/use-max-focus-notifier.tsx`.
- **Baseline:** `[x]` the mode test, the `[next]` dependency, the default fallback for prefs and the 10 second poll as read; `[ ]` a stable key and a safe prefs failure. The outage behavior is a reading, not run.
- **Arabic and RTL:** None.
