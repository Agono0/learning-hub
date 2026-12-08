/**
 * A translator is an object, not a function.
 *
 * `useAppTranslator()` returns a Translator: a component calls `t.t(key)`. A component that keeps
 * `const t = useAppTranslator()` and then calls `t(key)` throws `TypeError: t is not a function` the
 * first time it renders, and the whole surface mounts nothing - not an error message, not a partial
 * page, an empty box where the component should be. The type checker catches this where it is run
 * (TS2349), but a page can go out with the error because nothing renders it in a test.
 *
 * These two are the ui components that had it. Both are rendered here in Arabic, so the assertion is
 * the Arabic accessible name: a component that throws fails the render, and a component that mounted
 * with an unresolved key would show `l7.leitner.boxes.aria` instead.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { en as reviewEn } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow'
import { ar as reviewAr } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow.ar'
import { en as metacogEn } from '@learning-hub/core/i18n/catalogs/lanes/a11-metacognition'
import { ar as metacogAr } from '@learning-hub/core/i18n/catalogs/lanes/a11-metacognition.ar'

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

import { LeitnerProgression } from '../../src/ui/LeitnerBox'
import { MetacognitiveCalibrationLivePanel } from '../../src/ui/MetacognitiveCalibrationLivePanel'

const boxes = [1, 2, 3, 4, 5].map((level) => ({
  level,
  title: `Box ${level}`,
  count: level === 1 ? 4 : 0,
  dueCount: level === 1 ? 2 : 0,
  interval: `${level} days`,
}))

beforeEach(() => {
  cleanup()
  catalogs.ar = { ...reviewAr, ...metacogAr }
  catalogs.en = { ...reviewEn, ...metacogEn }
})
afterEach(() => cleanup())

describe('components that take the translator object', () => {
  it('renders the Leitner progression and names its box strip in Arabic', () => {
    render(<LeitnerProgression boxes={boxes} />)

    const strip = screen.getByRole('group', { name: /صناديق/ })
    expect(strip.getAttribute('aria-label')).not.toContain('l7.leitner.boxes.aria')
  })

  it('renders the live calibration panel and names its section in Arabic', () => {
    render(<MetacognitiveCalibrationLivePanel state={{ kind: 'loading' }} />)

    const section = screen.getByRole('region', { name: /المعايرة/ })
    expect(section.getAttribute('aria-label')).not.toContain('a11.calibration.live.aria')
  })
})
