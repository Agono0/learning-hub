/**
 * Fixtures for focus-session-states.spec.ts: the API the /focus page reads and writes, stubbed in one
 * place, and the clock every state is driven from. Only the API is stubbed; the page, the lifecycle
 * and the catalog copy are the real ones.
 */
import type { Page } from '@playwright/test'

/** 09:30 on Friday 4 December 2026, device local time. The suggestion reads the hour from this. */
export const T0 = new Date(2026, 11, 4, 9, 30, 0)

/** The localStorage key the lifecycle persists a running session under (focus-session-store.ts). */
export const SESSION_STATE_KEY = 'focus.session.state.v1'

export const TASK = 'Organic chemistry'
export const NOTE_TEXT = 'Check the sign of the second derivative'

export interface PlanBlock {
  id: number
  date: string
  startMinute: number
  endMinute: number
  minutes: number
  label: string
}

export interface LegacySession {
  id: number
  startedAt: string
  endedAt: string | null
  plannedMinutes: number
  actualMinutes: number | null
  type: string
  task: string | null
  leaks: number
  completed: boolean
}

interface PastSession {
  id: string
  startedAt: string
  plannedMinutes: number
  taskLabel: string
  focusedSeconds: number
  deletedAt: null
}

export interface NoteRow {
  id: string
  sessionId: string | null
  kind: string
  body: string
  offsetSeconds: number
  inBreak: boolean
  subjectLabel: string | null
  createdAt: string
  editedAt: string | null
}

/** What the stubbed API holds. A test changes it between steps, the way another tab would. */
export interface FocusApi {
  blocks: PlanBlock[]
  past: PastSession[]
  notes: NoteRow[]
  running: LegacySession | null
}

/** A block today, `startHour` to `startHour + hours`. */
export function blockToday(id: number, label: string, startHour: number, hours: number): PlanBlock {
  return {
    id,
    date: '2026-12-04',
    startMinute: startHour * 60,
    endMinute: (startHour + hours) * 60,
    minutes: hours * 60,
    label,
  }
}

/** Six sessions on the six days before T0, all started at 09:10: enough history for the suggestion. */
export function sixPastMornings(): PastSession[] {
  return [1, 2, 3, 4, 5, 6].map((back) => ({
    id: `past-${back}`,
    startedAt: new Date(2026, 11, 4 - back, 9, 10, 0).toISOString(),
    plannedMinutes: 25,
    taskLabel: TASK,
    focusedSeconds: 1500,
    deletedAt: null,
  }))
}

export function newApi(init: Partial<FocusApi> = {}): FocusApi {
  return { blocks: [], past: [], notes: [], running: null, ...init }
}

/** A legacy /api/focus session that started `minutesAgo` before T0. */
export function legacyRunning(minutesAgo: number, plannedMinutes: number): LegacySession {
  return {
    id: 7,
    startedAt: new Date(T0.getTime() - minutesAgo * 60_000).toISOString(),
    endedAt: null,
    plannedMinutes,
    actualMinutes: null,
    type: 'deep',
    task: TASK,
    leaks: 0,
    completed: false,
  }
}

/**
 * The saved lifecycle state of a session that was running when the page closed: it started
 * `startedMinutesAgo` before T0 and the last save came `focusedMinutes` later.
 */
export function savedSession(
  startedMinutesAgo: number,
  focusedSeconds: number,
  planned: number,
  /** The scene the session was in, when the test needs a scene that no longer exists (F25). */
  sceneName?: string,
) {
  const startedAt = T0.getTime() - startedMinutesAgo * 60_000
  return {
    draft: {
      plannedMinutes: planned,
      taskLabel: TASK,
      breakIntervalMin: 45,
      breakLengthMin: 5,
      countdownSeconds: 0,
      keepRecords: true,
      ...(sceneName === undefined ? {} : { sceneName }),
    },
    snapshot: {
      savedAtMs: startedAt + focusedSeconds * 1000,
      phase: 'running',
      paused: false,
      segments: [],
      runningSince: startedAt,
      breakStartedAt: 0,
      breakSecondsTotal: 0,
      breakCount: 0,
      nextBreakAtFocused: 45 * 60,
    },
    interruptions: { count: 0, totalAwaySeconds: 0, longestAwaySeconds: 0 },
  }
}

const localDay = (iso: string) => {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Routes the endpoints /focus uses. Everything else goes to the real test server. */
export async function installFocusApi(page: Page, api: FocusApi) {
  await page.route(/\/api\/focus(\?.*)?$/, async (route) => {
    const request = route.request()
    if (request.method() === 'POST') {
      const body = request.postDataJSON() as { plannedMinutes: number; task?: string }
      api.running = {
        id: 7,
        startedAt: new Date(T0.getTime()).toISOString(),
        endedAt: null,
        plannedMinutes: body.plannedMinutes,
        actualMinutes: null,
        type: 'pomodoro',
        task: body.task ?? null,
        leaks: 0,
        completed: false,
      }
      return route.fulfill({ json: { session: api.running } })
    }
    return route.fulfill({ json: { sessions: [], running: api.running } })
  })
  await page.route(/\/api\/focus\/\d+(\?.*)?$/, async (route) => {
    const ended = api.running
    api.running = null
    return route.fulfill({
      json: {
        session: { ...(ended ?? legacyRunning(0, 25)), endedAt: T0.toISOString() },
        xpAwarded: 0,
      },
    })
  })
  await page.route(/\/api\/planner\/blocks(\?.*)?$/, (route) =>
    route.fulfill({ json: { blocks: api.blocks } }),
  )
  await page.route(/\/api\/sessions(\?.*)?$/, (route) => {
    const request = route.request()
    if (request.method() !== 'GET') return route.fulfill({ json: { session: { id: 'rec-1' } } })
    const url = new URL(request.url())
    const from = url.searchParams.get('from')
    const to = url.searchParams.get('to')
    const sessions = api.past.filter((s) => {
      const day = localDay(s.startedAt)
      return (from === null || day >= from) && (to === null || day <= to)
    })
    return route.fulfill({ json: { sessions } })
  })
  await page.route(/\/api\/sessions\/[^/?]+(\?.*)?$/, (route) =>
    route.fulfill({ json: { ok: true } }),
  )
  await page.route(/\/api\/notes(\?.*)?$/, (route) => route.fulfill({ json: { note: { id: 1 } } }))
  await page.route(/\/api\/session-notes(\?.*)?$/, (route) => {
    const request = route.request()
    if (request.method() === 'GET') return route.fulfill({ json: { notes: api.notes } })
    const body = request.postDataJSON() as { id?: string }
    return route.fulfill({ json: { note: { id: body.id ?? 'note-1' } } })
  })
  await page.route(/\/api\/session-notes\/[^/?]+(\?.*)?$/, (route) =>
    route.fulfill({ json: { ok: true } }),
  )
}
