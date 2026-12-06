import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'

import {
  MIN_CALIBRATION_SAMPLE,
  calibrationViewState,
  type MetacognitionResponse,
} from '../src/lib/metacognition-view'
import { CalibrationView } from '../src/components/MetacognitionCalibrationPanel'
import { evaluateMetacognitiveCalibrationProfile } from '@learning-hub/core/metacognition/hypercorrection-engine.schema'

const emptyProfile = evaluateMetacognitiveCalibrationProfile([])

function body(over: Partial<MetacognitionResponse> = {}): MetacognitionResponse {
  return {
    ok: true,
    profile: { ...emptyProfile, status: 'mild_overconfidence', sampleSize: 8 },
    crucibleDrillIds: [],
    cruciblePreviews: [],
    sampleSize: 8,
    ...over,
  }
}

describe('calibrationViewState', () => {
  it('shows the empty state for an empty history', () => {
    const s = calibrationViewState(body({ profile: emptyProfile, sampleSize: 0 }))
    expect(s).toEqual({ kind: 'empty', sampleSize: 0, min: MIN_CALIBRATION_SAMPLE })
  })

  it('shows the empty state below the minimum even when the status is not no_evidence', () => {
    const s = calibrationViewState(body({ sampleSize: MIN_CALIBRATION_SAMPLE - 1 }))
    expect(s.kind).toBe('empty')
  })

  it('shows the empty state when the engine reports no_evidence', () => {
    const s = calibrationViewState(body({ profile: { ...emptyProfile, status: 'no_evidence' } }))
    expect(s.kind).toBe('empty')
  })

  it('treats a missing or negative sample size as zero', () => {
    const s = calibrationViewState(body({ sampleSize: Number.NaN }))
    expect(s).toMatchObject({ kind: 'empty', sampleSize: 0 })
  })

  it('keeps crucibleDrillIds order and types a card with no preview as unknown', () => {
    const s = calibrationViewState(
      body({
        crucibleDrillIds: [9, 4, 7],
        cruciblePreviews: [
          { id: 4, type: 'basic' },
          { id: 9, type: 'cloze' },
        ],
      }),
    )
    expect(s.kind).toBe('ready')
    if (s.kind === 'ready') {
      expect(s.drill).toEqual([
        { id: 9, type: 'cloze' },
        { id: 4, type: 'basic' },
        { id: 7, type: 'unknown' },
      ])
    }
  })
})

describe('CalibrationView', () => {
  const en = createTranslator('en').t
  const ar = createTranslator('ar').t
  const render = (state: ReturnType<typeof calibrationViewState>, t: typeof en) =>
    renderToString(React.createElement(CalibrationView, { state, t }))

  it('renders the not-enough-data text with the counts and no score', () => {
    const html = render({ kind: 'empty', sampleSize: 2, min: 5 }, en)
    expect(html).toContain('Not enough data yet')
    expect(html).toContain('You have 2.')
  })

  it('renders the Arabic empty state', () => {
    const html = render({ kind: 'empty', sampleSize: 2, min: 5 }, ar)
    expect(html).toContain('لا توجد بيانات كافية بعد')
  })

  it('renders the drill cards for a ready state', () => {
    const state = calibrationViewState(
      body({ crucibleDrillIds: [3], cruciblePreviews: [{ id: 3, type: 'basic' }] }),
    )
    const html = render(state, en)
    expect(html).toContain('Card 3')
    expect(html).toContain('8 reviews used')
  })

  it('says there are no confident misses when the list is empty', () => {
    const html = render(calibrationViewState(body()), en)
    expect(html).toContain('No confident misses')
  })
})
