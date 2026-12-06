import React from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { ReadingTypographyPanel } from '../../src/components/reading/ReadingTypographyPanel'
import { AppearanceApplier } from '../../src/components/AppearanceApplier'
import { AppearanceSection } from '../../app/settings/sections/AppearanceSection'
import { readStoredSetting } from '../../src/lib/settings-store'

beforeEach(() => localStorage.clear())
afterEach(cleanup)
it('writes all six controls and updates the root properties through the real applier', async () => {
  const { container } = render(
    <>
      <AppearanceApplier />
      <ReadingTypographyPanel />
    </>,
  )
  fireEvent.click(container.querySelector('button')!)
  const selects = container.querySelectorAll('select')
  const cases = [
    ['study.reading-leading', 'loose', '--lh-reading-leading', '1.85'],
    ['study.reading-measure', 'narrow', '--lh-reading-measure', '58ch'],
    ['study.reading-align', 'justify', '--lh-reading-align', 'justify'],
    ['study.letter-spacing-setting', 'wider', '--lh-letter-spacing', '0.05em'],
    ['study.paragraph-spacing-setting', 'loose', '--lh-para-spacing', '1.6em'],
    ['study.hyphenation-preference', 'auto', '--lh-hyphens', 'auto'],
  ]
  expect(selects.length).toBe(cases.length)
  for (let i = 0; i < cases.length; i++) {
    const [id, value, property, css] = cases[i]
    fireEvent.change(selects[i], { target: { value } })
    expect(readStoredSetting(id)).toBe(value)
    await waitFor(() => expect(document.documentElement.style.getPropertyValue(property)).toBe(css))
  }
})

it('offers the appearance rows that the applier and reading surface consume', async () => {
  const { container } = render(<AppearanceSection />)
  const selects = [...container.querySelectorAll('select')]
  const keypadSelect = selects.find((s) => [...s.options].some((o) => o.value === 'decimal'))!
  const dimSelect = selects.find((s) => [...s.options].some((o) => o.value === 'strong'))!
  expect(keypadSelect).toBeDefined()
  expect(dimSelect).toBeDefined()
  fireEvent.change(keypadSelect, { target: { value: 'decimal' } })
  fireEvent.change(dimSelect, { target: { value: 'strong' } })
  expect(readStoredSetting('appearance.numeric-keypad-type')).toBe('decimal')
  expect(readStoredSetting('appearance.dark-image-dimming')).toBe('strong')
  const toggle = container.querySelector(
    '[id="appearance.keep-screen-on-while-reading"] [role="switch"]',
  )
  expect(toggle).not.toBeNull()
  fireEvent.click(toggle!)
  expect(readStoredSetting('appearance.keep-screen-on-while-reading')).toBe(true)
})
