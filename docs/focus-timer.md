# Global focus timer — architecture

One engine, visible everywhere, calm completions.

## Layers

```
packages/core/src/focus-timer/   ← PURE wall-clock engine (state machine, drift-free)
apps/web/src/lib/use-global-timer.tsx  ← provider: persistence, events → session PATCH + gated notifications
apps/web/src/components/dashboard/TimerWidget.tsx  ← home-page widget (registered in BUILT_IN_WIDGETS)
apps/web/src/components/TimerChip.tsx  ← compact nav chip (desktop sidebar + mobile header)
```

## Why wall-clock

State stores absolute `endsAt` instants; remaining time is _derived_
(`remainingSeconds(state, now)`), never accumulated. Backgrounding, device
sleep and reloads therefore cannot drift the clock, and any surface can show
the timer without owning it.

Only a counting-down phase ticks. The provider schedules its 1 Hz re-render
while the phase is `focusing` or `breaking` and clears it otherwise: an idle
timer has no deadline at all, and a paused one carries the seconds it stopped
at in `pausedRemainingSeconds`, so there is no number for a tick to move. An
idle app therefore does no per-second work, and because the deadline is
absolute, switching the tick off cannot let anything go stale - the tick that
resumes with a block reads the same `endsAt` the platform was handed.

## Persistence

Device-local `localStorage` (`lh-focus-timer-state`), validated by zod on
load — corrupt data degrades to idle, never crashes the shell. Timer state is
a _device_ fact (like OS permissions); the graded session history lives in
`focus_sessions` via the canonical API.

## Completion flow

1. `advance(state, now)` derives `focus_complete` / `break_complete`
   (at most one of each per call — missed-hours gaps settle calmly, never
   spam 20 notifications).
2. Focus blocks PATCH their `focus_sessions` row (`/api/focus/[id]`), so XP
   and stats flow through the one canonical path.
3. Both events pass the **Notification Center gate** (`evaluateDelivery` —
   master switch, DND, channel choice, quiet hours, daily cap) before any OS
   notification; every decision lands in the `notification_log` ledger.
4. Foreground users also get a toast.

## Rules for contributors

- Never tick-accumulate time — derive from `endsAt`.
- Never call OS notification APIs directly from timer code; go through the
  gate (`evaluateDelivery`) + `platform/permissions.ts` helpers.
- The focus page's graded session flow (friction gate, leaks, Max Focus)
  remains authoritative; the global engine is the lightweight pomodoro
  companion and logs through the same session API.

## The live countdown outside the app (Android, Windows)

A running block also shows a countdown away from the app. Both platforms are driven from one
payload, `liveTimerPayload(state, now)` in `packages/core/src/focus-timer`, and that payload carries
the block's **end instant** and never a remaining count. A count would have to be re-pushed every
second to stay true, which is exactly the battery cost and the rate limit this design avoids.

**Android** (`FocusTimerService`, `FocusTimerNotificationPlugin`). An ongoing notification with
`setWhen(endsAt)` + `setUsesChronometer(true)` + `setChronometerCountDown(true)`: SystemUI renders
the digits, once a second, on its own. The countdown therefore keeps moving with the app
backgrounded, the WebView suspended or its process gone, and the app does no per-second work at all.
Pause and Stop are notification actions that apply the same engine transitions the page uses
(`applyLiveTimerAction`). When a webview is alive it hears a `focus-timer-action` event and applies
it immediately; when it is not, the action is parked in SharedPreferences and applied on the next
mount, so a block stopped from the shade never comes back running. The end-of-block alarm is inexact
(`setAndAllowWhileIdle`), so it needs no exact-alarm permission, and doze can delay only the cleanup
card, never the digits it shows.

**Windows** (`apps/native/src-tauri/src/live_timer.rs`). A Windows notification body is static text
with no chronometer, and re-posting one every second would spam Action Center and wake the CPU for
nothing. The tray tooltip is the Windows surface that stays visible while the app is minimised, so
the shell writes the countdown there (`Read ch. 4 · Focus 3: 10:00 left`) and refreshes it every
60 s. The refresh thread exists only while a block runs: an idle app wakes nothing.

Rules for contributors:

- Never send a remaining count to the shell. Send the deadline.
- The push key is `liveTimerNotificationKey` — phase, deadline, task. The 1 Hz render tick pushes
  nothing, and a paused block is not re-posted once a second.
- A shell that refuses the call is not a timer failure: the bridge swallows it and the timer keeps
  running without a notification.
- The completion *alert* still goes through the Notification Center gate. The countdown card is not
  an alert, and on Android it flips to a quiet "done" line at the deadline rather than firing.
