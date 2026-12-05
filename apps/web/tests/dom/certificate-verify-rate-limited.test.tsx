/**
 * /verify: a 429 tells the reader how long to wait, in their language (#2753).
 *
 * The route answers { error: 'rate_limited', message: <English> } and the transport builds the
 * error message from `error` first, so the page printed the machine code "rate_limited". The page
 * now ignores both strings and builds a translated line from retryAfterMs (the Retry-After header,
 * already parsed by the transport). Fails on the old component, which rendered err.message (code
 * reading of the diff; never executed locally).
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const stub = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string, params?: Record<string, unknown>) =>
      params && Object.keys(params).length > 0 ? `${key} ${JSON.stringify(params)}` : key,
  }),
}))

import { HubApiError } from '@/lib/transport'
import { CertificateVerify } from '../../src/components/CertificateVerify'

afterEach(cleanup)

async function submit(): Promise<HTMLElement> {
  render(<CertificateVerify />)
  const input = document.querySelector('input') as HTMLInputElement
  fireEvent.change(input, { target: { value: 'ABC-123' } })
  fireEvent.submit(input.closest('form')!)
  return screen.findByTestId('verify-limited')
}

describe('CertificateVerify when rate limited', () => {
  it('shows a translated wait built from Retry-After, never the machine code or the server prose', async () => {
    stub.get.mockRejectedValue(
      new HubApiError(429, 'rate_limited', undefined, undefined, 30_000),
    )
    const line = await submit()
    expect(line.textContent).toContain('l9.verify.limited')
    expect(line.textContent).toContain('"count":30')
    expect(line.textContent).not.toContain('rate_limited')
  })

  it('rounds a partial second up and never shows zero', async () => {
    stub.get.mockRejectedValue(new HubApiError(429, 'rate_limited', undefined, undefined, 200))
    const line = await submit()
    await waitFor(() => expect(line.textContent).toContain('"count":1'))
  })

  it('says "in a moment" when the server sent no Retry-After', async () => {
    stub.get.mockRejectedValue(new HubApiError(429, 'rate_limited'))
    const line = await submit()
    expect(line.textContent).toBe('l9.verify.limited.soon')
  })
})
