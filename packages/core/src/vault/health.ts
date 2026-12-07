/**
 * The health check of the secrets a person keeps (spec 27.129, ENC-1228 to ENC-1231).
 *
 * The check runs where the secrets already are and sends nothing about them (ENC-1228 rules 1 to 3):
 * it hashes each value in memory, compares the hashes, and drops them when it returns. The result
 * carries item ids, item names and reason codes, never a value (rule 4). A caller clears the report
 * at lock (rule 5) and can cancel a run (rule 6).
 *
 * Reused values form a group of two or more, and a near match is not a group (ENC-1229). A weak
 * value is short, common or a pattern, and the common list is bundled here so no lookup leaves the
 * device (ENC-1230). An old value is one the item has not changed for the age, 365 days by default
 * (ENC-1231).
 */

export interface HealthItem {
  id: string
  /** What the person sees: the item's name. Never its value. */
  name: string
  /** The secret itself. It never leaves this function. */
  secret: string
  /** When the item's secret last changed, ISO-8601. */
  changedAt?: string | null
  /** An age set for this item alone, in days (ENC-1231 rule 2). */
  ageDays?: number | null
  /** A fixed secret by design, so its age is not a finding (ENC-1231 rule 4). */
  fixedByDesign?: boolean
}

export type HealthReason = 'reused' | 'short' | 'common' | 'pattern' | 'old'

export interface HealthGroup {
  /**
   * Stable key for the group: the fingerprint of the shared value, so an accepted mark survives a
   * re-paste that moves the group to different lines (#2390). Also what an accepted mark stores.
   */
  key: string
  itemIds: string[]
  names: string[]
}

export interface HealthFlag {
  itemId: string
  name: string
  reason: HealthReason
  /** The group this flag belongs to, when the reason is `reused`. */
  groupKey?: string
}

export interface HealthReport {
  groups: HealthGroup[]
  flags: HealthFlag[]
  checked: number
  /** Items with no secret to compare, so the report says why they are missing. */
  skipped: number
  cancelled: boolean
}

/** ENC-1230 rule 4: the list is bundled, so a weak value is caught without a lookup. */
export const COMMON_SECRETS: readonly string[] = [
  '123456',
  '12345678',
  '123456789',
  '1234567890',
  '111111',
  '000000',
  'password',
  'password1',
  'password123',
  'passw0rd',
  'qwerty',
  'qwerty123',
  'abc123',
  'letmein',
  'welcome',
  'welcome1',
  'admin',
  'administrator',
  'iloveyou',
  'monkey',
  'dragon',
  'sunshine',
  'princess',
  'football',
  'baseball',
  'master',
  'shadow',
  'superman',
  'trustno1',
  'azerty',
  'motdepasse',
  'contraseña',
  'كلمةالسر',
  '123456789a',
  'changeme',
  'default',
  'secret',
  'secret123',
  'test1234',
  'guest',
]

/** A value shorter than this is short (ENC-1230 rule 1, proposal value). */
export const MIN_SECRET_LENGTH = 12
/** ENC-1231 rule 1: our number. */
export const DEFAULT_AGE_DAYS = 365
/** ENC-1229 rule 4: a value this close to another is still a different value. */
export const PATTERN_RUN = 4
const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890']

/**
 * A fingerprint of the value. It is a plain hash rather than a password hash on purpose: it only has
 * to be comparable, and the value it came from never leaves the device.
 *
 * A group's key is this fingerprint, so an accepted mark stores a hash of the shared value and not
 * the value itself (#2390). Nothing else about a secret is stored: the report carries ids, names and
 * reason codes only.
 */
export function fingerprint(secret: string): string {
  // FNV-1a over the UTF-16 code units, widened with a second pass so equal values always match and
  // different values almost never do.
  let h1 = 0x811c9dc5
  let h2 = 0x01000193
  for (let i = 0; i < secret.length; i += 1) {
    const code = secret.charCodeAt(i)
    h1 = (h1 ^ code) * 0x01000193
    h2 = (h2 + code * (i + 1)) >>> 0
    h1 >>>= 0
  }
  return `${h1.toString(16)}:${h2.toString(16)}`
}

