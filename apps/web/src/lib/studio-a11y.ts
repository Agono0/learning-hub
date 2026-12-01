/**
 * Studio accessibility helpers (spec 16.92 DAS-003).
 *
 * The Dynamic Assessment studio showed every answer state, the selected scenario and the ZPD radar
 * by colour, ring and shape alone, and its hint, submit and step changes were never announced, so a
 * keyboard or screen-reader learner could not tell what happened. These pure helpers own the words
 * and the ARIA values the studio renders, so the component and its tests read from one place.
 */

/** The graduated prompt hierarchy tops out at five tiers (Campione & Brown). */
export const HINT_TIER_COUNT = 5

export type StudioStep = 'pre_test' | 'mediated' | 'post_test'

/** The order the workbench is worked through. */
export const STEP_ORDER: readonly StudioStep[] = ['pre_test', 'mediated', 'post_test']

const STEP_NAMES: Readonly<Record<StudioStep, string>> = {
  pre_test: 'independent pre-test',
  mediated: 'mediated learning',
  post_test: 'independent post-test',
}

/** "Step 2 of 3: mediated learning" - spoken when the workbench moves on. */
export function stepAnnouncement(step: StudioStep): string {
  const index = STEP_ORDER.indexOf(step) + 1
  return `Step ${index} of ${STEP_ORDER.length}: ${STEP_NAMES[step]}`
}

/** "Hint 2 of 5 shown" - spoken when a graduated prompt is revealed. */
export function hintAnnouncement(tier: number, total: number = HINT_TIER_COUNT): string {
  const clamped = Math.min(Math.max(Math.round(tier), 1), total)
  return `Hint ${clamped} of ${total} shown`
}

/** "Correct" / "Not correct, the answer is B" - spoken after a submission. */
export function answerAnnouncement(input: {
  correct: boolean
  correctOptionLabel: string
}): string {
  return input.correct ? 'Correct' : `Not correct, the answer is ${input.correctOptionLabel}`
}

/**
 * The visible text an option carries after submission. The right answer is named "Correct" and the
 * learner's own wrong pick "Not correct"; an option that is neither stays unlabelled, so the words
 * never contradict the colour.
 */
export function optionResultText(input: {
  submitted: boolean
  selected: boolean
  correct: boolean
}): string {
  if (!input.submitted) return ''
  if (input.correct) return 'Correct'
  return input.selected ? 'Not correct' : ''
}

/** The letter a screen reader hears for an option ("A", "B", ...). */
export function optionLetter(index: number): string {
  return String.fromCharCode(65 + index)
}

/**
 * The option a navigation key moves to inside a radio group, or null when the key is not one of
 * ours. Both horizontal arrows step like the vertical ones: a right-to-left layout mirrors the
 * visual direction, and stepping forward on either is what a learner expects.
 */
export function nextOptionIndex(current: number, key: string, count: number): number | null {
  if (count <= 0) return null
  const start = current >= 0 && current < count ? current : 0
  switch (key) {
    case 'ArrowDown':
    case 'ArrowRight':
      return (start + 1) % count
    case 'ArrowUp':
    case 'ArrowLeft':
      return (start - 1 + count) % count
    case 'Home':
      return 0
    case 'End':
      return count - 1
    default:
      return null
  }
}

/** The five radar figures, kept structural so this module stays free of the engine import. */
export interface RadarMetrics {
  actualDevelopmentalLevel: number
  potentialDevelopmentalLevel: number
  zpdBandwidth: number
  learningPotentialScore: number
  cognitiveModifiabilityIndex: number
}

export interface RadarTableRow {
  key: 'adl' | 'pdl' | 'bandwidth' | 'lps' | 'cmi'
  label: string
  value: string
  note: string
}

/**
 * The radar numbers as text (DAS-003 rule 9): the same five figures the chart draws, so a learner
 * who cannot see the zones still gets ADL, PDL, bandwidth, LPS and CMI.
 */
export function radarTableRows(metrics: RadarMetrics): RadarTableRow[] {
  return [
    {
      key: 'adl',
      label: 'ADL, actual developmental level',
      value: `${metrics.actualDevelopmentalLevel}%`,
      note: 'Pre-test, no hints',
    },
    {
      key: 'pdl',
      label: 'PDL, potential developmental level',
      value: `${metrics.potentialDevelopmentalLevel}%`,
      note: 'Post-test after mediation',
    },
    {
      key: 'bandwidth',
      label: 'ZPD bandwidth',
      value: `${metrics.zpdBandwidth}%`,
      note: 'PDL minus ADL',
    },
    {
      key: 'lps',
      label: 'Learning potential score',
      value: metrics.learningPotentialScore.toFixed(2),
      note: 'Budoff gain ratio, 0 to 1',
    },
    {
      key: 'cmi',
      label: 'Cognitive modifiability index',
      value: metrics.cognitiveModifiabilityIndex.toFixed(2),
      note: 'Feuerstein, 0 to 1',
    },
  ]
}
