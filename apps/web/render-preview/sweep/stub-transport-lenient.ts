/**
 * The transport surface, answering with a value that stands in for any shape.
 *
 * The strict stub returns `{}`, so a page that reads `data.items.map(...)` throws on data it would
 * have had in production. That throw tells you the page has no loading guard - useful, but it stops
 * the render before the layout can be judged. This stub returns a callable proxy that answers every
 * property with itself and iterates empty, so the page mounts and its structure can be photographed.
 *
 * Use it to judge layout, never to call a page correct: a value from here is a placeholder.
 *
 * READS answer with the placeholder. WRITES do not: a send, upload or raw-tunnel write is recorded
 * (method, path, body, in `globalThis.__sweepServer.calls()`) and then REFUSED with a 501 HubApiError.
 * A write that came back as a placeholder was indistinguishable from a write that worked, so a proof
 * could be green with the page having done nothing. A refusal is something the page has to handle,
 * and the recorded request is the only thing a run against this stub can claim: "the page sent
 * <method> <path> with <body>". Never "it saved".
 */
const anyValue: any = new Proxy(function () {}, {
  get(_t, prop) {
    if (prop === Symbol.toPrimitive) return () => ''
    if (prop === Symbol.iterator) return function* () {}
    if (prop === 'then') return undefined
    if (prop === 'length') return 0
    if (prop === 'toString') return () => ''
    if (prop === 'toFixed') return () => '0'
    return anyValue
  },
  apply() {
    return anyValue
  },
  has() {
    return true
  },
})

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

export function expectJson<T>(_res: HubTunnelResponse): T {
  return anyValue as T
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

export async function apiGet<T>(_path: string, _params?: Record<string, unknown>): Promise<T> {
  return anyValue as T
}

export async function apiGetWithCache<T>(
  _path: string,
  _params?: Record<string, unknown>,
): Promise<T> {
  return anyValue as T
}

interface LenientCall {
  method: string
  path: string
  body: unknown
  status: number
}
const lenientCalls: LenientCall[] = []
;(globalThis as { __sweepServer?: unknown }).__sweepServer = {
  calls: () => lenientCalls,
  reset: () => {
    lenientCalls.length = 0
  },
}

function refuseWrite(method: string, path: string, body: unknown): never {
  lenientCalls.push({ method, path: path.split('?')[0] ?? path, body, status: 501 })
  throw new HubApiError(501, 'lenient transport: writes are recorded, not held')
}

export async function apiSend<T>(path: string, method: string, body?: unknown): Promise<T> {
  return refuseWrite(method.toUpperCase(), path, body)
}

export async function apiSendWithProgress<T>(
  path: string,
  method: string,
  body?: unknown,
  _onProgress?: (loaded: number, total: number) => void,
): Promise<T> {
  return refuseWrite(method.toUpperCase(), path, body)
}

export async function apiUpload<T>(path: string, _body?: unknown): Promise<T> {
  return refuseWrite('POST', path, '[upload]')
}

export async function apiStream(
  _path: string,
  _body?: unknown,
  _onChunk?: (chunk: string) => void,
): Promise<void> {}

export async function apiDownload(_path: string, _body?: unknown): Promise<Blob> {
  return anyValue as Blob
}

export async function hubFetch(path: string, init?: unknown): Promise<HubTunnelResponse> {
  const method = String((init as { method?: string } | undefined)?.method ?? 'GET').toUpperCase()
  if (method !== 'GET') return refuseWrite(method, path, (init as { body?: unknown })?.body)
  return anyValue as HubTunnelResponse
}
