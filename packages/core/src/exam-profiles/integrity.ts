/**
 * Exam integrity, light touch (spec 24/18 ARE-196 to ARE-202, 24/41 ARE-347,
 * 24/72 ARE-540 to ARE-543).
 *
 * The rule the whole module exists to keep: this records app focus and nothing
 * else. No camera, no microphone, no screen capture, no keystrokes, no other
 * apps' content, no clipboard. The refused kinds are listed here, in one place,
 * with the plain words the disclosure uses, so the recorder and the disclosure
 * screen cannot drift apart: `decideIntegrityEvent` refuses anything that is
 * not in `RECORDED_KINDS`, and the disclosure prints `NEVER_COLLECTED`.
 *
 * Consent comes before collection (ARE-540). A sitting with no consent row
 * records no signal event and says why; the consent decision itself is kept,
 * because a declined disclosure is the record of the decline and not a signal.
 *
 * A leave shorter than the threshold does not count (ARE-196 rule 3, five
 * seconds as `proposal`): a notification that pulls focus for a moment is not a
 * leave. A leave is evidence for a person, never a verdict: nothing here
 * changes a score (ARE-347 rule 5).
 *
 * Pure: no clock, no IO, no storage.
 */
import type { ExamProfileConfig } from './types'

/** The disclosure a consent row is recorded against (ARE-540 rule 5). */
export const INTEGRITY_DISCLOSURE_VERSION = '2026-12-04.1'

/** Five seconds, the spec's proposal for "leaving" (ARE-196 rule 3). */
export const LEAVE_THRESHOLD_MS = 5_000

/** What the teacher chose for this exam (ARE-196). */
export type IntegrityMode = 'allow' | 'warn' | 'end'

/** The resolved integrity block: the profile's own fields, every default filled in. */
export interface ResolvedIntegrityConfig {
  mode: IntegrityMode
  /** Focus loss shorter than this does not count. Defaults to `LEAVE_THRESHOLD_MS`. */
  leaveThresholdMs: number
  /** The teacher's own honesty statement (ARE-202 rule 1); empty means the plain default. */
  statement: string
  /** Whether the statement must be acknowledged before the sitting starts (ARE-202 rule 4). */
  requireStatement: boolean
}

/** The kinds a sitting may record. Everything else is refused by name. */
export const RECORDED_KINDS = ['consent', 'statement', 'leave'] as const

export type RecordedKind = (typeof RECORDED_KINDS)[number]

/**
 * What is never collected, itemised for the disclosure (ARE-540 rule 2,
 * ARE-347 rule 1). `key` is the catalog key of the plain-word line; the list is
 * the same one the recorder refuses against.
 */
export const NEVER_COLLECTED = [
  { id: 'camera', key: 'exam.integrity.never.camera' },
  { id: 'microphone', key: 'exam.integrity.never.microphone' },
  { id: 'screen', key: 'exam.integrity.never.screen' },
  { id: 'other_apps', key: 'exam.integrity.never.otherApps' },
  { id: 'keystrokes', key: 'exam.integrity.never.keystrokes' },
  { id: 'clipboard', key: 'exam.integrity.never.clipboard' },
] as const

/** What a sitting does collect, itemised for the same disclosure (ARE-540 rule 1). */
export const COLLECTED_SIGNALS = [{ id: 'focus', key: 'exam.integrity.collected.focus' }] as const

/** Why a refused event was refused, named so a caller can say it and a test can assert it. */
export type IntegrityRefusal =
  'mode_off' | 'refused_kind' | 'no_consent' | 'too_short' | 'statement_required'

export interface IntegrityEventInput {
  /** The kind the client asked to record; a string so an unknown one is refused, not a type error. */
  kind: string
  /** How long focus was away, for a leave. Null when the client did not say. */
  durationMs?: number | null
}

export type IntegrityDecision =
  | { record: true; kind: RecordedKind; durationMs: number | null }
  | { record: false; reason: IntegrityRefusal }

/** The profile's integrity block, with every default filled in. */
export function integrityConfig(config?: ExamProfileConfig | null): ResolvedIntegrityConfig {
  const raw = config?.integrity
  const threshold = raw?.leaveThresholdMs
  return {
    mode: raw?.mode === 'warn' || raw?.mode === 'end' ? raw.mode : 'allow',
    leaveThresholdMs:
      typeof threshold === 'number' && Number.isFinite(threshold) && threshold >= 0
        ? threshold
        : LEAVE_THRESHOLD_MS,
    statement: (raw?.statement ?? '').trim(),
    requireStatement: raw?.requireStatement === true,
  }
}

/** True when this exam asks for a disclosure and a consent before it starts. */
export function integrityAsksConsent(config?: ExamProfileConfig | null): boolean {
  const integrity = integrityConfig(config)
  return integrity.mode !== 'allow' || integrity.requireStatement
}

