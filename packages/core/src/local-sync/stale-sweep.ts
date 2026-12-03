/**
 * Timer that sweeps stale local sync sessions (LSYN-004 rule 5).
 *
 * SessionRegistry.sweepStale() only runs when something calls it. This module
 * gives the server one place to run it on a fixed interval. It does not start
 * itself: the caller decides when to call start() and stop().
 */

export interface StaleSweepRegistry {
  sweepStale(now?: number): number
}

export interface SweepTimers {
  setInterval(callback: () => void, ms: number): unknown
  clearInterval(handle: unknown): void
}

export interface StaleSweeperOptions {
  registry: StaleSweepRegistry
  intervalMs: number
  timers?: SweepTimers
  now?: () => number
  onError?: (error: unknown) => void
}

export interface StaleSweeper {
  /** Starts the interval. Calling it again while running does nothing. */
  start(): void
  /** Stops the interval. Calling it while stopped does nothing. */
  stop(): void
  /** Sweeps once now and returns how many sessions were abandoned. Never throws. */
  runOnce(): number
  readonly running: boolean
}

const defaultTimers: SweepTimers = {
  setInterval: (callback, ms) => globalThis.setInterval(callback, ms),
  clearInterval: (handle) => globalThis.clearInterval(handle as ReturnType<typeof setInterval>),
}

export function createStaleSweeper(options: StaleSweeperOptions): StaleSweeper {
  const { registry, intervalMs } = options
  if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
    throw new RangeError(`intervalMs must be a positive number, got ${intervalMs}`)
  }
  const timers = options.timers ?? defaultTimers
  const now = options.now ?? (() => Date.now())
  const onError =
    options.onError ?? ((error: unknown) => console.error('stale sync sweep failed', error))

  let handle: unknown = null
  let running = false

  const runOnce = (): number => {
    try {
      return registry.sweepStale(now())
    } catch (error) {
      onError(error)
      return 0
    }
  }

  return {
    start() {
      if (running) return
      handle = timers.setInterval(() => {
        runOnce()
      }, intervalMs)
      running = true
    },
    stop() {
      if (!running) return
      timers.clearInterval(handle)
      handle = null
      running = false
    },
    runOnce,
    get running() {
      return running
    },
  }
}
