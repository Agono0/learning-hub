/**
 * Oral and practical answers (spec 24/15 ARE-174, ARE-175, ARE-178, ARE-181).
 *
 * An oral answer is a recording reference, a transcript, or typed text: never
 * audio in the database. The recording itself lives in the device's media store
 * and the row keeps a reference to it, because the row syncs between devices and
 * a voice memo does not (ARE-178 rule 3).
 *
 * Retention is chosen before the first recording and shows on every recording
 * screen (ARE-178 rule 1): keep it, delete it after a period, or delete it once
 * the grade publishes. Deleting media never deletes the grade or the audit
 * trail, so `mediaDeletionPlan` only ever says "remove the bytes" and the grade
 * row is untouched.
 *
 * Recitation scoring (ARE-175) takes the matcher as an argument: the app's
 * `spokenMatchPercent` is the real one, and a stub is how a test states the null
 * case. A null match is "could not score", never a zero.
 *
 * Pure: no clock, no IO, no storage.
 */
import type { ExamProfileConfig } from './types'

/** How an oral answer arrived. */
export type OralAnswerKind = 'recording' | 'transcript' | 'typed'

/** The longest transcript a row keeps, in characters; a spoken answer is short by nature. */
export const MAX_TRANSCRIPT_CHARS = 8_000

/** The longest retention a learner may pick, in days. */
export const MAX_RETENTION_DAYS = 365

/** What happens to the recording (ARE-178). */
export type OralRetention =
  { kind: 'keep' } | { kind: 'after_grading' } | { kind: 'days'; days: number }

export const DEFAULT_RETENTION: OralRetention = { kind: 'keep' }

/** A retention choice from a form or a stored row, with anything unusable falling back to keep. */
export function normalizeRetention(input: unknown): OralRetention {
  if (!input || typeof input !== 'object') return DEFAULT_RETENTION
  const raw = input as { kind?: unknown; days?: unknown }
  if (raw.kind === 'after_grading') return { kind: 'after_grading' }
  if (raw.kind === 'days') {
    const days = Number(raw.days)
    if (Number.isInteger(days) && days >= 1 && days <= MAX_RETENTION_DAYS)
      return { kind: 'days', days }
    return DEFAULT_RETENTION
  }
  return DEFAULT_RETENTION
}

/** The retention in one line for the recording screen, as a catalog key and its params. */
export function retentionLabel(retention: OralRetention): {
  key: string
  params: Record<string, number>
} {
  if (retention.kind === 'after_grading')
    return { key: 'exam.oral.retention.afterGrading', params: {} }
  if (retention.kind === 'days') {
    return { key: 'exam.oral.retention.days', params: { days: retention.days } }
  }
  return { key: 'exam.oral.retention.keep', params: {} }
}

export interface OralAnswerInput {
  cardId: number
  sectionId: string
  kind: OralAnswerKind
  transcript?: string | null
  /** Where the device keeps the recording. Never the audio itself (ARE-178 rule 3). */
  mediaRef?: string | null
  durationMs?: number | null
  retention?: unknown
}

export interface OralAnswer {
  cardId: number
  sectionId: string
  kind: OralAnswerKind
  transcript: string
  mediaRef: string | null
  durationMs: number | null
  retention: OralRetention
}

export type OralAnswerProblem =
  'card_invalid' | 'section_missing' | 'empty' | 'transcript_too_long' | 'recording_without_media'

export type OralAnswerResult =
  { ok: true; answer: OralAnswer } | { ok: false; code: OralAnswerProblem }

/**
 * Validate one oral answer before it is stored. A recording with no reference is
 * refused rather than stored as an empty answer: the row would look like an
 * answer and play nothing.
 */
export function oralAnswer(input: OralAnswerInput): OralAnswerResult {
  if (!Number.isInteger(input.cardId) || input.cardId <= 0)
    return { ok: false, code: 'card_invalid' }
  if (!input.sectionId || !input.sectionId.trim()) return { ok: false, code: 'section_missing' }
  const transcript = (input.transcript ?? '').trim()
  if (transcript.length > MAX_TRANSCRIPT_CHARS) {
    return { ok: false, code: 'transcript_too_long' }
  }
  const mediaRef = (input.mediaRef ?? '').trim() || null
  if (input.kind === 'recording' && mediaRef === null) {
    return { ok: false, code: 'recording_without_media' }
  }
  if (transcript === '' && mediaRef === null) return { ok: false, code: 'empty' }
  const duration =
    typeof input.durationMs === 'number' &&
    Number.isFinite(input.durationMs) &&
    input.durationMs >= 0
      ? Math.round(input.durationMs)
      : null
  return {
    ok: true,
    answer: {
      cardId: input.cardId,
      sectionId: input.sectionId,
      kind: input.kind,
      transcript,
      mediaRef,
      durationMs: duration,
      retention: normalizeRetention(input.retention),
    },
  }
}

/**
 * The recorder's states (ARE-174 rules 2 and 3), as one pure function so a test
 * states each of them without a microphone: `unavailable` when the browser has
 * no speech at all, `idle`, `recording`, `recorded` once a take exists, and
 * `typed` when the learner fell back to writing.
 */
export type OralSurfaceState = 'unavailable' | 'idle' | 'recording' | 'recorded' | 'typed'

