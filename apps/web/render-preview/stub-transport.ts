/**
 * Stand-in for `@/lib/transport` in the browser harness: plain fetch, no hub worker, no db.
 *
 * The harness aliases `@/lib/transport` to this file, so a page that reaches a component
 * importing from it compiles against THIS surface, not the real one. A name, an arity or an
 * error shape that drifts from `src/lib/transport.ts` therefore does not fail loudly here: the
 * page just renders against a transport the app never ships. `tests/render-preview-stub-parity.test.ts`
 * is the ratchet for that; keep the two files in step.
 */

/** Per-call overrides, mirroring the real module's `RequestOptions` without importing it. */
type RequestOptions = { signal?: AbortSignal; timeoutMs?: number }

export const isTauri = false

/** The real transport's auth-required event name; the harness never dispatches it. */
export const AUTH_REQUIRED_EVENT = 'lh:auth-required'

/** The real transport's error type, so a component that branches on `status`/`code` behaves as it does. */
export class HubApiError extends Error {
  status: number
  detail?: unknown
  code?: string
  retryAfterMs?: number

  constructor(
    status: number,
    message: string,
    detail?: unknown,
    code?: string,
    retryAfterMs?: number,
  ) {
    super(message)
    this.name = 'HubApiError'
    this.status = status
    this.detail = detail
    this.code = code
    this.retryAfterMs = retryAfterMs
  }
}

function withQuery(path: string, query?: Record<string, string | number | undefined>): string {
  if (!query) return path
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value))
  }
  const search = params.toString()
  return search ? `${path}?${search}` : path
}

/** A Retry-After header (seconds or an HTTP date) as milliseconds, or undefined when unusable. */
function parseRetryAfterMs(value: string | null | undefined): number | undefined {
  if (value === null || value === undefined || value.trim() === '') return undefined
  const secs = Number(value)
  if (Number.isFinite(secs) && secs > 0) return Math.round(secs * 1000)
  const at = Date.parse(value)
  return Number.isNaN(at) ? undefined : Math.max(0, at - Date.now())
}

const SIGN_IN_CODES = new Set([
  'auth_required',
  'owner_uninitialized',
  'session_expired',
  'session_revoked',
])

/**
 * The real module's shared failure path: build the error from the server's `{ error, detail }`
 * (or `{ message }`) envelope, and dispatch the auth-required event for a 401 sign-in code. A
 * panel that renders `err.message` or routes on `err.code` shows the same thing here as it does
 * in the app only because this parse is the same one.
 */
function errorFor(status: number, bodyText: string, retryAfter: string | null): HubApiError {
  let message = `Request failed (${status})`
  let detail: unknown
  let code: string | undefined
  if (bodyText) {
    try {
      const parsed: unknown = JSON.parse(bodyText)
      if (parsed && typeof parsed === 'object') {
        const envelope = parsed as { error?: unknown; message?: unknown; detail?: unknown }
        if (typeof envelope.error === 'string') message = envelope.error
        else if (typeof envelope.message === 'string') message = envelope.message
        if (typeof (envelope as { code?: unknown }).code === 'string')
          code = (envelope as { code: string }).code
        if (envelope.detail !== undefined) {
          detail = envelope.detail
          if (typeof envelope.detail === 'string') message += `: ${envelope.detail}`
        }
      }
    } catch {
      message = bodyText.slice(0, 300)
    }
  }
  if (status === 401 && code && SIGN_IN_CODES.has(code) && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_REQUIRED_EVENT, { detail: { code } }))
  }
  return new HubApiError(status, message, detail, code, parseRetryAfterMs(retryAfter))
}

/** The real module's shared success path: non-ok throws, an empty body parses as undefined. */
async function read<T>(res: Response): Promise<T> {
  if (!res.ok) throw errorFor(res.status, await res.text().catch(() => ''), res.headers.get('retry-after'))
  const text = await res.text()
  if (text === '') return undefined as T
  return JSON.parse(text) as T
}

export async function apiGet<T>(
  path: string,
  query?: Record<string, string | number | undefined>,
  options?: RequestOptions,
): Promise<T> {
  return read<T>(await fetch(withQuery(path, query), { signal: options?.signal }))
}

const SEND_METHODS: readonly string[] = ['POST', 'PUT', 'PATCH', 'DELETE']

export async function apiSend<T>(
  path: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  body?: unknown,
  options?: RequestOptions,
): Promise<T> {
  if (!SEND_METHODS.includes(method)) {
    throw new Error(`apiSend: unsupported method ${method} — use apiGet/apiUpload/apiStream`)
  }
  return read<T>(
    await fetch(path, {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: options?.signal,
    }),
  )
}

export async function apiUpload<T>(
  path: string,
  form: FormData,
  options?: RequestOptions,
): Promise<T> {
  return read<T>(await fetch(path, { method: 'POST', body: form, signal: options?.signal }))
}

/**
 * The real transport's download helper, which `BillingRecordsPanel` imports. Browser mode there
 * fetches the bytes, saves them through a synthetic anchor and resolves to the empty string; the
 * harness resolves to the same empty string but does not click an anchor, so a screenshot pass can
 * never start a download. Failures throw the shared error, exactly as the real one does.
 */
export async function apiDownload(
  path: string,
  _fallbackName = 'download',
  options?: RequestOptions,
): Promise<string | null> {
  const res = await fetch(path, { signal: options?.signal })
  if (!res.ok) throw errorFor(res.status, await res.text().catch(() => ''), res.headers.get('retry-after'))
  return ''
}

/** The real transport's raw fetch, which `SupportPanel` imports; in browser mode it is plain fetch. */
export async function hubFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(path, init)
}

/** The real transport's auth-required event name; the harness never dispatches it on its own. */
export const AUTH_REQUIRED_EVENT = 'lh:auth-required'

/** The real transport's worker flag: the harness always runs in a plain browser. */
export const usesHubWorker = false

/** The real transport's storage-persistence probe; the harness has no OPFS to ask. */
export function hubStoragePersistent(): boolean | null {
  return null
}

/** The real transport's subscription; nothing persists here, so the unsubscribe is a no-op. */
export function onHubStoragePersistence(_fn: (persistent: boolean) => void): () => void {
  return () => {}
}

/**
 * The real transport's upload-with-progress helper, which `PublishedForm` imports: plain fetch
 * reports no upload progress, so this sends the body and reports completion once, the same shape
 * the real one takes when it has no XHR to listen to.
 */
export async function apiSendWithProgress<T>(
  path: string,
  body: unknown,
  onProgress: (fraction: number) => void,
  options?: RequestOptions,
): Promise<T> {
  const result = await apiSend<T>(path, 'POST', body, options)
  onProgress(1)
  return result
}

/** The real transport's streaming reader, which `/feynman` imports: POST, then hand back each chunk. */
export async function apiStream(
  path: string,
  body: unknown,
  onChunk: (text: string) => void,
  onSessionId?: (v: string) => void,
): Promise<void> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw errorFor(res.status, await res.text().catch(() => ''), res.headers.get('retry-after'))
  const sid = res.headers.get('x-session-id')
  if (sid && onSessionId) onSessionId(sid)
  const reader = res.body?.getReader()
  if (!reader) throw new Error('no stream body')
  const decoder = new TextDecoder()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    onChunk(decoder.decode(value, { stream: true }))
  }
}
