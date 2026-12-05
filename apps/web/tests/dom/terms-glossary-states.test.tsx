/**
 * The glossary (/terms) used to stay on its loading skeleton for good when no workspace was
 * selected: load() returned before it cleared `loading`. It now states the empty case, and a failed
 * read goes through LoadFailure.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core'

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => {
    throw new Error('request failed: 503')
  }),
  apiSend: vi.fn(),
}))

import { TermsGlossary } from '../../src/components/TermsGlossary'

const en = createTranslator('en').t

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

describe('TermsGlossary states', () => {
  it('says no workspace is selected instead of loading forever', async () => {
    render(<TermsGlossary />)
    expect(await screen.findByText(en('s4.terms.no-workspace'))).toBeTruthy()
    expect(screen.queryByText(en('terms.loading'))).toBeNull()
  })

  it('shows a load failure with a retry when the read fails', async () => {
    window.localStorage.setItem('pages-active-workspace', 'ws-1')
    render(<TermsGlossary />)
    expect(await screen.findByRole('button', { name: /try again/i })).toBeTruthy()
    expect(screen.queryByText(en('terms.loading'))).toBeNull()
  })
})
