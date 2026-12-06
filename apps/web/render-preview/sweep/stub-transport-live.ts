/**
 * The real transport's whole exported surface, on plain same-origin fetch: no hub worker, no
 * better-sqlite3, no Tauri. The live sweep serves the page and /api from the same origin
 * (render-preview/sweep/api.ts), so every call here reaches a real handler and a real database.
 */
export const isTauri = false
export const usesHubWorker = false
export const AUTH_REQUIRED_EVENT = 'lh:auth-required'
export const REACHABLE_EVENT = 'lh:network-reachable'
export const UNREACHABLE_EVENT = 'lh:network-unreachable'
export const DEFAULT_REQUEST_TIMEOUT_MS = 30_000
export const LONG_REQUEST_TIMEOUT_MS = 120_000

export interface RequestOptions {
  signal?: AbortSignal
  timeoutMs?: number
}

export interface HubTunnelResponse {
  status: number
  headers: Record<string, string>
  bodyText?: string
  bodyBytes?: ArrayBuffer
}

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

export function isTimeoutError(err: unknown): boolean {
  return err instanceof HubApiError && err.code === 'timeout'
}

export function throwForStatus(status: number, bodyText: string): never {
  let code: string | undefined
  let detail: unknown
  try {
    const parsed = JSON.parse(bodyText)
    code = parsed?.detail?.code ?? parsed?.code
    detail = parsed?.detail ?? parsed
  } catch {
    detail = bodyText
  }
  throw new HubApiError(status, `request failed: ${status}`, detail, code)
}

export function expectJson<T>(res: HubTunnelResponse): T {
  const text = res.bodyText ?? ''
  if (res.status < 200 || res.status >= 300) throwForStatus(res.status, text)
  if (!text) return undefined as T
  try {
    return JSON.parse(text) as T
  } catch {
    throw new HubApiError(res.status, 'response was not JSON')
  }
}

export function hubStoragePersistent(): boolean | null {
  return null
}
export function onHubStoragePersistence(_fn: (persistent: boolean) => void): () => void {
  return () => {}
}
export function inFlightReadCount(): number {
  return 0
}

function buildSearch(query?: Record<string, string | number | undefined>): string {
  if (!query) return ''
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) if (v !== undefined) q.set(k, String(v))
  const s = q.toString()
  return s ? `?${s}` : ''
}

async function tunnel(
  path: string,
  init: RequestInit,
  options?: RequestOptions,
): Promise<HubTunnelResponse> {
  const controller = new AbortController()
  const timeoutMs = options?.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  if (options?.signal) options.signal.addEventListener('abort', () => controller.abort())
  try {
    const res = await fetch(path, { ...init, signal: controller.signal })
    const headers: Record<string, string> = {}
    res.headers.forEach((v, k) => (headers[k] = v))
    return { status: res.status, headers, bodyText: await res.text() }
  } finally {
    clearTimeout(timer)
  }
}

export async function apiGet<T>(
  path: string,
  query?: Record<string, string | number | undefined>,
  options?: RequestOptions,
): Promise<T> {
  return expectJson<T>(await tunnel(path + buildSearch(query), { method: 'GET' }, options))
}

export async function apiGetWithCache<T>(
  path: string,
  query?: Record<string, string | number | undefined>,
  options?: RequestOptions,
): Promise<{ value: T; stale: boolean; ageMs: number }> {
  return { value: await apiGet<T>(path, query, options), stale: false, ageMs: 0 }
}

export async function apiSend<T>(
  path: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  body?: unknown,
  options?: RequestOptions,
): Promise<T> {
  return expectJson<T>(
    await tunnel(
      path,
      {
        method,
        headers: body === undefined ? undefined : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      },
      options,
    ),
  )
}

export async function apiSendWithProgress<T>(
  path: string,
  method: 'POST' | 'PUT' | 'PATCH',
  body: unknown,
  onProgress?: (fraction: number) => void,
  options?: RequestOptions,
): Promise<T> {
  const out = await apiSend<T>(path, method, body, options)
  onProgress?.(1)
  return out
}

export async function apiUpload<T>(
  path: string,
  form: FormData,
  options?: RequestOptions,
): Promise<T> {
  return expectJson<T>(
    await tunnel(
      path,
      { method: 'POST', body: form },
      { timeoutMs: LONG_REQUEST_TIMEOUT_MS, ...options },
    ),
  )
}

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
  if (!res.ok) throwForStatus(res.status, await res.text())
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

export async function apiDownload(
  path: string,
  fallbackName = 'download',
  options?: RequestOptions,
): Promise<string | null> {
  try {
    const res = await fetch(path, { signal: options?.signal })
    if (!res.ok) return null
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fallbackName
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return ''
  } catch {
    return null
  }
}

export async function hubFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(path, init)
}