/**
 * Whether one event may be written, and why not when it may not.
 *
 * The consent row is decided first and always records: it is the answer to the
 * disclosure, so a decline must be kept (ARE-541 rule 4). Every signal needs a
 * granted consent, the exam's mode to be more than `allow`, and a leave to be at
 * least the threshold long.
 */
export function decideIntegrityEvent(input: {
  kind: string
  durationMs?: number | null
  consented: boolean
  config: ResolvedIntegrityConfig
}): IntegrityDecision {
  const kind = input.kind
  if (kind === 'consent') return { record: true, kind: 'consent', durationMs: null }
  if (!isRecordedKind(kind)) return { record: false, reason: 'refused_kind' }
  if (kind === 'statement') return { record: true, kind: 'statement', durationMs: null }
  if (input.config.mode === 'allow') return { record: false, reason: 'mode_off' }
  if (!input.consented) return { record: false, reason: 'no_consent' }
  const duration = typeof input.durationMs === 'number' ? Math.max(0, input.durationMs) : null
  if (duration === null || duration < input.config.leaveThresholdMs) {
    return { record: false, reason: 'too_short' }
  }
  return { record: true, kind: 'leave', durationMs: duration }
}

function isRecordedKind(kind: string): kind is RecordedKind {
  return (RECORDED_KINDS as readonly string[]).includes(kind)
}

/**
 * The client's own decision, before it calls anything: how long focus was away
 * between two instants, and whether that is a leave at all. Kept here rather
 * than in the component so it is tested as a function instead of through real
 * focus events (24/18 C7 verify).
 */
export function leaveFromTimestamps(input: {
  leftAtMs: number
  returnedAtMs: number
  thresholdMs?: number
}): { durationMs: number; counts: boolean } {
  const threshold = input.thresholdMs ?? LEAVE_THRESHOLD_MS
  const durationMs = Math.max(0, input.returnedAtMs - input.leftAtMs)
  return { durationMs, counts: durationMs >= threshold }
}

/** One stored integrity row, as the summary reads it. */
export interface IntegrityEventRow {
  kind: string
  at: string
  durationMs: number | null
  /** On a consent row: whether the learner granted it. Null on every other kind. */
  granted?: boolean | null
}

export type ConsentState = 'granted' | 'declined' | null

/**
 * What a teacher sees of a sitting's integrity: counts and the leave list, with
 * no content of any kind (ARE-201 rule 1, ARE-347 rule 3). The learner sees the
 * same list, so there is nothing here the learner cannot see.
 */
export interface IntegritySummary {
  consent: ConsentState
  disclosureVersion: string | null
  statementAcknowledged: boolean
  leaves: number
  /** Total time focus was away, across counted leaves. */
  totalAwayMs: number
  longestAwayMs: number
  firstLeaveAt: string | null
  lastLeaveAt: string | null
  /** The counted leaves, oldest first. No content: a kind, an instant, a duration. */
  events: Array<{ at: string; durationMs: number }>
}

export function summarizeIntegrity(
  rows: readonly IntegrityEventRow[],
  consentVersion: string | null = null,
): IntegritySummary {
  let consent: ConsentState = null
  let statementAcknowledged = false
  const leaves: Array<{ at: string; durationMs: number }> = []
  for (const row of rows) {
    if (row.kind === 'consent') {
      // The newest consent row wins: a learner who declined and then agreed is
      // consented from the moment they agreed (ARE-541 rule 4).
      consent = row.granted === true ? 'granted' : 'declined'
      continue
    }
    if (row.kind === 'statement') {
      statementAcknowledged = true
      continue
    }
    if (row.kind === 'leave') {
      leaves.push({ at: row.at, durationMs: Math.max(0, row.durationMs ?? 0) })
    }
  }
  leaves.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))
  const totalAwayMs = leaves.reduce((sum, leave) => sum + leave.durationMs, 0)
  return {
    consent,
    disclosureVersion: consentVersion,
    statementAcknowledged,
    leaves: leaves.length,
    totalAwayMs,
    longestAwayMs: leaves.reduce((max, leave) => Math.max(max, leave.durationMs), 0),
    firstLeaveAt: leaves[0]?.at ?? null,
    lastLeaveAt: leaves[leaves.length - 1]?.at ?? null,
    events: leaves,
  }
}

/** The one line that has to sit beside any count: these are signals, not proof. */
export const INTEGRITY_SIGNALS_NOT_PROOF = 'exam.integrity.signalsNotProof'

/** Why nothing is recorded, in the catalog key the sitting shows (ARE-541 rule 3). */
export const INTEGRITY_NO_CONSENT_REASON = 'exam.integrity.declinedNotice'

/** The statement a sitting shows when the teacher wrote none (ARE-202 rule 1). */
export const DEFAULT_STATEMENT_KEY = 'exam.integrity.statement.default'
