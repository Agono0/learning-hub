/**
 * Sync-in-progress indicator state (spec 26-local-sync-device-discovery LSYN-036).
 *
 * A pure state machine: the caller passes the clock, so the behaviour is testable without timers.
 * The indicator shows a byte percentage when the total is known, and says it is working when it is
 * not. It collapses 5 s after the session reaches a terminal state, and it reports a stall when no
 * byte moved for 30 s while the session is still running. A stall is a warning only; it never
 * cancels or retries the session.
 */

export const PROGRESS_COLLAPSE_MS = 5_000
export const PROGRESS_STALL_MS = 30_000

export type ProgressPhase = 'idle' | 'running' | 'done' | 'failed'

export interface ProgressSample {
  /** Epoch milliseconds when the sample was taken. */
  at: number
  bytesIn: number
  bytesOut: number
  /** Known total bytes for the whole exchange, or null when the sender has not said yet. */
  bytesTotal: number | null
}

export interface ProgressView {
  phase: ProgressPhase
  /** 0..100 when the total is known, otherwise null (show "working" instead of a number). */
  percent: number | null
  /** True once no byte has moved for PROGRESS_STALL_MS while running. */
  stalled: boolean
  /** True when the indicator should no longer be drawn. */
  collapsed: boolean
}

/** Percent of bytes moved so far, clamped to 0..100, or null when the total is unknown. */
export function progressPercent(done: number, total: number | null): number | null {
  if (total === null || !Number.isFinite(total) || total <= 0) return null
  const ratio = Math.min(Math.max(done / total, 0), 1)
  return Math.floor(ratio * 100)
}

export class SyncProgressTracker {
  private phase: ProgressPhase = 'idle'
  private lastBytes = -1
  private lastMovedAt: number | null = null
  private bytesTotal: number | null = null
  private bytesDone = 0
  private terminalAt: number | null = null

  start(at: number): void {
    this.phase = 'running'
    this.lastBytes = -1
    this.lastMovedAt = at
    this.terminalAt = null
  }

  sample(s: ProgressSample): void {
    if (this.phase !== 'running') return
    this.bytesTotal = s.bytesTotal
    const done = Math.max(0, s.bytesIn) + Math.max(0, s.bytesOut)
    this.bytesDone = done
    if (done > this.lastBytes) {
      this.lastBytes = done
      this.lastMovedAt = s.at
    }
  }

  finish(at: number, outcome: 'done' | 'failed'): void {
    if (this.phase !== 'running') return
    this.phase = outcome
    this.terminalAt = at
  }

  view(now: number): ProgressView {
    const stalled =
      this.phase === 'running' &&
      this.lastMovedAt !== null &&
      now - this.lastMovedAt >= PROGRESS_STALL_MS
    const collapsed =
      this.phase === 'idle' ||
      (this.terminalAt !== null && now - this.terminalAt >= PROGRESS_COLLAPSE_MS)
    const percent = this.phase === 'done' ? 100 : progressPercent(this.bytesDone, this.bytesTotal)
    return { phase: this.phase, percent, stalled, collapsed }
  }
}
