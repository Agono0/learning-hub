/**
 * Matching a help request to a tutor (spec SOC-1102, SOC-1103). Pure. Candidates are filtered by
 * course, window and earlier declines, ordered by the earliest window and prior teaching of the
 * course, and never by a rating, a session count or a response speed. A session record holds no
 * money field.
 */
import type { Occurrence } from './availability'

export const MAX_CANDIDATES_SHOWN = 10
/** Proposal: an open request expires after 72 hours. */
export const OPEN_REQUEST_MS = 72 * 3_600_000
export const DEFAULT_RANGE_MS = 7 * 86_400_000
export const MAX_DECLINES_PER_LEARNER = 2

export interface TutorProfile {
  userId: string
  courses: string[]
  /** Courses this tutor has taught before. */
  taughtBefore: string[]
  occurrences: Occurrence[]
  /** Times this tutor declined this learner. */
  declinesOfLearner: number
}

export interface HelpRequest {
  learnerId: string
  courseId: string
  topic?: string
  /** Defaults to the next 7 days from `now`. */
  rangeFrom?: number
  rangeTo?: number
}

export interface Candidate {
  tutorId: string
  earliestStart: number
  taughtBefore: boolean
}

export interface MatchResult {
  shown: Candidate[]
  /** How many more candidates exist beyond the ten shown. */
  others: number
}

export function matchTutors(
  request: HelpRequest,
  tutors: TutorProfile[],
  now: number,
): MatchResult {
  const from = request.rangeFrom ?? now
  const to = request.rangeTo ?? now + DEFAULT_RANGE_MS
  const all: Candidate[] = []
  for (const t of tutors) {
    if (t.userId === request.learnerId) continue
    if (!t.courses.includes(request.courseId)) continue
    if (t.declinesOfLearner >= MAX_DECLINES_PER_LEARNER) continue
    const inRange = t.occurrences.filter((o) => o.startsAt >= from && o.startsAt < to)
    if (inRange.length === 0) continue
    all.push({
      tutorId: t.userId,
      earliestStart: Math.min(...inRange.map((o) => o.startsAt)),
      taughtBefore: t.taughtBefore.includes(request.courseId),
    })
  }
  all.sort(
    (a, b) =>
      a.earliestStart - b.earliestStart ||
      Number(b.taughtBefore) - Number(a.taughtBefore) ||
      a.tutorId.localeCompare(b.tutorId),
  )
  return {
    shown: all.slice(0, MAX_CANDIDATES_SHOWN),
    others: Math.max(0, all.length - MAX_CANDIDATES_SHOWN),
  }
}

export function requestExpired(createdAt: number, now: number): boolean {
  return now - createdAt >= OPEN_REQUEST_MS
}

/** What a tutor sees before accepting: course, topic and time range, nothing else about the learner. */
export function tutorRequestView(request: HelpRequest, now: number) {
  return {
    courseId: request.courseId,
    topic: request.topic ?? null,
    rangeFrom: request.rangeFrom ?? now,
    rangeTo: request.rangeTo ?? now + DEFAULT_RANGE_MS,
  }
}

export const DECLINE_REASONS = [
  'busy',
  'not_my_topic',
  'time_does_not_fit',
  'not_taking_requests',
] as const
export type DeclineReason = (typeof DECLINE_REASONS)[number]

export function validDeclineReason(r: string): r is DeclineReason {
  return (DECLINE_REASONS as readonly string[]).includes(r)
}

// ── Session record ──────────────────────────────────────────────────────────

export const SESSION_NOTE_MAX = 500
/** Proposals: 48 hours to mark missed, 12 months of retention. */
export const MISSED_WINDOW_MS = 48 * 3_600_000
export const SESSION_RETENTION_MS = 365 * 86_400_000

/** `cancelled` is set by a tutor's stop and outranks every other state (SOC-1106 rule 2). */
export type SessionState = 'scheduled' | 'held' | 'missed' | 'cancelled'

export interface SessionRecord {
  startsAt: number
  endsAt: number
  tutorId: string
  learnerId: string
  courseId: string
  topic: string | null
  notes: { tutor: string; learner: string }
  sharedNotes: { tutor: boolean; learner: boolean }
  markedMissedBy: string | null
  confirmedBy: string[]
  /** Set when a tutor's stop cancelled this session. Optional so older records still fit. */
  cancelledBy?: string | null
}

/** Held when both sides confirm, or when the end time passes and nobody marked it missed. */
export function sessionState(s: SessionRecord, now: number): SessionState {
  if (s.cancelledBy) return 'cancelled'
  if (s.markedMissedBy) return 'missed'
  if (s.confirmedBy.includes(s.tutorId) && s.confirmedBy.includes(s.learnerId)) return 'held'
  return now >= s.endsAt ? 'held' : 'scheduled'
}

export function canMarkMissed(s: SessionRecord, byUser: string, now: number): boolean {
  if (byUser !== s.tutorId && byUser !== s.learnerId) return false
  return now >= s.endsAt && now - s.endsAt <= MISSED_WINDOW_MS
}

export function validateNote(note: string): boolean {
  return [...note].length <= SESSION_NOTE_MAX
}

/** Only the two parties read the record, and a note is shown to the other side only if shared. */
export function noteVisibleTo(
  s: SessionRecord,
  viewer: string,
  author: 'tutor' | 'learner',
): boolean {
  const authorId = author === 'tutor' ? s.tutorId : s.learnerId
  if (viewer === authorId) return true
  if (viewer !== s.tutorId && viewer !== s.learnerId) return false
  return s.sharedNotes[author]
}

export function sessionExpired(s: SessionRecord, now: number): boolean {
  return now - s.endsAt >= SESSION_RETENTION_MS
}

/** The record has no money fields. Listed here so a test can assert the shape. */
export const SESSION_RECORD_FIELDS = [
  'startsAt',
  'endsAt',
  'tutorId',
  'learnerId',
  'courseId',
  'topic',
  'notes',
  'sharedNotes',
  'markedMissedBy',
  'confirmedBy',
] as const
