/**
 * The transport the scene-wiring drive runs on.
 *
 * It is the sweep's own stub (every export the real module has, so esbuild can bundle a page)
 * with two changes: reads answer with the fixtures the two screens need, and every write is
 * recorded on `window.__calls` so the drive can prove what the screens actually sent.
 *
 * `export *` does not re-export a name this module exports itself, so `apiGet`/`apiSend` below are
 * the ones a page gets.
 */
export * from './sweep/stub-transport-full'
import { createDefaultScene } from '@learning-hub/core/ambient/scene'

export interface RecordedCall {
  method: string
  path: string
  body: unknown
  at: string
}

function calls(): RecordedCall[] {
  const w = window as unknown as { __calls?: RecordedCall[] }
  if (!w.__calls) w.__calls = []
  return w.__calls
}

/** One scene document per installed row, so the screen has a real scene to draw. */
const libraryScene = createDefaultScene('library', 'Library')
const studyScene = createDefaultScene('study', 'Study')

const FIXTURES: Record<string, unknown> = {
  '/api/scenes': {
    scenes: [
      { id: 'library', name: 'Library', document: libraryScene, builtIn: true },
      { id: 'study', name: 'Study', document: studyScene, builtIn: true },
    ],
  },
  '/api/focus': { sessions: [], running: null },
  '/api/quotes': { quotes: [] },
  '/api/tasks': { tasks: [] },
  '/api/sessions': { sessions: [] },
  '/api/distractions': { distractions: [] },
  '/api/planner/blocks': { blocks: [] },
  '/api/onboarding/detox': { steps: [], state: {}, done: true },
  '/api/notifications/prefs': { ok: true, prefs: {}, deliveredToday: 0 },
  '/api/focus/max': {
    ok: true,
    lock: {
      active: false,
      sessionId: null,
      mode: 'standard',
      endsAt: null,
      lockedUntil: null,
      exitRequestedAt: null,
      exitState: 'none',
      cooldownRemainingSec: 0,
      allowlist: { domains: [], apps: [] },
      lastHeartbeatAt: null,
      task: null,
    },
  },
  '/api/focus/allowlists': { ok: true, allowlists: [] },
  '/api/focus/bridge': { ok: false, pairingToken: '', lastHeartbeatAt: null, loopbackPort: 0 },
}

/** The row the server would answer with after a start, kept so a PATCH can echo it. */
let serverSession: Record<string, unknown> | null = null

export async function apiGet<T>(path: string): Promise<T> {
  const clean = path.split('?')[0] ?? path
  calls().push({ method: 'GET', path: clean, body: null, at: new Date().toISOString() })
  if (clean === '/api/focus') {
    return { sessions: serverSession ? [serverSession] : [], running: null } as T
  }
  return (FIXTURES[clean] ?? {}) as T
}

export async function apiSend<T>(path: string, method: string, body?: unknown): Promise<T> {
  const clean = path.split('?')[0] ?? path
  calls().push({ method, path: clean, body: body ?? null, at: new Date().toISOString() })
  if (clean === '/api/focus' && method === 'POST') {
    const start = (body ?? {}) as { plannedMinutes?: number; task?: string; type?: string }
    serverSession = {
      id: 77,
      startedAt: new Date().toISOString(),
      endedAt: null,
      plannedMinutes: start.plannedMinutes ?? 25,
      actualMinutes: null,
      type: start.type ?? 'pomodoro',
      task: start.task ?? null,
      leaks: 0,
      completed: false,
    }
    return { session: serverSession } as T
  }
  if (clean.startsWith('/api/focus/') && method === 'PATCH') {
    const patch = (body ?? {}) as Record<string, unknown>
    if (serverSession) {
      for (const [key, value] of Object.entries(patch)) {
        if (key === 'completed') continue
        serverSession[key] = value
      }
    }
    return { session: serverSession, xpAwarded: 0 } as T
  }
  return { ok: true } as T
}
