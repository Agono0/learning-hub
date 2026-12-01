import {
  createVerifiedSession,
  getOwnerActorId,
  initDb,
  issuePairing,
  redeemPairing,
} from '@learning-hub/db'

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  path?: string
  body?: unknown
  params?: Record<string, string>
  query?: Record<string, string | number>
  headers?: Record<string, string>
  /**
   * Send the request with no credentials, to assert a route refuses an anonymous caller.
   * Default is authenticated as the install owner through the real pairing code.
   */
  anonymous?: boolean
}

let cachedAuth: { dbPath: string | undefined; headers: Record<string, string> } | null = null

/**
 * Same-origin owner credentials for the per-file database the E2E setup clones, paired once per
 * database file through the real pairing code (never a stub). The routes these suites call now sit
 * behind `requirePrincipal`, so a bare request would be refused with 401.
 */
export async function ownerAuthHeaders(): Promise<Record<string, string>> {
  const dbPath = process.env.LEARNING_HUB_DB
  if (cachedAuth && cachedAuth.dbPath === dbPath) return cachedAuth.headers
  const db = await initDb({ path: dbPath })
  let token: string
  const existingOwner = getOwnerActorId({ db })
  if (existingOwner) {
    // A local database that already has an owner: the pairing code is refused by design once one
    // exists, so mint the owner's browser session the same way a paired client would.
    token = createVerifiedSession(
      { actorId: existingOwner, kind: 'browser', deviceLabel: 'e2e' },
      { db },
    ).token
  } else {
    const issued = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db })
    const redeemed = redeemPairing(
      { secret: issued.secret, kind: 'browser', deviceLabel: 'e2e' },
      { db },
    )
    if (!redeemed.ok) throw new Error(`e2e owner pairing failed: ${redeemed.refusal}`)
    token = redeemed.token
  }
  const headers = {
    cookie: `lh_session=${encodeURIComponent(token)}`,
    host: 'localhost:3000',
    'sec-fetch-site': 'same-origin',
  }
  cachedAuth = { dbPath, headers }
  return headers
}

export interface ApiResponse<T = unknown> {
  status: number
  ok: boolean
  headers: Headers
  data: T
}

/**
 * A Next.js route handler with any context shape. `context: never` makes every
 * handler assignable (parameters are contravariant); callRoute builds the
 * context itself from `options.params`.
 */
export type RouteHandler = (req: Request, context: never) => Promise<Response>

/**
 * Invokes a route handler like Next.js would. `T` is the caller's expected
 * JSON body. Dynamic segments come from `options.params`, passed as
 * `{ params: Promise<params> }` (the App Router's async-params shape).
 */
export async function callRoute<T = unknown>(
  handler: RouteHandler,
  options: ApiRequestOptions = {},
): Promise<ApiResponse<T>> {
  const method = options.method ?? 'GET'
  let url = `http://localhost:3000${options.path ?? '/'}`

  if (options.query) {
    const searchParams = new URLSearchParams()
    for (const [k, v] of Object.entries(options.query)) {
      if (v !== undefined && v !== null) {
        searchParams.set(k, String(v))
      }
    }
    const qStr = searchParams.toString()
    if (qStr) {
      url += (url.includes('?') ? '&' : '?') + qStr
    }
  }

  const reqHeaders = new Headers(options.headers)
  if (!options.anonymous && !reqHeaders.has('cookie') && !reqHeaders.has('authorization')) {
    for (const [name, value] of Object.entries(await ownerAuthHeaders())) {
      if (!reqHeaders.has(name)) reqHeaders.set(name, value)
    }
  }
  let bodyValue: BodyInit | undefined = undefined

  if (options.body !== undefined && method !== 'GET') {
    if (typeof options.body === 'string') {
      bodyValue = options.body
    } else if (typeof FormData !== 'undefined' && options.body instanceof FormData) {
      bodyValue = options.body
    } else {
      bodyValue = JSON.stringify(options.body)
      if (!reqHeaders.has('content-type')) {
        reqHeaders.set('content-type', 'application/json')
      }
    }
  }

  const req = new Request(url, {
    method,
    headers: reqHeaders,
    body: bodyValue,
  })

  // Next.js App Router context with async params compatibility
  const context = options.params ? { params: Promise.resolve(options.params) } : undefined

  const res = await handler(req, context as never)
  const status = res.status
  const ok = res.ok
  const contentType = res.headers.get('content-type') || ''

  // JSON bodies are the caller's declared T; non-JSON bodies arrive as text.
  const data = (contentType.includes('application/json') ? await res.json() : await res.text()) as T

  return {
    status,
    ok,
    headers: res.headers,
    data,
  }
}
