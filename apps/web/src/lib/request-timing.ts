/**
 * How long requests actually take, measured at the one seam every page uses.
 *
 * The point is not a dashboard. It is that "the app feels slow" is unanswerable without
 * numbers, and the numbers that matter are per path: one route that takes three seconds
 * is invisible in an average over hundreds of fast calls. This keeps a bounded ring of
 * the slowest recent samples so a developer, or a bug report, can name the path.
 */
export interface RequestSample {
  /** Path without the query string, so the same endpoint aggregates together. */
  path: string
  ms: number
  status: number
  /** True when the request never got an answer. */
  failed: boolean
  at: number
}

/** Slower than this is worth recording even when nothing else is. */
export const SLOW_REQUEST_MS = 1_000
/** Bounded so a long session cannot grow this without limit. */
export const MAX_SAMPLES = 100

const samples: RequestSample[] = []
const listeners = new Set<(samples: RequestSample[]) => void>()

function notify(): void {
  const snapshot = samples.slice()
  for (const listener of listeners) listener(snapshot)
}

/** Records one request. Fast successes are dropped unless `force` is set. */
export function recordRequest(sample: RequestSample, force = false): RequestSample[] {
  if (!force && !sample.failed && sample.ms < SLOW_REQUEST_MS) return samples
  samples.push(sample)
  while (samples.length > MAX_SAMPLES) samples.shift()
  notify()
  return samples.slice()
}

/** Slowest first, which is the order anyone reading this wants. */
export function slowRequests(limit = 20): RequestSample[] {
  return samples
    .slice()
    .sort((a, b) => b.ms - a.ms)
    .slice(0, limit)
}

export function requestSamples(): RequestSample[] {
  return samples.slice()
}

export function clearRequestSamples(): void {
  samples.length = 0
  notify()
}

export function subscribeRequestSamples(listener: (samples: RequestSample[]) => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Path without query or hash, so `/api/decks?limit=5` and `?limit=10` are one entry. */
export function normalizePath(url: string): string {
  const cut = url.split('#')[0] ?? url
  const query = cut.indexOf('?')
  return query === -1 ? cut : cut.slice(0, query)
}

/**
 * A path that is safe to keep and to show.
 *
 * A request log that stores the raw URL is a liability: query strings carry filters,
 * cursors and sometimes share tokens, and path segments carry record ids. Nothing here
 * needs the id to be useful — "GET /api/decks/:id took 4 s" is the whole answer — so the
 * query is dropped entirely and id-shaped segments become `:id`.
 */
const ID_SEGMENT = new RegExp(
  '^(?:' +
    '\\d+' + // 42
    '|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' + // uuid
    '|[0-9a-f]{16,}' + // long hex
    '|[A-Za-z0-9_-]{20,}' + // any long opaque token
    '|(?=(?:[^0-9]*[0-9]){2})[A-Za-z0-9_-]{10,}' + // 10+ chars carrying two digits
    ')$',
  'i',
)

export function scrubPath(url: string): string {
  const path = normalizePath(url)
  if (!path) return path
  return path
    .split('/')
    .map((segment) => (segment && ID_SEGMENT.test(segment) ? ':id' : segment))
    .join('/')
}

/** Median of a list, which is a more honest "typical" than the mean when one call hangs. */
export function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = values.slice().sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0
  const a = sorted[mid - 1] ?? 0
  const b = sorted[mid] ?? 0
  return (a + b) / 2
}

/** Per-path summary: count, median and worst, for a page that wants the picture. */
export interface PathSummary {
  path: string
  count: number
  medianMs: number
  worstMs: number
  failures: number
}

export function summarizeByPath(input: RequestSample[] = samples): PathSummary[] {
  const byPath = new Map<string, RequestSample[]>()
  for (const sample of input) {
    const list = byPath.get(sample.path)
    if (list) list.push(sample)
    else byPath.set(sample.path, [sample])
  }
  return [...byPath.entries()]
    .map(([path, list]) => ({
      path,
      count: list.length,
      medianMs: median(list.map((s) => s.ms)),
      worstMs: Math.max(...list.map((s) => s.ms)),
      failures: list.filter((s) => s.failed).length,
    }))
    .sort((a, b) => b.worstMs - a.worstMs)
}
