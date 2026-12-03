/**
 * Refresh, caching and staleness rules for data widgets (spec 06.06 DSG-502).
 *
 * Each widget declares how fresh its data has to be and the surface fetches accordingly. Only
 * visible widgets fetch, identical requests collapse into one per tick, and data past its policy
 * shows a stale chip with its age instead of blanking the widget. The floor is 30 seconds per
 * widget, so no layout can hammer the API however it is configured.
 */
export const REFRESH_POLICIES = ['live', 'frequent', 'daily', 'manual'] as const
export type RefreshPolicy = (typeof REFRESH_POLICIES)[number]

export const MIN_INTERVAL_MS = 30_000

/** How long data stays fresh under each policy; `manual` never refreshes on its own. */
export const POLICY_INTERVAL_MS: Readonly<Record<RefreshPolicy, number | null>> = {
  live: 30_000,
  frequent: 300_000,
  daily: 86_400_000,
  manual: null,
}

/**
 * The interval actually used (rule 7): the policy's interval, never below 30 s, and a caller cannot
 * ask for anything faster than its policy allows.
 */
export function intervalFor(policy: RefreshPolicy, requestedMs?: number | null): number | null {
  const policyMs = POLICY_INTERVAL_MS[policy]
  if (policyMs === null) return null
  if (requestedMs == null || !Number.isFinite(requestedMs))
    return Math.max(MIN_INTERVAL_MS, policyMs)
  return Math.max(MIN_INTERVAL_MS, Math.min(policyMs, Math.round(requestedMs)))
}

/** Data older than its interval is stale; `manual` data is never stale on a timer (rule 4). */
export function isStale(policy: RefreshPolicy, ageMs: number): boolean {
  const interval = POLICY_INTERVAL_MS[policy]
  if (interval === null) return false
  return ageMs > interval
}

/** Past twice the interval the chip is shown with the age (rule 4). */
export function showsStaleChip(policy: RefreshPolicy, ageMs: number): boolean {
  const interval = POLICY_INTERVAL_MS[policy]
  if (interval === null) return ageMs > 0
  return ageMs > interval * 2
}

export interface FetchInput {
  visible: boolean
  policy: RefreshPolicy
  /** Epoch ms of the last good fetch, or null when nothing was fetched yet. */
  lastFetchedAt: number | null
  now: number
}

/**
 * Whether a widget should fetch now: hidden widgets do not fetch, a widget with no data fetches on
 * first sight, and otherwise the policy decides (rules 2 and 7).
 */
export function shouldFetch({ visible, policy, lastFetchedAt, now }: FetchInput): boolean {
  if (!visible) return false
  if (lastFetchedAt === null) return true
  const interval = POLICY_INTERVAL_MS[policy]
  if (interval === null) return false
  return now - lastFetchedAt >= interval
}

export interface RequestShape {
  bindingId: string
  kind: string
  filters?: Readonly<Record<string, unknown>>
  userId: string
}

/**
 * Cache and dedupe key (rule 6): the binding, its filters and the user, with filter order
 * normalised so two widgets asking the same thing produce the same key.
 */
export function requestKey(request: RequestShape): string {
  const filters = request.filters ?? {}
  const normalised = Object.keys(filters)
    .sort()
    .map((key) => [key, filters[key]] as const)
  return JSON.stringify([request.userId, request.kind, request.bindingId, normalised])
}

/** One request per key per tick, first widget wins; the rest read the same cache entry (rule 3). */
export function dedupeRequests<T extends RequestShape>(requests: readonly T[]): T[] {
  const seen = new Set<string>()
  const unique: T[] = []
  for (const request of requests) {
    const key = requestKey(request)
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(request)
  }
  return unique
}

/**
 * A failed refresh keeps the last good data and shows the stale chip with a retry (rule 5): the
 * widget never blanks, so the caller keeps the cached value and only flips the chip on.
 */
export function keepOnFailure<T>(lastGood: T | null, fetched: T | null): T | null {
  return fetched ?? lastGood
}

/** Cached data is cleared on sign out (rule 6); this is the predicate the cache uses. */
export function clearsOnSignOut(event: 'sign_out' | 'sign_in' | 'user_switch'): boolean {
  return event !== 'sign_in'
}
