/**
 * Keeps the offline write queue moving while the app is online.
 *
 * The queue used to flush only when reachability changed. That covers the first attempt
 * and not the second: a flush that fails puts a backoff on the head entry, and the next
 * reachability-triggered flush (or the settings button) returns immediately because that
 * head is not due yet. Nothing then looks at the queue again, so the banner keeps counting
 * changes that will not leave until the app restarts: a retry the user cannot trigger and
 * the app never schedules.
 *
 * This is the missing timer. It wakes at the head entry's next attempt time, flushes, and
 * arms itself again from whatever is left. It holds no state about the queue of its own, so
 * a reload, another tab and the settings list all see the same entries.
 */
import type { FlushResult, QueuedWrite } from './offline-queue'

/** A due entry is sent on the next turn of the event loop, not synchronously. */
export const PUMP_IMMEDIATE_MS = 0
/** Upper bound between attempts, matching the queue's own backoff cap. */
export const PUMP_MAX_DELAY_MS = 60_000

/** The two timer calls the pump needs, so tests can drive it without a real clock. */
export interface PumpTimers {
  setTimeout: (handler: () => void, ms: number) => unknown
  clearTimeout: (handle: unknown) => void
}

const defaultTimers: PumpTimers = {
  setTimeout: (handler, ms) => setTimeout(handler, ms),
  clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
}

/**
 * How long to wait before the next flush, or null when there is nothing to send.
 *
 * Only the head is considered: the queue replays in order, so a later entry being due
 * earlier than the head is not a reason to send it first.
 */
export function nextFlushDelayMs(entries: QueuedWrite[], now: number): number | null {
  const head = entries[0]
  if (!head) return null
  const due = head.nextAttemptAt
  if (due === undefined) return PUMP_IMMEDIATE_MS
  const wait = due - now
  if (wait <= 0) return PUMP_IMMEDIATE_MS
  return Math.min(wait, PUMP_MAX_DELAY_MS)
}

export interface QueuePumpOptions {
  /** The queue as it is on disk right now. */
  load: () => QueuedWrite[]
  /** Replays what is due; the same function the settings button uses. */
  flush: () => Promise<FlushResult>
  now?: () => number
  timers?: PumpTimers
}

export interface QueuePump {
  /** Look at the queue now and arm the next attempt. Safe to call any number of times. */
  kick: () => void
  /** Stop for good: the armed timer is cancelled and no further flush starts. */
  stop: () => void
  /** True while a flush is in flight or a timer is armed. */
  isActive: () => boolean
}

/**
 * A pump over one queue.
 *
 * A flush and a kick can arrive at the same moment (a timer fires while the settings list
 * announces a change), so a flush is never started while one is in flight: the arm at the
 * end of the running flush reads the queue again and picks up whatever the kick saw.
 */
export function createQueuePump(options: QueuePumpOptions): QueuePump {
  const now = options.now ?? (() => Date.now())
  const timers = options.timers ?? defaultTimers
  let timer: unknown = null
  let running = false
  let stopped = false

  const clear = () => {
    if (timer === null) return
    timers.clearTimeout(timer)
    timer = null
  }

  const run = async (): Promise<void> => {
    if (stopped || running) return
    running = true
    try {
      await options.flush()
    } catch {
      // A flush that throws still left the queue as it was; the arm below reads it again.
    } finally {
      running = false
    }
    arm()
  }

  function arm(): void {
    clear()
    if (stopped || running) return
    const delay = nextFlushDelayMs(options.load(), now())
    if (delay === null) return
    timer = timers.setTimeout(() => {
      timer = null
      void run()
    }, delay)
  }

  return {
    kick: () => {
      if (stopped || running) return
      arm()
    },
    stop: () => {
      stopped = true
      clear()
    },
    isActive: () => running || timer !== null,
  }
}

interface SharedPump {
  pump: QueuePump
  refs: number
}

let shared: SharedPump | null = null

/**
 * One pump per tab, shared by every screen that shows the queue.
 *
 * The banner and the settings list mount at the same time; two pumps would fire together,
 * both read the same head entry and send it twice. The first caller creates the pump and
 * the last one to stop turns it off. Every caller passes the same queue functions, so the
 * options of the first caller are the ones that matter.
 */
export function startQueuePump(options: QueuePumpOptions): { kick: () => void; stop: () => void } {
  if (!shared) shared = { pump: createQueuePump(options), refs: 0 }
  const current = shared
  current.refs += 1
  current.pump.kick()
  let stopped = false
  return {
    kick: () => {
      if (!stopped) current.pump.kick()
    },
    stop: () => {
      if (stopped) return
      stopped = true
      current.refs -= 1
      if (current.refs > 0) return
      current.pump.stop()
      if (shared === current) shared = null
    },
  }
}

/** Test seam: forget the shared pump so each test starts from nothing. */
export function resetQueuePump(): void {
  shared?.pump.stop()
  shared = null
}
