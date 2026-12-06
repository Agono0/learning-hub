/**
 * The field editor mounts at all, and its paste preview writes the count in Arabic.
 *
 * On main this file fails before it can assert anything: `FormFieldsEditor` called a bare `t(...)`
 * at ten sites and bound only `tr` (`const tr = useAppTranslator(locale)`), so mounting it threw
 * `ReferenceError: t is not defined` - in English as well as Arabic. `FormsWorkspace.tsx:251`
 * renders it, so the /forms builder died there, and the one test that mounts the workspace mocks
 * this component to `null`, which is why a dead builder sat in the tree unnoticed.
 *
 * The second half is the plural guard: `l7.forms.paste.preview` is an ICU plural in Arabic, and the
 * expected text is computed with the same function the editor calls, so the assertion follows the
 * paste rules instead of hard-coding a count.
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

describe('the field editor', () => {
  it('mounts, and writes the paste preview count through the plural block', async () => {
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
