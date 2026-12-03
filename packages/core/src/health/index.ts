/**
 * Health checks (spec 22/25 REL-2608, REL-2610, REL-2611, REL-2612).
 *
 * Liveness answers "is this process alive". Readiness answers "can it do its
 * job", which is a different question and often a different answer: a server
 * whose database will not open is alive and not ready. Both payloads are built
 * here, so every host answers with the same shape and neither leaks a path, an
 * environment variable or a credential.
 *
 * The version comes from the build, never from a literal in a route. A literal
 * drifts, and a health payload that lies about its version is worse than no
 * payload: a rollout decision made on it is made on nothing.
 */

export const DEV_VERSION = '0.0.0-dev'

export interface BuildInfo {
  readonly version: string
  readonly build: number
  readonly channel: string
}

/**
 * Read the build identity from the environment the build injected. A missing
 * value is reported as a dev build rather than guessed from a package file.
 */
export function resolveBuildInfo(env: Record<string, string | undefined>): BuildInfo {
  const version = env.APP_VERSION?.trim() || DEV_VERSION
  const rawBuild = Number(env.APP_BUILD ?? '0')
  return {
    version,
    build: Number.isFinite(rawBuild) && rawBuild >= 0 ? Math.floor(rawBuild) : 0,
    channel: env.APP_CHANNEL?.trim() || 'dev',
  }
}

export interface LivenessPayload {
  readonly status: 'ok'
  readonly version: string
  readonly build: number
  readonly channel: string
  readonly uptimeSeconds: number
}

/** The liveness body. Alive is the only thing it claims. */
export function livenessPayload(info: BuildInfo, uptimeSeconds: number): LivenessPayload {
  return {
    status: 'ok',
    version: info.version,
    build: info.build,
    channel: info.channel,
    uptimeSeconds: Math.max(0, Math.round(uptimeSeconds)),
  }
}

export interface ReadinessCheck {
  /** A snake_case name a person can act on, e.g. `database`. */
  readonly name: string
  /** A failing required check makes the host not ready. */
  readonly required: boolean
  readonly run: () => boolean | Promise<boolean>
  /** Per-check budget; the default is the whole readiness budget. */
  readonly timeoutMs?: number
}

export type ReadinessState = 'ready' | 'degraded' | 'not-ready'

export interface ReadinessCheckResult {
  readonly name: string
  readonly required: boolean
  readonly ok: boolean
  readonly ms: number
  /** Why it failed: it threw, or it ran out of time. */
  readonly failure?: 'threw' | 'timeout'
}

export interface ReadinessPayload {
  readonly status: ReadinessState
  readonly version: string
  readonly build: number
  readonly channel: string
  readonly checks: readonly ReadinessCheckResult[]
}

/** A readiness answer must arrive inside this budget, or it is not an answer. */
export const READINESS_BUDGET_MS = 1000

const withTimeout = async (
  run: () => boolean | Promise<boolean>,
  ms: number,
): Promise<'ok' | 'false' | 'threw' | 'timeout'> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const value = await Promise.race([
      Promise.resolve().then(run),
      new Promise<'timeout'>((resolve) => {
        timer = setTimeout(() => resolve('timeout'), ms)
      }),
    ])
    if (value === 'timeout') return 'timeout'
    return value ? 'ok' : 'false'
  } catch {
    return 'threw'
  } finally {
    if (timer) clearTimeout(timer)
  }
}

/**
 * Run the checks and decide the state: any required failure is `not-ready`,
 * an optional failure is `degraded`, and a host with no checks is ready.
 */
export async function runReadiness(
  checks: readonly ReadinessCheck[],
  info: BuildInfo,
  now: () => number = Date.now,
): Promise<ReadinessPayload> {
  const results: ReadinessCheckResult[] = []
  for (const check of checks) {
    const started = now()
    const outcome = await withTimeout(check.run, check.timeoutMs ?? READINESS_BUDGET_MS)
    const ms = Math.max(0, now() - started)
    results.push({
      name: check.name,
      required: check.required,
      ok: outcome === 'ok',
      ms,
      ...(outcome === 'threw' || outcome === 'timeout' ? { failure: outcome } : {}),
    })
  }
  const requiredFailed = results.some((r) => r.required && !r.ok)
  const optionalFailed = results.some((r) => !r.required && !r.ok)
  const status: ReadinessState = requiredFailed
    ? 'not-ready'
    : optionalFailed
      ? 'degraded'
      : 'ready'
  return {
    status,
    version: info.version,
    build: info.build,
    channel: info.channel,
    checks: results,
  }
}

/** The HTTP status a host answers with for a readiness state. */
export function readinessHttpStatus(state: ReadinessState): number {
  return state === 'not-ready' ? 503 : 200
}

/** The message key a UI renders for a readiness state. */
export function readinessMessageKey(state: ReadinessState): string {
  return `health.${state}`
}

/**
 * Keys that must never appear in a health payload. A path names a person's
 * home directory, an environment key names the deployment, and a connection
 * string can carry a password.
 */
export const HEALTH_FORBIDDEN_KEYS: readonly string[] = [
  'path',
  'db',
  'database',
  'dbpath',
  'env',
  'environment',
  'host',
  'hostname',
  'url',
  'uri',
  'dsn',
  'connection',
  'token',
  'secret',
  'password',
  'apikey',
  'authorization',
  'cookie',
  'user',
  'username',
  'email',
  'ip',
  'file',
  'dir',
  'cwd',
]

/**
 * Find a leak in a health payload, as dotted paths. A check may be named
 * `database` because it appears under `checks[].name`; the scan allows that one
 * position and nothing else.
 */
export function findHealthLeaks(payload: unknown, path = '$', inCheckName = false): string[] {
  if (Array.isArray(payload)) {
    return payload.flatMap((value, i) => findHealthLeaks(value, `${path}[${i}]`, inCheckName))
  }
  if (payload && typeof payload === 'object') {
    return Object.entries(payload as Record<string, unknown>).flatMap(([key, value]) => {
      const here = `${path}.${key}`
      const normalized = key.toLowerCase().replace(/[_-]/g, '')
      const allowed = inCheckName && key === 'name'
      const leak =
        !allowed &&
        HEALTH_FORBIDDEN_KEYS.some(
          (forbidden) => normalized === forbidden || normalized.endsWith(forbidden),
        )
      return [...(leak ? [here] : []), ...findHealthLeaks(value, here, key === 'checks')]
    })
  }
  return []
}
