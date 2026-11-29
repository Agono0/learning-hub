/**
 * Command frecency: which commands the user runs often and lately.
 *
 * Stores, per command id, a use count and the last-used time. The score is
 * `count` decayed by age with a half-life, so a command used ten times last
 * month ranks below one used three times this week. The palette uses it to
 * list "Recent commands" for an empty query and to break ties in search.
 * Pure: the caller owns storage and passes `now`.
 */

export interface CommandUsage {
  count: number
  /** Epoch ms of the last run. */
  last: number
}

export type UsageMap = Record<string, CommandUsage>

/** Half-life of a use, in days. */
export const FRECENCY_HALF_LIFE_DAYS = 14
/** Cap on remembered commands so storage stays small. */
export const FRECENCY_MAX_ENTRIES = 80

const DAY_MS = 86_400_000

/** Record one run of `id`. */
export function recordUse(usage: UsageMap, id: string, now: number): UsageMap {
  const prev = usage[id]
  const next: UsageMap = { ...usage, [id]: { count: (prev?.count ?? 0) + 1, last: now } }
  const ids = Object.keys(next)
  if (ids.length <= FRECENCY_MAX_ENTRIES) return next
  // Drop the least valuable entries (lowest score, then oldest).
  const ranked = ids.sort(
    (a, b) =>
      frecencyScore(next[b]!, now) - frecencyScore(next[a]!, now) || next[b]!.last - next[a]!.last,
  )
  const keep: UsageMap = {}
  for (const k of ranked.slice(0, FRECENCY_MAX_ENTRIES)) keep[k] = next[k]!
  return keep
}

/** Decayed score: count * 0.5^(ageDays / halfLife). Future timestamps count as "now". */
export function frecencyScore(u: CommandUsage, now: number): number {
  const age = Math.max(0, now - u.last) / DAY_MS
  return u.count * Math.pow(0.5, age / FRECENCY_HALF_LIFE_DAYS)
}

/** Top `limit` ids by score, ignoring ids that are not in `allowed` (unavailable commands). */
export function topCommands(
  usage: UsageMap,
  now: number,
  limit: number,
  allowed: ReadonlySet<string>,
): string[] {
  return Object.keys(usage)
    .filter((id) => allowed.has(id))
    .sort(
      (a, b) =>
        frecencyScore(usage[b]!, now) - frecencyScore(usage[a]!, now) ||
        usage[b]!.last - usage[a]!.last ||
        a.localeCompare(b),
    )
    .slice(0, limit)
}

/** Small ranking bonus for search ties, capped so it never beats a clearly better match. */
export function frecencyBonus(usage: UsageMap, id: string, now: number): number {
  const u = usage[id]
  if (!u) return 0
  return Math.min(8, frecencyScore(u, now) * 2)
}

/** Parse stored usage defensively (unknown shapes are dropped entry by entry). */
export function parseUsage(raw: string | null | undefined): UsageMap {
  if (!raw) return {}
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return {}
  }
  if (!json || typeof json !== 'object' || Array.isArray(json)) return {}
  const out: UsageMap = {}
  for (const [id, v] of Object.entries(json as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue
    const { count, last } = v as Record<string, unknown>
    if (
      typeof count === 'number' &&
      Number.isFinite(count) &&
      count > 0 &&
      typeof last === 'number' &&
      Number.isFinite(last)
    )
      out[id] = { count: Math.min(Math.floor(count), 100_000), last }
  }
  return out
}
