import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { CertificateVerify } from '@/components/CertificateVerify'
import { createAppTranslator } from '@/lib/app-translator'
import { apiGet, HubApiError } from '@/lib/transport'

vi.mock('@/lib/transport', async (original) => ({
  ...(await original<typeof import('@/lib/transport')>()),
  apiGet: vi.fn(),
}))

const api = vi.mocked(apiGet)
const t = (locale: string) => createAppTranslator(locale, 'auto')

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

describe('certificate URL checks', () => {
  it('prefills and checks the supplied code without typing', async () => {
    api.mockResolvedValue({ check: { found: false } })
    render(<CertificateVerify initialCode=" LH-TEST-CODE " locale="en" />)
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/api/verify/certificate', { code: 'LH-TEST-CODE' }),
    )
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('LH-TEST-CODE')
    expect(await screen.findByText(t('en').t('l9.verify.miss'))).toBeTruthy()
    expect(api).toHaveBeenCalledTimes(1)
  })

  it('does not query an empty URL and permits a corrected manual code', async () => {
    api.mockResolvedValue({ check: { found: false } })
    render(<CertificateVerify locale="en" />)
    expect(api).not.toHaveBeenCalled()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'LH-CORRECTED' } })
    fireEvent.click(screen.getByRole('button', { name: t('en').t('l9.verify.check') }))
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/api/verify/certificate', { code: 'LH-CORRECTED' }),
    )
  })

  it('caps a URL code at the same limit as typed input', async () => {
    api.mockResolvedValue({ check: { found: false } })
    render(<CertificateVerify initialCode={'X'.repeat(80)} locale="en" />)
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/api/verify/certificate', { code: 'X'.repeat(64) }),
    )
  })

  for (const locale of ['en', 'ar']) {
    it(`uses catalog rate-limit copy in ${locale}, not server prose`, async () => {
      api.mockRejectedValue(new HubApiError(429, 'SERVER_SENTINEL', undefined, 'rate_limited'))
      render(<CertificateVerify initialCode="LH-LIMITED" locale={locale} />)
      expect(await screen.findByRole('alert')).toHaveProperty(
        'textContent',
        t(locale).t('l9.cert.err.rate_limited'),
      )
      expect(document.body.textContent).not.toContain('SERVER_SENTINEL')
    })
  }

  it('keeps the translated identity disclaimer on a valid result', async () => {
    api.mockResolvedValue({
      check: { found: true, state: 'issued', courseTitle: 'COURSE_FIXTURE' },
    })
    render(<CertificateVerify initialCode="LH-VALID" locale="ar" />)
    expect(await screen.findByText(t('ar').t('l9.verify.notIdentity'))).toBeTruthy()
  })

  it('does not let a late previous URL result overwrite the new one', async () => {
    let first: (value: unknown) => void = () => {}
    api.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          first = resolve
        }),
    )
    api.mockResolvedValueOnce({ check: { found: false } })
    const view = render(<CertificateVerify initialCode="LH-FIRST" locale="en" />)
    view.rerender(<CertificateVerify initialCode="LH-SECOND" locale="en" />)
    await screen.findByText(t('en').t('l9.verify.miss'))
    first({ check: { found: true, state: 'issued', courseTitle: 'STALE_FIXTURE' } })
    await waitFor(() => expect(document.body.textContent).not.toContain('STALE_FIXTURE'))
  })
})
