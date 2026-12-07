/**
 * THE network seam for UI code. Every page/component talks to the backend
 * through {@link apiGet} / {@link apiSend} / {@link apiUpload} / {@link apiStream}
 * / {@link apiDownload} (and the low-level {@link hubFetch} for odd call
 * sites) — never through `fetch` directly.
 *
 * Two transports, one contract:
 * - Browser (next dev / deployed): plain `fetch` to the same relative /api
 *   paths, served by the Next.js route shims (better-sqlite3 on Node).
 * - Tauri (`__TAURI_INTERNALS__` present): the messages of ./hub/protocol
 *   against the in-webview worker hosting sqlite-wasm + the same handlers.
 *   ArrayBuffers cross as transferables; JSON/form bodies are pre-serialized
 *   so handlers receive byte-identical Requests.
 *
 * Both transports funnel through the shared {@link HubTunnelResponse} shape
 * and the single assertion helpers ({@link expectJson} / {@link throwForStatus}),
 * so a non-2xx throws the SAME error — built from the server's
 * `{ error, detail }` envelope — in both modes, and successful calls return
 * the same parsed value.
 */
import type {
  HubFromWorker,
  HubInitMessage,
  HubRequestMessage,
  HubResponseBody,
  HubResponseMessage,
  HubToWorker,
} from '@/hub/protocol'
import { serializeFormBody, serializeJsonBody, takeTransferables } from '@/hub/protocol'
import {
  usesHubWorker as coreUsesHubWorker,
  HUB_WORKER_DB_PATH,
} from '@learning-hub/core/platform-transport/index'
import { handleNetMessage } from './net-host'
import { handleLanMessage } from './lan-host'
import { recordRequest, scrubPath } from './request-timing'
import { readThrough, type ReadResult } from './read-cache'
import { noteResponseHeaders } from './served-from-cache'
import { markStartup, recordWorkerBoot } from './startup-timing'

/** True inside a Tauri webview (worker RPC); false in a plain browser (HTTP). */
export const isTauri: boolean = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

/**
 * True when /api is served by the in-webview hub worker instead of HTTP: any
 * Tauri runtime, or any build of the static-export target (which ships no
 * API routes — so the same bundle also runs in a plain Chromium for testing).
 */
export const usesHubWorker: boolean =
  typeof window !== 'undefined' &&
  coreUsesHubWorker(isTauri, process.env.NEXT_PUBLIC_LEARNING_HUB_TARGET === 'tauri')

/** OPFS-scoped database path handed to the hub worker on init. */
const HUB_DB_PATH = HUB_WORKER_DB_PATH

// ─── Transport-agnostic response shape + shared assertions ──────────────────

/** The minimal response surface both transports normalize into. */
export interface HubTunnelResponse {
  status: number
  headers: Record<string, string>
  /** Decoded text body (JSON/text responses). */
  bodyText?: string
  /** Raw bytes (binary responses: images, file downloads). */
  bodyBytes?: ArrayBuffer
}

