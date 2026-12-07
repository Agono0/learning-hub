/**
 * The failure sentence has to resolve through the real translator, not only through the mock the
 * driven tests use: a lane that never got registered would still pass those. Here nothing is
 * mocked, the catalog registers itself the way the app does it, and the sentence must come out.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'

import { CodeBlock } from '@/ui/CodeBlock'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/m1-state-messages'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/m1-state-messages.ar'

const KEY = 'common.copy.failed'

afterEach(() => {
  cleanup()
  delete (navigator as { clipboard?: unknown }).clipboard
})

describe('the failure sentence through the real translator', () => {
  it('is one sentence in both catalogs', () => {
    expect(en[KEY]).toBeTruthy()
    expect(ar[KEY]).toBeTruthy()
    expect(ar[KEY]).not.toBe(en[KEY])
  })

  it('renders in English on a copy the device refuses', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
    Object.defineProperty(document, 'execCommand', { configurable: true, value: vi.fn(() => false) })
    render(<CodeBlock>const a = 1</CodeBlock>)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy code' }))
    })
    const status = await screen.findByRole('status')
    expect(status.textContent).toBe(en[KEY])
  })
})
