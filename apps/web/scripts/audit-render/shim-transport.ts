// Audit-render transport stub. Answers reads from FIXTURES so a page can be photographed in its
// loaded state. Writes resolve to a generic ok. Only for .render-preview renders.
const FIXTURES: Record<string, unknown> = {
  '/api/workspaces': { workspaces: [{ id: 'ws-1', name: 'Personal workspace' }] },
  // The sites list is a bare array in the page, not `{ sites }`.
  '/api/sites': [],
  '/api/pages': {
    pages: [
      { id: 'page-1', title: 'Field notes' },
      { id: 'page-2', title: 'Handbook' },
      { id: 'page-3', title: 'Release log' },
    ],
  },
  '/api/active-workspace': { workspaceId: 'ws-1' },
  // The physiology page reads the log, its insights and the bedtime hour in one response; an empty
  // object crashes it on `history.find`, which photographs as a blank page.
  '/api/physio': {
    history: [
      {
        id: 1,
        date: '2026-12-05',
        sleepHours: 6.5,
        sleepQuality: 3,
        exerciseMinutes: 25,
        exerciseHoursAfterLearning: 3,
        caffeineCutoffHour: 14,
        arousal: 3,
        notes: 'Late coffee, early start.',
      },
      {
        id: 2,
        date: '2026-12-04',
        sleepHours: 7.5,
        sleepQuality: 4,
        exerciseMinutes: null,
        exerciseHoursAfterLearning: null,
        caffeineCutoffHour: 12,
        arousal: 4,
        notes: null,
      },
    ],
    insights: {
      sleep: {
        shortSleepMean: 6.2,
        restMean: 7.6,
        deltaPct: -18,
        nShort: 4,
        nRest: 5,
        insight: 'Short nights run 18% below rested ones.',
      },
      exercise: { hoursAfterLearning: 3, nudge: 'Move earlier when the evening is heavy.' },
      caffeine: { cutoffHour: 14 },
      arousal: { value: 3, zone: 'steady', advice: 'Steady enough to start.' },
    },
    bedtimeHour: 22,
  },
  // The worklog with a week in it: five days, two tasks, and a rollup that agrees with the rows.
  // An empty rollup renders the page's empty state, which proves nothing about the chart or the
  // table it is meant to photograph.
  '/api/tasks-worklog': {
    from: '2026-11-30',
    to: '2026-12-06',
    totalMs: 9_450_000,
    perDay: [
      { day: '2026-12-01', totalMs: 3_600_000 },
      { day: '2026-12-02', totalMs: 2_700_000 },
      { day: '2026-12-03', totalMs: 900_000 },
      { day: '2026-12-04', totalMs: 1_350_000 },
      { day: '2026-12-05', totalMs: 900_000 },
    ],
    perTask: [
      { taskId: 1, title: 'Raft safety proof', totalMs: 5_400_000 },
      { taskId: 2, title: 'Chapter 4 exercises', totalMs: 4_050_000 },
    ],
    logCount: 6,
  },
  '/api/tasks-time': {
    logs: [
      { id: 1, taskId: 1, day: '2026-12-01', sessionMs: 1_800_000, startedAt: '2026-12-01T09:00:00Z', source: 'focus' },
      { id: 2, taskId: 2, day: '2026-12-02', sessionMs: 1_500_000, startedAt: '2026-12-02T14:00:00Z', source: 'manual' },
      { id: 3, taskId: 1, day: '2026-12-04', sessionMs: 1_350_000, startedAt: '2026-12-04T10:30:00Z', source: 'focus' },
    ],
    totalMs: 9_450_000,
  },
  // An arena player with a rank, a pace sample and a heatmap: the panel's whole point is those
  // three, so a payload without them photographs three empty boxes.
  '/api/arena/progress': {
    bests: {
      bestScore: { runId: 12, value: 980 },
      bestCombo: { runId: 9, value: 14 },
      bestAccuracy: { runId: 12, value: 0.94 },
      fastestPerCard: { runId: 11, value: 2_100 },
      longestWinStreak: 6,
    },
    pace: { sampleRuns: 12, medianMsPerCard: 4_200 },
    rank: {
      points: 1_840,
      tier: { key: 'silver', name: 'Silver', min: 1_500 },
      next: { key: 'gold', name: 'Gold', min: 2_500 },
      intoTier: 340,
      tierSpan: 1_000,
      progressPct: 34,
    },
    heatmap: {
      days: [
        { date: '2026-12-01', runs: 4, level: 2 },
        { date: '2026-12-02', runs: 2, level: 1 },
        { date: '2026-12-03', runs: 9, level: 4 },
        { date: '2026-12-04', runs: 0, level: 0 },
        { date: '2026-12-05', runs: 6, level: 3 },
      ],
      totalRuns: 38,
      activeDays: 5,
      currentStreak: 3,
      longestStreak: 9,
      busiestDay: { date: '2026-12-03', runs: 9 },
    },
  },
  // The nemesis panel reads a sampled-run summary. Zero runs is a true state for a new player, and
  // the panel has its own copy for it.
  '/api/arena/nemesis': { sampledRuns: 0, cardsSeen: 0, tiers: { new: 0, shaky: 0, solid: 0, strong: 0 }, nemeses: [], redeemed: [] },
  // An empty reading library is a true state, and it is the one the welcome screen is for: the
  // page's own empty copy is what should be photographed here, not an invented shelf.
  '/api/reading': { sources: [] },
  // Snapshots with two kept captures and the switch on, so the count and the list both have
  // something in them.
  '/api/snapshots': {
    workspaceId: 'ws-1',
    setting: { keepSource: true, updatedAt: '2026-12-04T10:00:00Z', updatedBy: 'Abdelrhman' },
    defaultKeepSource: false,
    explainerKey: 's6l.snapshot.explainer',
    retentionDays: 30,
    items: [
      { captureId: 41, snapshotBytes: 1_048_576, keptAt: '2026-12-03T08:00:00Z', expiresAt: '2027-01-02T08:00:00Z', daysLeft: 27 },
      { captureId: 44, snapshotBytes: 524_288, keptAt: '2026-12-05T19:30:00Z', expiresAt: '2027-01-04T19:30:00Z', daysLeft: 29 },
    ],
    totalBytes: 1_572_864,
  },
  // The ingest studio picks the first deck when none is chosen, so the list has to exist even when
  // it is empty.
  '/api/decks': { decks: [] },
  '/api/vault/metadata-policy': {
    learnable: [
      { field: 'vault_items.created_at', key: 'metadata.learn.createdAt' },
      { field: 'vault_items.size_bucket', key: 'metadata.learn.size' },
      { field: 'vault_items.row_count', key: 'metadata.learn.count' },
    ],
    notLearnable: [
      { field: 'vault_items.title', key: 'metadata.cannot.title' },
      { field: 'vault_items.body', key: 'metadata.cannot.body' },
      { field: 'vault_items.tags', key: 'metadata.cannot.tags' },
    ],
    paragraphKey: 'metadata.paragraph',
    buckets: [4096, 65536],
    maxItemBytes: 1048576,
    timing: {
      batchIntervalMs: 45000,
      idleFlushMs: 120000,
      maxJitterMs: 15000,
      remainingKey: 'metadata.timing.remaining',
      noCoverKey: 'metadata.timing.noCover',
    },
  },
}