/** Error thrown for non-2xx responses — identical message in both transports. */
export class HubApiError extends Error {
  status: number
  detail?: unknown
  /** The server's machine-readable reason, for example `auth_required` (absent on older routes). */
  code?: string
  /** The Retry-After header of a 429 or 503 as milliseconds, when the server sent one. */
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

/** A Retry-After header (seconds or an HTTP date) as milliseconds, or undefined when unusable. */
function parseRetryAfterMs(value: string | undefined): number | undefined {
  if (value === undefined || value.trim() === '') return undefined
  const secs = Number(value)
  if (Number.isFinite(secs) && secs > 0) return Math.round(secs * 1000)
  const at = Date.parse(value)
  return Number.isNaN(at) ? undefined : Math.max(0, at - Date.now())
}

/** Fired on `window` when the server says there is no usable owner session (401 sign-in codes). */
export const AUTH_REQUIRED_EVENT = 'lh:auth-required'
const SIGN_IN_CODES = new Set([
  'auth_required',
  'owner_uninitialized',
  'session_expired',
  'session_revoked',
])

/**
 * THE shared error path: build the failure for a non-ok response from the
 * server's `{ error, detail }` (or `{ message }`) JSON envelope. Malformed
 * bodies degrade to a truncated text snippet; empty bodies to the status.
 */
export function throwForStatus(
  status: number,
  bodyText: string | null,
  headers?: Record<string, string>,
): never {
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
  throw new HubApiError(status, message, detail, code, parseRetryAfterMs(headers?.['retry-after']))
}

/**
 * THE shared success path: non-ok → {@link throwForStatus}; ok → JSON.parse.
 * An empty body parses as undefined (mirrors `res.json()` on a 204).
 */
export function expectJson<T>(res: HubTunnelResponse): T {
  if (res.status < 200 || res.status >= 300) {
    throwForStatus(res.status, res.bodyText ?? null, res.headers)
  }
  if (res.bodyText === undefined || res.bodyText === '') return undefined as T
  return JSON.parse(res.bodyText) as T
}

/** ok → bytes + filename from content-disposition; non-ok → shared error. */
function expectBytes(res: HubTunnelResponse): { bytes: ArrayBuffer; filename: string | null } {
  if (res.status < 200 || res.status >= 300) {
    throwForStatus(res.status, res.bodyText ?? null, res.headers)
  }
  const disposition = res.headers['content-disposition'] ?? ''
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)
  const bytes =
    res.bodyBytes ??
    (res.bodyText !== undefined
      ? (new TextEncoder().encode(res.bodyText).buffer as ArrayBuffer)
      : new ArrayBuffer(0))
  return { bytes, filename: match?.[1] ?? null }
}

/** Map a browser fetch Response into the shared tunnel shape. */
async function tunnelFromFetch(res: Response): Promise<HubTunnelResponse> {
  const headers: Record<string, string> = {}
  res.headers.forEach((value, key) => {
    headers[key] = value
  })
  const contentType = res.headers.get('content-type') ?? ''
  if (contentType.startsWith('application/json') || contentType.startsWith('text/')) {
    return { status: res.status, headers, bodyText: await res.text() }
  }
  return { status: res.status, headers, bodyBytes: await res.arrayBuffer() }
}

/** Build a query string, skipping undefined values (same shape in both modes). */
function buildSearch(query: Record<string, string | number | undefined> | undefined): string {
  if (!query) return ''
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value))
  }
  const s = params.toString()
  return s ? `?${s}` : ''
}

/** Split a path into (path, search) — the protocol carries them separately. */
function splitPath(path: string): { cleanPath: string; search: string } {
  const q = path.indexOf('?')
  return q === -1
    ? { cleanPath: path, search: '' }
    : { cleanPath: path.slice(0, q), search: path.slice(q + 1) }
}

// ─── Worker singleton (Tauri mode) ──────────────────────────────────────────

/**
 * Where the bundled hub worker lives.
 *
 * The worker is a GENERATED static asset: `scripts/build-hub-worker.mjs` bundles
 * `src/hub/worker.ts` into `apps/web/public/hub/worker.js` before every build and dev start, and the
 * file is gitignored. It is deliberately not a module in this graph: bundling it here put the whole
 * server API surface, and the Node-only branches it resolves, into the Next client graph, where a
 * browser-only alias can never reach a worker chunk. Both targets serve `public/` from the origin
 * root (next dev/start for the web target; the exported static bundle inside the native shell, which
 * loads the app from the webview origin), so one absolute path is correct for both, exactly like
 * `register('/sw.js')` in platform/pwa.ts.
 */
const HUB_WORKER_URL = '/hub/worker.js'

type WorkerPhase =
  | { phase: 'starting'; worker: Worker; waiters: PromiseWithResolvers<Worker>[] }
  | { phase: 'ready'; worker: Worker }
  | { phase: 'failed'; error: Error }

interface PromiseWithResolvers<T> {
  promise: Promise<T>
  resolve: (value: T) => void
  reject: (err: Error) => void
}

