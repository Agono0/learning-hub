/**
 * The paste preview line in Arabic, where `l7.forms.paste.preview` is an ICU plural.
 *
 * Not a crash today: the editor hands the selector `out.proposals.length`. The guard is for the day
 * that call site starts passing a pre-formatted string, or the message grows a block an English
 * render never enters. The expected text is computed with the same function the editor calls, so
 * the assertion follows the paste rules instead of hard-coding a count.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { proposeFieldsFromPaste } from '@learning-hub/core/forms/paste-questions'

const ar = createTranslator('ar')

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'ar', dir: 'rtl', t: ar.t }),
}))

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => ({ fields: [] })),
  apiSend: vi.fn(async () => ({})),
}))

import { FormFieldsEditor } from '../../src/components/forms/FormFieldsEditor'

const strip = (text: string) => text.replace(/[\u2066-\u2069\u200e\u200f]/g, '')

const PASTE = 'What is a cell?\nWhat is a tissue?'

afterEach(() => cleanup())

describe('the paste preview in Arabic', () => {
  it('writes the proposal count through the plural block', async () => {
    render(<FormFieldsEditor formId="f1" properties={[]} changed={() => {}} locale="ar" />)

    fireEvent.change(await screen.findByLabelText(ar.t('l7.forms.paste.label')), {
      target: { value: PASTE },
    })
    fireEvent.click(screen.getByRole('button', { name: ar.t('l7.forms.paste.propose') }))

    const out = proposeFieldsFromPaste(PASTE, { remaining: 0 })
    const expected = ar.t('l7.forms.paste.preview', {
      count: out.proposals.length,
      dropped: out.dropped,
      overflow: out.overflow,
    })

    const note = await screen.findByText(new RegExp(strip(expected).slice(0, 12)))
    expect(strip(note.textContent ?? '')).toContain(strip(expected))
  })
})
