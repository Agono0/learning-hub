/** Stand-in for @/lib/transport in the browser harness: plain fetch, no hub worker, no db. */
export const isTauri = false

function withQuery(path: string, params?: Record<string, unknown>): string {
  if (!params) return path
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) q.set(k, String(v))
  const s = q.toString()
  return s ? `${path}?${s}` : path
}

async function read<T>(res: any): Promise<T> {
  if (!res.ok) throw new Error(`request failed: ${res.status}`)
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
