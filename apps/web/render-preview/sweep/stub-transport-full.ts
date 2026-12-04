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

export async function apiGet<T>(_path: string, _params?: Record<string, unknown>): Promise<T> {
  return {} as T
}

export async function apiGetWithCache<T>(
  _path: string,
  _params?: Record<string, unknown>,
): Promise<T> {
  return {} as T
}

export async function apiSend<T>(
  _path: string,
  _method: string,
  _body?: unknown,
): Promise<T> {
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
