/**
 * The account panel's failure is Arabic in an Arabic session.
 *
 * One of the nine surfaces that rendered `LocalizedLoadFailure` with no DOM test of any kind, so
 * nothing asserted what a reader of Arabic met when the membership read failed. Attached to the
 * shared harness: the component's own props, one rejected read, one assertion.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { expectArabicFailure } from '../support/arabic-failure'
import { arabicTranslatorModule, failureT } from '../support/failure-surface'

const apiGet = vi.fn()
vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiSend: vi.fn(),
  HubApiError: class HubApiError extends Error {},
}))
vi.mock('@/lib/use-app-translator', async () => {
  const lane = await import('@learning-hub/core/i18n/catalogs/lanes/l5e-principals.ar')
  return arabicTranslatorModule('ar', [lane.ar as Record<string, string>])
})

import { AccountPrincipalSection } from '@/components/AccountPrincipalSection'

afterEach(() => {
  cleanup()
  apiGet.mockReset()
})

describe('the account panel in Arabic', () => {
  it('says what did not load, in Arabic, when the membership read fails', async () => {
    apiGet.mockRejectedValue(new Error('the server did not answer'))
    render(<AccountPrincipalSection workspaceId="ws-1" />)

    const failure = await screen.findByTestId('localized-load-failure')
    expectArabicFailure(failure, 'the account memberships failure')
  })

  it('is sensitive to the language: the same assertion fails on the English copy', async () => {
    apiGet.mockRejectedValue(new Error('the server did not answer'))
    render(<AccountPrincipalSection workspaceId="ws-1" />)
    const failure = await screen.findByTestId('localized-load-failure')

    // The control for the assertion itself. A helper that passed on English would prove nothing
    // about the Arabic sentence, so the same sentence built in English has to fail it.
    const english = failure.cloneNode(true) as Element
    english.textContent = failureT('en')('s4.el.failure.loadTitle', { what: 'the workspace' })
    expect(() => expectArabicFailure(english, 'the English control')).toThrow()
  })
})
