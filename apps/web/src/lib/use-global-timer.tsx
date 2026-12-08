'use client'

/**
 * Global focus timer provider — one timer for the whole app.
 *
 * Mounted once in `Providers`, it owns the engine state, persists it to
 * localStorage (so a reload or app restart resumes the exact same session —
 * wall-clock `endsAt` makes that drift-free), reconciles on
 * visibilitychange, and turns derived completion events into:
 *
 * 1. a canonical focus-session PATCH (XP flows through the one grading path),
 * 2. a user-managed notification via the Notification Center gate
 *    (channel `focus_complete` / `break_complete`),
 * 3. a toast for the foreground case.
 *
 * No page owns the timer; pages consume it via {@link useGlobalTimer}.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { cancelSettlement, createStartLatch } from './timer-settle'
import {
  advance,
  addTimerLeak,
  applyLiveTimerAction,
  canAdoptRunningSession,
  cancelTimer,
  channelForEvent,
  deserializeTimerState,
  extendFocus,
  idleTimerState,
  isFocusing,
  liveTimerNotificationKey,
  liveTimerPayload,
  pauseTimer,
  remainingSeconds,
  resumeTimer,
  serializeTimerState,
  setTimerTask,
  startBreak,
  startFocus,
  timerStartConfigSchema,
  describePhase,
  type FocusTimerState,
  type LiveTimerAction,
  type RunningSessionRow,
  type TimerStartConfigInput,
} from '@learning-hub/core/focus-timer'
import { formatAppElapsed } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import {
  defaultNotificationPrefs,
  evaluateDelivery,
  parseNotificationPrefs,
  type NotificationPrefs,
} from '@learning-hub/core/notification-center'
import { useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { settleFocusSession, type FocusSettlement } from './focus-session-settle'
import { deliverLocalNotification } from '@/platform/permissions'
import { onLiveTimerAction, syncLiveTimer, takePendingLiveTimerAction } from '@/platform/live-timer'

const STORAGE_KEY = 'lh-focus-timer-state'

/**
 * A wall clock that moves more than this against the monotonic clock did not move with the
 * device's real time: it is a jump. Below it the two clocks differ only by tick jitter.
 */
const CLOCK_JUMP_TOLERANCE_MS = 2_000

/** Real elapsed time, which a change of the wall clock cannot move. */
const monotonicNow = (): number =>
  typeof performance !== 'undefined' ? performance.now() : Date.now()

interface GlobalTimerApi {
  state: FocusTimerState
  /** Live remaining seconds (recomputed on every tick). */
  remaining: number
  clock: string
  phaseLabel: string
  /** The block's planned length, extensions included. */
  plannedMinutes: number
  /** The block's task label, or null. */
  task: string | null
  /** Tab switches counted during this block. */
  leaks: number
  /** The server session this block settles into, or null while it never got one. */
  sessionId: number | null
  /** A focus block is running or paused (not a break, not idle). */
  focusing: boolean
  /** Start a focus block (creates the server session; returns its id). */
  start: (config: TimerStartConfigInput) => Promise<void>
  pause: () => void
  resume: () => void
  cancel: () => void
  /** Continue manually when autoBreak is off. */
  continueToBreak: () => void
  /**
   * Move the end of the running block (spec 08 file 17, AMB-1702). The limits are the core
   * rules, so the scene screen and the focus page refuse the same extensions.
   */
  extend: (minutes: number) => { ok: true } | { ok: false; refused: string }
  /** The block's task, set from either screen that runs it. */
  setTask: (task: string) => void
  /** One more hidden document during the block. */
  addLeak: () => void
  /** End the block now, keeping the minutes spent. */
  end: (options?: { completed?: boolean; keepElapsed?: boolean }) => Promise<void>
  /**
   * Attach a session the server already created (Max Focus starts its own) to the timer, so the
   * one timer shows it and settles it instead of a second one running beside it.
   */
  adopt: (input: {
    sessionId: number
    plannedMinutes: number
    task?: string | null
    startedAt: string
    type?: 'pomodoro' | 'deep' | 'custom'
  }) => void
  /**
   * Start a block positioned at a past moment, with no server row (F22). The device that claimed a
   * moved session continues one that is already under way: the clock has to show the time already
   * done. The session's record is written once, by the lifecycle machine when it ends, so this
   * deliberately creates nothing on the server - a row here would be a second record of one session.
   */
  startAt: (input: { minutes: number; task?: string | null; startedAtMs: number }) => void
}

