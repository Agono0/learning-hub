/**
 * The response counts in Arabic, where `l7.forms.responses.count.other` and `.partial` are ICU
 * plurals.
 *
 * Not a crash today: the panel hands both selectors numbers. The guard is for the day either call
 * site starts passing a pre-formatted string, or a message grows a block an English render never
 * enters.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'

const ar = createTranslator('ar')

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'ar', dir: 'rtl', t: ar.t }),
}))

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async (path: string) => {
    if (path.startsWith('/api/forms/f1/responses')) {
      return { rows: [], nextCursor: null, counts: { complete: 3, partial: 2 } }
    }
    return { fields: [] }
  }),
  apiSend: vi.fn(async () => ({})),
}))

import { FormResponses } from '../../src/components/forms/FormResponses'

const strip = (text: string) => text.replace(/[\u2066-\u2069\u200e\u200f]/g, '')

afterEach(() => cleanup())

describe('the response counts in Arabic', () => {
  it('writes both counts through their plural blocks', async () => {
    render(<FormResponses formId="f1" properties={[]} />)
    const line = strip(
      (await screen.findByText(new RegExp(strip(ar.t('l7.forms.responses.partial', { count: 2 })))))
        .textContent ?? '',
    )
    expect(line).toContain(strip(ar.t('l7.forms.responses.count.other', { count: 3 })))
    expect(line).toContain(strip(ar.t('l7.forms.responses.partial', { count: 2 })))
  })
})
