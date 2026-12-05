/**
 * @file vocalization-density.ts
 * @description OI-T1 (spec 23, original ideas): vocalization density is a render
 * state of the learner-card pair, not a deck setting and never a second copy of
 * the text.
 *
 * One canonical base text carries a per-character overlay of marks with
 * provenance per mark (authored, imported, machine-suggested). A density
 * projection - full, core or none - is computed at render time and never
 * mutates the stored text (AC-01). The scheduler records the density each
 * attempt used, so review history stays comparable across densities. Machine
 * marks nobody confirmed stay provisional and are never graded against.
 *
 * Pure, no I/O. Storage and the render endpoint own the persistence shapes.
 */

export const VOCALIZATION_DENSITIES = ['full', 'core', 'none'] as const
export type VocalizationDensity = (typeof VOCALIZATION_DENSITIES)[number]

export const MARK_PROVENANCES = ['authored', 'imported', 'machine'] as const
export type MarkProvenance = (typeof MARK_PROVENANCES)[number]

/** One mark sequence attached to one base letter of the stored text. */
export interface OverlayMark {
  /** UTF-16 offset of the base letter the marks attach to. */
  offset: number
  /** The mark sequence, e.g. shadda plus fatha. */
  marks: string
  provenance: MarkProvenance
  /**
   * True when the mark changes the reading the bare skeleton admits: a minimal
   * pair in the card's own sentence, or a set the author tagged. Everything
   * else is dropped for display at the 'core' density, and only for display.
   */
  core: boolean
  /** Why the mark is kept at core density, e.g. the minimal pair it decides. */
  reason?: string
  /**
   * Machine-suggested marks nobody confirmed are provisional. They render with
   * a visible provisional state and are never used as a grading reference.
   */
  confirmed?: boolean
}

/** The overlay layer stored beside the canonical base text. */
export interface VocalizationOverlay {
  overlayVersion: number
  marks: OverlayMark[]
}

/** One span of the render response: marks over a base-letter range, with why. */
export interface VocalizationSpan {
  start: number
  end: number
  marks: string
  provenance: MarkProvenance
  /** Present when the mark survives the 'core' density: why it is here. */
  reason?: string
  /** True for machine marks nobody confirmed. */
  provisional: boolean
}

export interface VocalizationProjection {
  /** The text to display: the base text with the density's marks applied. */
  text: string
  spans: VocalizationSpan[]
  density: VocalizationDensity
}

export function isVocalizationDensity(value: unknown): value is VocalizationDensity {
  return (
    typeof value === 'string' && (VOCALIZATION_DENSITIES as readonly string[]).includes(value)
  )
}

function markVisibleAt(mark: OverlayMark, density: VocalizationDensity): boolean {
  if (density === 'none') return false
  if (density === 'core') return mark.core
  return true
}

/**
 * Projects `baseText` at `density`. The base text and the overlay are inputs,
 * not state: the function allocates new strings and never touches what was
 * stored, which is what AC-01 pins (the stored text hash is identical before
 * and after every render).
 */
export function projectVocalization(
  baseText: string,
  overlay: VocalizationOverlay,
  density: VocalizationDensity,
): VocalizationProjection {
  const sorted = [...overlay.marks].sort((a, b) => a.offset - b.offset)
  let text = ''
  const spans: VocalizationSpan[] = []
  let cursor = 0
  for (const mark of sorted) {
    if (mark.offset < cursor) {
      throw new RangeError(
        `overlay marks overlap: offset ${mark.offset} follows a mark at ${cursor - 1}`,
      )
    }
    if (mark.offset >= baseText.length) {
      throw new RangeError(`overlay mark offset ${mark.offset} is past the base text`)
    }
    text += baseText.slice(cursor, mark.offset + 1)
    cursor = mark.offset + 1
    if (!markVisibleAt(mark, density)) continue
    const provisional = mark.provenance === 'machine' && mark.confirmed !== true
    text += mark.marks
    const span: VocalizationSpan = {
      start: mark.offset,
      end: mark.offset + 1,
      marks: mark.marks,
      provenance: mark.provenance,
      provisional,
    }
    if (mark.reason !== undefined) span.reason = mark.reason
    spans.push(span)
  }
  text += baseText.slice(cursor)
  return { text, spans, density }
}

