/**
 * Reads the headless server's own description of itself, for Settings >
 * Platform runtime.
 *
 * Server-side only: the headless server sends no CORS headers, so a browser
 * fetch from the app's origin would be blocked, and the raw-fetch lint rule that
 * keeps the native builds working applies to UI code — hence this module rather
 * than a fetch inside the component.
 *
 * The failures here are reported in the same `{ error, detail? }` envelope the
 * server uses for its own errors, so the page can render one shape whether the
 * problem was a refusal (403 from the guard), a 404, or nothing listening at all.
 */

const DEFAULT_SERVER_URL = 'http://127.0.0.1:3300'
const TIMEOUT_MS = 2500

export interface ManifestEntry {
  method: string
  path: string | null
  key: string
  auth: 'public' | 'token' | 'open'
  unauthenticated: boolean
}

export interface ManifestResponse {
  ok: boolean
  tokenConfigured: boolean
  entries: ManifestEntry[]
  shown: number
  matcherCount: number
  counts: Record<string, number>
  total: number
}

export interface RuntimeResponse {
  ok: boolean
  name: string
  version: string
  uptimeSeconds: number
  db: string
  bind: {
    host: string
    port: number
    hostSource: string
    portSource: string
    exposed: boolean
    warnings: string[]
  }
  guard: {
    tokenConfigured: boolean
    allowedHosts: string[]
    allowedOrigins: string[]
    extensionIds: string[]
    allowUnauthenticated: boolean
    allowAnyContentType: boolean
  }
}

export type FetchResult<T> =
  | { kind: 'ok'; data: T }
  | { kind: 'error'; status: number | null; message: string; detail?: string }

/** The base URL this page reads, trimmed of a trailing slash. */
export function platformServerUrl(): string {
  return (process.env.LEARNING_HUB_SERVER_URL ?? DEFAULT_SERVER_URL).replace(/\/$/, '')
}

async function fetchJson<T>(base: string, path: string): Promise<FetchResult<T>> {
  try {
    const response = await fetch(`${base}${path}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { accept: 'application/json' },
    })
    const text = await response.text()
    let body: unknown
    try {
      body = text ? JSON.parse(text) : undefined
    } catch {
      body = undefined
    }
    if (!response.ok) {
      const envelope = (body ?? {}) as { error?: string; detail?: unknown }
      const detail =
        envelope.detail === undefined
          ? undefined
          : typeof envelope.detail === 'string'
            ? envelope.detail
            : JSON.stringify(envelope.detail)
      return {
        kind: 'error',
        status: response.status,
        message: envelope.error ?? `the server answered ${response.status}`,
        ...(detail === undefined ? {} : { detail }),
      }
    }
    return { kind: 'ok', data: body as T }
  } catch (error) {
    return {
      kind: 'error',
      status: null,
      message: `could not reach the headless server at ${base}`,
      detail: error instanceof Error ? error.message : String(error),
    }
  }
}

export async function loadPlatformRuntime(): Promise<{
  base: string
  runtime: FetchResult<RuntimeResponse>
  manifest: FetchResult<ManifestResponse>
}> {
  const base = platformServerUrl()
  const [runtime, manifest] = await Promise.all([
    fetchJson<RuntimeResponse>(base, '/platform/runtime'),
    fetchJson<ManifestResponse>(base, '/platform/manifest'),
  ])
  return { base, runtime, manifest }
}