/** Whether a value is a pattern: a run of one character, or a keyboard row. */
export function isPattern(secret: string): boolean {
  const lower = secret.toLowerCase()
  if (new RegExp(`(.)\\1{${PATTERN_RUN - 1},}`).test(lower)) return true
  return KEYBOARD_ROWS.some(
    (row) => row.length >= PATTERN_RUN && lower.includes(row.slice(0, PATTERN_RUN)),
  )
}

/** Why a value is weak, in the order the screen lists it. */
export function weakness(secret: string): HealthReason | null {
  // Common first: "password123" is both short and on the list, and the list is the more useful thing
  // to say, since the value is known to be tried.
  if (COMMON_SECRETS.includes(secret.toLowerCase())) return 'common'
  if (secret.length < MIN_SECRET_LENGTH) return 'short'
  if (isPattern(secret)) return 'pattern'
  return null
}

/** Whether an item is old enough to flag, using its own age when it has one. */
export function isOld(item: HealthItem, nowMs: number): boolean {
  if (item.fixedByDesign) return false
  if (!item.changedAt) return false
  const changed = Date.parse(item.changedAt)
  if (!Number.isFinite(changed)) return false
  const ageDays = item.ageDays ?? DEFAULT_AGE_DAYS
  return nowMs - changed >= ageDays * 86_400_000
}

export class HealthCheckCancelled extends Error {
  constructor() {
    super('the health check was cancelled')
    this.name = 'HealthCheckCancelled'
  }
}

/**
 * Run the check over the items the caller already holds (ENC-1228). The fingerprints live in a map
 * inside this call and are gone when it returns; nothing here fetches, writes or logs.
 */
export async function runHealthCheck(input: {
  items: readonly HealthItem[]
  nowMs: number
  /** Group keys the person already accepted, so an accepted group is not listed again. */
  acceptedGroupKeys?: readonly string[]
  /** A signal the screen uses for its cancel button (ENC-1228 rule 6). */
  signal?: { aborted: boolean }
}): Promise<HealthReport> {
  const accepted = new Set(input.acceptedGroupKeys ?? [])
  const byFingerprint = new Map<string, HealthItem[]>()
  let skipped = 0
  let checked = 0

  for (const item of input.items) {
    if (input.signal?.aborted) {
      return { groups: [], flags: [], checked, skipped, cancelled: true }
    }
    if (!item.secret) {
      skipped += 1
      continue
    }
    checked += 1
    const key = fingerprint(item.secret)
    const bucket = byFingerprint.get(key)
    if (bucket) bucket.push(item)
    else byFingerprint.set(key, [item])
  }

  const groups: HealthGroup[] = []
  const flags: HealthFlag[] = []
  for (const [groupKey, bucket] of byFingerprint) {
    if (bucket.length >= 2) {
      const group: HealthGroup = {
        key: groupKey,
        itemIds: bucket.map((i) => i.id),
        names: bucket.map((i) => i.name),
      }
      groups.push(group)
      if (!accepted.has(group.key)) {
        for (const item of bucket) {
          flags.push({ itemId: item.id, name: item.name, reason: 'reused', groupKey: group.key })
        }
      }
    }
  }

  for (const item of input.items) {
    if (!item.secret) continue
    const reason = weakness(item.secret)
    if (reason) flags.push({ itemId: item.id, name: item.name, reason })
    if (isOld(item, input.nowMs)) flags.push({ itemId: item.id, name: item.name, reason: 'old' })
  }

  return { groups, flags, checked, skipped, cancelled: false }
}

/**
 * The report a locked vault keeps: nothing (ENC-1228 rule 5). The screen calls this when the vault
 * locks, so no flag survives the lock.
 */
export function clearedReport(): HealthReport {
  return { groups: [], flags: [], checked: 0, skipped: 0, cancelled: false }
}

/** ENC-1229 rule 6: a shared secret counts once, however many items carry it. */
export function failureCount(report: HealthReport): number {
  const reused = new Set(report.flags.filter((f) => f.reason === 'reused').map((f) => f.groupKey))
  const others = report.flags.filter((f) => f.reason !== 'reused').length
  return reused.size + others
}
