import { describe, it, expect } from 'vitest'
import {
  CANONICAL_SCIENTIFIC_DEBATES,
  CERArgumentSubmissionSchema,
  evaluateCERArgument,
  type CERArgumentSubmission,
} from '../src/argumentation/cer-engine'

/**
 * CER rigor regressions for the spec items this cycle closed:
 * DIA-914 (the TAP ladder must never fall when a rebuttal is added),
 * DIA-902 (the evidence synthesis is scored), and
 * DIA-903 (genuine evidence only counts when it supports the chosen claim).
 */

const debate = CANONICAL_SCIENTIFIC_DEBATES[0]! // AMOC tipping

const REBUTTAL_LONG =
  'Opponents cite the RAPID-MOCHA array as evidence of stability; however, 18 years of moorings cannot separate multi-decadal variability from a centennial deceleration, because the record is shorter than the phenomenon it is meant to resolve.'

function base(overrides: Partial<CERArgumentSubmission> = {}): CERArgumentSubmission {
  return {
    debateId: debate.id,
    selectedClaimId: 'claim-amoc-tipping-near',
    claimStatement:
      'The AMOC has crossed early-warning tipping thresholds and is on course for shutdown this century.',
    selectedEvidenceIds: ['ev-amoc-sst-autocorr'],
    userEvidenceSynthesis:
      'Subpolar sea surface temperatures show rising variance and lag-1 autocorrelation, which is the statistical fingerprint of a system losing resilience before a fold bifurcation.',
    selectedPrincipleIds: [],
    userReasoningStatement:
      'Freshening lowers surface density, so deep convection slows and the salt-advection feedback runs away.',
    ...overrides,
  }
}

describe('TAP ladder monotonicity (DIA-914)', () => {
  it('does not drop below level 2 when a rebuttal is added without a warrant', () => {
    const withoutRebuttal = evaluateCERArgument(debate, base())
    const withRebuttal = evaluateCERArgument(debate, base({ userRebuttalStatement: REBUTTAL_LONG }))

    expect(withoutRebuttal.tapLevel).toBe(2)
    expect(withRebuttal.tapLevel).toBe(2)
    expect(withRebuttal.tapLevel).toBeGreaterThanOrEqual(withoutRebuttal.tapLevel)
  })

  it('keeps level 3 for a short rebuttal that carries a warrant', () => {
    const result = evaluateCERArgument(
      debate,
      base({
        selectedPrincipleIds: ['princ-salt-advection'],
        userRebuttalStatement: 'The mooring record is too short to rule out a trend.',
      }),
    )
    expect(result.tapLevel).toBe(3)
  })

  it('reaches level 4 with one genuine pick and level 5 with three', () => {
    const one = evaluateCERArgument(
      debate,
      base({
        selectedPrincipleIds: ['princ-salt-advection'],
        userRebuttalStatement: REBUTTAL_LONG,
      }),
    )
    const three = evaluateCERArgument(
      debate,
      base({
        selectedEvidenceIds: [
          'ev-amoc-sst-autocorr',
          'ev-amoc-paleo-glacier',
          'ev-amoc-cmip6-bias',
        ],
        selectedPrincipleIds: ['princ-salt-advection'],
        userRebuttalStatement: REBUTTAL_LONG,
      }),
    )
    expect(one.tapLevel).toBe(4)
    expect(three.tapLevel).toBe(5)
  })

  it('stays at level 1 with no genuine evidence, rebuttal or not', () => {
    const result = evaluateCERArgument(
      debate,
      base({
        selectedEvidenceIds: ['ev-amoc-anecdotal-storm'],
        selectedPrincipleIds: ['princ-salt-advection'],
        userRebuttalStatement: REBUTTAL_LONG,
      }),
    )
    expect(result.tapLevel).toBe(1)
  })
})

describe('evidence synthesis is scored (DIA-902)', () => {
  it('scores a substantive synthesis above a thin one', () => {
    const thin = evaluateCERArgument(debate, base({ userEvidenceSynthesis: 'The data show it.' }))
    const full = evaluateCERArgument(debate, base())

    expect(full.eqi).toBeGreaterThan(thin.eqi)
    expect(full.ers).toBeGreaterThanOrEqual(thin.ers)
    expect(thin.vulnerabilities).toContain(
      'Evidence synthesis is too thin to say what the cited data show or why they matter.',
    )
    expect(
      full.epistemicStrengths.some((s) => s.startsWith('Evidence synthesis explains what')),
    ).toBe(true)
  })

  it('requires the synthesis at the schema boundary', () => {
    const parsed = CERArgumentSubmissionSchema.safeParse({
      ...base(),
      userEvidenceSynthesis: 'short',
    })
    expect(parsed.success).toBe(false)
  })
})

describe('genuine evidence must support the chosen claim (DIA-903)', () => {
  it('reports full side fit when every pick supports the claim', () => {
    const result = evaluateCERArgument(
      debate,
      base({ selectedEvidenceIds: ['ev-amoc-sst-autocorr', 'ev-amoc-paleo-glacier'] }),
    )
    expect(result.evidenceSideFit).toBe(100)
  })

  it('flags an argument whose only genuine evidence supports the opposing claim', () => {
    const result = evaluateCERArgument(
      debate,
      base({ selectedEvidenceIds: ['ev-amoc-rapid-array'] }),
    )
    expect(result.evidenceSideFit).toBe(0)
    expect(result.vulnerabilities).toContain(
      'Every genuine item you cited supports the opposing claim, so the evidence does not support the position you argue.',
    )
  })

  it('scores off-side evidence lower than on-side evidence of the same reliability', () => {
    const onSide = evaluateCERArgument(
      debate,
      base({ selectedEvidenceIds: ['ev-amoc-sst-autocorr'] }),
    )
    const offSide = evaluateCERArgument(
      debate,
      base({ selectedEvidenceIds: ['ev-amoc-rapid-array'] }),
    )
    expect(onSide.eqi).toBeGreaterThan(offSide.eqi)
  })

  it('reports the share of off-side picks in the vulnerability text', () => {
    const result = evaluateCERArgument(
      debate,
      base({ selectedEvidenceIds: ['ev-amoc-sst-autocorr', 'ev-amoc-rapid-array'] }),
    )
    expect(result.evidenceSideFit).toBe(50)
    expect(result.vulnerabilities).toContain(
      '1 of the genuine items you cited support the opposing claim.',
    )
  })
})
