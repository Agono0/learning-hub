/**
 * A counted message gets the number, not a string someone already formatted, so the translator
 * writes the digits from the stored numerals preference and the screen uses one numbering system.
 * FormListSearch is the surface a reader sees the response count on.
 */
import React from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { FormListSearch } from '../../src/components/forms/FormListSearch'
import { createAppTranslator } from '../../src/lib/app-translator'

function row(count: number) {
  return { id: 'f1', title: 'Form', state: 'open', responseCount: count }
}

function listText(numerals: string, count: number) {
  const { t } = createAppTranslator('ar', numerals)
  const { container } = render(
    <FormListSearch
      t={t}
      locale="ar"
      forms={[row(count)]}
      total={1}
      query=""
      sort="activity"
      selectedId={null}
      onQuery={() => undefined}
      onSort={() => undefined}
      onSelect={() => undefined}
    />,
  )
  return container.textContent ?? ''
}

describe('response count on the form list', () => {
  afterEach(cleanup)

  it('writes Arabic-Indic digits when the preference is arab', () => {
    const text = listText('arab', 12)
    expect(text).toContain('١٢ ردود')
    expect(text).not.toContain('12 ردود')
  })

  it('writes Latin digits when it is latn, and by default', () => {
    const text = listText('latn', 12)
    expect(text).toContain('12 ردود')
    expect(text).not.toMatch(/[٠-٩]/)
  })
})
