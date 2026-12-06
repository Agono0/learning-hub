/**
 * The calibration card is Arabic on an Arabic page (#3351, #4008).
 *
 * Two things were wrong. Core assembled the guidance sentence in English and the card printed it,
 * so an Arabic review page showed an English paragraph inside an Arabic callout. And the card had
 * no translator at all: its headings, tiles and drill were English literals in the component.
 *
 * The second case is the one that keeps the first honest: a translator that carries no key for this
 * lane must still print the sentence core wrote, not a raw key.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/a11-metacognition'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/a11-metacognition.ar'

/** What the mocked translator carries for this render. A test sets it before rendering. */
const catalogs = vi.hoisted(() => ({
  ar: {} as Record<string, string>,
  en: {} as Record<string, string>,
}))

vi.mock('@/lib/use-app-translator', async () => {
  const { createAppTranslator } = await import('@/lib/app-translator')
  return {
    useAppTranslator: () =>
      createAppTranslator('ar', 'auto', { catalogs: { ar: catalogs.ar, en: catalogs.en } }),
  }
})
vi.mock('@/platform/haptics', () => ({
  hapticLight: () => undefined,
  hapticMedium: () => undefined,
  hapticWarning: () => undefined,
}))

import { MetacognitiveCalibrationCard } from '../../src/ui/MetacognitiveCalibrationCard'

/** Bidi isolates and marks the translator adds around values are not part of the sentence. */
const plain = (text: string): string => text.replace(/[\u2066-\u2069\u200e\u200f\u061c]/g, '')

/** Four confident judgments, three of them missed: core's fluency-illusion cohort. */
const judgements = [
  { confidence: 0.95, outcome: 0 as const },
  { confidence: 0.95, outcome: 0 as const },
  { confidence: 0.95, outcome: 0 as const },
  { confidence: 0.95, outcome: 1 as const },
]

const text = (): string => plain(document.body.textContent ?? '')

beforeEach(() => {
  cleanup()
  catalogs.ar = laneAr
  catalogs.en = laneEn
})
afterEach(() => cleanup())

describe('the calibration card in Arabic', () => {
  it('shows Arabic chrome and the Arabic guidance, not the English sentence core assembles', () => {
    render(<MetacognitiveCalibrationCard initialJudgments={judgements} />)

    const body = text()
    expect(body).toContain('رُصد وهم طلاقة واضح')
    expect(body).not.toContain('Significant fluency illusion detected')
    expect(body).toContain('استوديو المعايرة المعرفية')
    expect(body).toContain('درجة براير')
    expect(body).not.toContain('Metacognitive Calibration Studio')
    // A raw key on screen means the lane never resolved.
    expect(body).not.toContain('mtc.calib.')
  })

  it('falls back to the sentence core wrote when the translator carries no key for it', () => {
    catalogs.ar = {}
    catalogs.en = {}
    render(<MetacognitiveCalibrationCard initialJudgments={judgements} />)

    const body = text()
    expect(body).toContain('Significant fluency illusion detected')
    expect(body).not.toContain('mtc.calib.guidance')
  })
})
