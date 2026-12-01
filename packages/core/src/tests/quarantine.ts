/**
 * Quarantine with a way out (spec 22.12, REL-1403).
 *
 * A quarantined test still runs and its result is recorded, but it does not fail the job (rule 2),
 * so the quarantine is a marker rather than a skip. Every entry names an owner, a reason and an end
 * date no more than 30 days out (rule 1). Ten passes in a row report the test as ready to leave and
 * a person removes it (rule 3). At the end date the entry expires and the test blocks again unless
 * it is renewed with a written reason, and the renewal count is shown (rule 4). A test quarantined
 * twice is flagged as needing a rewrite rather than taking a third term (rule 5). A quarantined test
 * is never counted as passing in any coverage or quality figure (rule 7), and a required gate test
 * cannot be quarantined at all (rule 8).
 *
 * The list itself is a repository file, so it is reviewed like code and cannot be edited from a
 * console (rule 6); these functions are what reads and checks it.
 */

export const MAX_QUARANTINE_DAYS = 30
export const READY_AFTER_PASSES = 10
const DAY_MS = 24 * 60 * 60 * 1000

export interface QuarantineEntry {
  readonly file: string
  readonly testName: string
  /** A person named in the repository file, never a team (REL-1404 rule 3). */
  readonly owner: string
  readonly reason: string
  readonly quarantinedAt: string
  readonly endsAt: string
  /** How many times this entry has been renewed. Two terms means a rewrite, not a third. */
  readonly renewals: number
}

export type QuarantineRefusal =
  | 'owner-is-not-a-person'
  | 'reason-missing'
  | 'end-date-too-far'
  | 'end-date-before-start'
  | 'required-gate-test'
  | 'needs-rewrite'
  | 'not-found'

export interface QuarantineAccepted {
  readonly ok: true
  readonly entries: readonly QuarantineEntry[]
}

export interface QuarantineRejected {
  readonly ok: false
  readonly reason: QuarantineRefusal
  readonly testName: string
}

export type QuarantineResult = QuarantineAccepted | QuarantineRejected

const TEAM_WORDS = /\b(team|group|everyone|anyone|squad|pod|org|channel|oncall|on-call)\b/i

/** Rule 1 and REL-1404 rule 3: an owner is one person, not a team or a shared mailbox. */
export function isPersonOwner(owner: string): boolean {
  const trimmed = owner.trim()
  if (trimmed.length === 0) return false
  if (trimmed.includes('@')) return false
  if (TEAM_WORDS.test(trimmed)) return false
  return true
}

function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / DAY_MS
}

/** Rule 8: the gate job's required tests cannot be quarantined, and the attempt names the test. */
export function addQuarantine(
  entries: readonly QuarantineEntry[],
  input: {
    readonly file: string
    readonly testName: string
    readonly owner: string
    readonly reason: string
    readonly quarantinedAt: string
    readonly endsAt: string
    readonly requiredGateTests?: readonly string[]
  },
): QuarantineResult {
  const testName = input.testName
  if ((input.requiredGateTests ?? []).includes(testName)) {
    return { ok: false, reason: 'required-gate-test', testName }
  }
  if (!isPersonOwner(input.owner)) return { ok: false, reason: 'owner-is-not-a-person', testName }
  if (input.reason.trim().length < 10) return { ok: false, reason: 'reason-missing', testName }

  const span = daysBetween(input.quarantinedAt, input.endsAt)
  if (Number.isNaN(span) || span <= 0)
    return { ok: false, reason: 'end-date-before-start', testName }
  if (span > MAX_QUARANTINE_DAYS) return { ok: false, reason: 'end-date-too-far', testName }

  const existing = entries.find(
    (entry) => entry.file === input.file && entry.testName === input.testName,
  )
  if (existing && existing.renewals >= 1) return { ok: false, reason: 'needs-rewrite', testName }

  const entry: QuarantineEntry = {
    file: input.file,
    testName: input.testName,
    owner: input.owner.trim(),
    reason: input.reason.trim(),
    quarantinedAt: input.quarantinedAt,
    endsAt: input.endsAt,
    renewals: 0,
  }
  return { ok: true, entries: [...entries.filter((e) => e !== existing), entry] }
}

/** Rule 4: a renewal needs a written reason, adds one term, and shows the renewal count. */
export function renewQuarantine(
  entries: readonly QuarantineEntry[],
  input: {
    readonly file: string
    readonly testName: string
    readonly reason: string
    readonly renewedAt: string
    readonly endsAt: string
  },
): QuarantineResult {
  const existing = entries.find(
    (entry) => entry.file === input.file && entry.testName === input.testName,
  )
  if (!existing) return { ok: false, reason: 'not-found', testName: input.testName }
  if (input.reason.trim().length < 10) {
    return { ok: false, reason: 'reason-missing', testName: input.testName }
  }
  const span = daysBetween(input.renewedAt, input.endsAt)
  if (Number.isNaN(span) || span <= 0) {
    return { ok: false, reason: 'end-date-before-start', testName: input.testName }
  }
  if (span > MAX_QUARANTINE_DAYS) {
    return { ok: false, reason: 'end-date-too-far', testName: input.testName }
  }

  const renewed: QuarantineEntry = {
    ...existing,
    reason: input.reason.trim(),
    endsAt: input.endsAt,
    renewals: existing.renewals + 1,
  }
  return {
    ok: true,
    entries: entries.map((entry) => (entry === existing ? renewed : entry)),
  }
}

export type QuarantineStatus = 'quarantined' | 'expired' | 'ready-to-leave'

/** Rules 2 to 5: a test is still blocking once expired, and ten passes in a row free it. */
export function quarantineStatus(
  entry: QuarantineEntry,
  input: { readonly now: string; readonly consecutivePasses: number },
): QuarantineStatus {
  if (input.consecutivePasses >= READY_AFTER_PASSES) return 'ready-to-leave'
  if (Date.parse(input.now) >= Date.parse(entry.endsAt)) return 'expired'
  return 'quarantined'
}

/** Rule 7: the report states the count, and a quarantined test is never counted as passing. */
export function quarantineCounts(
  entries: readonly QuarantineEntry[],
  input: { readonly now: string; readonly passes?: Readonly<Record<string, number>> },
): { readonly active: number; readonly expired: number; readonly readyToLeave: number } {
  let active = 0
  let expired = 0
  let readyToLeave = 0
  for (const entry of entries) {
    const key = `${entry.file}::${entry.testName}`
    const status = quarantineStatus(entry, {
      now: input.now,
      consecutivePasses: input.passes?.[key] ?? 0,
    })
    if (status === 'expired') expired += 1
    else if (status === 'ready-to-leave') readyToLeave += 1
    else active += 1
  }
  return { active, expired, readyToLeave }
}
