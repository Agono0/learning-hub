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