function promiseWithResolvers<T>(): PromiseWithResolvers<T> {
  let resolve!: (value: T) => void
  let reject!: (err: Error) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

let workerPhase: WorkerPhase | null = null
let nextRequestId = 1

interface PendingRequest {
  resolve: (res: HubTunnelResponse) => void
  reject: (err: Error) => void
  /** Present when the caller consumes a text/plain stream (apiStream). */
  stream?: {
    onChunk: (text: string) => void
    onSessionId?: (v: string) => void
  }
}

/** id → in-flight request (responses, stream frames and errors all carry it). */
const pending = new Map<number, PendingRequest>()

/** Build the shared error from a serialized non-ok response body. */
function hubErrorFrom(status: number, body: HubResponseBody | undefined): Error {
  if (body?.kind === 'json') {
    try {
      throwForStatus(status, body.text)
    } catch (err) {
      return err instanceof Error ? err : new Error(String(err))
    }
  }
  return new HubApiError(status, `Request failed (${status})`)
}

function bodyParts(body: HubResponseBody | undefined): Partial<HubTunnelResponse> {
  if (!body) return {}
  return body.kind === 'json' ? { bodyText: body.text } : { bodyBytes: body.bytes }
}

/** Terminal worker failure: reject everything in flight and poison the singleton. */
function failWorker(worker: Worker, error: Error): void {
  if (workerPhase?.phase === 'starting' && workerPhase.worker === worker) {
    for (const waiter of workerPhase.waiters) waiter.reject(error)
    workerPhase = { phase: 'failed', error }
  }
  for (const [id, entry] of pending) {
    pending.delete(id)
    const wrapped = new Error(`Hub worker failed: ${error.message}`)
    entry.reject(wrapped)
  }
  worker.terminate()
}

let hubPersistent: boolean | null = null
const persistenceListeners = new Set<(persistent: boolean) => void>()

/**
 * Whether the native backend's database is persistent: `true` on OPFS,
 * `false` when the worker fell back to in-memory storage (nothing survives a
 * restart), `null` before the worker is ready or when not using the worker
 * (web target: the server's SQLite file is always persistent).
 */
export function hubStoragePersistent(): boolean | null {
  return hubPersistent
}

/** Subscribe to the persistence status (fires once the worker is ready). */
export function onHubStoragePersistence(fn: (persistent: boolean) => void): () => void {
  persistenceListeners.add(fn)
  return () => persistenceListeners.delete(fn)
}

/** Dispatch every worker message; resolves/rejects the matching promise. */
function handleWorkerMessage(worker: Worker, message: HubFromWorker): void {
  // Typed lifecycle/stream frames (checked first: stream-end also has status).
  if ('type' in message) {
    // Outbound network bridge (AI providers) — executed natively, streamed back.
    if (handleNetMessage(message, (reply, transfer) => worker.postMessage(reply, transfer ?? [])))
      return
    if (handleLanMessage(message, (reply, transfer) => worker.postMessage(reply, transfer ?? [])))
      return
    switch (message.type) {
      case 'ready': {
        // Cold-start: the database is open and the handlers are serving. The worker's own
        // breakdown (wasm, OPFS pool, initDb) travels with the handshake; it is relative to the
        // worker's boot, so it is kept apart from the navigation-relative marks.
        markStartup('worker.ready')
        if (message.timings) recordWorkerBoot(message.timings)
        if (message.persistent === false) {
          hubPersistent = false
          console.warn('[hub] storage is in-memory: data will not survive a restart')
        } else {
          hubPersistent = true
        }
        for (const fn of persistenceListeners) fn(hubPersistent)
        if (workerPhase?.phase === 'starting' && workerPhase.worker === worker) {
          const phase = workerPhase
          workerPhase = { phase: 'ready', worker }
          for (const waiter of phase.waiters) waiter.resolve(worker)
        }
        return
      }
      case 'ready-error': {
        failWorker(worker, new Error(message.message))
        return
      }
      case 'stream-open':
        return // status/headers arrive with stream-end (protocol contract)
      case 'stream-chunk': {
        pending.get(message.id)?.stream?.onChunk(message.text)
        return
      }
      case 'stream-end': {
        const entry = pending.get(message.id)
        if (!entry) return
        pending.delete(message.id)
        const sid = message.headers['x-session-id']
        if (sid && entry.stream?.onSessionId) entry.stream.onSessionId(sid)
        entry.resolve({ status: message.status, headers: message.headers })
        return
      }
    }
  }

  // Complete response (no `type` field — the protocol's bare reply shape).
  // `'status' in message` is not enough: a `lan-write` frame carries status, headers and
  // body too, and it is an outbound request rather than a reply. The bare reply shape is
  // the only one without a `type` discriminant.
  if (!('type' in message) && 'status' in message) {
    const res: HubResponseMessage = message
    const entry = pending.get(res.id)
    if (!entry) return
    pending.delete(res.id)
    // A stream request answered with a COMPLETE response: the handler failed
    // before streaming (zod 400, provider error…) — surface it exactly like
    // the non-streaming path instead of hanging.
    if (entry.stream) {
      if (res.status >= 200 && res.status < 300) {
        const sid = res.headers['x-session-id']
        if (sid && entry.stream.onSessionId) entry.stream.onSessionId(sid)
        if (res.body?.kind === 'json') entry.stream.onChunk(res.body.text)
        entry.resolve({ status: res.status, headers: res.headers, ...bodyParts(res.body) })
      } else {
        entry.reject(hubErrorFrom(res.status, res.body))
      }
      return
    }
    if (res.status < 200 || res.status >= 300) {
      entry.reject(hubErrorFrom(res.status, res.body))
      return
    }
    entry.resolve({ status: res.status, headers: res.headers, ...bodyParts(res.body) })
    return
  }

  // Worker-side failure for one request.
  if ('message' in message) {
    if (message.id !== undefined) {
      const entry = pending.get(message.id)
      if (entry) {
        pending.delete(message.id)
        entry.reject(new Error(`Hub worker failed: ${message.message}`))
      }
      return
    }
    failWorker(worker, new Error(message.message))
  }
}

/**
 * Cold-start: start the worker before anything asks for it.
 *
 * The worker's boot is the longest single phase of a cold start — fetch and parse of the handler
 * graph (~2 MB), then sqlite-wasm and the database open — and none of it depends on hydration. It
 * used to begin with the first component effect (FirstRunGate's setup check), i.e. after the whole
 * tree had hydrated. Starting it here, one task after this module is evaluated, overlaps it with
 * hydration instead of queueing it behind. Failures are not swallowed: the same singleton records
 * the error, and the first real call rejects with it.
 */
if (usesHubWorker) {
  setTimeout(() => {
    void getWorker().catch(() => {})
  }, 0)
}

/** Boot the hub worker once; the ready handshake gates every call. */
function getWorker(): Promise<Worker> {
  if (workerPhase?.phase === 'ready') return Promise.resolve(workerPhase.worker)
  if (workerPhase?.phase === 'failed') return Promise.reject(workerPhase.error)
  if (workerPhase?.phase === 'starting') {
    const waiter = promiseWithResolvers<Worker>()
    workerPhase.waiters.push(waiter)
    return waiter.promise
  }

  let worker: Worker
  try {
    markStartup('worker.start')
    worker = new Worker(HUB_WORKER_URL, { type: 'module' })
  } catch (err) {
    const error = new Error(
      `Hub worker failed: ${err instanceof Error ? err.message : String(err)}`,
    )
    workerPhase = { phase: 'failed', error }
    return Promise.reject(error)
  }
  worker.addEventListener('message', (event) => {
    handleWorkerMessage(worker, event.data as HubFromWorker)
  })
  worker.addEventListener('error', (event) => {
    failWorker(worker, new Error(event.message || 'worker script error'))
  })
  worker.addEventListener('messageerror', () => {
    failWorker(worker, new Error('a message could not be deserialized'))
  })

  const boot = promiseWithResolvers<Worker>()
  workerPhase = { phase: 'starting', worker, waiters: [boot] }
  const init: HubInitMessage = {
    type: 'init',
    dbPath: HUB_DB_PATH,
    vfs: 'opfs-sahpool',
    nativeNet: isTauri,
  }
  worker.postMessage(init, takeTransferables(init))
  return boot.promise
}

interface WorkerRequestOptions {
  method: string
  path: string
  search: string
  headers: Record<string, string>
  body?: HubRequestMessage['body']
  /** Extra buffers to transfer (apiUpload file bytes). */
  transfer?: ArrayBuffer[]
  /** Stream consumption (apiStream). */
  stream?: { onChunk: (text: string) => void; onSessionId?: (v: string) => void }
}

/** Send one protocol request; resolves with the serialized response. */
async function workerRequest(options: WorkerRequestOptions): Promise<HubTunnelResponse> {
  const worker = await getWorker()
  const id = nextRequestId++
  return new Promise<HubTunnelResponse>((resolve, reject) => {
    pending.set(
      id,
      options.stream ? { resolve, reject, stream: options.stream } : { resolve, reject },
    )
    const message: HubRequestMessage = {
      type: 'request',
      id,
      method: options.method,
      path: options.path,
      search: options.search,
      headers: options.headers,
      body: options.body,
    }
    worker.postMessage(message, takeTransferables(message))
  })
}

// ─── pagehide: persist + close the wasm db (opfs-sahpool needs this) ────────

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    if (workerPhase?.phase === 'ready') {
      workerPhase.worker.postMessage({ type: 'dispose' } satisfies HubToWorker)
    }
  })
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * GET /api/... and parse JSON. `query` values are stringified; undefined
 * entries are skipped. Non-2xx throws {@link HubApiError} in both transports.
 */
