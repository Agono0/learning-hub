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
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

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
  // The count is bidi-isolated in Arabic (LAN-003); the marks are invisible, so the case is read
  // through stripIsolates, as tests/dashboard-ar-i18n.test.ts does.
  return stripIsolates(container.textContent ?? '')
}

describe('response count on the form list', () => {
  afterEach(cleanup)

  it('writes Arabic-Indic digits when the preference is arab', () => {
    const text = listText('arab', 12)
    // 12 is the Arabic "many" form (11 to 99), not "few" (3 to 10): the catalog plural says ردًّا.
    expect(text).toContain('١٢ ردًّا')
    expect(text).not.toContain('12 ردًّا')
    // And the state badge is a word, not the raw key.
    expect(text).not.toContain('l7.forms.list.state')
  })

  it('writes Latin digits when it is latn, and by default', () => {
    const text = listText('latn', 12)
    expect(text).toContain('12 ردًّا')
    expect(text).not.toContain('l7.forms.list.state')
    expect(text).not.toMatch(/[٠-٩]/)
  })
})
