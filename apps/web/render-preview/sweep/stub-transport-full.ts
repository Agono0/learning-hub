/**
 * The full `@/lib/transport` surface, faked for the render sweep.
 *
 * The harness stub only had apiGet/apiSend/apiUpload, which was enough for the components it was
 * written for. A whole page imports more of the module (HubApiError, throwForStatus, the events),
 * so the sweep needs every export the real module has or esbuild refuses the bundle. Nothing here
 * reaches the network: a page that fetches gets an empty answer.
 */
export const isTauri = false
export const usesHubWorker = false

export interface HubTunnelResponse {
  status: number
  bodyText: string | null
}

export class HubApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
    this.name = 'HubApiError'
  }
}

export const AUTH_REQUIRED_EVENT = 'lh:auth-required'
export const REACHABLE_EVENT = 'lh:network-reachable'
export const UNREACHABLE_EVENT = 'lh:network-unreachable'
export const DEFAULT_REQUEST_TIMEOUT_MS = 30_000
export const LONG_REQUEST_TIMEOUT_MS = 120_000

export function throwForStatus(status: number, bodyText: string | null): never {
  throw new HubApiError(status, bodyText ?? '')
}

export function expectJson<T>(res: HubTunnelResponse): T {
  return (res.bodyText ? JSON.parse(res.bodyText) : {}) as T
}

export function hubStoragePersistent(): boolean | null {
  return null
}

export function onHubStoragePersistence(_fn: (persistent: boolean) => void): () => void {
  return () => {}
}

export function isTimeoutError(_err: unknown): boolean {
  return false
}

export function inFlightReadCount(): number {
  return 0
}

export interface RequestOptions {
  timeoutMs?: number
  signal?: AbortSignal
}

/**
 * A few shelf rows, so a page that reads the library renders its list instead of only its empty state.
 *
 * An empty answer is the honest default here (nothing reaches the network), but an empty panel is not a
 * passed render: a list that never draws a row hides its own layout. Only the paths listed are answered.
 *
 * The shape under each key is the route's own `Response.json({...})` payload, read from its handler under
 * `src/server/handlers/`, never a guess: a page that reads a field one level down throws on a bare `{}`
 * and cannot be judged. Longest key wins, so `/api/arena/history` beats `/api/arena`.
 *
 * This file is owned by the render sweep. Add a page's entry through the sweep's owner rather than
 * editing alongside another lane, or one of the two edits is lost. See `render-preview/sweep/RUN.md`.
 */
