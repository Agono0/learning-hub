/**
 * The real calibration tab (spec 46.02 MTC-206). Every state is rendered without a query client, so
 * the empty state in particular is pinned: an empty history must never read as a perfect score.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { type MetacognitiveCalibrationProfile } from '@learning-hub/core/metacognition/hypercorrection-engine'
import {
  hasCalibrationEvidence,
  MetacognitionRealDataView,
  statusLabelKey,
  type MetacognitionRealData,
} from '../src/components/MetacognitionRealDataPanel'
import { createTranslator } from '@learning-hub/core/i18n/index'
const en = createTranslator('en').t

function profile(
  overrides: Partial<MetacognitiveCalibrationProfile> = {},
): MetacognitiveCalibrationProfile {
  return {
    sampleSize: 12,
    overallAccuracy: 0.71,
    meanConfidence: 0.79,
    brierScore: 0.19,
    murphyDecomposition: {
      overallBrier: 0.19,
      reliability: 0.02,
      resolution: 0.05,
      uncertainty: 0.22,
    },
    goodmanKruskalGamma: 0.42,
    absoluteOverconfidenceBias: 0.08,
    calibrationBins: [],
    hypercorrectionOpportunityRate: 0.5,
    hypercorrectionCount: 2,
    metacognitiveCalibrationIndex: 84,
    status: 'mild_overconfidence',
    dominantCognitiveIllusion: null,
    recommendations: [],
    ...overrides,
  }
}

function ready(overrides: Partial<MetacognitionRealData> = {}): MetacognitionRealData {
  return {
    ok: true,
    profile: profile(),
    crucibleDrillIds: [7, 9],
    cruciblePreviews: [
      { id: 7, type: 'basic', content: 'What does the Raft leader commit first?' },
      { id: 9, type: 'cloze', content: 'Paxos phase two is called {{accept}}.' },
    ],
    sampleSize: 12,
    ...overrides,
  }
}

describe('MetacognitionRealDataView', () => {
  it('shows a loading state with an accessible label', () => {
    const html = renderToString(
      React.createElement(MetacognitionRealDataView, { state: { kind: 'loading' } }),
    )
    expect(html).toContain('Loading your calibration')
    expect(html).toContain('role="status"')
  })

  it('shows an error without pretending the page is empty', () => {
    const html = renderToString(
      React.createElement(MetacognitionRealDataView, { state: { kind: 'error' } }),
    )
    expect(html).toContain(en('mtc.realData.error'))
    expect(html).not.toContain('No reviews yet')
  })

  it('shows no data, not a perfect score, when there is no review history', () => {
    const html = renderToString(
      React.createElement(MetacognitionRealDataView, {
        state: {
          kind: 'ready',
          data: ready({
            sampleSize: 0,
            profile: profile({
              sampleSize: 0,
              metacognitiveCalibrationIndex: 0,
              status: 'no_evidence',
            }),
            crucibleDrillIds: [],
            cruciblePreviews: [],
          }),
        },
      }),
    )
    expect(html).toContain('No reviews yet')
    expect(html).not.toContain('/ 100')
    expect(html).not.toContain('No evidence yet')
  })

  it('shows the index, the status and the confident-miss drills from the route', () => {
    const html = renderToString(
      React.createElement(MetacognitionRealDataView, { state: { kind: 'ready', data: ready() } }),
    )
    expect(html).toContain('84 / 100')
    expect(html).toContain('Mildly overconfident')
    expect(html).toContain('Based on 12 reviews.')
    expect(html).toContain('0.08')
    expect(html).toContain('0.42')
    expect(html).toContain('What does the Raft leader commit first?')
    expect(html).toContain('Paxos phase two is called')
  })

  it('says so when there are no confident misses, rather than showing an empty list', () => {
    const html = renderToString(
      React.createElement(MetacognitionRealDataView, {
        state: {
          kind: 'ready',
          data: ready({ crucibleDrillIds: [], cruciblePreviews: [] }),
        },
      }),
    )
    expect(html).toContain(en('mtc.realData.drills.empty'))
    expect(html).not.toContain('<ul')
  })

  it('renders in Arabic, right to left', () => {
    const html = renderToString(
      React.createElement(MetacognitionRealDataView, {
        state: { kind: 'ready', data: ready() },
        locale: 'ar',
      }),
    )
    expect(html).toContain('dir="rtl"')
    expect(html).toContain('معايرتك من مراجعاتك أنت')
    expect(html).not.toContain('Your calibration, from your own reviews')
  })
})

describe('hasCalibrationEvidence', () => {
  it('needs reviews, not just a profile object', () => {
    expect(hasCalibrationEvidence(ready())).toBe(true)
    expect(hasCalibrationEvidence(ready({ sampleSize: 0 }))).toBe(false)
    expect(hasCalibrationEvidence(ready({ profile: profile({ status: 'no_evidence' }) }))).toBe(
      false,
    )
  })
})

describe('statusLabelKey', () => {
  it('maps every route status to a catalog key', () => {
    expect(statusLabelKey('expertly_calibrated')).toBe('mtc.realData.status.expertly_calibrated')
    expect(statusLabelKey('severe_fluency_illusion')).toBe(
      'mtc.realData.status.severe_fluency_illusion',
    )
  })
})
