/**
 * How long API routes actually take, measured on the server.
 *
 * The client-side log in `src/lib/request-timing.ts` says which path felt slow; this says
 * which handler was slow, which is the difference between "the network was bad" and "this
 * route reads a table nobody indexed". It is deliberately small: a bounded ring of the
 * slowest recent routes, no request bodies, no query strings, ids reduced to `:id`.
 *
 * Kept in module scope, so it is per-process and lost on restart. That is enough for a
 * developer looking at a slow screen and for a support report; it is not a metrics system
 * and should not be treated as one.
 */
import { scrubPath } from '@/lib/request-timing'

export interface RouteTiming {
  /** Scrubbed path: query dropped, id-shaped segments replaced with `:id`. */
  path: string
  method: string
  ms: number
  status: number
  at: string
}

/** Slower than this is worth keeping. */
export const SLOW_ROUTE_MS = 750
/** Bounded so a long-lived process cannot grow this without limit. */
export const MAX_ROUTE_TIMINGS = 100

const timings: RouteTiming[] = []

/**
 * Where a kept timing is announced. Defaults to the server console so a slow route shows
 * up in the log the app already writes; tests replace it to assert the line.
 */
export interface TimingLogger {
  warn: (message: string, line: string) => void
}

let logger: TimingLogger | null = {
  warn: (message, line) => console.warn(message, line),
}

export function setRouteTimingLogger(next: TimingLogger | null): void {
  logger = next
}

/**
 * Records one finished route call. Fast successes are dropped unless `force` is set;
 * failures are always kept, because a route that fails slowly is the worst kind.
 */
export function recordRouteTiming(
  timing: Omit<RouteTiming, 'path'> & { path: string },
  force = false,
): RouteTiming[] {
  if (!force && timing.status < 400 && timing.ms < SLOW_ROUTE_MS) return timings
  const kept: RouteTiming = { ...timing, path: scrubPath(timing.path) }
  timings.push(kept)
  while (timings.length > MAX_ROUTE_TIMINGS) timings.shift()
  // The line carries the scrubbed path, the method, the duration and the status, and
  // nothing else: a route timing must never become a place request data leaks into.
  logger?.warn(
    '[api] slow route',
    JSON.stringify({
      action: 'api.route.slow',
      path: kept.path,
      method: kept.method,
      durationMs: kept.ms,
      status: kept.status,
      at: kept.at,
    }),
  )
  return timings.slice()
}

/** Slowest first. */
export function slowRoutes(limit = 20): RouteTiming[] {
  return timings
    .slice()
    .sort((a, b) => b.ms - a.ms)
    .slice(0, limit)
}

export function routeTimings(): RouteTiming[] {
  return timings.slice()
}

export function clearRouteTimings(): void {
  timings.length = 0
}
