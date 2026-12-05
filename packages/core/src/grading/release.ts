/**
 * Releasing marks and holding a release back (spec LMS-154). A release is manual or scheduled in the
 * course zone, a hold on one learner leaves the rest releasing, and a release with outstanding work
 * is refused with what is outstanding named.
 */
import type { FinalMark } from './moderation'

export type ReleaseMode = 'manual' | 'scheduled'

export interface Hold {
  learnerId: string
  reason: string
  at: number
}

export interface ReleaseRecord {
  assignmentId: number
  mode: ReleaseMode
  scheduledAt: number | null
  releasedAt: number | null
  zone: string
  holds: Hold[]
}

export type ReleaseStatus = 'released' | 'scheduled' | 'not_scheduled' | 'held'

export function releaseStatus(record: ReleaseRecord, now: number): ReleaseStatus {
  if (record.holds.length > 0 && record.mode === 'manual' && !record.releasedAt) return 'held'
  if (record.releasedAt !== null) return 'released'
  if (record.mode === 'scheduled' && record.scheduledAt !== null) {
    return now >= record.scheduledAt ? 'scheduled' : 'scheduled'
  }
  return 'not_scheduled'
}

/** True when a scheduled release is due at this moment in the course zone. */
export function isDue(record: ReleaseRecord, now: number): boolean {
  return record.mode === 'scheduled' && record.scheduledAt !== null && now >= record.scheduledAt
}

/** The date a learner reads. A learner sees the date, never the internal timestamp. */
export function learnerDate(at: number | null, zone: string, locale = 'en'): string | null {
  if (at === null) return null
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en-GB', {
    timeZone: zone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(at))
}

export function holdFor(holds: Hold[], learnerId: string): Hold | null {
  return holds.find((hold) => hold.learnerId === learnerId) ?? null
}

/** A held learner reads that the mark is not released yet, and nothing about the value. */
export function heldLearnerView(hold: Hold | null): {
  released: false
  value: null
  reason: string | null
} {
  return { released: false, value: null, reason: hold ? hold.reason : null }
}

export interface ReleaseAttempt {
  final: FinalMark
  unmarked?: string[]
  holds?: Hold[]
  learnerId?: string
}

/** What stops a release, named so the refusal says what is outstanding. */
export function releaseBlockers(attempt: ReleaseAttempt): string[] {
  const blockers: string[] = []
  if (attempt.final.value === null) {
    if (attempt.final.blocked === 'second_missing') blockers.push('second_mark')
    else if (attempt.final.blocked === 'disagreement') blockers.push('adjudication')
    else blockers.push('first_mark')
  }
  if (attempt.unmarked && attempt.unmarked.length > 0) blockers.push('unmarked_criterion')
  if (attempt.learnerId && attempt.holds && holdFor(attempt.holds, attempt.learnerId))
    blockers.push('held')
  return blockers
}

export function refusalLine(blockers: string[]): string | null {
  if (blockers.length === 0) return null
  const words = blockers.map((blocker) => {
    if (blocker === 'second_mark') return 'a second mark is outstanding'
    if (blocker === 'adjudication') return 'an adjudicator has not decided'
    if (blocker === 'unmarked_criterion') return 'a criterion is unmarked'
    if (blocker === 'held') return 'this learner is held'
    return 'the first mark is outstanding'
  })
  return `Nothing released: ${words.join(', ')}.`
}
