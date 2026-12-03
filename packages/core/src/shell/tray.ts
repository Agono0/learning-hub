/**
 * Desktop tray and mini window for a running session (AMB-1000).
 *
 * The tray shows the remaining time, the task title cut to 24 characters and two
 * actions, and it never badges a session that is merely running: a badge marks a
 * finished session the user has not acknowledged. One process owns the session,
 * so the tray, the mini window and the main window all read the same state and
 * none of them runs its own timer.
 */

/** Task title length in the tray (rule 1). */
export const TRAY_TASK_TITLE_MAX = 24

/** The tray label updates at most once a second (rule 7). */
export const TRAY_UPDATE_MIN_MS = 1_000

/** The mini window may not shrink below this (rule 3). */
export const MINI_WINDOW_MIN = { width: 240, height: 120 } as const

export type TrayAction = 'pause' | 'resume' | 'open'

export interface TrayInput {
  remainingMs: number
  taskTitle?: string | null
  paused: boolean
  /** A finished session the user has not acknowledged yet (rule 2). */
  finishedUnacknowledged: boolean
  /** BCP 47 tag, so the digits follow the locale number setting. */
  locale: string
}

export interface TrayModel {
  label: string
  taskTitle: string | null
  actions: TrayAction[]
  badge: boolean
}

/** `mm:ss`, or `h:mm:ss` past an hour, in the locale's digits. */
export function formatRemaining(remainingMs: number, locale: string): string {
  const total = Math.max(0, Math.floor(remainingMs / 1_000))
  const hours = Math.floor(total / 3_600)
  const minutes = Math.floor((total % 3_600) / 60)
  const seconds = total % 60
  const digits = new Intl.NumberFormat(locale, {
    minimumIntegerDigits: 2,
    useGrouping: false,
  })
  const plain = new Intl.NumberFormat(locale, { useGrouping: false })
  const parts =
    hours > 0
      ? [plain.format(hours), digits.format(minutes), digits.format(seconds)]
      : [digits.format(minutes), digits.format(seconds)]
  return parts.join(':')
}

/** Cuts the task title at a word boundary when it can, and at the limit otherwise. */
export function trayTaskTitle(title: string | null | undefined): string | null {
  if (typeof title !== 'string') return null
  const trimmed = title.trim()
  if (trimmed === '') return null
  const chars = Array.from(trimmed)
  if (chars.length <= TRAY_TASK_TITLE_MAX) return trimmed
  const slice = chars.slice(0, TRAY_TASK_TITLE_MAX).join('')
  const boundary = slice.lastIndexOf(' ')
  return `${(boundary > 0 ? slice.slice(0, boundary) : slice).trimEnd()}…`
}

/** What the tray shows right now. */
export function trayModel(input: TrayInput): TrayModel {
  return {
    label: formatRemaining(input.remainingMs, input.locale),
    taskTitle: trayTaskTitle(input.taskTitle),
    actions: [input.paused ? 'resume' : 'pause', 'open'],
    badge: input.finishedUnacknowledged,
  }
}

/** True when enough time has passed to redraw the label (rule 7). */
export function shouldUpdateTray(lastUpdateMs: number, nowMs: number): boolean {
  return nowMs - lastUpdateMs >= TRAY_UPDATE_MIN_MS
}

/** The mini window keeps its own size, floored at the documented minimum. */
export function miniWindowSize(saved?: { width: number; height: number } | null): {
  width: number
  height: number
} {
  return {
    width: Math.max(MINI_WINDOW_MIN.width, Math.round(saved?.width ?? MINI_WINDOW_MIN.width)),
    height: Math.max(MINI_WINDOW_MIN.height, Math.round(saved?.height ?? MINI_WINDOW_MIN.height)),
  }
}

/** Closing the mini window never ends the session (rule 4). */
export function closingMiniWindowEndsSession(): false {
  return false
}

/** Quitting asks once while a session runs (rule 4). */
export function quitNeedsConfirm(sessionRunning: boolean): boolean {
  return sessionRunning
}

/** One window owns the timer; the rest read it (rules 5 and 6). */
export function timerOwnership(windowIds: readonly string[]): {
  owner: string | null
  mirrors: string[]
} {
  if (windowIds.length === 0) return { owner: null, mirrors: [] }
  return { owner: windowIds[0], mirrors: windowIds.slice(1) }
}