export async function apiGet<T>(
  path: string,
  query?: Record<string, string | number | undefined>,
  options?: RequestOptions,
): Promise<T> {
  const search = buildSearch(query)
  if (usesHubWorker) {
    // The hub worker is in-process RPC with no network leg, so there is nothing to
    // time out; the caller signal still short-circuits before the call is made.
    if (options?.signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    const { cleanPath, search: q } = splitPath(path)
    return expectJson<T>(
      await workerRequest({
        method: 'GET',
        path: cleanPath,
        search: q || search.replace(/^\?/, ''),
        headers: {},
      }),
    )
  }
  return expectJson<T>(await sharedGet(path + search, options))
}

/**
 * A GET that falls back to the last successful answer for the same path when the call
 * fails, and says how old that answer is. Callers that show a cached value must show
 * its age too: a list from an hour ago that looks current is a wrong answer, not a
 * graceful degradation.
 */
export async function apiGetWithCache<T>(
  path: string,
  query?: Record<string, string | number | undefined>,
  options?: RequestOptions,
): Promise<ReadResult<T>> {
  const key = path + buildSearch(query)
  return readThrough<T>(key, () => apiGet<T>(path, query, options))
}

const SEND_METHODS: readonly string[] = ['POST', 'PUT', 'PATCH', 'DELETE']

/**
 * A request that never answers is a screen that never settles: the spinner spins
 * forever and the user has no way to tell a slow server from a dead one. Every
 * HTTP call therefore gets a deadline unless the caller sets its own.
 */
export const DEFAULT_REQUEST_TIMEOUT_MS = 30_000
/**
 * Uploads and downloads move real bytes, so they get more time than a JSON call. They
 * still get a deadline: a stuck transfer with no end state is the same bug as a stuck
 * query, only slower to notice.
 */
export const LONG_REQUEST_TIMEOUT_MS = 120_000

/**
 * Fired on `window` when a request got an HTTP answer of any status, and when it failed
 * on the network leg instead (no answer at all). The reachability store listens to both:
 * `navigator.onLine` says the device has an interface, not that the server behind it
 * answers, so the last request is the only fact about the server we have.
 */
export const REACHABLE_EVENT = 'lh:network-reachable'
export const UNREACHABLE_EVENT = 'lh:network-unreachable'

function announce(name: string): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(name))
}

