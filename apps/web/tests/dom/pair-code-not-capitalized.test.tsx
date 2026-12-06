/**
 * The pairing code field must stop the phone from capitalising it (#2936).
 *
 * The secret is case-sensitive and the field asked only for `autoComplete="off"` and
 * `spellCheck={false}`, so on iOS the first character of a typed or pasted code was capitalised and
 * a valid code failed with "That pairing code did not work." `TextField` spreads its input props
 * straight onto the `<input>` (`src/ui/Field.tsx:103`), so the page can say this itself.
 *
 * Render test against a stubbed transport; nothing was driven on a phone.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

const stub = vi.hoisted(() => ({ send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiSend: stub.send, apiGet: vi.fn() }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string) => key,
  }),
}))

import PairPage from '../../app/pair/page'

describe('the pairing code field', () => {
  beforeEach(() => {
    stub.send.mockReset()
    window.history.pushState({}, '', '/pair')
  })
  afterEach(() => cleanup())

  it('asks the keyboard not to capitalise or correct the code', () => {
    render(<PairPage />)
    const code = screen.getByLabelText(/l5auth\.field\.label/) as HTMLInputElement
    expect(code.getAttribute('autocapitalize')).toBe('none')
    expect(code.getAttribute('autocorrect')).toBe('off')
    expect(code.getAttribute('spellcheck')).toBe('false')
  })
})
