/**
 * The words one interference pair puts on screen (RPR-103): its kind label, its similarities and its
 * evidence verdict. Kept out of the page so the four labels, the "n/a" for an unmeasured similarity
 * and the three distinct evidence lines can be tested without a browser.
 */
import type { Evidence, PairReport } from '@learning-hub/core/interference'

/** The four lookalike kinds, in the page's own words. */
export const PAIR_KIND_LABEL: Record<PairReport['kind'], string> = {
  'same-cue-different-target': 'Same question, different answers',
  'same-target-different-cue': 'Different questions, same answer',
  lookalike: 'Look alike on both sides',
  'near-duplicate': 'Near duplicate',
}

/** A 0..1 similarity as a whole percentage, or "n/a" when the audit could not measure it. */
export function similarityLabel(value: number | null): string {
  return value === null ? 'n/a' : `${Math.round(value * 100)}%`
}

/**
 * The evidence line for a pair. The three verdicts say three different things, and the interfering
 * one carries both failure rates so the learner can see what "more often" means.
 */
export function evidenceLine(evidence: Evidence): string {
  if (evidence.verdict === 'interfering') {
    return `Fails ${similarityLabel(evidence.exposedFailRate)} right after the other card versus ${similarityLabel(evidence.otherFailRate)} otherwise.`
  }
  if (evidence.verdict === 'no-signal') {
    return 'Review history shows no extra failures after the lookalike.'
  }
  return 'Not enough review history yet.'
}