const FIXTURES: Record<string, unknown> = {
  // CNV-001/CNV-007 (spec 17.09): a page that lost things on the way to text, a page that lost
  // nothing, and a capture typed by hand. The sweep needs a converted item in view, not an empty
  // inbox: an empty state is not a passed render.
  '/api/capture/items': {
    items: [
      {
        id: 901,
        text: 'Spaced repetition: the schedule that survives a busy week',
        sourceUrl: 'https://example.com/spaced-repetition',
        sourceTitle: 'Spaced repetition',
        tags: ['reading'],
        createdAt: '2026-12-04T06:10:00.000Z',
        state: 'new',
        deferredUntil: null,
        acceptedRef: null,
        conversion: {
          state: 'lossy',
          losses: { link: 3, table: 1, image: 2 },
          sourceChars: 18420,
          textChars: 12960,
        },
      },
      {
        id: 902,
        text: 'A short note with no page behind it',
        sourceUrl: null,
        sourceTitle: null,
        tags: [],
        createdAt: '2026-12-04T06:05:00.000Z',
        state: 'new',
        deferredUntil: null,
        acceptedRef: null,
        conversion: null,
      },
      {
        id: 903,
        text: 'A page that converted fully',
        sourceUrl: 'https://example.com/clean',
        sourceTitle: 'Clean page',
        tags: [],
        createdAt: '2026-12-04T06:00:00.000Z',
        state: 'new',
        deferredUntil: null,
        acceptedRef: null,
        conversion: { state: 'clean', losses: {}, sourceChars: 2400, textChars: 2380 },
      },
    ],
    counts: { new: 3, deferred: 0, accepted: 0, discarded: 0, clearedToday: 0 },
  },
  '/api/reading': {
    sources: [
      {
        id: 1,
        kind: 'pdf',
        title: 'The River and Its Delta',
        url: null,
        content:
          'Rivers carry sediment downstream and build deltas where they meet the sea. The delta is the record of everything the river dropped on the way.',
        priority: 2,
        position: 62,
        positionWord: 1200,
        status: 'reading',
        addedAt: '2026-11-20T09:12:00.000Z',
        lastReadAt: '2026-12-03T21:40:00.000Z',
      },
      {
        id: 2,
        kind: 'epub',
        title: 'Notes on Attention',
        url: null,
        content:
          'Attention is a budget, not a virtue. What you spend it on is what you remember, and what you remember is what you can think with.',
        priority: 1,
        position: 18,
        positionWord: 400,
        status: 'unread',
        addedAt: '2026-12-01T07:05:00.000Z',
        lastReadAt: null,
      },
      {
        id: 3,
        kind: 'article',
        title: 'Two Columns, One Page',
        url: 'https://example.org/two-columns',
        content:
          'A two-column page reads down the left column and then down the right. Extraction that runs across both columns scrambles the sentence.',
        priority: 0,
        position: 100,
        positionWord: 260,
        status: 'finished',
        addedAt: '2026-10-02T16:30:00.000Z',
        lastReadAt: '2026-11-28T08:00:00.000Z',
      },
    ],
  },
  // One installed scene, so the immersive route draws the scene screen instead of its empty state.
  // The document is the first built-in scene from `core/ambient/builtin-scenes.ts`, unchanged.
  '/api/scenes': {
    scenes: [
      {
        id: 'builtin-scene-rainy-cafe',
        name: 'Rainy cafe',
        builtIn: true,
        document: {
          v: 1,
          id: 'builtin-scene-rainy-cafe',
          name: 'Rainy cafe',
          background: { kind: 'generated', preset: 'drifting-gradient', seed: 41 },
          overlays: [{ kind: 'rain', intensity: 0.5, wind: 0.15 }],
          mixer: {
            channels: [
              { sound: 'rain_on_window', volume: 0.4, on: true },
              { sound: 'cafe_ambience', volume: 0.3, on: true },
              { sound: 'keyboard_typing', volume: 0.12, on: false },
            ],
            masterVolume: 0.5,
            duckingEnabled: true,
          },
          timer: { kind: 'pomodoro-25-5', display: 'digital' },
          tags: ['builtin'],
          license: 'original',
        },
      },
    ],
  },
  // One body per shelf row: `/api/reading/<id>` is what the studio and the split panes load for a
  // document. Longest key wins, so these beat the shelf list above.
  '/api/reading/1': {
    source: {
      id: 1,
      title: 'The River and Its Delta',
      content:
        '# The river\n\nRivers carry sediment downstream and build deltas where they meet the sea.\n\n# The delta\n\nThe delta is the record of everything the river dropped on the way. A delta grows where the current slows, and its shape is the shape of the floods that made it.\n\n# Field notes\n\nMeasure the bank at the same stake every year and the change is the river telling you what it carried.',
    },
  },
  // `/api/reading/<id>/book` is the shape of ReaderBookPayload (src/components/reading/ReaderBook.tsx,
  // `bookQuery`): the book, the saved position, the settings, the layout and the fixed page list.
  // It serves /reading/book/[id]; the longest key wins over `/api/reading/1` above.
  '/api/reading/1/book': {
    sourceId: 1,
    book: {
      title: 'The River and Its Delta',
      author: 'A. Fixture',
      direction: 'ltr',
      detectedDirection: 'ltr',
      directionPreference: 'auto',
      words: 52,
      skipped: 0,
      chapters: [
        {
          ordinal: 0,
          id: 'c0',
          title: 'The river',
          markdown:
            '# The river\n\nRivers carry sediment downstream and build deltas where they meet the sea.',
          words: 14,
        },
        {
          ordinal: 1,
          id: 'c1',
          title: 'The delta',
          markdown:
            '# The delta\n\nThe delta is the record of everything the river dropped on the way.',
          words: 15,
        },
      ],
      toc: [
        { ordinal: 0, title: 'The river', depth: 0 },
        { ordinal: 1, title: 'The delta', depth: 0 },
      ],
    },
    position: null,
    settings: { fontId: 'noto-naskh-arabic', sizeLevel: 3, lineHeight: 1.8, direction: 'auto' },
    layout: 'reflow',
    pages: [],
  },
  '/api/reading/2': {
    source: {
      id: 2,
      title: 'Notes on Attention',
      content:
        '# A budget\n\nAttention is a budget, not a virtue.\n\n# What it buys\n\nWhat you spend it on is what you remember, and what you remember is what you can think with.\n\n# Night\n\nOne chapter, then stop: the last hour of the day is the hour that fixes the rest.',
    },
  },
  '/api/reading/3': {
    source: {
      id: 3,
      title: 'Two Columns, One Page',
      content:
        '# Two columns\n\nA two-column page reads down the left column and then down the right.\n\n# Extraction\n\nExtraction that runs across both columns scrambles the sentence, and the scramble is invisible until you read it back.',
    },
  },
  // Empty arena: /debate reads debates[0]/cases[0] in an effect and crashes on a bare {}.
  '/api/dialectic/arena': { debates: [], cases: [], fallacyCatalog: [] },
  // The shapes below come from each route's own handler (its Response.json payload), not from
  // guessing: a page that reads a field one level down crashes on a bare {} and cannot be judged.
  '/api/review/stats': {
    trueRetention: 0,
    today: { day: '2026-12-04', reviews: 0, correct: 0, avgTimeMs: 0, score: 0 },
    streak: { days: 0 },
    forecast: [],
  },
  '/api/analytics': {
    forecast: [],
    overdue: [],
    calibration: [],
    calibrationMetrics: {},
    calibrationNote: null,
    // analytics/page.tsx:182 reads d.learningScore.score
    learningScore: { score: 0, components: { retention: 0, focus: 0, volume: 0 } },
    // analytics/page.tsx:213 reads d.trueRetention.retentionPct
    trueRetention: { retentionPct: null, totalReviews: 0 },
    // analytics/page.tsx:291,541 read d.heatmap.length / d.focusLeakTrend.length
    heatmap: [],
    hourAccuracy: [],
    focusLeakTrend: [],
    calibrationTrainer: { cards: [] },
  },
  '/api/tasks': { tasks: [] },
  '/api/canvas': { canvases: [] },
  '/api/decks': { decks: [] },
  '/api/backup/safety': { snapshots: [] },
  // outlines/page.tsx:83 reads data.health.bySeverity.blocking
  '/api/curriculum/outlines/health': {
    // outlines/page.tsx:83-85 read health.bySeverity.blocking/.warning/.note;
    // keys are Record<OutlineSeverity, number> from
    // packages/core/src/courses/outline-health.ts:64. :93 reads health.rows.length.
    health: { bySeverity: { blocking: 0, warning: 0, note: 0 }, courses: 0, rows: [] },
    checked: 0,
  },
  '/api/audio/circadian/commute': { ok: true, cues: [], binauralPreset: null },
  '/api/arena': { ok: true, runId: null, cards: [], limit: 0, config: {} },
  // ArenaProgressPanel.tsx:118 reads data.heatmap.days; shape from
  // src/server/handlers/arena/progress/route.ts:29-35 and the payload type in
  // components/arena/ArenaProgressPanel.tsx:21-50.
  // NemesisPanel.tsx:119 reads data.tiers[t]; shape from
  // src/server/handlers/arena/nemesis/route.ts:67-73.
  '/api/arena/nemesis': {
    sampledRuns: 0,
    cardsSeen: 0,
    tiers: { new: 0, shaky: 0, learning: 0, steady: 0, mastered: 0 },
    nemeses: [],
    redeemed: [],
  },
  '/api/arena/progress': {
    rank: {
      points: 0,
      tier: { key: 'novice', name: 'Novice', min: 0 },
      next: null,
      intoTier: 0,
      tierSpan: 0,
      progressPct: 0,
    },
    heatmap: {
      // The handler returns one entry per requested day (84); an empty list
      // collapses the grid, so keep the real length.
      days: Array.from({ length: 84 }, (_, i) => {
        const d = new Date(Date.UTC(2026, 8, 12 + i))
        return { date: d.toISOString().slice(0, 10), runs: 0, level: 0 as const }
      }),
      totalRuns: 0,
      activeDays: 0,
      currentStreak: 0,
      longestStreak: 0,
      busiestDay: null,
    },
    pace: { sampleRuns: 0, medianMsPerCard: null },
    scope: 'local-practice',
  },
  // arena-3d/page.tsx:427 reads record.stats.runs off GET /api/arena/history;
  // shape from src/server/handlers/arena/history/route.ts:157-177.
  '/api/arena/history': {
    ok: true,
    stats: {
      runs: 0,
      victories: 0,
      defeats: 0,
      winRate: 0,
      rounds: 0,
      correct: 0,
      accuracy: 0,
      bestCombo: 0,
      bestScore: 0,
      totalCoins: 0,
      totalXp: 0,
      winStreak: 0,
    },
    pace: { sampleRuns: 0, medianMsPerCard: null },
    runs: [],
    bestRunId: null,
    trial: {
      weekKey: '',
      key: '',
      name: '',
      description: '',
      target: 0,
      progress: 0,
      done: false,
    },
    perGuardian: [],
    perDeck: [],
    trend: [],
    insight: { direction: null, deltaPercent: 0 },
  },
  // backup/page.tsx:549 reads syncQuery.data?.sync.lastSyncedAt
  '/api/sync': { sync: { lastSyncedAt: null, status: 'idle' } },
  // AudioDigestCard reads /api/audio/digest?limit=10&minutes=8 and then data?.cues
  '/api/audio/digest': { ok: true, cues: [], minutes: 0, script: { cardCount: 0, cues: [] } },
  '/api/distractions': { distractions: [] },
  // focus/page.tsx:1539 does Object.values(detox.data.state)
  '/api/onboarding/detox': { done: false, state: {}, steps: [] },
  '/api/focus/max': { max: null, active: false },
  '/api/focus/allowlists': { ok: true, allowlists: [] },
  '/api/focus/bridge': { pairingToken: null, lastHeartbeatAt: null },
  '/api/focus': { sessions: [], running: null },
  // constellation/page.tsx:117-118 read data.nodes/data.edges off GET /api/cognitive/gkt;
  // shape from GktResponse at app/constellation/page.tsx:48-52.
  '/api/cognitive/gkt': {
    ok: true,
    nodes: [
      { id: 'fractions', title: 'Fractions', masteryProb: 0.86 },
      { id: 'decimals', title: 'Decimals', masteryProb: 0.64 },
      { id: 'ratios', title: 'Ratios', masteryProb: 0.41 },
      { id: 'percent', title: 'Percent', masteryProb: 0.22 },
    ],
    edges: [
      { prerequisiteId: 'fractions', dependentId: 'decimals', weight: 0.9 },
      { prerequisiteId: 'fractions', dependentId: 'ratios', weight: 0.8 },
      { prerequisiteId: 'decimals', dependentId: 'percent', weight: 0.75 },
    ],
  },
  // Empty palace shelf: /palace-3d reads palaces[0] in an effect and crashes on a bare {}.
  '/api/palace': { palaces: [] },
}

