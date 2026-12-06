/**
 * The calibration card's guidance paragraph is Arabic on an Arabic page (#3351, #4008).
 *
 * The paragraph is the one thing in that card that comes from core: `evaluateMetacognitiveProfile`
 * chose an English sentence and the card printed it, so an Arabic review page showed an English
 * paragraph inside an Arabic callout. The card now renders `report.guidanceKey` through the
 * `a11-metacognition` lane.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createAppTranslator } from '@/lib/app-translator'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/a11-metacognition'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/a11-metacognition.ar'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () =>
    createAppTranslator('ar', 'auto', { catalogs: { ar: laneAr, en: laneEn } }),
}))
vi.mock('@/platform/haptics', () => ({
  hapticLight: () => undefined,
  hapticMedium: () => undefined,
  hapticWarning: () => undefined,
}))

import { MetacognitiveCalibrationCard } from '../../src/ui/MetacognitiveCalibrationCard'

const plain = (text: string): string => text.replace(/[\u2066-\u2069\u200e\u200f]/g, '')

beforeEach(() => cleanup())
afterEach(() => cleanup())

describe('the calibration card in Arabic', () => {
  it('shows the Arabic guidance, not the English sentence core assembles', () => {
    render(
      <MetacognitiveCalibrationCard
        initialJudgments={[
          { cardId: 1, confidence: 0.95, outcome: 0 },
          { cardId: 2, confidence: 0.95, outcome: 0 },
          { cardId: 3, confidence: 0.95, outcome: 0 },
          { cardId: 4, confidence: 0.95, outcome: 1 },
        ]}
      />,
    )

    const text = plain(document.body.textContent ?? '')
    expect(text).toContain('رُصد وهم طلاقة واضح')
    expect(text).not.toContain('Significant fluency illusion detected')
    // A raw key on screen means the lane never resolved.
    expect(text).not.toContain('mtc.calib.guidance')
  })
})