/** Per-call overrides for {@link apiGet} and {@link apiSend}. */
export interface RequestOptions {
  /** Cancel the request from the caller (component unmount, newer search term). */
  signal?: AbortSignal
  /** Deadline in milliseconds. Defaults to {@link DEFAULT_REQUEST_TIMEOUT_MS}. */
  timeoutMs?: number
}

/** True when the error is this module's own deadline firing, not the server's answer. */
export function isTimeoutError(err: unknown): boolean {
  return err instanceof HubApiError && err.code === 'timeout'
}

function timeoutError(timeoutMs: number): HubApiError {
  const err = new HubApiError(0, `Request timed out after ${Math.round(timeoutMs / 1000)}s`)
  err.code = 'timeout'
  return err
}

/**
 * `fetch` with a deadline and an optional caller signal. The two are combined into
 * one controller, so an unmount aborts the same way a deadline does; a deadline
 * throws {@link HubApiError} with `code: 'timeout'`, a caller abort stays an
 * AbortError so React Query can tell a cancellation from a failure.
 */
/**
 * Identical reads already on the wire are shared, not repeated. A page that mounts three
 * components asking for the same list on the same tick used to make three requests; now
 * it makes one and they all resolve from it.
 *
 * Only reads with no caller signal and no custom deadline are shared: a caller that wants
 * to cancel must own its own request, and a shared response cannot be cancelled by one of
 * several owners without breaking the others.
 */
