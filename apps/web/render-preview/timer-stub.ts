/**
 * The /study-session/timer stub, shared by the render-preview entry and the browser spec's entry.
 *
 * It holds rows, not replies: starting a session appends one with a fresh id, ending one merges by
 * that id, an unknown id is a 404, and a later read returns what the write left behind. The rows and
 * the call log are handed back to whoever installed the stub, so a proof can assert the row changed
 * rather than that the UI accepted a response. See docs/browser-render.md, "What a mutation proof
 * must assert".
 */
export type TimerState = 'form' | 'resume' | 'stale'

export type SessionRow = {
  id: string
  startedAt: string
  endedAt: string | null
  minutes: number
  corrected: boolean
}

export type TimerCall = { method: string; path: string; body: unknown }

export type TimerStub = { sessions: () => SessionRow[]; calls: () => TimerCall[] }

const MIN = 60_000

function rowAgo(ms: number, id = 'sess-open'): SessionRow {
  return {
    id,
    startedAt: new Date(Date.now() - ms).toISOString(),
    endedAt: null,
    minutes: 0,
    corrected: false,
  }
}

function endedEarlier(): SessionRow {
  return {
    id: 'sess-done',
    startedAt: new Date(Date.now() - 4 * 60 * MIN).toISOString(),
    endedAt: new Date(Date.now() - 3.5 * 60 * MIN).toISOString(),
    minutes: 25,
    corrected: false,
  }
}

function seed(state: TimerState): SessionRow[] {
  if (state === 'resume') return [rowAgo(5 * MIN)]
  if (state === 'stale') return [rowAgo(3 * 24 * 60 * MIN)]
  return [endedEarlier()]
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function readBody(init?: RequestInit): Record<string, unknown> | null {
  if (!init?.body) return null
  try {
    return JSON.parse(String(init.body)) as Record<string, unknown>
  } catch {
    return null
  }
}

function minutesBetween(startedAt: string, endedAt: string): number {
  const span = new Date(endedAt).getTime() - new Date(startedAt).getTime()
  return Math.max(1, Math.round(span / MIN))
}

export function installTimerStub(state: TimerState = 'form'): TimerStub {
  const store: SessionRow[] = seed(state)
  const calls: TimerCall[] = []
  let nextId = 1

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const path = url.replace(/^https?:\/\/[^/]+/, '')
    const method = (init?.method ?? 'GET').toUpperCase()
    const body = readBody(init)
    calls.push({ method, path, body })

    if (path.startsWith('/api/study-sessions?') || path === '/api/study-sessions') {
      if (method === 'POST') {
        const startedAt =
          typeof body?.startedAt === 'string' ? body.startedAt : new Date().toISOString()
        const row: SessionRow = {
          id: `sess-${nextId++}`,
          startedAt,
          endedAt: null,
          minutes: 0,
          corrected: false,
        }
        store.push(row)
        return json({ session: row }, 201)
      }
      // Answer the range that was asked for, the way the route does: the page makes two queries, one
      // for today's list and one wider one for a session that is still open.
      const from = new URL(url, 'http://x').searchParams.get('from')
      const fromMs = from ? new Date(from).getTime() : 0
      const inRange = store.filter((s) => new Date(s.startedAt).getTime() >= fromMs)
      return json({
        sessions: inRange,
        totalMinutes: inRange.reduce((n, s) => n + (s.endedAt ? s.minutes : 0), 0),
        correctedMinutes: 0,
      })
    }

    const endMatch = path.match(/^\/api\/study-sessions\/([^/]+)\/end$/)
    if (endMatch) {
      const row = store.find((s) => s.id === endMatch[1])
      if (!row) return json({ error: `harness: no session ${endMatch[1]}` }, 404)
      if (!row.endedAt) {
        row.endedAt = new Date().toISOString()
        row.minutes =
          typeof body?.minutes === 'number'
            ? body.minutes
            : minutesBetween(row.startedAt, row.endedAt)
      }
      return json({ session: row })
    }

    if (path.startsWith('/api/settings')) return json({ settings: {} })

    console.warn('[timer-harness] unhandled', method, path)
    return json({ error: 'harness: no server' }, 404)
  }

  return { sessions: () => store, calls: () => calls }
}
