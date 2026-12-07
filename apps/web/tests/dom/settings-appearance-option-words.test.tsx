/**
 * The Appearance settings selects paint their option words.
 *
 * Every one of these options is built from the setting's own label key -
 * `t(`${def.labelKey.replace(/\.label$/, '')}.${opt}`)` - so the keys exist at no literal `t('...')`
 * call site, and the scan in #4684 deleted all 18 of them from en and ar. The selects then showed
 * `settings.appearance.editorWidth.option.wide` where a reader expected "Wide", and no test noticed
 * because the tests that touch this page assert values and ids, not the words in the select.
 */
import React from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { AppearanceSection } from '../../app/settings/sections/AppearanceSection'

afterEach(cleanup)

const KEY_SHAPE = /^[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)+$/

it('paints every option word, in no place its key', () => {
  const { container } = render(<AppearanceSection />)
  const options = Array.from(container.querySelectorAll('option'))
  expect(options.length).toBeGreaterThan(10)
  for (const option of options) {
    const text = (option.textContent ?? '').trim()
    expect(text.length, 'an option with no words').toBeGreaterThan(0)
    expect(text, `renders the key ${text}`).not.toMatch(KEY_SHAPE)
  }
})

it('says the words the catalog carries for the width and text size rows', () => {
  const { container } = render(<AppearanceSection />)
  const words = Array.from(container.querySelectorAll('option')).map((o) => o.textContent?.trim())
  expect(words).toContain('Wide')
  expect(words).toContain('Narrow')
  expect(words).toContain('Extra large')
  expect(words).toContain('Follow device')
})
