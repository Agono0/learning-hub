/**
 * Cold-start timing marks.
 *
 * A startup that "feels slow" is almost never one phase, and guessing which phase
 * it is has burned us before. These marks name the phases on the real boot path
 * (client chunk evaluation, hydration, catalog chunk, hub-worker boot with its
 * sqlite-wasm/OPFS/database steps, the first API answer, the dashboard's first
 * paint) so a measurement can say where the milliseconds went instead of a
 * hunch. `scripts/perf/startup.mjs` drives the built webview bundle and reads
 * them back; on a device they are readable from `window.__lhStartup`.
 *
 * Cost is deliberately near zero: `performance.mark` plus one number per phase,
 * first write wins. Nothing here allocates on a hot path, awaits, or touches the
 * network, so leaving it in the shipped bundle cannot change what it measures.
 */

/** One phase → milliseconds since navigation start (main thread) or a duration (worker). */
export type StartupTimings = Record<string, number>

interface StartupSink {
  marks: StartupTimings
  /** Durations measured inside the hub worker, relative to its own boot. */
  worker?: StartupTimings
}

const GLOBAL_KEY = '__lhStartup'

function sink(): StartupSink | null {
  if (typeof window === 'undefined') return null
  const host = window as unknown as Record<string, StartupSink | undefined>
  return (host[GLOBAL_KEY] ??= { marks: {} })
}

function round(ms: number): number {
  return Math.round(ms * 10) / 10
}

/** Record the first time `phase` is reached, in ms since navigation start. */
export function markStartup(phase: string): void {
  if (typeof performance === 'undefined') return
  const s = sink()
  if (!s || phase in s.marks) return
  const at = performance.now()
  s.marks[phase] = round(at)
  try {
    performance.mark(`lh:${phase}`)
  } catch {
    // performance.mark can throw when the entry buffer is disabled; the number above is the record.
  }
}

/** Record a duration measured somewhere else (the worker) without pretending it is main-thread time. */
export function recordStartupDuration(phase: string, ms: number): void {
  const s = sink()
  if (!s || phase in s.marks) return
  s.marks[phase] = round(ms)
}

/** The hub worker's own boot breakdown, kept separately because its clock starts at worker boot. */
export function recordWorkerBoot(timings: StartupTimings): void {
  const s = sink()
  if (!s) return
  s.worker = { ...timings }
}

/** Snapshot for the harness and for a bug report pasted out of a device console. */
export function readStartupTimings(): { marks: StartupTimings; worker: StartupTimings } {
  const s = sink()
  return { marks: { ...(s?.marks ?? {}) }, worker: { ...(s?.worker ?? {}) } }
}