const pick = (url: string): unknown => {
  const path = url.split('?')[0]
  if (path in FIXTURES) return FIXTURES[path]
  return {}
}

export class HubApiError extends Error {
  status = 500
  detail: unknown = null
  code?: string
}

export const isTauri = false
export const usesHubWorker = false
export const AUTH_REQUIRED_EVENT = 'lh:auth-required'
export const REACHABLE_EVENT = 'lh:network-reachable'
export const UNREACHABLE_EVENT = 'lh:network-unreachable'
export const DEFAULT_REQUEST_TIMEOUT_MS = 30000
export const LONG_REQUEST_TIMEOUT_MS = 120000
export function throwForStatus(): void {}
export function expectJson<T>(value: T): T {
  return value
}
export function hubStoragePersistent(): boolean | null {
  return null
}
export function onHubStoragePersistence(): () => void {
  return () => {}
}
export function isTimeoutError(): boolean {
  return false
}
export function inFlightReadCount(): number {
  return 0
}
export async function apiGet<T>(url: string): Promise<T> {
  return pick(url) as T
}
export async function apiGetWithCache<T>(url: string): Promise<T> {
  return pick(url) as T
}
export async function apiSend<T>(): Promise<T> {
  return { ok: true } as T
}
export async function apiSendWithProgress<T>(): Promise<T> {
  return { ok: true } as T
}
// A download has to hand the page something it can put on an anchor, or the render proves nothing
// about the button. A tiny data: URL is a real download the browser will fire an event for.
export async function apiDownload(): Promise<string | null> {
  return 'data:text/csv;charset=utf-8,column%0Avalue%0A'
}
export async function apiUpload<T>(): Promise<T> {
  return { ok: true } as T
}
// `hubFetch` returns a Response, not a parsed body: the caller reads `.json()`/`.blob()` itself.
export async function hubFetch(): Promise<Response> {
  return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } })
}