/**
 * A key matches a path that starts with it, longest key first, so a fixture written for
 * `/api/analytics` also answers `/api/analytics?tzOffset=-120`.
 */
function fixtureFor(path: string): unknown {
  if (path in FIXTURES) return FIXTURES[path]
  for (const k of Object.keys(FIXTURES).sort((a, b) => b.length - a.length)) {
    if (path.startsWith(k)) return FIXTURES[k]
  }
  return undefined
}

/**
 * The sweep's stand-in for the server's writes. Every send, upload and non-GET hub call is recorded
 * with its method, path and body, and a write changes what the next read of that collection returns:
 *
 *   POST   /api/x        appends the body as a row (given a numeric id when it has none)
 *   PATCH  /api/x/:id    merges the body into the row with that id (PUT the same)
 *   DELETE /api/x/:id    removes that row
 *
 * A PATCH, PUT or DELETE for an id the collection does not hold is a 404 (HubApiError), so a page
 * that writes to something the fixture never had gets the failure a server gives, not a success.
 * An upload is recorded and refused (501): nothing here stores bytes, and an ok would pass for a save.
 *
 * What a green run against this can claim: "the page sent <method> <path> with <body>", and, where a
 * collection's read fixture is a list (or an object with one list), "the next read showed the change".
 * It cannot claim the real route's response shape or validation. Read the log through
 * `globalThis.__sweepServer.calls()`.
 */
