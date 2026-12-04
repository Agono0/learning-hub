/**
 * The words one interference pair puts on screen (RPR-103): its kind label, its similarities and its
 * evidence verdict. Kept out of the page so the four labels, the "n/a" for an unmeasured similarity
 * and the three distinct evidence lines can be tested without a browser.
 */
import type { Translator } from '@learning-hub/core/i18n'
import { fixedCopyKey, type Evidence, type PairReport } from '@learning-hub/core/interference'

/** The four lookalike kinds, in the page's own words. */
export const PAIR_KIND_LABEL: Record<PairReport['kind'], string> = {
  'same-cue-different-target': 'Same question, different answers',
  'same-target-different-cue': 'Different questions, same answer',
  lookalike: 'Look alike on both sides',
  'near-duplicate': 'Near duplicate',
}

/**
 * Each function takes the page's translator and answers in its language. Called without one they
 * answer in English, which is what the plain-text callers and the unit tests read.
 */
export type PairT = Translator['t']

const EN_LABELS: Record<string, string> = {
  'interference.similarity.na': 'n/a',
  'interference.evidence.noSignal': 'Review history shows no extra failures after the lookalike.',
  'interference.evidence.insufficient': 'Not enough review history yet.',
}

/** The catalog key for a lookalike kind's label. */
export const pairKindKey = (kind: PairReport['kind']): string => `interference.kind.${kind}`

/** The label for a lookalike kind, in the translator's language or English without one. */
export function pairKindLabel(kind: PairReport['kind'], t?: PairT): string {
  return t ? t(pairKindKey(kind)) : PAIR_KIND_LABEL[kind]
}

/** A 0..1 similarity as a whole percentage, or "n/a" when the audit could not measure it. */
export function similarityLabel(value: number | null, t?: PairT): string {
  if (value === null)
    return t ? t('interference.similarity.na') : EN_LABELS['interference.similarity.na']!
  const n = Math.round(value * 100)
  return t ? t('interference.similarity.pct', { n }) : `${n}%`
}

/**
 * The evidence line for a pair. The three verdicts say three different things, and the interfering
 * one carries both failure rates so the learner can see what "more often" means.
 */
export function evidenceLine(evidence: Evidence, t?: PairT): string {
  if (evidence.verdict === 'interfering') {
    const exposed = similarityLabel(evidence.exposedFailRate, t)
    const other = similarityLabel(evidence.otherFailRate, t)
    return t
      ? t('interference.evidence.interfering', { exposed, other })
      : `Fails ${exposed} right after the other card versus ${other} otherwise.`
  }
  const key =
    evidence.verdict === 'no-signal'
      ? 'interference.evidence.noSignal'
      : 'interference.evidence.insufficient'
  return t ? t(key) : EN_LABELS[key]!
}

/**
 * A sentence the core wrote, in the translator's language when it is one of the core's fixed
 * sentences. Text composed at runtime (counts, card words) is not in that table and is returned as
 * it came, in English.
 */
export function serverText(text: string, t?: PairT): string {
  const key = fixedCopyKey(text)
  return t && key ? t(key) : text
}
