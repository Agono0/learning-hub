/** Stand-in for @/lib/transport in the browser harness: plain fetch, no hub worker, no db. */
export const isTauri = false

/** The real transport's error type, so a component that branches on `status` behaves as it does. */
export class HubApiError extends Error {
  status: number
  detail?: unknown
  code?: string

  constructor(status: number, message: string, detail?: unknown, code?: string) {
    super(message)
    this.name = 'HubApiError'
    this.status = status
    this.detail = detail
    this.code = code
  }
}

function withQuery(path: string, params?: Record<string, unknown>): string {
  if (!params) return path
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) q.set(k, String(v))
  const s = q.toString()
  return s ? `${path}?${s}` : path
}

async function read<T>(res: any): Promise<T> {
  if (!res.ok) throw new HubApiError(res.status, `request failed: ${res.status}`)
  return (await res.json()) as T
}

export async function apiGet<T>(path: string, params?: Record<string, unknown>): Promise<T> {
  return read<T>(await fetch(withQuery(path, params)))
}

export async function apiSend<T>(path: string, method: string, body?: unknown): Promise<T> {
  return read<T>(
    await fetch(path, {
      method,
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  )
}

export async function apiUpload<T>(path: string, body?: unknown): Promise<T> {
  return read<T>(await fetch(path, { method: 'POST', body: body as BodyInit }))
}

export function hubStoragePersistent(): boolean | null {
  return true
}

export function onHubStoragePersistence(): () => void {
  return () => {}
}

export async function apiStream(): Promise<void> {}

export async function apiDownload(): Promise<string | null> {
  return null
}
