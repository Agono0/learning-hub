# 08.10 Ambient focus: platform shells

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/shell-home-widget.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/src/lib/audio-engine.ts`, `apps/web/src/lib/audio-graph.ts` and `apps/web/src/components/ambient/SceneAudioControl.tsx`. The web app is the only shell in the repo today; native and desktop shells below are our design and are marked unverified where they depend on platform behavior we have not tested. Nothing here assumes a paid developer program, store listing or paid service.

### AMB-1000 Desktop tray and mini window

- **Parent / sub-features:** child of AMB-001, children AMB-1000.1 (tray), AMB-1000.2 (mini window), AMB-1000.3 (state sync)
- **What it does:** A desktop build shows the running session in a tray or menu bar item with a timer and two actions, and can open a small always-on-top window that holds the timer and the soundscape bar.
- **Rules and edge cases:**
  - 1. Tray content: remaining time, current task title truncated to 24 characters, pause or resume, and open the app.
  - 2. The tray never shows a notification badge for a running session; a badge only marks a finished session that has not been acknowledged.
  - 3. The mini window is a separate window with its own size remembered per monitor, minimum 240 by 120.
  - 4. Closing the mini window does not end the session; quitting the app asks once if a session is running.
  - 5. Session state is owned by one process; the tray, mini window and main window read the same state and never each run a timer.
  - 6. If the main window is closed and the mini window is open, the session keeps running and the tray stays visible.
  - 7. The tray label follows the locale number setting and updates at most once per second.
- **Data:** local session state, window bounds per monitor in local settings.
- **API and events:** internal state channel; no network events.
- **UI:** tray menu with timer and actions, mini window with timer, task and soundscape bar.
- **Repo placement:** shell package (new), reuse of `apps/web/src/components/ambient/SceneAudioControl.tsx` and the session store.
- **Dependencies:** AMB-001, AMB-030, AMB-100.
- **Acceptance:**
  - [ ] One timer owns the state across all windows.
  - [ ] Closing windows never ends a session silently.
  - [ ] Window bounds are remembered per monitor.
  - [ ] Tray never badges a running session.
- **Test plan:** manual script (close main window, reopen, quit with a running session), UI (mini window on two monitors).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/shell/tray.ts` holds the tray model (remaining time in the locale's digits, task title cut at 24 characters, pause or resume, no badge for a running session), the mini window minimum and the rule that one window owns the timer; the desktop shell itself is not built.
- **Arabic and RTL:** Tray and mini window mirror their layout in RTL; the timer digits follow the locale setting.

### AMB-1001 Home screen widget for phones

- **Parent / sub-features:** child of AMB-001, children AMB-1001.1 (small), AMB-1001.2 (medium), AMB-1001.3 (refresh rules)
- **What it does:** A home screen widget shows today's focus minutes, the streak and a start button, in a small and a medium size, refreshed from a cached snapshot.
- **Rules and edge cases:**
  - 1. Small size: today's minutes and the streak. Medium adds the next planned block and the start button.
  - 2. The widget reads a cached snapshot written by the app; it never runs a timer itself.
  - 3. The snapshot is refreshed when the app is opened, when a session ends and at most every 15 minutes in the background.
  - 4. A snapshot older than 24 hours renders with a muted style and no streak number.
  - 5. The start button opens the app on the session screen with the recommended next action.
  - 6. Widget colors follow the active theme print safe subset, not the full theme, because the platform applies its own tint.
  - 7. Whether the platform allows this refresh cadence is unverified for each target platform and must be checked before implementation.
- **Data:** `widget_snapshot` with minutes, streak, next block and `writtenAt`.
- **API and events:** none.
- **UI:** two widget sizes, no configuration screen in the first version.
- **Repo placement:** shell package (new), snapshot writer in the app core.
- **Dependencies:** AMB-001, AMB-900.
- **Acceptance:**
  - [ ] Widget never runs its own timer.
  - [ ] Stale snapshot is visually distinct.
  - [ ] Refresh cadence is documented with the platform check result.
  - [ ] Start opens the session screen.
- **Test plan:** manual script (leave the app closed for a day, then check the widget), UI (both sizes in light and dark).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/shell/home-widget.ts` builds both widget sizes from a cached snapshot, mutes a snapshot older than a day and drops its streak, and holds the refresh cadence; the widget and its snapshot writer are not built.
- **Arabic and RTL:** Both sizes mirror and use locale digits; the streak label is translated, not abbreviated by hand.

### AMB-1002 Lock screen and live session surface

- **Parent / sub-features:** child of AMB-1001, children AMB-1002.1 (live state), AMB-1002.2 (actions), AMB-1002.3 (privacy)
- **What it does:** While a session runs, the lock screen shows remaining time and pause or stop actions, with the task title hidden by default for privacy.
- **Rules and edge cases:**
  - 1. The surface shows remaining time, session state and two actions; nothing else.
  - 2. The task title is hidden unless the user turns on "show task on lock screen" in session settings.
  - 3. Stop from the lock screen ends the session and records it like a stop in the app.
  - 4. The surface disappears when the session ends and never lingers.
  - 5. A focus lock session (AMB-040) shows a lock state instead of a stop action, so the lock cannot be bypassed from the lock screen.
  - 6. Which platform surfaces exist, and whether they can be updated this often, is unverified for each target platform.
  - 7. If the platform surface is unavailable, the session still runs and the app shows a notice on next open.
- **Data:** session state only; no task text unless enabled.
- **API and events:** none.
- **UI:** minimal surface with time, state and actions.
- **Repo placement:** shell package (new).
- **Dependencies:** AMB-1001, AMB-040.
- **Acceptance:**
  - [ ] Task title hidden by default.
  - [ ] Focus lock cannot be stopped from the lock screen.
  - [ ] Surface disappears at session end.
  - [ ] Missing platform surface degrades to a notice.
- **Test plan:** manual script (start, lock, pause, stop, focus lock session), privacy check on the lock screen.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/shell/lock-surface.ts` shows the time, the state and two actions with the task title hidden by default, offers no stop action in a focus lock session, disappears when the session ends and degrades to a notice when the platform has no surface; the platform surface itself is not built.
- **Arabic and RTL:** Times use locale digits; text mirrors; the privacy default is the same in every locale.

### AMB-1003 Background audio continuity

- **Parent / sub-features:** child of AMB-100, children AMB-1003.1 (playback), AMB-1003.2 (interruptions), AMB-1003.3 (resume)
- **What it does:** A soundscape keeps playing while the app is backgrounded or the screen is off, pauses for calls and other audio, and resumes only if the user had it playing.
- **Rules and edge cases:**
  - 1. Playback continues when the app is backgrounded if the platform allows it; the app declares the needed background audio mode rather than assuming it.
  - 2. An interruption pauses playback and records the cause; playback resumes automatically only for a transient interruption under 30 seconds.
  - 3. A user pause is never overridden by a resume.
  - 4. Two soundscapes never play at once; starting a new one crossfades out the old one over 400 ms.
  - 5. Volume fades in over 1 second on start and out over 1 second on stop, so no click is audible.
  - 6. Headphone disconnection pauses playback and shows a notice on next open.
  - 7. Background continuation is unverified per platform; the app must test it before claiming it in the UI.
- **Data:** playback state, last interruption cause, per soundscape volume.
- **API and events:** none.
- **UI:** no new UI; the soundscape bar reflects the state.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` (extended for interruption handling), `apps/web/src/lib/audio-graph.ts` (crossfade), shell package for background mode.
- **Dependencies:** AMB-100, AMB-105.
- **Acceptance:**
  - [ ] Crossfade is 400 ms and no click is audible.
  - [ ] Transient interruptions resume, others do not.
  - [ ] Only one soundscape can play.
  - [ ] Headphone disconnection pauses.
- **Test plan:** unit (crossfade envelope math), manual script (call during playback, unplug headphones, background the app).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/web/src/lib/audio-engine.ts` and `audio-graph.ts` exist with graph based playback; interruption and background handling are not confirmed.
- **Arabic and RTL:** No text on this path beyond the bar; the bar mirrors.

### AMB-1004 Screen on and idle behavior during a session

- **Parent / sub-features:** child of AMB-001, children AMB-1004.1 (keep awake), AMB-1004.2 (idle detection), AMB-1004.3 (battery)
- **What it does:** During a session the app can keep the screen awake on request, detects idle time to offer a pause, and backs off when the battery is low.
- **Rules and edge cases:**
  - 1. Keeping the screen awake is opt in per session and off by default.
  - 2. Idle detection uses input inactivity only, never camera or microphone; after 10 minutes idle the app offers a pause in place.
  - 3. The offer is a prompt, not an automatic pause, and dismissing it snoozes for 15 minutes.
  - 4. Below 15 percent battery the app stops keeping the screen awake and says why in the session chip.
  - 5. A session with the screen awake dims to 30 percent brightness after 60 seconds of no input where the platform allows it.
  - 6. Idle detection never runs in a focus lock session, because the lock already owns the interaction model.
  - 7. Platform limits on keeping the screen awake are unverified per platform.
- **Data:** session settings `keepAwake`, idle timestamps local only.
- **API and events:** none.
- **UI:** an in place prompt with pause, snooze and dismiss.
- **Repo placement:** shell package and session store; battery read from `packages/core/src/focus-lock/battery.ts` patterns.
- **Dependencies:** AMB-001, AMB-040.
- **Acceptance:**
  - [ ] Keep awake is opt in.
  - [ ] No camera or microphone use for idle detection.
  - [ ] Low battery disables keep awake with a reason.
  - [ ] Idle detection is off in focus lock.
- **Test plan:** manual script (10 minutes idle, low battery simulation), unit (snooze timer).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus-lock/battery.ts` gates on battery, and `packages/core/src/shell/keep-awake.ts` holds the screen awake decision (opt in, dropped below 15 percent with a reason), the ten minute idle offer with its fifteen minute snooze, and the rule that idle detection is off in a focus lock session; the platform wake lock call is not built.
- **Arabic and RTL:** The prompt mirrors and its buttons keep the order start to end.

### AMB-1005 Multiple windows and monitors

- **Parent / sub-features:** child of AMB-1000, children AMB-1005.1 (placement), AMB-1005.2 (per window state), AMB-1005.3 (focus across windows)
- **What it does:** With more than one window or monitor, the app remembers where each window belongs, keeps one timer across all of them, and puts the ambient screen on the monitor the user chooses.
- **Rules and edge cases:**
  - 1. Window bounds are stored per monitor identity, so unplugging a monitor does not lose the other monitor's layout.
  - 2. The ambient full screen view opens on the last used monitor or asks when there is more than one and none was used before.
  - 3. Two windows never show two independent timers; the second window joins the running session.
  - 4. A window opened on a monitor that no longer exists opens on the primary monitor at default size.
  - 5. Focus lock applies to the window that started it; another window shows the lock state read only.
  - 6. Closing the last window ends the session only after the quit prompt.
  - 7. Window placement is stored locally and never synced, because monitor setups differ per device.
- **Data:** `window_bounds` keyed by monitor id, local only.
- **API and events:** none.
- **UI:** monitor picker in the ambient view settings.
- **Repo placement:** shell package (new).
- **Dependencies:** AMB-1000, AMB-040.
- **Acceptance:**
  - [ ] Bounds survive a monitor unplug.
  - [ ] Only one timer across windows.
  - [ ] Missing monitor falls back to primary.
  - [ ] Placement never syncs.
- **Test plan:** manual script (unplug a monitor, open two windows, start focus lock in one).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/shell/window-bounds.ts` stores bounds per monitor, falls back to the primary monitor at the default size when a monitor is gone, joins a second window to the running session and keeps a focus lock to the window that started it; the multi window shell is not built.
- **Arabic and RTL:** The monitor picker mirrors; the ambient view keeps the user's direction setting on every monitor.

### AMB-1006 Installable app shell

- **Parent / sub-features:** child of AMB-001, children AMB-1006.1 (install), AMB-1006.2 (offline start), AMB-1006.3 (updates)
- **What it does:** The web app can be installed to a device home screen or desktop, starts offline to the focus screen with cached data, and updates without breaking a running session.
- **Rules and edge cases:**
  - 1. Install is offered from the browser's own prompt and a single in app hint, dismissed permanently on request.
  - 2. The shell caches the app code, fonts and the last session snapshot so the focus screen opens offline.
  - 3. An update is fetched in the background and applied on next launch, never during a running session.
  - 4. If a session is running when an update is ready, the app shows "update after this session" and applies it at the end.
  - 5. Offline start shows the last snapshot with its age; actions that need the network are disabled with a reason.
  - 6. The shell never caches documents or personal content beyond the snapshot needed for the focus screen.
  - 7. No paid store listing is required: this is the browser install path only.
- **Data:** service worker cache names, snapshot key.
- **API and events:** none.
- **UI:** install hint in settings and one dismissible banner.
- **Repo placement:** web app shell and service worker (new), `apps/web/app/focus/page.tsx` offline path.
- **Dependencies:** AMB-001, AMB-600.
- **Acceptance:**
  - [ ] Focus screen opens offline from cache.
  - [ ] Update never interrupts a session.
  - [ ] No personal content beyond the snapshot is cached.
  - [ ] Dismissing the hint is permanent.
- **Test plan:** manual script (install, go offline, start a session, release an update mid session), cache inspection.
- **Sources:** our design.
- **Baseline:** `[~]` a Next.js web app exists and `packages/core/src/shell/install-shell.ts` holds the cache allowlist, the update decision (never during a running session) and the offline start plan; no service worker or install path exists in the repo yet.
- **Arabic and RTL:** The install hint and offline notices are translated and mirror; the offline snapshot respects locale digits.