/** The marks a density shows, for the "why is this mark here" tooltip. */
export function visibleMarks(
  overlay: VocalizationOverlay,
  density: VocalizationDensity,
): OverlayMark[] {
  return overlay.marks.filter((mark) => markVisibleAt(mark, density))
}

/**
 * The learner-card density state. Density belongs to the pair, not the deck:
 * two learners read the same card at different densities, and one learner reads
 * two cards of one deck at different densities.
 */
export interface DensityState {
  current: VocalizationDensity
  /** Clean recalls in a row at the current density. */
  cleanStreak: number
}

export const DENSITY_ORDER: readonly VocalizationDensity[] = ['full', 'core', 'none']

/** A card advances to a sparser density only after this many clean recalls. */
export const CLEAN_RECALLS_TO_PROMOTE = 2

export function initialDensityState(): DensityState {
  return { current: 'full', cleanStreak: 0 }
}

/**
 * Records one recall against the density state. Two clean recalls promote one
 * step sparser; a failed recall resets the streak without moving the density.
 * Regression to a denser level is a separate, allowed action
 * ({@link regressDensity}) and does not reset the scheduler's interval - the
 * interval is not tracked here at all, so nothing here can reset it.
 */
export function recordDensityRecall(state: DensityState, correct: boolean): DensityState {
  if (!correct) return { current: state.current, cleanStreak: 0 }
  const cleanStreak = state.cleanStreak + 1
  if (cleanStreak < CLEAN_RECALLS_TO_PROMOTE) return { current: state.current, cleanStreak }
  const at = DENSITY_ORDER.indexOf(state.current)
  if (at < 0 || at === DENSITY_ORDER.length - 1) return { current: state.current, cleanStreak }
  return { current: DENSITY_ORDER[at + 1]!, cleanStreak: 0 }
}

/** Manual density moves, both directions. Regression never resets an interval. */
export function setDensity(state: DensityState, density: VocalizationDensity): DensityState {
  return { current: density, cleanStreak: 0 }
}

/** One review attempt with the density it was made at. */
export interface DensityAttempt {
  cardId: string
  learnerId: string
  density: VocalizationDensity
  answerRaw: string
  answerNormalized: string
  correct: boolean
  latencyMs: number
  ts: string
}

/**
 * Builds the attempt row the scheduler stores. The density is mandatory - a
 * review history that mixes densities without recording them cannot be read
 * (AC-01: each attempt row carries its density).
 */
export function recordDensityAttempt(
  attempt: Omit<DensityAttempt, 'density'> & { density?: VocalizationDensity },
  state: DensityState,
): DensityAttempt {
  const density = attempt.density ?? state.current
  return { ...attempt, density }
}

/** Accuracy per density, for the review-history strip. */
export function accuracyByDensity(
  attempts: readonly DensityAttempt[],
): Record<VocalizationDensity, { attempts: number; correct: number }> {
  const out: Record<VocalizationDensity, { attempts: number; correct: number }> = {
    full: { attempts: 0, correct: 0 },
    core: { attempts: 0, correct: 0 },
    none: { attempts: 0, correct: 0 },
  }
  for (const attempt of attempts) {
    out[attempt.density].attempts += 1
    if (attempt.correct) out[attempt.density].correct += 1
  }
  return out
}

/**
 * Applies an author edit to the overlay. Author edits are stored as
 * 'authored' marks; a machine mark is never silently overwritten - the edit
 * lands beside it with its own provenance and the machine mark is retired to
 * `superseded`, not rewritten in place.
 */
export function applyAuthorEdit(
  overlay: VocalizationOverlay,
  edit: { offset: number; marks: string; reason?: string; core?: boolean },
): VocalizationOverlay {
  const marks: OverlayMark[] = []
  for (const mark of overlay.marks) {
    if (mark.offset === edit.offset && mark.provenance === 'machine') {
      marks.push({ ...mark, confirmed: false, core: false, reason: undefined })
      continue
    }
    if (mark.offset === edit.offset) continue
    marks.push(mark)
  }
  const authored: OverlayMark = {
    offset: edit.offset,
    marks: edit.marks,
    provenance: 'authored',
    core: edit.core ?? true,
    confirmed: true,
  }
  if (edit.reason !== undefined) authored.reason = edit.reason
  marks.push(authored)
  return { overlayVersion: overlay.overlayVersion + 1, marks }
}
