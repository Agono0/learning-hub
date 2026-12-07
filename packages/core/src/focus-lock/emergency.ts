/**
 * Max Focus emergency allowlist (M2-15) — the emergency dialer and its
 * supporting system apps are ALWAYS permitted during a session, on every
 * platform. A distraction lock that can block calling for help is not a
 * safety tool; this module is the invariant that makes "always reachable"
 * a property of the DATA, not of any one client's behavior.
 *
 * Enforcement shape: the session's effective app allowlist is ALWAYS
 * `mergeAllowlists(userApps)` — the system set is unioned in and can never be
 * removed by user configuration, storage corruption, or a malicious sync.
 * Pure + runtime-neutral (core rule): the Android side feeds the result into
 * Lock Task packages (M2-11) / the Tier 2 watcher (M2-12); Windows doesn't
 * need an app allowlist for the dialer (the OS dialer-via-tel: flow is never
 * swallowed by the M2-06 hook), and the UI tile (EmergencyDialerTile) opens
 * the platform dialer directly.
 */

/**
 * System apps that must remain reachable during ANY Max Focus session:
 * every known OEM dialer package, the contacts providers the dialer opens,
 * and the telecom router. Exact package names (normalized compare).
 */
export const ANDROID_SYSTEM_APPS: readonly string[] = [
  // AOSP
  'com.android.dialer',
  'com.android.contacts',
  'com.android.server.telecom',
  'com.android.incallui',
  // Google
  'com.google.android.dialer',
  'com.google.android.contacts',
  // Samsung
  'com.samsung.android.dialer',
  'com.samsung.android.contacts',
  'com.samsung.android.incallui',
  // Xiaomi
  'com.xiaomi.milk.callerid' /* MIUI dialer companion */,
  'com.android.incallui.miui',
]

/**
 * The tel: URI scheme prefix the emergency tile uses. The tile opens the
 * DIALER (no number pre-filled) so regional emergency numbers (911/112/…)
 * stay the user's and the platform's business — we never hardcode one.
 */
export const EMERGENCY_DIALER_URI = 'tel:'

/** Normalized app identifier: lowercase, trimmed, `.exe`/package suffix-free. */
export function normalizeAppName(app: string): string {
  const lower = app.trim().toLowerCase()
  return lower.endsWith('.exe') ? lower.slice(0, -4) : lower
}

/**
 * The session's EFFECTIVE app allowlist: user's apps ∪ {@link ANDROID_SYSTEM_APPS}.
 * Deduplicated + normalized; the system set can never be filtered out —
 * even an allowlist of `[]` yields the system apps (that is the point).
 */
export function mergeAllowlists(userApps: readonly string[]): string[] {
  const merged = new Set<string>()
  for (const app of ANDROID_SYSTEM_APPS) merged.add(normalizeAppName(app))
  for (const app of userApps) {
    const normalized = normalizeAppName(app)
    if (normalized.length > 0) merged.add(normalized)
  }
  return [...merged]
}

/**
 * Zod-validated session allowlist (the value persisted into the session
 * record / sent to the native enforcers). Accepts whatever the user wrote;
 * output is the ENFORCED list via {@link mergeAllowlists}.
 */
/**
 * The enforced session allowlist (the value persisted into the session record
 * and sent to the native enforcers).
 *
 * This was a zod schema with `.default([])` on both lists and a `.transform`
 * that lower-cased and de-duplicated `domains` and ran `apps` through
 * {@link mergeAllowlists}. Nothing ever parsed it, so none of that ever ran.
 * The shape is a type now; a caller that wants the normalisation calls
 * {@link mergeAllowlists} itself.
 */
export interface SessionAllowlist {
  /** Domains, each 1-255 chars, lower-cased and de-duplicated. */
  domains: string[]
  /** App names, each 1-100 chars, merged through {@link mergeAllowlists}. */
  apps: string[]
}

/**
 * Resolve what a caller wrote into the ENFORCED allowlist: entries trimmed and
 * bounded, `domains` lower-cased and de-duplicated, `apps` merged through
 * {@link mergeAllowlists} (which keeps the system apps reachable).
 *
 * This is the behaviour `sessionAllowlistSchema` encoded, kept because the tests
 * exercise all of it: the schema was a `.transform` over two `.default([])`
 * lists, and a caller that passes nothing still gets the calm defaults.
 */
export function resolveSessionAllowlist(input?: Partial<SessionAllowlist>): SessionAllowlist {
  const domains = (input?.domains ?? []).map((domain) =>
    checkedAllowlistEntry('domain', domain, 255),
  )
  const apps = (input?.apps ?? []).map((app) => checkedAllowlistEntry('app', app, 100))
  return {
    domains: [...new Set(domains.map((domain) => domain.toLowerCase()))],
    apps: mergeAllowlists(apps),
  }
}

function checkedAllowlistEntry(kind: 'domain' | 'app', value: string, max: number): string {
  const trimmed = value.trim()
  if (trimmed.length < 1 || trimmed.length > max) {
    throw new RangeError(
      `A session allowlist ${kind} must be 1-${max} characters after trimming, got ${trimmed.length}.`,
    )
  }
  return trimmed
}

/** True when `app` survives enforcement (system apps always do). */
export function isAppAlwaysAllowed(app: string): boolean {
  const normalized = normalizeAppName(app)
  return ANDROID_SYSTEM_APPS.some((allowed) => normalizeAppName(allowed) === normalized)
}