const TimerContext = createContext<GlobalTimerApi | null>(null)

/** Read + validate persisted state (device-local by design; see docs/focus-timer.md). */
function loadState(): FocusTimerState {
  if (typeof window === 'undefined') return idleTimerState()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return idleTimerState()
    return deserializeTimerState(JSON.parse(raw)) ?? idleTimerState()
  } catch {
    return idleTimerState()
  }
}

export function GlobalTimerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<FocusTimerState>(idleTimerState)
  const [, setTick] = useState(0) // 1Hz re-render for the clock
  const stateRef = useRef(state)
  stateRef.current = state
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const prefsRef = useRef<NotificationPrefs | null>(null)
  /** The wall and monotonic readings the current deadline was written at. */
  const clockRef = useRef<{ endsAt: string; wall: number; mono: number } | null>(null)
  /**
   * Latest handler for a notification action (pause/resume/stop from the shade). Assigned below,
   * once the callbacks it needs exist, and read through the ref so the subscription is set up once.
   */
  const applyRemoteRef = useRef<(action: LiveTimerAction) => void>(() => {})
  /** Latest completion handler (avoids stale closures in the 1s interval). */
  const eventsHandlerRef = useRef<
    (from: FocusTimerState, to: FocusTimerState, events: string[]) => Promise<void>
  >(async () => {})

  // Rehydrate once after mount (client-only; SSR stays idle).
  useEffect(() => {
    const restored = loadState()
    // Missed completions fire immediately on load (idempotent via advance()).
    const { state: next, events } = advance(restored, new Date())
    setState(next)
    if (events.length > 0) void eventsHandlerRef.current(restored, next, events)
  }, [])

  // Persist every state change.
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeTimerState(state)))
    } catch {
      /* storage quota — the in-memory timer keeps working */
    }
  }, [state])

  // The readings the current deadline was written at. A deadline an action just wrote (start,
  // resume, extend, a break) is re-anchored, never corrected: it is correct at that moment.
  useEffect(() => {
    clockRef.current = { endsAt: state.endsAt, wall: Date.now(), mono: monotonicNow() }
  }, [state])

  /**
   * Is a deadline counting down right now? Only `focusing` and `breaking` are: idle has no deadline
   * at all, and a paused block carries the seconds it stopped at in `pausedRemainingSeconds`.
   */
  const counting = state.phase === 'focusing' || state.phase === 'breaking'

  // 1Hz tick + visibility reconciliation (background tabs throttle intervals, so the next visible
  // frame reconciles). The tick is scheduled only while a deadline is counting down. It used to run
  // from mount, forever, which committed a render every second on every page — including the ones
  // where nothing is running — to redraw a number that could not change. Nothing goes stale while
  // it is off: the deadline is absolute (`endsAt`), so the tick that resumes with a block reads the
  // same instant the platform was handed, and a paused block's remaining time is frozen in state
  // rather than derived from the clock.
  //
  // A block's length is real elapsed time, not clock digits: when the wall clock jumps away from
  // the monotonic clock the deadline moves with the jump, so a forward jump cannot end the block
  // and a backward jump cannot lengthen it (AMB-5300 rules 1 and 2, AMB-5303 rules 1 and 2). A
  // state an action changed since the last tick re-anchors instead of correcting: that action
  // already wrote a deadline from the wall clock at the moment the person pressed it.
  useEffect(() => {
    const reconcile = (writeBack: boolean) => {
      const current = stateRef.current
      const wall = Date.now()
      const mono = monotonicNow()
      const previous = clockRef.current
      let base = current
      if (
        previous !== null &&
        previous.endsAt === current.endsAt &&
        (current.phase === 'focusing' || current.phase === 'breaking')
      ) {
        const drift = wall - previous.wall - (mono - previous.mono)
        if (Math.abs(drift) > CLOCK_JUMP_TOLERANCE_MS) {
          base = {
            ...current,
            endsAt: new Date(new Date(current.endsAt).getTime() + drift).toISOString(),
          }
          stateRef.current = base
          setState(base)
        }
      }
      const { state: next, events } = advance(base, new Date(wall))
      if (events.length > 0) {
        void eventsHandlerRef.current(base, next, events)
        setState(next)
      } else if (writeBack) {
        setState(next) // always write back: recompute keeps persisted endsAt fresh
      }
    }
    const t = counting
      ? setInterval(() => {
          reconcile(false)
          setTick((n) => n + 1)
        }, 1000)
      : null
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      reconcile(true)
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    return () => {
      if (t !== null) clearInterval(t)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
    }
    // `counting` is the whole switch: the listeners stay mounted while idle (a block restored from
    // another screen, or one whose tab was throttled while hidden, reconciles on the next visible
    // frame rather than waiting for a tick that is not running).
  }, [counting])

  /** Settle the server session + notify, honoring the Notification Center gate. */
  const handleEvents = async (from: FocusTimerState, _to: FocusTimerState, events: string[]) => {
    for (const event of events) {
      if (event === 'focus_complete') {
        const settlement = await settleSession(from, true)
        await notify(
          event,
          from,
          'Focus session complete',
          from.task ? `“${from.task}” — take your break.` : 'Take your break.',
        )
        // A queued settlement is not a saved one: say which happened rather than letting
        // the toast imply the minutes reached the server.
        const kept = settlement === 'queued'
        toast({
          title: kept ? 'Focus session saved on this device' : 'Focus session complete',
          description: kept
            ? 'It will sync when the connection is back.'
            : from.task
              ? `“${from.task}”`
              : undefined,
          tone: 'success',
        })
        void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      } else if (event === 'break_complete') {
        await notify(event, from, 'Break over', 'Ready for the next focus block?')
        toast({
          title: 'Break over',
          description: 'Ready for the next focus block?',
          tone: 'neutral',
        })
      }
    }
  }

  /**
   * Settle a session against the server. Stable across renders: it reads its arguments and module
   * imports only, so the callbacks that call it can list it as a dependency and keep a dependency
   * list that is true. It used to be rebuilt every render, which left `end` unable to name it.
   */
  const settleSession = useCallback(
    async (
      from: FocusTimerState,
      completed: boolean,
      at: Date = from.endsAt ? new Date(from.endsAt) : new Date(),
      actualOverride?: number,
    ): Promise<FocusSettlement> => {
      const actualMinutes =
        actualOverride ??
        Math.max(0, Math.round((from.plannedMinutes * 60 - remainingSeconds(from, at)) / 60))
      // A settlement that cannot reach the server is queued, not dropped: these minutes are
      // the only record of a block the person actually sat through.
      return settleFocusSession({
        sessionId: from.serverSessionId ?? null,
        actualMinutes,
        completed,
        leaks: from.leaks,
      })
    },
    [],
  )

  const notify = async (
    event: string,
    prefsState: FocusTimerState,
    title: string,
    body: string,
  ) => {
    try {
      // Fetch prefs fresh at fire time (the user may have changed them mid-session).
      const res = prefsRef.current
        ? { prefs: prefsRef.current, deliveredToday: 0 }
        : ((await fetchPrefs()) ?? { prefs: defaultNotificationPrefs(), deliveredToday: 0 })
      prefsRef.current = res.prefs
      const decision = evaluateDelivery(
        channelForEvent(event === 'focus_complete' ? 'focus_complete' : 'break_complete'),
        res.prefs,
        {
          now: new Date(),
          deliveredToday: res.deliveredToday,
        },
      )
      // Ledger records every decision (delivered AND suppressed).
      void apiSend('/api/notifications/log', 'POST', {
        channel: channelForEvent(event === 'focus_complete' ? 'focus_complete' : 'break_complete'),
        title,
        body,
        actionUrl: null,
        decision,
        createdAt: new Date().toISOString(),
      }).catch(() => {})
      if (decision === 'deliver') await deliverLocalNotification(title, body)
    } catch {
      /* notification pipeline must never break the timer */
    }
  }

  const fetchPrefs = async (): Promise<{
    prefs: NotificationPrefs
    deliveredToday: number
  } | null> => {
    try {
      const data = await apiGetPrefs()
      return data
    } catch {
      return null
    }
  }

  eventsHandlerRef.current = handleEvents

  // A block stopped before its end owes the server its minutes. Cancel and a replacing start both
  // end a block, so both go through this one write: the row is settled with what was spent, never
  // left open.
  const settleStopped = useCallback(
    (prev: FocusTimerState) => {
      const owed = cancelSettlement(prev, new Date())
      if (!owed) return
      // Same rule as a completion: the minutes stopped at are kept, not thrown away
      // because the server did not answer at that exact moment.
      void settleFocusSession({
        sessionId: owed.sessionId,
        actualMinutes: owed.actualMinutes,
        completed: false,
        leaks: owed.leaks,
      }).then((settlement) => {
        if (settlement !== 'queued') return
        toast({
          title: 'Stopped time saved on this device',
          description: 'It will sync when the connection is back.',
          tone: 'neutral',
        })
      })
    },
    [toast],
  )

  /**
   * The OS countdown — an ongoing Android notification whose chronometer SystemUI renders from the
   * end instant, or the Windows tray tooltip. Pushed on every transition and never on a tick.
   *
   * `liveTimerNotificationKey` is the identity of what the device is showing (phase, deadline,
   * task), so the 1 Hz render tick above costs the bridge nothing: the digits come from a deadline
   * the platform already has, which is why the countdown keeps moving with the screen off and the
   * webview paused. A null payload withdraws the notification.
   */
  const pushedLiveKey = useRef<string | null | undefined>(undefined)
  useEffect(() => {
    const key = liveTimerNotificationKey(state)
    if (key === pushedLiveKey.current) return
    // First render after a reload starts idle. There is nothing to withdraw yet, and the restored
    // session is about to be pushed: touching the shade here would only flicker it.
    if (pushedLiveKey.current === undefined && key === null) {
      pushedLiveKey.current = null
      return
    }
    pushedLiveKey.current = key
    void syncLiveTimer(liveTimerPayload(state, new Date()))
  }, [state])

  /**
   * An action the notification took while no webview was listening — Pause or Stop pressed with
   * the app backgrounded and its process reclaimed. Applied once on mount, through the same
   * handler as the live event, so the timer never comes back showing a block the user stopped.
   */
  const consumedPendingAction = useRef(false)
  useEffect(() => {
    if (consumedPendingAction.current) return
    consumedPendingAction.current = true
    void takePendingLiveTimerAction().then((action) => {
      if (action !== null) applyRemoteRef.current(action)
    })
  }, [])

  /**
   * Notification actions taken while this webview IS alive. The shell fires them as an event, and
   * they land on the same engine a button on the page uses, so the shade and the page cannot
   * disagree about whether the block is running.
   */
  useEffect(() => {
    let unlisten: (() => void) | null = null
    let cancelled = false
    void onLiveTimerAction((action) => {
      applyRemoteRef.current(action)
      // The parked copy exists for a webview that was not running; this one just handled it.
      void takePendingLiveTimerAction()
    }).then((stop) => {
      if (cancelled) stop?.()
      else unlisten = stop
    })
    return () => {
      cancelled = true
      unlisten?.()
    }
  }, [])

  /**
   * One place where an OS action becomes engine state. `stop` settles the server row exactly as the
   * page's cancel does — a block stopped from the shade keeps the minutes it spent — while pause
   * and resume are the same pure transitions the page calls. Read through a ref so the effects
   * above never need to be re-subscribed when a dependency changes.
   */
  applyRemoteRef.current = (action: LiveTimerAction) => {
    if (action === 'stop') {
      settleStopped(stateRef.current)
      setState((prev) => applyLiveTimerAction(prev, 'stop', new Date()))
      void queryClient.invalidateQueries({ queryKey: ['focus'] })
      return
    }
    setState((prev) => applyLiveTimerAction(prev, action, new Date()))
  }

  const startLatch = useRef(createStartLatch())

  const start = useCallback(
    async (config: TimerStartConfigInput) => {
      const cfg = timerStartConfigSchema.parse(config)
      if (!startLatch.current.tryEnter()) return
      try {
        // One timer: a block that is already running is replaced, never started beside (the core
        // engine refuses a second start, and a screen that asked for one must not crash on it).
        // The block it replaces is settled first, the way a cancel settles it.
        if (
          stateRef.current.phase === 'focusing' ||
          stateRef.current.phase === 'breaking' ||
          stateRef.current.phase === 'paused'
        ) {
          settleStopped(stateRef.current)
          setState((prev) => cancelTimer(prev))
        }
        let serverSessionId: number | null = null
        try {
          const created = await apiSend<{ session: { id: number } }>('/api/focus', 'POST', {
            plannedMinutes: cfg.plannedMinutes,
            type: cfg.type,
            task: cfg.task ?? undefined,
            protocol: cfg.protocol ?? undefined,
          })
          serverSessionId = created?.session?.id ?? null
        } catch {
          // Offline/worker hiccup: run the timer device-only; completion logs later.
        }
        setState((prev) => startFocus(prev, { ...cfg, serverSessionId }, new Date()))
        void queryClient.invalidateQueries({ queryKey: ['focus'] })
      } finally {
        startLatch.current.leave()
      }
    },
    [queryClient, settleStopped],
  )

  /**
   * The local half of a claimed move (F22): the same engine, started at the position the other
   * device left off, and no POST /api/focus - the server is not told about a session it will hear
   * about once, at its end.
   */
  const startAt = useCallback(
    (input: { minutes: number; task?: string | null; startedAtMs: number }) => {
      const prev = stateRef.current
      if (prev.phase === 'focusing' || prev.phase === 'breaking' || prev.phase === 'paused') {
        settleStopped(prev)
      }
      setState((base) => {
        const cleared =
          base.phase === 'focusing' || base.phase === 'breaking' || base.phase === 'paused'
            ? cancelTimer(base)
            : base
        return startFocus(
          cleared,
          {
            plannedMinutes: Math.min(180, Math.max(1, Math.round(input.minutes))),
            type: 'custom',
            task: input.task ?? null,
            serverSessionId: null,
          },
          new Date(input.startedAtMs),
        )
      })
    },
    [settleStopped],
  )

  const pause = useCallback(() => setState((prev) => pauseTimer(prev, new Date())), [])
  const resume = useCallback(() => setState((prev) => resumeTimer(prev, new Date())), [])
  const cancel = useCallback(() => {
    settleStopped(stateRef.current)
    setState((p) => cancelTimer(p))
    void queryClient.invalidateQueries({ queryKey: ['focus'] })
  }, [queryClient, settleStopped])
  const continueToBreak = useCallback(() => setState((prev) => startBreak(prev, new Date())), [])

  /**
   * Move the end of the running block. The limits are core rules, so both screens refuse the same
   * extensions, and the server row's planned length follows so the record and the timer agree.
   */
  const extend = useCallback((minutes: number): { ok: true } | { ok: false; refused: string } => {
    const result = extendFocus(stateRef.current, minutes, new Date())
    if ('refused' in result) return { ok: false, refused: result.refused }
    setState(result.state)
    const sessionId = result.state.serverSessionId
    if (sessionId !== null) {
      void apiSend(`/api/focus/${sessionId}`, 'PATCH', {
        plannedMinutes: result.state.plannedMinutes,
      }).catch(() => {
        /* the block keeps its new end on this device; the record catches up on the next write */
      })
    }
    return { ok: true }
  }, [])

  /** The block's task label, set from whichever screen is showing the block. */
  const setTask = useCallback((task: string) => {
    const next = setTimerTask(stateRef.current, task)
    setState(next)
    if (next.serverSessionId !== null) {
      void apiSend(`/api/focus/${next.serverSessionId}`, 'PATCH', { task: next.task ?? '' }).catch(
        () => {
          /* best effort: the settlement writes the rest */
        },
      )
    }
  }, [])

  /** One more hidden document during this block (counted on the timer, not on a page). */
  const addLeak = useCallback(() => setState((prev) => addTimerLeak(prev)), [])

  /**
   * End the block now. The minutes spent are kept unless the caller says otherwise, and the
   * session is settled exactly as a completion is, so ending from the scene screen records the
   * same row the focus page would have written.
   */
  const end = useCallback(
    async (options?: { completed?: boolean; keepElapsed?: boolean }) => {
      const prev = stateRef.current
      if (prev.phase === 'idle') return
      const completed = options?.completed ?? false
      const keepElapsed = options?.keepElapsed ?? true
      const at = new Date()
      const settlement = await settleSession(prev, completed, at, keepElapsed ? undefined : 0)
      setState((p) => cancelTimer(p))
      if (settlement === 'queued') {
        toast({
          title: 'Stopped time saved on this device',
          description: 'It will sync when the connection is back.',
          tone: 'neutral',
        })
      }
      void queryClient.invalidateQueries({ queryKey: ['focus'] })
      void queryClient.invalidateQueries({ queryKey: queryKeys.focus })
    },
    // `settleSession` is a stable callback, so naming it here costs nothing and the list is true.
    [queryClient, toast, settleSession],
  )

  /**
   * Attach a session the server created (Max Focus) to the one timer, so the timer shows it and
   * settles it instead of a second countdown running beside the lock.
   *
   * A block it replaces owes the server its minutes, so it is settled here the way a cancel
   * settles it - but only when the adopted session is a different row. A re-adopt hands the timer
   * the session it is already holding, and settling that row would end the block that is about to
   * run (#5688). A paused block is replaced as well: `startFocus` accepts a paused state, so
   * leaving it in place would overwrite its row and its minutes silently.
   */
  const adopt = useCallback(
    (input: {
      sessionId: number
      plannedMinutes: number
      task?: string | null
      startedAt: string
      type?: 'pomodoro' | 'deep' | 'custom'
    }) => {
      const prev = stateRef.current
      const open = prev.phase === 'focusing' || prev.phase === 'breaking' || prev.phase === 'paused'
      const sameSession = prev.serverSessionId !== null && prev.serverSessionId === input.sessionId
      // Read before `setState`: settling is a side effect, and React may run an updater twice.
      if (open && !sameSession) settleStopped(prev)
      setState((base) => {
        const cleared =
          base.phase === 'focusing' || base.phase === 'breaking' || base.phase === 'paused'
            ? cancelTimer(base)
            : base
        return startFocus(
          cleared,
          {
            plannedMinutes: Math.min(180, Math.max(1, Math.round(input.plannedMinutes))),
            type: input.type ?? 'custom',
            task: input.task ?? null,
            serverSessionId: input.sessionId,
          },
          new Date(input.startedAt),
        )
      })
    },
    [settleStopped],
  )

  // A block the server says is still open (started on another screen, tab or device before this
  // one opened) becomes this device's timer, so one session is shown and settled everywhere. A row
  // that outlived its own length by hours is stale, not running, and is left alone.
  const adoptedFromServer = useRef(false)
  useEffect(() => {
    if (adoptedFromServer.current) return
    adoptedFromServer.current = true
    if (stateRef.current.phase !== 'idle') return
    void apiGet<{ running?: RunningSessionRow | null }>('/api/focus')
      .then((answer) => {
        const row = answer?.running
        if (!row || stateRef.current.phase !== 'idle') return
        if (!canAdoptRunningSession(row, Date.now())) return
        adopt({
          sessionId: row.id,
          plannedMinutes: row.plannedMinutes,
          task: row.task,
          startedAt: row.startedAt,
        })
      })
      .catch(() => {
        /* no answer is not a session: the timer stays idle */
      })
  }, [adopt])

  const remaining = remainingSeconds(state, new Date())
  const api = useMemo<GlobalTimerApi>(
    () => ({
      state,
      remaining,
      clock: formatAppElapsed(remaining),
      phaseLabel: describePhase(state),
      plannedMinutes: state.plannedMinutes,
      task: state.task,
      leaks: state.leaks,
      sessionId: state.serverSessionId,
      focusing: isFocusing(state),
      start,
      pause,
      resume,
      cancel,
      continueToBreak,
      extend,
      setTask,
      addLeak,
      end,
      adopt,
      startAt,
    }),
    [
      state,
      remaining,
      start,
      pause,
      resume,
      cancel,
      continueToBreak,
      extend,
      setTask,
      addLeak,
      end,
      adopt,
      startAt,
    ],
  )

  return <TimerContext.Provider value={api}>{children}</TimerContext.Provider>
}

/** Consume the global timer. Throws outside the provider (bug, not condition). */
export function useGlobalTimer(): GlobalTimerApi {
  const ctx = useContext(TimerContext)
  if (!ctx) throw new Error('useGlobalTimer must be used inside <GlobalTimerProvider>')
  return ctx
}

/**
 * The timer when a provider is mounted, or null.
 *
 * `useGlobalTimer` throws without a provider, which is right for a control that would silently do
 * nothing without the one shared timer. A page that only *reads* the timer is different: it has
 * something true to say when there is no provider, namely that no session is running. Requiring the
 * app-level provider for that turns a read into a crash, and the page renders blank.
 */
export function useOptionalGlobalTimer(): GlobalTimerApi | null {
  return useContext(TimerContext)
}

async function apiGetPrefs(): Promise<{ prefs: NotificationPrefs; deliveredToday: number } | null> {
  try {
    const res = await apiGet<{ ok: boolean; prefs: unknown; deliveredToday?: number }>(
      '/api/notifications/prefs',
    )
    if (!res?.prefs) return null
    return { prefs: parseNotificationPrefs(res.prefs), deliveredToday: res.deliveredToday ?? 0 }
  } catch {
    return null
  }
}