const inFlightGets = new Map<string, Promise<HubTunnelResponse>>()

function sharedGet(url: string, options: RequestOptions | undefined): Promise<HubTunnelResponse> {
  const shareable = !options?.signal && options?.timeoutMs === undefined
  if (!shareable) return fetchWithTimeout(url, {}, options).then(answered(url))
  const existing = inFlightGets.get(url)
  if (existing) return existing
  const pending = fetchWithTimeout(url, {}, options).then(answered(url))
  inFlightGets.set(url, pending)
  const clear = () => {
    if (inFlightGets.get(url) === pending) inFlightGets.delete(url)
  }
  pending.then(clear, clear)
  return pending
}

/**
 * Turn one answered request into the tunnel shape, noting first whether the worker served it from
 * its saved copy.
 *
 * The worker stamps a stored copy with `x-lh-cached-at` when it stores it and serves that stamped
 * response when the network does not answer, so the header is the only evidence a screen has that
 * the body it is about to paint is old. Reading it here - one place, every GET - is what lets the
 * shell say so on any route instead of every screen remembering to ask.
 */
function answered(url: string) {
  return (res: Response): Promise<HubTunnelResponse> => {
    noteResponseHeaders(url, res.headers)
    return tunnelFromFetch(res)
  }
}

/** How many reads are currently shared; exposed for tests and diagnostics. */
export function inFlightReadCount(): number {
  return inFlightGets.size
}

async function fetchWithTimeout(
  path: string,
  init: RequestInit,
  options: RequestOptions = {},
): Promise<Response> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS
  const controller = new AbortController()
  const forwardAbort = () => controller.abort(options.signal?.reason)
  if (options.signal) {
    if (options.signal.aborted) forwardAbort()
    else options.signal.addEventListener('abort', forwardAbort, { once: true })
  }
  const timer = setTimeout(() => controller.abort(timeoutError(timeoutMs)), timeoutMs)
  const started = Date.now()
  try {
    const res = await fetch(path, { ...init, signal: controller.signal })
    announce(REACHABLE_EVENT)
    // Slow requests are kept; fast ones are not, so the ring stays useful rather than full.
    recordRequest({
      path: scrubPath(path),
      ms: Date.now() - started,
      status: res.status,
      failed: false,
      at: started,
    })
    return res
  } catch (err) {
    recordRequest({
      path: scrubPath(path),
      ms: Date.now() - started,
      status: 0,
      failed: true,
      at: started,
    })
    const reason = controller.signal.reason
    if (controller.signal.aborted && reason instanceof HubApiError) throw reason
    // A caller abort says nothing about the server; a transport-level TypeError does.
    if (!controller.signal.aborted) announce(UNREACHABLE_EVENT)
    throw err
  } finally {
    clearTimeout(timer)
    options.signal?.removeEventListener('abort', forwardAbort)
  }
}

/**
 * POST/PUT/PATCH/DELETE with an optional JSON body. Returns the parsed JSON
 * response. Identical error semantics to {@link apiGet}.
 */
