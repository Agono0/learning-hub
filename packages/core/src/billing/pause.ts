/**
 * Pausing a subscription (PSB-001 to PSB-003, spec 15.62).
 *
 * The owner pauses renewal for one, two or three periods with the resume date shown before the confirm.
 * A pause never stacks and never auto-extends. While paused, reading and exporting never stop, free-tier
 * writing continues, paid-only writing stops, and money-costing jobs stop. Pure.
 */

export const PAUSE_PERIODS = [1, 2, 3] as const
export type PausePeriods = (typeof PAUSE_PERIODS)[number]
export type BillingPeriod = 'month' | 'year'

/** Add whole periods to an instant in UTC, clamping to the month's last day (31 Jan + 1 month = 28 Feb). */
export function addPeriods(iso: string, period: BillingPeriod, n: number): string {
  const d = new Date(iso)
  const months = (period === 'year' ? 12 : 1) * n
  const y = d.getUTCFullYear()
  const m = d.getUTCMonth() + months
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  const out = new Date(
    Date.UTC(
      y,
      m,
      Math.min(d.getUTCDate(), last),
      d.getUTCHours(),
      d.getUTCMinutes(),
      d.getUTCSeconds(),
    ),
  )
  return out.toISOString()
}

export interface PauseInput {
  actorIsOwner: boolean
  reauthenticated: boolean
  /** The date the next charge would have been taken. */
  nextChargeAt: string
  period: BillingPeriod
  periods: number
  alreadyPaused: boolean
  /** The provider can suspend collection; otherwise our own scheduling skips the charge (rule 2). */
  providerSupportsPause: boolean
}

export type PauseDecision =
  | { allowed: false; reason: string }
  | {
      allowed: true
      resumeAt: string
      mechanism: 'provider-suspends-collection' | 'app-skips-the-charge'
      mechanismNote: string
      /** What happens if the owner says nothing: the stated plan resumes (rule 5 of PSB-003). */
      onSilence: 'resume-on-the-date'
    }

export function decidePause(i: PauseInput): PauseDecision {
  if (!i.actorIsOwner)
    return { allowed: false, reason: 'only the owner can pause the subscription' }
  if (!i.reauthenticated)
    return { allowed: false, reason: 'sign in again to confirm a billing change' }
  if (i.alreadyPaused) {
    return {
      allowed: false,
      reason:
        'a pause cannot be stacked: resume first, or wait for the resume date, then pause again',
    }
  }
  if (!(PAUSE_PERIODS as readonly number[]).includes(i.periods)) {
    return { allowed: false, reason: 'a pause lasts one, two or three periods' }
  }
  const mechanism = i.providerSupportsPause
    ? 'provider-suspends-collection'
    : 'app-skips-the-charge'
  return {
    allowed: true,
    resumeAt: addPeriods(i.nextChargeAt, i.period, i.periods),
    mechanism,
    mechanismNote: i.providerSupportsPause
      ? 'The payment provider is asked to suspend collection until the resume date.'
      : 'The payment provider cannot pause collection, so the next charges are skipped by our own scheduling until the resume date.',
    onSilence: 'resume-on-the-date',
  }
}

export type PausedAction =
  'read' | 'export' | 'free-tier-write' | 'paid-tier-write' | 'job-costs-money' | 'job-reads-only'

export interface PausedAccess {
  allowed: boolean
  /** The banner a member sees on a blocked paid action: the resume date and nothing about money. */
  banner?: string
}

export function pausedAccess(action: PausedAction, resumeAt: string): PausedAccess {
  switch (action) {
    case 'read':
    case 'export':
    case 'free-tier-write':
    case 'job-reads-only':
      return { allowed: true }
    case 'paid-tier-write':
    case 'job-costs-money':
      return { allowed: false, banner: `This workspace is paused until ${resumeAt.slice(0, 10)}.` }
  }
}

export interface ResumeInput {
  now: string
  resumeAt: string
  /** Owner-initiated early resume. */
  early?: { actorIsOwner: boolean; reauthenticated: boolean }
}

export type ResumeDecision =
  | { resume: false; reason: string }
  | {
      resume: true
      chargesFrom: string
      kind: 'on-the-date' | 'early'
      audited: boolean
      confirmationMail: true
    }

/** The resume happens on the stated date, with no auto-extend; an early resume is one audited action. */
export function decideResume(i: ResumeInput): ResumeDecision {
  const t = new Date(i.now).getTime()
  if (i.early) {
    if (!i.early.actorIsOwner) return { resume: false, reason: 'only the owner can resume early' }
    if (!i.early.reauthenticated)
      return { resume: false, reason: 'sign in again to confirm a billing change' }
    return {
      resume: true,
      chargesFrom: i.now,
      kind: 'early',
      audited: true,
      confirmationMail: true,
    }
  }
  if (t >= new Date(i.resumeAt).getTime()) {
    return {
      resume: true,
      chargesFrom: i.resumeAt,
      kind: 'on-the-date',
      audited: true,
      confirmationMail: true,
    }
  }
  return { resume: false, reason: 'the resume date has not arrived' }
}

/** The advance notice goes out once, before the resume date (PSB-003 rule 1). */
export function resumeNoticeDue(i: {
  now: string
  resumeAt: string
  noticeDays: number
  alreadyNoticed: boolean
}): boolean {
  if (i.alreadyNoticed) return false
  const t = new Date(i.now).getTime()
  const at = new Date(i.resumeAt).getTime()
  return t >= at - i.noticeDays * 86_400_000 && t < at
}