export function oralSurfaceState(input: {
  speechAvailable: boolean
  recording: boolean
  hasTake: boolean
  hasTranscript: boolean
}): OralSurfaceState {
  if (!input.speechAvailable) return input.hasTranscript ? 'typed' : 'unavailable'
  if (input.recording) return 'recording'
  if (input.hasTake) return 'recorded'
  return input.hasTranscript ? 'typed' : 'idle'
}

/** Whether a session speaks its questions, shows them, or both (ARE-174 rule 1). */
export type OralPromptMode = 'spoken' | 'shown' | 'both'

export function speaksPrompt(mode: OralPromptMode, speechAvailable: boolean): boolean {
  if (!speechAvailable) return false
  return mode === 'spoken' || mode === 'both'
}

export function showsPrompt(mode: OralPromptMode): boolean {
  return mode === 'shown' || mode === 'both'
}

/** A recitation result: a percentage with its estimate label, or a stated could-not-score. */
export type RecitationResult =
  | { scored: true; percent: number; label: 'estimate' }
  | { scored: false; percent: null; label: 'could_not_score' }

/**
 * Score a recitation against its target (ARE-175 rules 2 and 3). The matcher
 * normalizes both sides itself; a null answer from it is could-not-score and is
 * never rounded down to zero, and a zero it actually returns stays zero.
 */
export function recitationResult(
  target: string,
  transcript: string,
  match: (target: string, transcript: string) => number | null,
): RecitationResult {
  if (!target.trim()) return { scored: false, percent: null, label: 'could_not_score' }
  const percent = match(target, transcript)
  if (percent === null || !Number.isFinite(percent)) {
    return { scored: false, percent: null, label: 'could_not_score' }
  }
  return {
    scored: true,
    percent: Math.max(0, Math.min(100, Math.round(percent))),
    label: 'estimate',
  }
}

/**
 * Whether a recording is due to be deleted (ARE-178 rules 2 and 3): after the
 * grade published, or after its own period. A row whose media is already gone
 * is not due again.
 */
export function mediaDeletionPlan(input: {
  retention: OralRetention
  recordedAtMs: number
  gradedAtMs: number | null
  nowMs: number
  mediaDeletedAt?: string | null
}): { deleteMedia: boolean; reason: 'kept' | 'already_deleted' | 'after_grading' | 'expired' } {
  if (input.mediaDeletedAt) return { deleteMedia: false, reason: 'already_deleted' }
  if (input.retention.kind === 'keep') return { deleteMedia: false, reason: 'kept' }
  if (input.retention.kind === 'after_grading') {
    return {
      deleteMedia: input.gradedAtMs !== null,
      reason: input.gradedAtMs !== null ? 'after_grading' : 'kept',
    }
  }
  const dueAt = input.recordedAtMs + input.retention.days * 86_400_000
  return { deleteMedia: input.nowMs >= dueAt, reason: input.nowMs >= dueAt ? 'expired' : 'kept' }
}

/** One stored oral answer, as the summary and the grader read it. */
export interface OralAnswerRow {
  cardId: number
  kind: string
  transcript: string
  mediaRef: string | null
  /** The rubric mark as stored, or null while the answer waits for a person. */
  mark: { fraction: number | null; missing: string[] } | null
  /** True for a practice sitting, which stays out of a teacher's aggregates (ARE-177 rule 3). */
  practice: boolean
}

export interface OralSummary {
  answers: number
  recorded: number
  transcribed: number
  marked: number
  awaitingMark: number
  practice: number
  /** Mean fraction of the marked, non-practice answers; null when nothing is marked yet. */
  averageFraction: number | null
}

/**
 * What a review shows about the oral half of a sitting. Practice answers are
 * counted and left out of the average, because a self-graded practice run must
 * not move a teacher's numbers (ARE-177 rule 3).
 */
export function oralSummary(rows: readonly OralAnswerRow[]): OralSummary {
  let recorded = 0
  let transcribed = 0
  let marked = 0
  let awaitingMark = 0
  let practice = 0
  const fractions: number[] = []
  for (const row of rows) {
    if (row.kind === 'recording') recorded += 1
    if (row.transcript.trim() !== '') transcribed += 1
    if (row.practice) practice += 1
    const complete =
      row.mark !== null && row.mark.missing.length === 0 && row.mark.fraction !== null
    if (complete) {
      marked += 1
      if (!row.practice) fractions.push(row.mark?.fraction ?? 0)
    } else {
      awaitingMark += 1
    }
  }
  return {
    answers: rows.length,
    recorded,
    transcribed,
    marked,
    awaitingMark,
    practice,
    averageFraction:
      fractions.length === 0
        ? null
        : fractions.reduce((sum, value) => sum + value, 0) / fractions.length,
  }
}

/** A drill or practice sitting, which never enters a teacher's aggregates (ARE-316, ARE-177). */
export function isPracticeConfig(config?: ExamProfileConfig | null): boolean {
  return Boolean(config?.drill)
}

/** The sections a profile marks as answered orally (ARE-174). */
export function oralSectionIds(config?: ExamProfileConfig | null): string[] {
  if (!config) return []
  return config.sections.filter((section) => section.answerMode === 'oral').map((s) => s.id)
}

/** Whether a question belongs to an oral section of this paper. */
export function isOralSection(
  config: ExamProfileConfig | null | undefined,
  sectionId: string,
): boolean {
  if (!config) return false
  const section = config.sections.find((row) => row.id === sectionId)
  return section?.answerMode === 'oral'
}