export async function apiSend<T>(
  path: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  body?: unknown,
  options?: RequestOptions,
): Promise<T> {
  if (!SEND_METHODS.includes(method)) {
    throw new Error(`apiSend: unsupported method ${method} — use apiGet/apiUpload/apiStream`)
  }
  if (usesHubWorker) {
    const wire = body === undefined ? undefined : serializeJsonBody(body)
    const { cleanPath, search } = splitPath(path)
    return expectJson<T>(
      await workerRequest({
        method,
        path: cleanPath,
        search,
        headers: { 'content-type': 'application/json' },
        body: wire,
      }),
    )
  }
  const res = await fetchWithTimeout(
    path,
    {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    options,
  )
  return expectJson<T>(await tunnelFromFetch(res))
}

/**
 * POST a JSON body and report how many bytes of it have gone out (0 to 1),
 * for a file upload that shows real progress. Only the browser's XHR exposes
 * upload progress; the in-webview hub worker has no network leg to measure,
 * so there `onProgress` gets 1 when the call finishes. Errors, status
 * handling and the parsed result match {@link apiSend}.
 */
export async function apiSendWithProgress<T>(
  path: string,
  body: unknown,
  onProgress: (fraction: number) => void,
  options?: RequestOptions,
): Promise<T> {
  if (usesHubWorker || typeof XMLHttpRequest === 'undefined') {
    const result = await apiSend<T>(path, 'POST', body, options)
    onProgress(1)
    return result
  }
  const timeoutMs = options?.timeoutMs ?? LONG_REQUEST_TIMEOUT_MS
  const started = Date.now()
  const tunnel = await new Promise<HubTunnelResponse>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', path)
    xhr.setRequestHeader('content-type', 'application/json')
    // XHR has its own deadline, and it has to be set here: without it a stalled upload
    // keeps the progress bar moving forever with nothing behind it.
    xhr.timeout = timeoutMs
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress(Math.min(1, e.loaded / e.total))
    }
    // Same shapes as the fetch path: a network failure is a TypeError and a deadline is a
    // HubApiError with code timeout, so callers do not need to know which transport ran.
    xhr.onerror = () => {
      recordRequest({
        path: scrubPath(path),
        ms: Date.now() - started,
        status: 0,
        failed: true,
        at: started,
      })
      reject(new TypeError('Network error'))
    }
    xhr.ontimeout = () => {
      recordRequest({
        path: scrubPath(path),
        ms: Date.now() - started,
        status: 0,
        failed: true,
        at: started,
      })
      reject(timeoutError(timeoutMs))
    }
    xhr.onabort = () => reject(new DOMException('Aborted', 'AbortError'))
    xhr.onload = () => {
      onProgress(1)
      recordRequest({
        path: scrubPath(path),
        ms: Date.now() - started,
        status: xhr.status,
        failed: false,
        at: started,
      })
      resolve({ status: xhr.status, headers: {}, bodyText: xhr.responseText })
    }
    xhr.send(JSON.stringify(body))
  })
  return expectJson<T>(tunnel)
}

/**
 * POST a FormData (multipart) — file uploads. In Tauri mode the form is
 * decomposed into protocol fields + transferred file bytes and rebuilt as a
 * FormData in the worker; the browser path hands the FormData to fetch
 * untouched (boundary included).
 */
export async function apiUpload<T>(
  path: string,
  form: FormData,
  options?: RequestOptions,
): Promise<T> {
  if (usesHubWorker) {
    const body = (await serializeFormBody(form)).body
    const { cleanPath, search } = splitPath(path)
    return expectJson<T>(
      await workerRequest({ method: 'POST', path: cleanPath, search, headers: {}, body }),
    )
  }
  const res = await fetchWithTimeout(
    path,
    { method: 'POST', body: form },
    { timeoutMs: LONG_REQUEST_TIMEOUT_MS, ...options },
  )
  return expectJson<T>(await tunnelFromFetch(res))
}

/**
 * POST a JSON body and consume the text/plain stream it returns (the AI chat
 * surfaces). `onChunk` receives decoded text deltas; `onSessionId`, when
 * given, receives the `x-session-id` header value. Non-2xx throws the shared
 * {@link HubApiError}.
 */
