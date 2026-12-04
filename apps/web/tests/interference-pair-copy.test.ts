/**
 * RPR-103: the words on an interference pair. The four kind labels, the "n/a" for a similarity the
 * audit could not measure, and the three distinct evidence lines.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Evidence } from '@learning-hub/core/interference'
import { evidenceLine, PAIR_KIND_LABEL, similarityLabel } from '../src/lib/interference-pair-copy'

const evidence = (over: Partial<Evidence>): Evidence => ({
  exposedReviews: 10,
  exposedFails: 6,
  otherReviews: 10,
  otherFails: 2,
  exposedFailRate: 0.6,
  otherFailRate: 0.2,
  lift: 0.4,
  liftLow: 0.1,
  liftHigh: 0.7,
  verdict: 'interfering',
  ...over,
})

describe('PAIR_KIND_LABEL', () => {
  it('maps all four kinds to their exact labels', () => {
    expect(PAIR_KIND_LABEL).toEqual({
      'same-cue-different-target': 'Same question, different answers',
      'same-target-different-cue': 'Different questions, same answer',
      lookalike: 'Look alike on both sides',
      'near-duplicate': 'Near duplicate',
    })
    expect(Object.keys(PAIR_KIND_LABEL)).toHaveLength(4)
  })
})

describe('similarityLabel', () => {
  it('shows "n/a" for a null similarity and a percentage otherwise', () => {
    expect(similarityLabel(null)).toBe('n/a')
    expect(similarityLabel(0.734)).toBe('73%')
    expect(similarityLabel(0)).toBe('0%')
    expect(similarityLabel(1)).toBe('100%')
  })
})

describe('evidenceLine', () => {
  it('produces three distinct lines for the three verdicts', () => {
    const lines = [
      evidenceLine(evidence({ verdict: 'interfering' })),
      evidenceLine(evidence({ verdict: 'no-signal' })),
      evidenceLine(evidence({ verdict: 'insufficient' })),
    ]
    expect(new Set(lines).size).toBe(3)
    expect(lines[1]).toBe('Review history shows no extra failures after the lookalike.')
    expect(lines[2]).toBe('Not enough review history yet.')
  })

  it('names both failure rates for an interfering pair', () => {
    expect(evidenceLine(evidence({ verdict: 'interfering' }))).toBe(
      'Fails 60% right after the other card versus 20% otherwise.',
    )
  })

  it('says "n/a" rather than 0% when a rate was never measured', () => {
    expect(
      evidenceLine(
        evidence({ verdict: 'interfering', exposedFailRate: null, otherFailRate: null }),
      ),
    ).toBe('Fails n/a right after the other card versus n/a otherwise.')
  })
})

describe('the interference page uses the pair copy module', () => {
  const page = readFileSync(join(__dirname, '../app/interference/page.tsx'), 'utf8')

  it('labels kinds and similarities from the module and renders one evidence line', () => {
    expect(page).toContain('pairKindLabel(p.kind, t)')
    expect(page).toContain('similarityLabel(p.cueSimilarity, t)')
    expect(page).toContain('evidenceLine(p.evidence, t)')
    expect(page).not.toContain('const KIND: Record<PairReport')
    expect(page).not.toContain('const pct =')
  })
})
