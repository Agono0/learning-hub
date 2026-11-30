/**
 * Safeguarding in tutoring (spec SOC-1501 to 1506). Pure rules. The app has no age check and
 * says so: a stated birth year is optional, stored as a year, never shown to another member.
 * Checks are listed as performed, with no background check claimed. Numbers marked proposal in
 * the spec are named constants.
 */

export const MINOR_UNDER_AGE = 18
export const SAFEGUARDING_RETENTION_MONTHS = 24
export const ENDED_SESSION_REPORT_WINDOW_MS = 7 * 86_400_000
export const SAFEGUARDING_RESPONSE_TARGET_HOURS = 4

export const TUTOR_CHECKS = [
  'account_standing',
  'identity_confirmation',
  'rules_agreement',
] as const
export type TutorCheck = (typeof TUTOR_CHECKS)[number]

export const AGE_NOT_VERIFIED_LINE =
  'Age is not verified here. These protections apply to every session and are not a guarantee.'

export function isKnownMinor(statedBirthYear: number | null | undefined, nowYear: number): boolean {
  if (statedBirthYear == null || !Number.isInteger(statedBirthYear)) return false
  return nowYear - statedBirthYear < MINOR_UNDER_AGE
}

export interface TutorStanding {
  checks: Partial<Record<TutorCheck, { completedAt: number; expiresAt: number | null }>>
  openModerationAction: boolean
}

export type MatchRefusal =
  | { code: 'missing_check'; check: TutorCheck }
  | { code: 'expired_check'; check: TutorCheck }
  | { code: 'moderation_open' }
  | { code: 'refused_by_minor' }

/** Whether a tutor can be matched with a known minor. Standard learners need no checks here. */
export function mayMatchWithMinor(
  tutor: TutorStanding,
  now: number,
  refusedTutorIds: ReadonlySet<string>,
  tutorId: string,
): { ok: true } | { ok: false; refusal: MatchRefusal } {
  if (refusedTutorIds.has(tutorId)) return { ok: false, refusal: { code: 'refused_by_minor' } }
  if (tutor.openModerationAction) return { ok: false, refusal: { code: 'moderation_open' } }
  for (const check of TUTOR_CHECKS) {
    const c = tutor.checks[check]
    if (!c) return { ok: false, refusal: { code: 'missing_check', check } }
    if (c.expiresAt !== null && c.expiresAt <= now)
      return { ok: false, refusal: { code: 'expired_check', check } }
  }
  return { ok: true }
}

/** Filters candidates so none with an incomplete check reaches a known minor. */
export function filterTutorsForMinor<T extends { id: string; standing: TutorStanding }>(
  tutors: T[],
  now: number,
  refused: ReadonlySet<string>,
): T[] {
  return tutors.filter((t) => mayMatchWithMinor(t.standing, now, refused, t.id).ok)
}

/** A group session with a known minor needs a stated second adult in the room. */
export function groupSessionNeedsSecondAdult(hasKnownMinor: boolean): boolean {
  return hasKnownMinor
}

/** A tutor is told before a check expires. */
export function expiringChecks(tutor: TutorStanding, now: number, withinMs: number): TutorCheck[] {
  return TUTOR_CHECKS.filter((k) => {
    const c = tutor.checks[k]
    return c && c.expiresAt !== null && c.expiresAt > now && c.expiresAt - now <= withinMs
  })
}

// ── Guardian summary ─────────────────────────────────────────────────────────

export interface SessionRecord {
  id: string
  startedAt: number
  durationMin: number
  title: string
  endedBy: 'normal' | 'learner' | 'tutor'
  endedForSafeguarding: boolean
  /** Never copied to a summary. */
  chat?: string
  notes?: string
}

export interface GuardianSummaryRow {
  date: string
  durationMin: number
  subject: string
  outcome: 'completed' | 'ended_early' | 'ended_by_tutor'
}

export const GUARDIAN_ROW_KEYS = ['date', 'durationMin', 'subject', 'outcome'] as const

/** Dates, durations, title and early end only. A safeguarding end shows as plain early end. */
export function guardianSummary(sessions: SessionRecord[]): GuardianSummaryRow[] {
  return sessions.map((s) => ({
    date: new Date(s.startedAt).toISOString().slice(0, 10),
    durationMin: s.durationMin,
    subject: s.title,
    outcome: s.endedForSafeguarding
      ? 'ended_early'
      : s.endedBy === 'tutor'
        ? 'ended_by_tutor'
        : s.endedBy === 'learner'
          ? 'ended_early'
          : 'completed',
  }))
}

export interface GuardianLink {
  id: string
  scope: 'dates_and_durations'
  revokedAt: number | null
}

/** A revoked link returns not-found and the digest stops at once. */
export function guardianPage(
  link: GuardianLink,
  sessions: SessionRecord[],
): GuardianSummaryRow[] | null {
  return link.revokedAt === null ? guardianSummary(sessions) : null
}

export function digestShouldSend(link: GuardianLink): boolean {
  return link.revokedAt === null
}

// ── Reports and ending ───────────────────────────────────────────────────────

export interface SafeguardingReport {
  sessionId: string
  reporter: string
  accounts: string[]
  includeText: boolean
  filedAt: number
}

/** A report is never assigned to a person it names, tutor or moderator. */
export function assignReviewer(
  report: SafeguardingReport,
  reviewers: string[],
  named: string[],
): string | null {
  const blocked = new Set([...report.accounts.filter((a) => a !== report.reporter), ...named])
  return reviewers.find((r) => !blocked.has(r)) ?? null
}

export function reportRetentionUntil(filedAt: number): number {
  const d = new Date(filedAt)
  d.setUTCMonth(d.getUTCMonth() + SAFEGUARDING_RETENTION_MONTHS)
  return d.getTime()
}

/** What the other side and the session record may show about a report: only that one was filed. */
export function publicReportMark(reports: SafeguardingReport[]): { reportFiled: boolean } {
  return { reportFiled: reports.length > 0 }
}

export interface EndedSession {
  id: string
  endedAt: number
  /** Not exposed to the other side. */
  endedBy: string
}

export function otherSideEndView(): { ended: true } {
  return { ended: true }
}

export function canReportEnded(s: EndedSession, now: number): boolean {
  return now - s.endedAt <= ENDED_SESSION_REPORT_WINDOW_MS
}

export function canResume(): false {
  return false
}

/** Tutors who end often appear in a review list with counts, and no automatic action. */
export function frequentEnders(
  ends: { tutor: string }[],
  threshold: number,
): { tutor: string; count: number }[] {
  const m = new Map<string, number>()
  for (const e of ends) m.set(e.tutor, (m.get(e.tutor) ?? 0) + 1)
  return [...m.entries()]
    .filter(([, n]) => n >= threshold)
    .map(([tutor, count]) => ({ tutor, count }))
    .sort((a, b) => b.count - a.count || a.tutor.localeCompare(b.tutor))
}

// ── Contact flag ─────────────────────────────────────────────────────────────

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
const PHONE = /(?:\+?\d[\s().-]?){8,}/

export function containsContactDetail(text: string): boolean {
  return EMAIL.test(text) || PHONE.test(text)
}

/** Flags, never blocks. The flag is recorded and the sender sees why. */
export function contactFlag(
  text: string,
  knownMinorSession: boolean,
): { flagged: boolean; blocked: false; note: string | null } {
  const flagged = knownMinorSession && containsContactDetail(text)
  return {
    flagged,
    blocked: false,
    note: flagged ? 'Contact stays in the app. Please keep messages here.' : null,
  }
}
