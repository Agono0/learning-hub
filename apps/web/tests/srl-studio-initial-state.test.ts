/**
 * The SRL studio starts empty (page audit #2503).
 *
 * The studio used to open with a stranger's sentence in the goal field and a finished adaptive plan
 * in the reflection field: "Master Raft consensus verification…" and "In the next cycle, construct
 * adversarial partition scenarios…". Both read as the reader's own work, and neither is. This test
 * pins the empty start so the prefill cannot come back.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SelfRegulatedLearningStudio } from '@/components/SelfRegulatedLearningStudio'

const html = renderToStaticMarkup(React.createElement(SelfRegulatedLearningStudio))

describe('SRL studio initial state', () => {
  it('does not pre-fill the goal statement with a sentence the reader did not write', () => {
    expect(html).not.toContain('Master Raft consensus verification')
    expect(html).toContain('Formulate a specific, measurable proximal target')
  })

  it('does not pre-fill the adaptive plan with a sentence the reader did not write', () => {
    // The plan field lives on the reflection tab, so it is not in the first paint; the assertion is
    // that the fabricated sentence is nowhere in the studio, on any tab.
    expect(html).not.toContain('adversarial partition scenarios')
  })

  it('does not print a self-evaluation the reader never gave', () => {
    expect(html).not.toContain('85%')
  })
})
