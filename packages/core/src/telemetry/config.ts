/**
 * Telemetry configuration (spec 27.17, ENC-164 rule 1).
 *
 * Read from an env record passed in, never from `process` directly: the same module runs in the
 * Next server, in the headless REST server, in the Cloudflare Worker and in a browser bundle, and
 * only two of those have `process`. Pure, no I/O.
 *
 * The rule the whole plan rests on: a missing variable is inert, never fatal. Every function here
 * returns a value, and a value that says "nothing to send to" is the normal case on a laptop and in
 * tests. The `problems` list is for one log line at boot, so a half-configured deployment says so
 * once instead of failing silently or sending into the void.
 */

/** A parsed GlitchTip DSN, in the parts the store endpoint needs. */
export interface TelemetryDsn {
  /** Absolute store endpoint: `{origin}{prefix}/api/{project}/store/`. */
  readonly storeUrl: string
  /** The public key from the DSN's userinfo. Not a secret: it is a write key by design. */
  readonly publicKey: string
  readonly projectId: string
}

/** GlitchTip settings, once the DSN parsed. */
export interface GlitchTipConfig {
  readonly dsn: TelemetryDsn
  readonly environment: string
  readonly release: string
  /** 0 disables transactions entirely; 1 samples every one. Clamped. */
  readonly tracesSampleRate: number
}

/** Umami settings, once the host and website id are both present and well-formed. */
export interface UmamiConfig {
  /** Origin only, no trailing slash: `https://stats.example.com`. */
  readonly host: string
  readonly websiteId: string
}

export interface TelemetryConfig {
  /** `TELEMETRY_OFF=1`: everything is inert, whatever else is set. */
  readonly off: boolean
  readonly glitchTip: GlitchTipConfig | null
  readonly umami: UmamiConfig | null
  /** One line per variable that was set but unusable. Never contains a secret. */
  readonly problems: readonly string[]
}

/** The slice of an env the parser reads. `process.env` satisfies it. */
export type TelemetryEnv = Record<string, string | undefined>

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Parse a Sentry-protocol DSN — `https://<public key>@<host>[/<prefix>]/<project id>` — into the
 * store endpoint and its parts. Returns null for anything that is not that shape, so a typo is a
 * problem line and an inert service, not a request to a made-up host.
 */
export function parseDsn(raw: string | undefined): TelemetryDsn | null {
  const value = raw?.trim()
  if (!value) return null
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  const publicKey = decodeURIComponent(url.username)
  if (!publicKey) return null
  const segments = url.pathname.split('/').filter(Boolean)
  const projectId = segments.pop()
  if (!projectId || !/^[0-9]+$/.test(projectId)) return null
  const prefix = segments.length > 0 ? `/${segments.join('/')}` : ''
  return {
    storeUrl: `${url.origin}${prefix}/api/${projectId}/store/`,
    publicKey,
    projectId,
  }
}

function rate(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') return fallback
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return fallback
  if (parsed <= 0) return 0
  return Math.min(1, parsed)
}

function host(value: string | undefined): string | null {
  const raw = value?.trim()
  if (!raw) return null
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    return url.origin
  } catch {
    return null
  }
}

/**
 * Build the whole configuration from an env record.
 *
 * @param env the environment to read (`process.env`, or an object in a test)
 * @param appVersion the release to fall back to when `GLITCHTIP_RELEASE` is unset
 */
export function parseTelemetryConfig(
  env: TelemetryEnv,
  appVersion = '',
): TelemetryConfig {
  const off = env.TELEMETRY_OFF === '1' || env.TELEMETRY_OFF === 'true'
  const problems: string[] = []

  let glitchTip: GlitchTipConfig | null = null
  const dsnRaw = env.GLITCHTIP_DSN?.trim() ?? ''
  if (dsnRaw) {
    const dsn = parseDsn(dsnRaw)
    if (!dsn) {
      problems.push('GLITCHTIP_DSN is not a DSN (https://<key>@<host>/<project id>)')
    } else {
      glitchTip = {
        dsn,
        environment: env.GLITCHTIP_ENVIRONMENT?.trim() || 'production',
        release: env.GLITCHTIP_RELEASE?.trim() || appVersion || 'unknown',
        tracesSampleRate: rate(env.GLITCHTIP_TRACES_SAMPLE_RATE, 0),
      }
    }
  }

  let umami: UmamiConfig | null = null
  const umamiHostRaw = env.UMAMI_HOST?.trim() ?? ''
  const umamiId = env.UMAMI_WEBSITE_ID?.trim() ?? ''
  if (umamiHostRaw || umamiId) {
    const origin = host(umamiHostRaw)
    if (!origin) problems.push('UMAMI_HOST is not an http(s) URL')
    else if (!UUID.test(umamiId)) problems.push('UMAMI_WEBSITE_ID is not a website id (a UUID)')
    else umami = { host: origin, websiteId: umamiId }
  }

  return { off, glitchTip, umami, problems }
}

/** Whether anything at all would leave the device. */
export function telemetryEnabled(config: TelemetryConfig): boolean {
  if (config.off) return false
  return config.glitchTip !== null || config.umami !== null
}

/** The one line a host logs at boot; says what is on and what was rejected, never a value. */
export function describeTelemetry(config: TelemetryConfig): string {
  if (config.off) return 'telemetry: off (TELEMETRY_OFF)'
  const parts: string[] = []
  parts.push(config.glitchTip ? `errors on (${config.glitchTip.environment})` : 'errors off')
  parts.push(config.umami ? 'analytics on' : 'analytics off')
  const problems = config.problems.length > 0 ? `; ignored: ${config.problems.join('; ')}` : ''
  return `telemetry: ${parts.join(', ')}${problems}`
}
