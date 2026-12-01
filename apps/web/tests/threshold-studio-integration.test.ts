import { describe, it, expect } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { ThresholdLiminalHUD } from '../src/ui/ThresholdLiminalHUD'
import { ThresholdStudio } from '../src/components/ThresholdStudio'

describe('Threshold Concepts & Liminal Space Navigation Integration', () => {
  it('renders the oscillation index computed from the attempt history', () => {
    const html = renderToString(React.createElement(ThresholdStudio))
    // Seeded attempts are |80-40| and |90-85|, so the mean gap drift is (40-5)/100 = 0.35.
    expect(html).toContain('Oscillation index')
    expect(html).toContain('0.35')
    expect(html).toContain('Drifting')
  })

  it('renders ThresholdLiminalHUD correctly via SSR without runtime error', () => {
    const html = renderToString(
      React.createElement(ThresholdLiminalHUD, {
        phase: 'POST_LIMINAL_TRANSFORMED',
        fluencyScore: 100,
        mimicryRiskScore: 0,
        oscillationStability: 90,
        unlockedDownstreamCount: 4,
        canCrossPortal: true,
        remediationSummary:
          'Portal crossed: Troublesome knowledge transformed into irreversible intuitive schema.',
      }),
    )

    expect(html).toContain('Meyer &amp; Land (2003, 2005) Pedagogical Gateways')
    expect(html).toContain('PORTAL CROSSED (POST-LIMINAL)')
    expect(html).toContain('100%')
    expect(html).toContain('0%')
    expect(html).toContain('90%')
    expect(html).toContain('4 Unlocked')
  })
})
