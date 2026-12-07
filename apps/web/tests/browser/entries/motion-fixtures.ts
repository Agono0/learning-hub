/**
 * The transport stand-in for the entrance proofs.
 *
 * The harness serves a static bundle from a bare origin, so there is no Next server behind the
 * page. `apiGet`/`apiSend` both end in `fetch`, so answering `fetch` keeps every layer above it
 * real: the react-query queries, the components, the states. What the screenshot shows is the
 * screen a person gets; what it cannot show is the database behind it.
 *
 * A path with no fixture answers 404 with the path in the body, so a page that starts asking for
 * something new shows up as a visible empty state in the frame instead of a hang, and the call is
 * left in `window.__apiCalls` for the spec to print.
 */
export interface ApiCall {
  method: string
  path: string
  search: string
  /** True when this call had no fixture and was answered 404, so a step can fail loudly. */
  miss: boolean
}

type Answer = (url: URL, method: string) => unknown | undefined

declare global {
  interface Window {
    __apiCalls?: ApiCall[]
  }
}

/**
 * The shell's own reads, which every page's `Providers` makes: the settings row, the focus session
 * and its lock, and the pending form notices. They are not this route's data, and answering them
 * with a plausible empty is what keeps the frame the screen a person sees rather than a page of
 * empty states.
 */
const SHELL: Record<string, unknown> = {
  '/api/settings': { settings: {} },
  '/api/focus': { sessions: [] },
  '/api/focus/max': { lock: null },
  '/api/forms/notices': { notices: [] },
}

function reply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

export function stubFetch(answer: Answer): void {
  const calls: ApiCall[] = []
  window.__apiCalls = calls
  const realFetch = window.fetch.bind(window)

  window.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const url = new URL(raw, window.location.origin)
    const method = (
      init?.method ?? (input instanceof Request ? input.method : 'GET')
    ).toUpperCase()
    const answered = answer(url, method)
    const body = answered === undefined && method === 'GET' ? SHELL[url.pathname] : answered
    const miss = body === undefined && url.pathname.startsWith('/api/')
    calls.push({ method, path: url.pathname, search: url.search, miss })
    if (body !== undefined) return reply(body)
    if (miss) {
      return reply({ error: `harness: no fixture for ${method} ${url.pathname}` }, 404)
    }
    return realFetch(input as RequestInfo, init)
  }) as typeof window.fetch
}

/** Points the harness page at a route's own query string, the way a real request would. */
export function standInForRoute(search: Record<string, string>): void {
  const url = new URL(window.location.href)
  for (const [key, value] of Object.entries(search)) url.searchParams.set(key, value)
  window.history.replaceState(null, '', url.toString())
}
