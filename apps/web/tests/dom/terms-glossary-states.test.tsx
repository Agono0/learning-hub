/**
 * The glossary (/terms) used to stay on its loading skeleton for good when no workspace was
 * selected: load() returned before it cleared `loading`. It now states the empty case, and a failed
 * read goes through LoadFailure.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'

// The glossary resolves its workspace through loadActiveWorkspaceId, which reads /api/workspaces;
// only the terms read itself fails. `workspaces` is what the account can see.
let workspaces: { id: string }[] = []

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async (path: string) => {
    if (path === '/api/workspaces') return { workspaces }
    throw new Error('request failed: 503')
  }),
  apiSend: vi.fn(),
}))

import { TermsGlossary } from '../../src/components/TermsGlossary'

const en = createTranslator('en').t

beforeEach(() => {
  window.localStorage.clear()
  workspaces = []
})
afterEach(cleanup)

describe('TermsGlossary states', () => {
  it('says no workspace is selected instead of loading forever', async () => {
    render(<TermsGlossary />)
    expect(await screen.findByText(en('s4.terms.no-workspace'))).toBeTruthy()
    expect(screen.queryByText(en('terms.loading'))).toBeNull()
  })

  it('shows a load failure with a retry when the read fails', async () => {
    workspaces = [{ id: 'ws-1' }]
    render(<TermsGlossary />)
    expect(await screen.findByRole('button', { name: /try again/i })).toBeTruthy()
    expect(screen.queryByText(en('terms.loading'))).toBeNull()
  })
})
