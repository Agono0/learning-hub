/**
 * A second marker and how a disagreement is settled (spec LMS-153). The second marker enters their
 * own values before seeing the first marker's, a difference beyond one band needs an adjudicator,
 * and the adjudicated value is the one that releases. Earlier values stay in the history.
 */
import { convertToBand } from './rubric'
import type { CourseScale } from './scale'

export type MarkerKind = 'first' | 'second'

export interface MarkEntry {
  submissionId: number
  markerId: string
  kind: MarkerKind
  value: number
  comments: string
  at: number
}

export interface Adjudication {
  submissionId: number
  adjudicatorId: string
  value: number
  reason: string
  at: number
}

/** Nobody marks their own submission or one they are linked to as a co-teacher on. */
export function checkMarker(input: {
  markerId: string
  learnerId: string
  coTeacherIds?: string[]
}): { ok: true } | { ok: false; code: 'self_marking' } {
  if (input.markerId === input.learnerId) return { ok: false, code: 'self_marking' }
  if ((input.coTeacherIds ?? []).includes(input.markerId))
    return { ok: false, code: 'self_marking' }
  return { ok: true }
}

export interface SecondMarkerView {
  first: number | null
  comments: string | null
  blind: boolean
}

/** The second marker sees the submission and the rubric, and the first values only after their own. */
export function viewForSecondMarker(
  first: MarkEntry | null,
  own: MarkEntry | null,
): SecondMarkerView {
  if (!own) return { first: null, comments: null, blind: true }
  return { first: first?.value ?? null, comments: first?.comments ?? null, blind: false }
}

export interface Disagreement {
  required: boolean
  bands: [string, string] | null
  /**
   * The same facts the sentence is built from, so a caller can say it in its reader's language
   * (#7903). `bands` collapses to null as soon as one side has no band, which is why the two band
   * names are carried separately.
   */
  first: number
  second: number
  bandA: string | null
  bandB: string | null
  sentence: string
}

/** More than one band apart needs an adjudicator. Both marks are named in the sentence. */
export function needsAdjudication(
  first: number,
  second: number,
  maximum: number,
  scale: CourseScale,
): Disagreement {
  const a = convertToBand(first, maximum, scale)
  const b = convertToBand(second, maximum, scale)
  const bandA = a?.band?.label ?? null
  const bandB = b?.band?.label ?? null
  const required = bandA !== bandB
  const sentence = required
    ? `The two marks are ${first} and ${second}, which fall in ${bandA ?? 'no band'} and ${bandB ?? 'no band'}, so an adjudicator decides.`
    : `The two marks are ${first} and ${second}, both in ${bandA ?? 'the same band'}, so the mark releases.`
  return {
    required,
    bands: bandA && bandB ? [bandA, bandB] : null,
    first,
    second,
    bandA,
    bandB,
    sentence,
  }
}

export type FinalMark =
  | { value: number; source: 'agreed' | 'adjudicated' }
  | { value: null; blocked: 'first_missing' | 'second_missing' | 'disagreement' }

export function finalMark(input: {
  first: MarkEntry | null
  second: MarkEntry | null
  adjudication: Adjudication | null
  maximum: number
  scale: CourseScale
  secondRequired?: boolean
}): FinalMark {
  if (!input.first) return { value: null, blocked: 'first_missing' }
  if (input.secondRequired !== false && !input.second)
    return { value: null, blocked: 'second_missing' }
  if (input.adjudication) return { value: input.adjudication.value, source: 'adjudicated' }
  if (!input.second) return { value: input.first.value, source: 'agreed' }
  if (input.first.value === input.second.value)
    return { value: input.first.value, source: 'agreed' }
  const disagreement = needsAdjudication(
    input.first.value,
    input.second.value,
    input.maximum,
    input.scale,
  )
  if (disagreement.required) return { value: null, blocked: 'disagreement' }
  return { value: input.first.value, source: 'agreed' }
}

/** What the teacher reads on the marking queue when a second mark or an adjudication is outstanding. */
export function outstandingLine(final: FinalMark): string | null {
  if (final.value !== null) return null
  if (final.blocked === 'second_missing') return 'A second mark is outstanding.'
  if (final.blocked === 'disagreement')
    return 'The two marks differ by more than one band; an adjudicator decides.'
  return 'The first mark is outstanding.'
}
