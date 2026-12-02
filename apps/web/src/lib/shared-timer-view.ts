/**
 * Bridges a study room's server state to the core shared-timer rules, and
 * formats what the chip shows. Plain functions so they are unit tested.
 */
import {
  IDLE_TIMER,
  formatNumber,
  localeNumberingSystem,
  type SharedTimer,
} from '@learning-hub/core'

interface RoomTimerFields {
  isBreak: boolean
  timerExpiresAt?: string | null
  pomodoroWorkMinutes: number
  pomodoroBreakMinutes: number
  /**
   * The block the room object owns. Rooms served by a worker that predates the enforced timer
   * carry only `timerExpiresAt`, so that shape stays readable here.
   */
  timer?: SharedTimer | null
}

/** The room's current block as a shared timer. No expiry means nothing is running. */
export function timerFromRoom(room: RoomTimerFields): SharedTimer {
  if (room.timer) return room.timer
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

/** i18n key for a refusal the room object sent back. Unknown codes read as host-only. */
export function timerRefusalKey(code: string): string {
  if (code === 'not-running') return 'rooms.timer.refused.notRunning'
  if (code === 'not-paused') return 'rooms.timer.refused.notPaused'
  if (code === 'bad-duration') return 'rooms.timer.refused.badDuration'
  return 'rooms.timer.refused.notAllowed'
}

/** m:ss, or h:mm:ss from an hour up. Digits follow the locale. */
export function formatLeft(ms: number, locale: string): string {
  const numerals = localeNumberingSystem(locale)
  const total = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const two = (n: number) =>
    formatNumber(n, locale, { minimumIntegerDigits: 2, useGrouping: false }, numerals)
  const one = (n: number) => formatNumber(n, locale, { useGrouping: false }, numerals)
  return h > 0 ? `${one(h)}:${two(m)}:${two(s)}` : `${one(m)}:${two(s)}`
}
