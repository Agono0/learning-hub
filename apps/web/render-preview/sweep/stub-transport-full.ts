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
 */
const FIXTURES: Record<string, unknown> = {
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
  // Empty arena: /debate reads debates[0]/cases[0] in an effect and crashes on a bare {}.
  '/api/dialectic/arena': { debates: [], cases: [], fallacyCatalog: [] },
  // Empty palace shelf: /palace-3d reads palaces[0] in an effect and crashes on a bare {}.
  '/api/palace': { palaces: [] },
}

export async function apiGet<T>(path: string, _params?: Record<string, unknown>): Promise<T> {
  // A page that asks for a page of results puts its scope in the query string, so the fixture is
  // looked up by path first and then by path without the query: an exact-key-only stub answered {}
  // for every scoped request, which is what made /reading crash on `page.sources.filter`.
  const fixture = FIXTURES[path] ?? FIXTURES[path.split('?')[0]]
  return (fixture ?? {}) as T
}

export async function apiGetWithCache<T>(
  _path: string,
  _params?: Record<string, unknown>,
): Promise<T> {
  return {} as T
}

export async function apiSend<T>(_path: string, _method: string, _body?: unknown): Promise<T> {
  return {} as T
}

export async function apiSendWithProgress<T>(
  _path: string,
  _method: string,
  _body?: unknown,
  _onProgress?: (loaded: number, total: number) => void,
): Promise<T> {
  return {} as T
}

export async function apiUpload<T>(_path: string, _body?: unknown): Promise<T> {
  return {} as T
}

export async function apiStream(
  _path: string,
  _body?: unknown,
  _onChunk?: (chunk: string) => void,
): Promise<void> {}

export async function apiDownload(_path: string, _body?: unknown): Promise<Blob> {
  return new Blob()
}

export async function hubFetch(_path: string, _init?: unknown): Promise<HubTunnelResponse> {
  return { status: 200, bodyText: '{}' }
}