export async function apiStream(
  path: string,
  body: unknown,
  onChunk: (text: string) => void,
  onSessionId?: (v: string) => void,
): Promise<void> {
  if (usesHubWorker) {
    const { cleanPath, search } = splitPath(path)
    await workerRequest({
      method: 'POST',
      path: cleanPath,
      search,
      headers: { 'content-type': 'application/json' },
      body: serializeJsonBody(body),
      stream: { onChunk, onSessionId },
    })
    return
  }
  // The deadline covers the wait for the response headers, not the stream itself: once
  // tokens start arriving the transport's timer is cleared and the stream owns the time.
  const res = await fetchWithTimeout(
    path,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    },
    { timeoutMs: LONG_REQUEST_TIMEOUT_MS },
  )
  if (!res.ok) {
    throwForStatus(res.status, await res.text())
  }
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

/**
 * Download a file produced by an /api route (backup JSON, deck exports).
 *
 * - Browser: fetch → Blob → synthetic `<a download>` click (filename from
 *   content-disposition, falling back to `fallbackName`).
 * - Tauri: fetch the bytes through the hub worker, then
 *   `@tauri-apps/plugin-dialog` `save()` + `@tauri-apps/plugin-fs`
 *   `writeFile()`. The plugin modules are imported DYNAMICALLY inside the
 *   isTauri branch, so browser bundles never load them.
 *
 * Resolves to the saved path (empty string in browser mode) or null when the
 * user cancelled the save dialog.
 */
export async function apiDownload(
  path: string,
  fallbackName = 'download',
  options?: RequestOptions,
): Promise<string | null> {
  // 1. Fetch the bytes through whichever transport serves /api.
  let res: HubTunnelResponse
  if (usesHubWorker) {
    const { cleanPath, search } = splitPath(path)
    res = await workerRequest({ method: 'GET', path: cleanPath, search, headers: {} })
  } else {
    res = await tunnelFromFetch(
      await fetchWithTimeout(path, {}, { timeoutMs: LONG_REQUEST_TIMEOUT_MS, ...options }),
    )
  }
  const { bytes, filename } = expectBytes(res)
  const name = filename ?? fallbackName

  // 2. Save them the native way for the runtime.
  if (isTauri) {
    // Dynamic imports keep the native plugin chunks out of browser bundles.
    const [{ save }, fs] = await Promise.all([
      import('@tauri-apps/plugin-dialog'),
      import('@tauri-apps/plugin-fs'),
    ])
    const target = await save({ defaultPath: name })
    if (!target) return null
    await fs.writeFile(target, new Uint8Array(bytes))
    return target
  }
  const url = URL.createObjectURL(new Blob([bytes]))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
  return ''
}

/**
 * Low-level escape hatch for the few call sites that need the raw Response
 * (headers, status, unusual methods). Returns a REAL Response in both modes —
 * Tauri mode synthesizes one from the worker's serialized reply, so `res.ok`,
 * `res.headers.get(...)` and `res.json()` behave identically. Streaming
 * responses are re-assembled from stream frames into the body.
 */
export async function hubFetch(path: string, init?: RequestInit): Promise<Response> {
  if (!usesHubWorker) return fetch(path, init)

  const method = (init?.method ?? 'GET').toUpperCase()
  const headers: Record<string, string> = {}
  if (init?.headers) {
    new Headers(init.headers).forEach((value, key) => {
      headers[key] = value
    })
  }
  const { cleanPath, search } = splitPath(path)

  let wireBody: HubRequestMessage['body'] | undefined
  if (init?.body instanceof FormData) {
    wireBody = (await serializeFormBody(init.body)).body
  } else if (typeof init?.body === 'string') {
    wireBody = { kind: 'json', text: init.body }
  }

  const chunks: string[] = []
  const res = await workerRequest({
    method,
    path: cleanPath,
    search,
    headers,
    body: wireBody,
    stream:
      init?.body === undefined && method === 'GET'
        ? undefined
        : { onChunk: (text) => chunks.push(text) },
  })
  const responseHeaders = new Headers(res.headers)
  const text = res.bodyText ?? chunks.join('')
  return new Response(text === '' && res.bodyBytes ? res.bodyBytes : text, {
    status: res.status,
    headers: responseHeaders,
  })
}
