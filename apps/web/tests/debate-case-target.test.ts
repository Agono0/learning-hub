/**
 * DBA-101 rule 3, /debate: a ruling written in the studio is filed against the case the studio is
 * judging. The page used to discard the case slug it was handed and submit against whichever debate
 * happened to be open, and to drop the ruling silently when none was open.
 *
 * A stored debate row carries no case slug, so the case is recovered from the topic the two share;
 * a case with no stored debate resolves to null and the caller opens one with `start_case`.
 */
import { describe, expect, it } from 'vitest'
import { caseTopicFor, resolveCaseDebateId } from '../src/lib/debate-case-target'

const cases = [
  { slug: 'ai-alignment-orthogonality', topic: 'The Orthogonality Thesis' },
  { slug: 'free-will-compatibilism', topic: 'Compatibilism and Moral Responsibility' },
]
const debates = [
  { id: 41, topic: 'The Orthogonality Thesis' },
  { id: 42, topic: 'Compatibilism and Moral Responsibility' },
]

describe('resolveCaseDebateId', () => {
  it('returns the debate for the case that was judged, not the one that is open', () => {
    expect(
      resolveCaseDebateId({
        slug: 'free-will-compatibilism',
        cases,
        debates,
        openDebateId: 41,
        openCaseSlug: 'ai-alignment-orthogonality',
      }),
    ).toBe(42)
  })

  it('returns null for a case with no stored debate, so the caller opens one', () => {
    expect(
      resolveCaseDebateId({
        slug: 'free-will-compatibilism',
        cases,
        debates: [{ id: 41, topic: 'The Orthogonality Thesis' }],
        openDebateId: 41,
        openCaseSlug: 'ai-alignment-orthogonality',
      }),
    ).toBeNull()
  })

  it('keeps the open debate when it is the case being judged', () => {
    expect(
      resolveCaseDebateId({
        slug: 'ai-alignment-orthogonality',
        cases,
        debates: [],
        openDebateId: 7,
        openCaseSlug: 'ai-alignment-orthogonality',
      }),
    ).toBe(7)
  })

  it('never guesses for a slug that is not in the library', () => {
    expect(caseTopicFor('not-a-case', cases)).toBeNull()
    expect(
      resolveCaseDebateId({
        slug: 'not-a-case',
        cases,
        debates,
        openDebateId: 41,
        openCaseSlug: 'ai-alignment-orthogonality',
      }),
    ).toBeNull()
  })
})
