/**
 * SRL deck export (MTC-106).
 *
 * The studio used to build these two cards inline, so nothing could test the multiplier or
 * the ids without rendering the page. This module is the one place that turns a challenge
 * and a maturity index into the export, and it clamps the multiplier to the range the spec
 * allows instead of trusting the index to stay inside 0..1.
 */
import { type FSRSRegulatoryCard, type SRLChallengeScenario } from '@learning-hub/core/srl/self-regulated-learning-engine'

/** The highest stability multiplier an export may recommend (MTC-106 rule 1). */
export const SRL_STABILITY_MULTIPLIER_CEILING = 1.75

/**
 * `1.0 + 0.75 * maturity`, clamped to 1.0..1.75.
 *
 * A NaN or negative index would otherwise recommend an impossible multiplier to the
 * learner, and a maturity above 1 would push past the ceiling the spec names.
 */
export function srlStabilityMultiplier(maturityIndex: number): number {
  const safe = Number.isFinite(maturityIndex) ? maturityIndex : 0
  const raw = 1 + 0.75 * safe
  return Math.min(SRL_STABILITY_MULTIPLIER_CEILING, Math.max(1, raw))
}

/** Deterministic card id for one phase of one challenge. */
export function srlRegulatoryCardId(
  challengeId: string,
  phase: 'forethought' | 'self_reflection',
): string {
  return `fsrs_srl_${challengeId}_${phase}`
}

/**
 * Builds the two regulatory cards the deck tab exports: one forethought card and one
 * self-reflection card, both carrying the same recommended multiplier.
 */
export function buildSrlRegulatoryCards(
  challenge: SRLChallengeScenario,
  goalStatement: string,
  maturityIndex: number,
): FSRSRegulatoryCard[] {
  const multiplier = srlStabilityMultiplier(maturityIndex)
  return [
    {
      id: srlRegulatoryCardId(challenge.id, 'forethought'),
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      forethoughtPrompt: `[Zimmerman Forethought: ${challenge.title}]\nStrategic Heuristic: ${challenge.expertForethoughtHeuristic}\nTarget Goal: ${goalStatement}`,
      volitionalTacticRule:
        'Before executing complex proofs or code, specify COPES conditions, operations, and objective standards.',
      attributionCalibrationInsight:
        'Mastery approach goal orientations buffer against premature cognitive defeat.',
      zimmermanCyclePhase: 'forethought',
      recommendedStabilityMultiplier: multiplier,
    },
    {
      id: srlRegulatoryCardId(challenge.id, 'self_reflection'),
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      forethoughtPrompt: `[Zimmerman Self-Reflection: ${challenge.title}]\nReflection Prompt: ${challenge.expertSelfReflectionPrompt}`,
      volitionalTacticRule:
        'Weiner (1986): Always attribute impasses to internal, controllable factors (strategy adaptation, specific tactical effort).',
      attributionCalibrationInsight:
        'Externalizing failure as bad luck or innate lack of genius destroys self-regulatory agency.',
      zimmermanCyclePhase: 'self_reflection',
      recommendedStabilityMultiplier: multiplier,
    },
  ]
}

/** The JSON the Copy deck button writes (MTC-106). */
export function srlDeckJson(cards: readonly FSRSRegulatoryCard[]): string {
  return JSON.stringify(cards, null, 2)
}

/**
 * Writes the deck JSON through the caller's clipboard writer and reports whether it
 * landed, so the studio can tell the learner the truth instead of always saying copied.
 * The writer is passed in because `navigator.clipboard` does not exist in the test
 * environment and a denied permission must be an ordinary `false`, not a crash.
 */
export async function copySrlDeck(
  writeText: (text: string) => Promise<void>,
  cards: readonly FSRSRegulatoryCard[],
): Promise<{ ok: boolean; text: string }> {
  const text = srlDeckJson(cards)
  try {
    await writeText(text)
    return { ok: true, text }
  } catch {
    return { ok: false, text }
  }
}
