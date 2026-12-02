import { describe, expect, it } from 'vitest'
import { InformationGapSession } from '../src/curiosity/information-gap-engine'

const MYSTERY = 'quantum_delayed_choice_eraser'
const CLUE_A = 'clue_entangled_downconversion'
const CLUE_B = 'clue_delayed_erasure_mechanism'

describe('44.9 curiosity sessions: a repeated clue reveal is a no-op', () => {
  it('does not narrow the gap twice when the same clue is revealed again', () => {
    const once = new InformationGapSession(MYSTERY)
    once.revealClue(CLUE_A)

    const twice = new InformationGapSession(MYSTERY)
    twice.revealClue(CLUE_A)
    const repeated = twice.revealClue(CLUE_A)

    expect(repeated.newPerceivedKnowledge).toBe(once.getMetrics().priorKnowledgeLevel)
    expect(twice.getMetrics().cluesRevealedCount).toBe(1)
    expect(twice.getMetrics().memoryFacilitationMultiplier).toBe(
      once.getMetrics().memoryFacilitationMultiplier,
    )
  })

  it('still accumulates two distinct clues', () => {
    const session = new InformationGapSession(MYSTERY)
    session.revealClue(CLUE_A)
    session.revealClue(CLUE_B)

    expect(session.getMetrics().cluesRevealedCount).toBe(2)
    expect(session.getMetrics().priorKnowledgeLevel).toBeGreaterThan(0.25)
  })
})
