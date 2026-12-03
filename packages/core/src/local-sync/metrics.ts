/**
 * Sync health metrics per device, kept as a daily rollup (spec 26-local-sync-device-discovery LSYN-041).
 *
 * The collector keeps peer identity only in memory, to tell devices apart while the app runs. What it
 * exports is a list of daily rows keyed by a slot label ("device-1", "device-2"...) that is assigned in
 * order of first sight. No name, key, address, port or pairing id reaches an exported row (rule 2).
 * Rows older than the retention window are dropped (rule 3).
 */
import { failureStageFor, type LocalSessionErrorCode, type SessionFailureStage } from './errors'

export const METRICS_RETENTION_DAYS = 30

export interface SessionMetricInput {
  /** Opaque in-memory key for the peer. It is never exported. */
  peerKey: string
  /** Epoch milliseconds the session finished. */
  at: number
  ok: boolean
  code?: LocalSessionErrorCode
  bytesIn: number
  bytesOut: number
  durationMs: number
}

export interface DailyDeviceRow {
  /** UTC calendar day, YYYY-MM-DD. */
  day: string
  /** Slot label, for example "device-1". Carries no identity. */
  device: string
  sessions: number
  succeeded: number
  failed: number
  failuresByStage: Record<SessionFailureStage, number>
  bytesIn: number
  bytesOut: number
  /** Sum of session durations, for an average on the reader's side. */
  totalDurationMs: number
}

function utcDay(at: number): string {
  return new Date(Math.floor(at)).toISOString().slice(0, 10)
}

function emptyRow(day: string, device: string): DailyDeviceRow {
  return {
    day,
    device,
    sessions: 0,
    succeeded: 0,
    failed: 0,
    failuresByStage: { connect: 0, authenticate: 0, transfer: 0, merge: 0 },
    bytesIn: 0,
    bytesOut: 0,
    totalDurationMs: 0,
  }
}

function nonNegative(n: number): number {
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}

export class SyncHealthMetrics {
  private readonly slots = new Map<string, string>()
  private readonly rows = new Map<string, DailyDeviceRow>()

  /** Records one finished session. Refused input (no peer key, bad time) is ignored. */
  record(input: SessionMetricInput): boolean {
    if (typeof input.peerKey !== 'string' || input.peerKey.length === 0) return false
    if (!Number.isFinite(input.at) || input.at < 0) return false
    const day = utcDay(input.at)
    const device = this.slotFor(input.peerKey)
    const key = `${day}|${device}`
    let row = this.rows.get(key)
    if (!row) {
      row = emptyRow(day, device)
      this.rows.set(key, row)
    }
    row.sessions += 1
    if (input.ok) {
      row.succeeded += 1
    } else {
      row.failed += 1
      const stage = input.code ? failureStageFor(input.code) : 'transfer'
      row.failuresByStage[stage] += 1
    }
    row.bytesIn += nonNegative(input.bytesIn)
    row.bytesOut += nonNegative(input.bytesOut)
    row.totalDurationMs += nonNegative(input.durationMs)
    return true
  }

  /** Drops rows older than the retention window, measured back from `now`. */
  prune(now: number): number {
    const cutoff = utcDay(now - METRICS_RETENTION_DAYS * 24 * 60 * 60 * 1000)
    let removed = 0
    for (const [key, row] of this.rows) {
      if (row.day < cutoff) {
        this.rows.delete(key)
        removed += 1
      }
    }
    return removed
  }

  /** Daily rows, oldest day first, then by slot label. Safe to export: no identity is in a row. */
  dailyRollup(): DailyDeviceRow[] {
    return [...this.rows.values()]
      .map((row) => ({ ...row, failuresByStage: { ...row.failuresByStage } }))
      .sort((a, b) =>
        a.day === b.day ? a.device.localeCompare(b.device) : a.day.localeCompare(b.day),
      )
  }

  private slotFor(peerKey: string): string {
    let slot = this.slots.get(peerKey)
    if (!slot) {
      slot = `device-${this.slots.size + 1}`
      this.slots.set(peerKey, slot)
    }
    return slot
  }
}
