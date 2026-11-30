/**
 * Bridges a study room's server state to the core shared-timer rules, and
 * formats what the chip shows. Plain functions so they are unit tested.
 */
import { IDLE_TIMER, type SharedTimer } from '@learning-hub/core'

interface RoomTimerFields {
  isBreak: boolean
  timerExpiresAt?: string | null
  pomodoroWorkMinutes: number
  pomodoroBreakMinutes: number
}

/** The room's current block as a shared timer. No expiry means nothing is running. */
export function timerFromRoom(room: RoomTimerFields): SharedTimer {
  if (!room.timerExpiresAt) return IDLE_TIMER
  const end = Date.parse(room.timerExpiresAt)
  if (!Number.isFinite(end)) return IDLE_TIMER
  const durationMs = (room.isBreak ? room.pomodoroBreakMinutes : room.pomodoroWorkMinutes) * 60_000
  return {
    ...IDLE_TIMER,
    status: 'running',
    startedAtMs: end - durationMs,
    durationMs,
  }
}

/** m:ss, or h:mm:ss from an hour up. Digits follow the locale. */
export function formatLeft(ms: number, locale: string): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const two = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false })
  const one = new Intl.NumberFormat(locale, { useGrouping: false })
  return h > 0
    ? `${one.format(h)}:${two.format(m)}:${two.format(s)}`
    : `${one.format(m)}:${two.format(s)}`
}
