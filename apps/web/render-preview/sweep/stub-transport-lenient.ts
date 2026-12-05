/**
 * The transport surface, answering with a value that stands in for any shape.
 *
 * The strict stub returns `{}`, so a page that reads `data.items.map(...)` throws on data it would
 * have had in production. That throw tells you the page has no loading guard - useful, but it stops
 * the render before the layout can be judged. This stub returns a callable proxy that answers every
 * property with itself and iterates empty, so the page mounts and its structure can be photographed.
 *
 * Use it to judge layout, never to call a page correct: a value from here is a placeholder.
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

export async function apiSend<T>(_path: string, _method: string, _body?: unknown): Promise<T> {
  return anyValue as T
}

export async function apiSendWithProgress<T>(
  _path: string,
  _method: string,
  _body?: unknown,
  _onProgress?: (loaded: number, total: number) => void,
): Promise<T> {
  return anyValue as T
}

export async function apiUpload<T>(_path: string, _body?: unknown): Promise<T> {
  return anyValue as T
}

export async function apiStream(
  _path: string,
  _body?: unknown,
  _onChunk?: (chunk: string) => void,
): Promise<void> {}

export async function apiDownload(_path: string, _body?: unknown): Promise<Blob> {
  return anyValue as Blob
}

export async function hubFetch(_path: string, _init?: unknown): Promise<HubTunnelResponse> {
  return anyValue as HubTunnelResponse
}
