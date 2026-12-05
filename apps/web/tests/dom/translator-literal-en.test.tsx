/**
 * Five components handed the literal 'en' to the translator, so no prop and no stored language
 * could change them. Two are rendered here: ResultCard and WeightsLine took no locale at all, so
 * /courses/gradebook passed `locale` to the panels and the cards under them stayed English.
 * The other three (OnboardingWizard, CourseDependencyPanels, AuthoringLogSection) are a source
 * check, not a render: they mount behind a shell or a fetch, so this file reads their text.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { createTranslator, ensureCatalog } from '@learning-hub/core/i18n/index'
import { ResultCard } from '../../src/components/CourseResultPanel'
import { WeightsLine } from '../../src/components/CourseGradebookPanel'

const en = createTranslator('en').t
const ar = createTranslator('ar').t

function store(locale: string) {
  window.localStorage.setItem('language.locale', JSON.stringify(locale))
  window.localStorage.setItem('language.numerals', JSON.stringify('auto'))
}

beforeEach(async () => {
  cleanup()
  await ensureCatalog('ar')
})
afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

const result = {
  mark: 7,
  maximum: 10,
  band: null,
  releaseDate: null,
  passState: null,
  criteria: [],
  history: [],
  overallNote: null,
} as never
const view = { weights: '100', warning: null } as never

describe('ResultCard and WeightsLine follow the locale', () => {
  it('render the Arabic labels when the prop says Arabic', () => {
    store('en')
    const card = render(<ResultCard result={result} locale="ar" />).container.textContent ?? ''
    expect(card).toContain(ar('l9.result.mark'))
    expect(card).not.toContain(en('l9.result.mark'))
    cleanup()
    const line = render(<WeightsLine view={view} locale="ar" />).container.textContent ?? ''
    expect(line).toContain(ar('l9.gb.weights'))
    expect(line).not.toContain(en('l9.gb.weights'))
  })

  it('render the Arabic labels from the stored language when no prop is passed', () => {
    store('ar')
    expect(render(<ResultCard result={result} />).container.textContent ?? '').toContain(
      ar('l9.result.mark'),
    )
    cleanup()
    expect(render(<WeightsLine view={view} />).container.textContent ?? '').toContain(
      ar('l9.gb.weights'),
    )
  })

  it('still render English when the store says English', () => {
    store('en')
    expect(render(<ResultCard result={result} />).container.textContent ?? '').toContain(
      en('l9.result.mark'),
    )
  })
})

describe('source check: no literal locale reaches the translator', () => {
  const root = join(__dirname, '..', '..')
  const files = [
    'src/components/OnboardingWizard.tsx',
    'src/components/CourseDependencyPanels.tsx',
    'src/components/AuthoringLogPanel.tsx',
    'src/components/CourseResultPanel.tsx',
    'src/components/CourseGradebookPanel.tsx',
  ]
  it.each(files)('%s passes no literal locale to useAppTranslator', (rel) => {
    expect(readFileSync(join(root, rel), 'utf8')).not.toMatch(/useAppTranslator\(\s*['"][a-z]{2}/)
  })
})
