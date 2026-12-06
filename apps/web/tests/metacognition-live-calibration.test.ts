/**
 * @file metacognition-live-calibration.test.ts
 * @description SSR tests for the calibration panel built from the learner's review log
 * (spec 46.02 MTC-203 acceptance and MTC-206 wiring).
 */

import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MetacognitiveCalibrationLivePanel } from '../src/ui/MetacognitiveCalibrationLivePanel'
import { MIN_CALIBRATION_TRIALS, TrialMetacognitiveRecord } from '@learning-hub/core/metacognition'
import { evaluateMetacognitiveCalibrationProfile } from '@learning-hub/core/metacognition/hypercorrection-engine.schema'


const confidentMiss: TrialMetacognitiveRecord = {
  itemId: 'crucible_thermal_equilibrium',
  selectedOptionId: 'opt_metal_temp',
  isCorrect: false,
  prospectiveJOL: 0.9,
  retrospectiveConfidence: 0.9,
  responseLatencyMs: 1200,
  epistemicSurpriseScore: 0.9,
  isHypercorrectionCandidate: true,
  detectedIllusion: 'intuitive_physics_bias',
}

const correct: TrialMetacognitiveRecord = {
  itemId: 'crucible_conjunction_fallacy',
  selectedOptionId: 'opt_linda_teller',
  isCorrect: true,
  prospectiveJOL: 0.8,
  retrospectiveConfidence: 0.8,
  responseLatencyMs: 1500,
  epistemicSurpriseScore: 0,
  isHypercorrectionCandidate: false,
}

/** React separates adjacent text nodes with `<!-- -->`; compare against the visible text. */
function visibleText(html: string): string {
  return html.replace(/<!-- -->/g, '')
}

describe('MetacognitiveCalibrationLivePanel', () => {
  it('reads as a load in progress before the review log answers', () => {
    const html = renderToString(
      React.createElement(MetacognitiveCalibrationLivePanel, {
        state: { kind: 'loading' },
      }),
    )
    expect(html).toContain('Reading your review log')
    expect(html).not.toContain('Calibration index')
  })

  it('shows the failure instead of a score when the review log cannot be read', () => {
    const html = renderToString(
      React.createElement(MetacognitiveCalibrationLivePanel, {
        state: { kind: 'error', message: 'Not signed in' },
      }),
    )
    expect(html).toContain('role="alert"')
    expect(html).toContain('Not signed in')
    expect(html).not.toContain('Calibration index')
  })

  it('shows a not-enough-data state and no score below the sample floor', () => {
    const profile = evaluateMetacognitiveCalibrationProfile([correct])
    const html = renderToString(
      React.createElement(MetacognitiveCalibrationLivePanel, {
        state: { kind: 'ready', profile, sampleSize: 1, drillCount: 0 },
      }),
    )
    expect(html).toContain('Not enough data yet')
    expect(visibleText(html)).toContain(`1 of ${MIN_CALIBRATION_TRIALS} reviews`)
    expect(html).not.toContain('Calibration index')
    // The evaluator would report a number here; the panel must not print it.
    expect(html).not.toContain(`${profile.metacognitiveCalibrationIndex} / 100`)
  })

  it('shows the profile and the confident-miss drill count at or above the floor', () => {
    const trials = [confidentMiss, correct, correct, confidentMiss]
    const profile = evaluateMetacognitiveCalibrationProfile(trials)
    const html = renderToString(
      React.createElement(MetacognitiveCalibrationLivePanel, {
        state: { kind: 'ready', profile, sampleSize: trials.length, drillCount: 2 },
      }),
    )
    expect(html).toContain('Calibration index')
    expect(html).toContain(`${profile.metacognitiveCalibrationIndex}`)
    expect(visibleText(html)).toContain('4 reviews')
    expect(visibleText(html)).toContain('2 confident misses waiting for a correction drill')
    expect(html).not.toContain('Not enough data yet')
  })

  it('names the status the evaluator reported', () => {
    const trials = [confidentMiss, correct, correct, confidentMiss]
    const profile = evaluateMetacognitiveCalibrationProfile(trials)
    const html = renderToString(
      React.createElement(MetacognitiveCalibrationLivePanel, {
        state: { kind: 'ready', profile, sampleSize: trials.length, drillCount: 0 },
      }),
    )
    expect(profile.status).toBe('severe_fluency_illusion')
    expect(html).toContain('Severe fluency illusion')
  })
})
