import { describe, expect, it } from 'vitest'
import { assessDebateVerdict, evaluateLakatosMove, respondAsProtege } from '../src/dialectic'

describe('dialectic feedback as structured data', () => {
  it('verdict: codes mirror the prose the server still returns', () => {
    const none = assessDebateVerdict('x', ['alpha', 'beta'])
    expect(none.feedbackCodes).toEqual(['state_conditions', 'consider_also', 'add_justification'])
    expect(none.feedback).toContain('Consider also: alpha, beta.')
    const good = assessDebateVerdict(
      'When alpha holds the thesis wins, but if beta holds the antithesis wins because the evidence about each differs in kind and in scale for every learner.',
      ['alpha', 'beta'],
    )
    expect(good.feedbackCodes).toEqual([])
    expect(good.feedback).toContain('a conditional, well-grounded synthesis')
  })

  it('protege: each reply carries its code and the concept it asks about', () => {
    const gap = respondAsProtege('short', 'Case', ['first idea', 'second idea'])
    expect(gap.replyCode).toBe('unsure_about_concept')
    expect(gap.replyConcept).toBe('first idea')
    const words = Array.from({ length: 34 }, () => 'word').join(' ')
    const ok = respondAsProtege(`${words} first idea second idea`, 'Case', [
      'first idea',
      'second idea',
    ])
    expect(ok.replyCode).toBe('understood')
    expect(ok.replyConcept).toBeUndefined()
    expect(respondAsProtege('a b c', 'Case', []).replyCode).toBe('walk_through')
  })

  it('lakatos: every tactic and the too-brief path has a code', () => {
    const long =
      'provided that the underlying premise holds except unless by strict definition legitimate true'
    expect(evaluateLakatosMove('c', 'x', 'lemma_incorporation', 'short').feedbackCode).toBe(
      'too_brief',
    )
    expect(evaluateLakatosMove('c', 'x', 'lemma_incorporation', long).feedbackCode).toBe(
      'lemma_strong',
    )
    expect(evaluateLakatosMove('c', 'x', 'exception_incorporation', long).feedbackCode).toBe(
      'exception_strong',
    )
    expect(evaluateLakatosMove('c', 'x', 'monster_barring', long).feedbackCode).toBe(
      'monster_strong',
    )
    const plain = 'a perfectly ordinary refinement with enough words to pass the brevity gate'
    expect(evaluateLakatosMove('c', 'x', 'lemma_incorporation', plain).feedbackCode).toBe(
      'lemma_weak',
    )
    expect(evaluateLakatosMove('c', 'x', 'exception_incorporation', plain).feedbackCode).toBe(
      'exception_weak',
    )
    expect(evaluateLakatosMove('c', 'x', 'monster_barring', plain).feedbackCode).toBe(
      'monster_weak',
    )
    expect(evaluateLakatosMove('c', 'x', 'heuristic_surrender', plain).feedbackCode).toBe(
      'surrender',
    )
  })
})