interface SweepCall {
  method: string
  path: string
  body: unknown
  status: number
}
interface Held {
  key: string | null
  rows: Record<string, unknown>[]
  base: unknown
}
const sweepCalls: SweepCall[] = []
const held = new Map<string, Held>()
let sweepNextId = 1000

;(globalThis as { __sweepServer?: unknown }).__sweepServer = {
  calls: () => sweepCalls,
  collection: (path: string) => held.get(path)?.rows,
  reset: () => {
    sweepCalls.length = 0
    held.clear()
  },
}

function bare(path: string): string {
  return path.split('?')[0] ?? path
}

function seedFor(base: string): Held {
  const injected = (globalThis as { __sweepFixtures?: Record<string, unknown> }).__sweepFixtures
  const fixture = injected?.[base] ?? fixtureFor(base)
  if (Array.isArray(fixture))
    return { key: null, rows: fixture.map((r) => ({ ...(r as object) })), base: fixture }
  if (fixture && typeof fixture === 'object') {
    const lists = Object.entries(fixture).filter(([, v]) => Array.isArray(v))
    if (lists.length === 1) {
      const [key, rows] = lists[0] as [string, Record<string, unknown>[]]
      return { key, rows: rows.map((r) => ({ ...r })), base: fixture }
    }
  }
  // A read shape with no single list in it: writes are held and logged, reads keep the fixture.
  return { key: null, rows: [], base: undefined }
}

