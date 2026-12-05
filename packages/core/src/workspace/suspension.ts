/**
 * Suspension and legal hold (spec 15.19, SUS-001 to SUS-003).
 *
 * A suspended workspace stops accepting new hosted work and keeps every read, export and download. A legal
 * hold is narrower still: it freezes deletion and retention while leaving reading and export alone. Both are
 * states with a stated reason, stated in words every member can read.
 */

/** The four reasons, a closed list (SUS-001 rule 1). */
export const SUSPENSION_REASONS = [
  'reported-abuse',
  'billing-failure',
  'legal-hold',
  'owner-request',
] as const

export type SuspensionReason = (typeof SUSPENSION_REASONS)[number]

/** Plain words for each reason, used in the member-facing banner and notice (SUS-003 rule 2). */
export const REASON_WORDS: Record<SuspensionReason, string> = {
  'reported-abuse': 'reported abuse',
  'billing-failure': 'a payment problem',
  'legal-hold': 'a legal requirement',
  'owner-request': "the owner's request",
}

/** Who can lift it, per reason (SUS-001 rule 6). */
export const WHO_CAN_LIFT: Record<SuspensionReason, 'owner' | 'operator' | 'billing'> = {
  'reported-abuse': 'operator',
  'billing-failure': 'billing',
  'legal-hold': 'operator',
  'owner-request': 'owner',
}

/** What keeps working while suspended (SUS-001 rule 2). Stated once, used by the banner and the notice. */
export const STILL_WORKS = [
  'reading and searching',
  'exporting your own data',
  'downloading invoices',
  'deleting your own content',
] as const

export interface Suspension {
  reason: SuspensionReason
  sinceMs: number
  /** Null when the state has no stated end. */
  endsAtMs: number | null
}

export interface LegalHold {
  /** Operator's reference for the authority behind the hold; never shown to a member (SUS-002 rule 5). */
  authorityRef: string
  endsAtMs: number | null
  /** A hold without an end date must say so explicitly (SUS-002 rule 1). */
  openEnded: boolean
  sinceMs: number
}

export type HoldInput =
  | { ok: true; hold: LegalHold }
  | { ok: false; reason: 'no-end-and-not-open' | 'empty-authority'; message: string }

/** There is no hold without an end date or an explicit open-ended flag, and none without an authority. */
export function setLegalHold(input: {
  authorityRef: string
  endsAtMs: number | null
  openEnded: boolean
  nowMs: number
}): HoldInput {
  if (input.authorityRef.trim() === '') {
    return {
      ok: false,
      reason: 'empty-authority',
      message: 'A hold needs the authority reference it rests on.',
    }
  }
  if (input.endsAtMs === null && !input.openEnded) {
    return {
      ok: false,
      reason: 'no-end-and-not-open',
      message: 'State an end date, or mark the hold open-ended.',
    }
  }
  return {
    ok: true,
    hold: {
      authorityRef: input.authorityRef.trim(),
      endsAtMs: input.endsAtMs,
      openEnded: input.openEnded,
      sinceMs: input.nowMs,
    },
  }
}

/** A hosted write is refused while suspended; a read is never refused (SUS-001 rule 2). */
export function canWriteHosted(suspension: Suspension | null): boolean {
  return suspension === null
}

/** A suspension never becomes a lockout (SUS-002 rule 3). */
export function canRead(): boolean {
  return true
}

/** Suspension and deletion do not coexist: the delete path waits for reactivation (SUS-001 rule 7). */
export function canStartDeletion(suspension: Suspension | null, hold: LegalHold | null): boolean {
  return suspension === null && hold === null
}

/** Retention is paused by a hold and by nothing else (SUS-002 rule 2). */
export function retentionPaused(hold: LegalHold | null, nowMs: number): boolean {
  if (!hold) return false
  if (hold.openEnded) return true
  return hold.endsAtMs !== null && hold.endsAtMs > nowMs
}

export interface HoldLift {
  /** Retention resumes from the lift; nothing is deleted retroactively, and the catch-up is stated. */
  resumesAtMs: number
  catchUpStated: string
}

export function liftLegalHold(hold: LegalHold, nowMs: number): HoldLift {
  return {
    resumesAtMs: nowMs,
    catchUpStated:
      'Retention resumes from today. Nothing that would have expired during the hold is deleted now; it expires from today forward.',
  }
}

/** What the member-facing text may say. The authority reference and any amount stay out (SUS-002 rule 5). */
export interface StateBanner {
  state: 'suspended' | 'legal-hold' | 'active'
  reasonWords: string | null
  stillWorks: readonly string[]
  endsAtMs: number | null
}

export function banner(suspension: Suspension | null, hold: LegalHold | null): StateBanner {
  if (hold) {
    return {
      state: 'legal-hold',
      reasonWords: REASON_WORDS['legal-hold'],
      stillWorks: STILL_WORKS,
      endsAtMs: hold.endsAtMs,
    }
  }
  if (suspension) {
    return {
      state: 'suspended',
      reasonWords: REASON_WORDS[suspension.reason],
      stillWorks: STILL_WORKS,
      endsAtMs: suspension.endsAtMs,
    }
  }
  return { state: 'active', reasonWords: null, stillWorks: [], endsAtMs: null }
}

export interface StateNotice {
  body: string
  /** One notice per state change; the banner carries the standing reminder (SUS-003 rule 1). */
  oncePerChange: true
}

/** The notice names the state, the reason in plain words, what works and when it ends (SUS-003 rules 2-4). */
export function stateNotice(next: StateBanner): StateNotice | null {
  if (next.state === 'active') return null
  const works = next.stillWorks.join(', ')
  const end =
    next.endsAtMs === null
      ? 'No end date has been given.'
      : `It ends on ${new Date(next.endsAtMs).toISOString().slice(0, 10)}.`
  const head =
    next.state === 'legal-hold'
      ? `This workspace is under a legal hold (${next.reasonWords}).`
      : `This workspace is suspended (${next.reasonWords}).`
  return {
    body: `${head} Still working: ${works}. ${end}`,
    oncePerChange: true,
  }
}

/** A member who joined during the state sees the banner and gets no notice (SUS-003 rule 7). */
export function noticeForMember(input: {
  joinedAtMs: number
  stateSinceMs: number
  next: StateBanner
}): StateNotice | null {
  if (input.joinedAtMs > input.stateSinceMs) return null
  return stateNotice(input.next)
}

/** A member's own delete is refused while a hold is in force, without naming the authority (SUS-002 rule 4). */
export function memberDeleteRefusal(hold: LegalHold | null): string | null {
  if (!hold) return null
  return 'A legal hold is in force, so this cannot be deleted right now.'
}

/** The operator's view is the only one that carries the authority reference (SUS-002 rule 5). */
export function operatorHoldView(hold: LegalHold): {
  authorityRef: string
  endsAtMs: number | null
} {
  return { authorityRef: hold.authorityRef, endsAtMs: hold.endsAtMs }
}