function collection(base: string): Held {
  let c = held.get(base)
  if (!c) {
    c = seedFor(base)
    held.set(base, c)
  }
  return c
}

/** What a read of `path` returns once writes have changed it, or undefined when none have. */
function heldView(path: string): unknown {
  const c = held.get(path)
  if (!c || c.base === undefined) return undefined
  if (c.key === null) return c.rows
  return { ...(c.base as object), [c.key]: c.rows }
}

function record(method: string, path: string, body: unknown, status: number): void {
  sweepCalls.push({ method, path: bare(path), body, status })
}

function refuse(method: string, path: string, body: unknown, status: number, why: string): never {
  record(method, path, body, status)
  throw new HubApiError(status, why)
}

/**
 * A page can also hand its own answers to the sweep: set `globalThis.__sweepFixtures` before it
 * mounts, keyed by path without the query string. That is how a data-driven panel gets the reply its
 * route would give, including in an Arabic render, without every fixture living in this file.
 */
export async function apiGet<T>(path: string, _params?: Record<string, unknown>): Promise<T> {
  // A state that needs a load to fail (`states/<name>.json`, `fail`): the path is rejected, so the
  // page shows what it shows when the request does not come back.
  const failing = (globalThis as { __sweepFail?: string[] }).__sweepFail
  // An exact path refuses that one read (`/api/scenes`); a trailing `*` refuses everything under it
  // (`/api/*`), which is how a state shoots a page's whole refused-load surface.
  const asked = path.split('?')[0] ?? path
  const refused = failing?.some((f) =>
    f.endsWith('*') ? asked.startsWith(f.slice(0, -1)) : f === asked,
  )
  if (refused) throw new Error('sweep: request failed')
  const writtenTo = heldView(bare(path))
  if (writtenTo !== undefined) return writtenTo as T
  const injected = (globalThis as { __sweepFixtures?: Record<string, unknown> }).__sweepFixtures
  const fixture = injected?.[path.split('?')[0] ?? path] ?? fixtureFor(path.split('?')[0] ?? path)
  return (fixture ?? {}) as T
}

export async function apiGetWithCache<T>(
  _path: string,
  _params?: Record<string, unknown>,
): Promise<T> {
  return {} as T
}

/**
 * A page can also hand the sweep a failing send: set `globalThis.__sweepSendError` to
 * `{ status, body }` before it mounts and every send throws the way the real transport does, so a
 * refusal the panel shows can be judged in a render instead of only in a unit test.
 */
export async function apiSend<T>(path: string, method: string, body?: unknown): Promise<T> {
  const fail = (globalThis as { __sweepSendError?: { status: number; body: string } })
    .__sweepSendError
  if (fail) refuse(method, path, body, fail.status, fail.body)
  const verb = method.toUpperCase()
  const clean = bare(path)
  if (verb === 'POST') {
    const row = { ...((body && typeof body === 'object' ? body : {}) as Record<string, unknown>) }
    if (row.id === undefined) row.id = sweepNextId++
    collection(clean).rows.push(row)
    record(verb, path, body, 200)
    return row as T
  }
  if (verb === 'PATCH' || verb === 'PUT' || verb === 'DELETE') {
    const cut = clean.lastIndexOf('/')
    const base = clean.slice(0, cut)
    const id = clean.slice(cut + 1)
    const c = collection(base)
    const at = c.rows.findIndex((r) => String(r.id) === id)
    if (at < 0) refuse(verb, path, body, 404, `sweep: ${base} holds no row ${id}`)
    if (verb === 'DELETE') {
      c.rows.splice(at, 1)
      record(verb, path, body, 200)
      return { ok: true, id } as T
    }
    c.rows[at] = { ...c.rows[at], ...((body ?? {}) as object) }
    record(verb, path, body, 200)
    return c.rows[at] as T
  }
  return refuse(verb, path, body, 405, `sweep: ${verb} is not a write this stub knows`)
}

export async function apiSendWithProgress<T>(
  path: string,
  method: string,
  body?: unknown,
  _onProgress?: (loaded: number, total: number) => void,
): Promise<T> {
  return apiSend<T>(path, method, body)
}

export async function apiUpload<T>(path: string, body?: unknown): Promise<T> {
  return refuse('POST', path, '[upload]', 501, 'sweep: uploads are recorded, not stored')
}

export async function apiStream(
  path: string,
  body?: unknown,
  _onChunk?: (chunk: string) => void,
): Promise<void> {
  record('POST', path, body, 200)
}

export async function apiDownload(path: string, body?: unknown): Promise<Blob> {
  record('GET', path, body, 200)
  return new Blob()
}

export async function hubFetch(path: string, init?: unknown): Promise<HubTunnelResponse> {
  const method = String((init as { method?: string } | undefined)?.method ?? 'GET').toUpperCase()
  const body = (init as { body?: unknown } | undefined)?.body
  if (method !== 'GET') {
    // A write through the raw tunnel is recorded and refused: this stub holds writes only through
    // `apiSend`, and a 200 here would read as a save.
    record(method, path, body, 501)
    return { status: 501, bodyText: '{"error":"sweep: raw tunnel writes are not held"}' }
  }
  return { status: 200, bodyText: '{}' }
}
