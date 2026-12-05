/**
 * The certificate panel's learner picker (spec 22.9 REL-1003): course staff read and act for one
 * learner at a time, and a learner sees only their own certificate with no list of anyone else.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'

const get = vi.fn()
const send = vi.fn()

vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => get(...args),
  apiSend: (...args: unknown[]) => send(...args),
}))

import { CertificatePanel } from '../../src/components/CertificatePanel'

const t = createTranslator('en')

const cert = {
  courseTitle: 'Drawing',
  code: 'LH-ABCDE-FGHJK2',
  state: 'issued' as const,
  issuedAt: '2026-01-10T00:00:00.000Z',
  reissuedAt: null,
  expiresAt: null,
  holderName: null,
  history: [],
  reissueDue: true,
  validityMonths: null,
}

afterEach(() => {
  cleanup()
  get.mockReset()
  send.mockReset()
})

const route = (url: string) =>
  String(url).includes('certificate-lifecycle')
    ? Promise.resolve({ staff: true, certificate: { ...cert } })
    : Promise.resolve({ learners: [{ userId: 'staff' }, { userId: 'learner-b' }] })

describe('certificate learner picker', () => {
  it('lets staff name another learner and reads and acts for that learner', async () => {
    get.mockImplementation(route)
    send.mockResolvedValue({})
    render(<CertificatePanel courseId={7} />)

    const picker = await screen.findByTestId('cert-learner')
    fireEvent.change(picker, { target: { value: 'learner-b' } })

    await waitFor(() =>
      expect(get.mock.calls.some(([url]) => String(url).includes('learnerId=learner-b'))).toBe(
        true,
      ),
    )

    fireEvent.click(screen.getByText(t.t('l9.cert.reissue')))
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(send.mock.calls[0]![2]).toMatchObject({
      courseId: 7,
      action: 'reissue',
      learnerId: 'learner-b',
    })
  })

  it('gives a learner no picker, no roster, and no way to name one', async () => {
    get.mockResolvedValue({ staff: false, certificate: { ...cert } })
    render(<CertificatePanel courseId={7} />)

    await waitFor(() => expect(get).toHaveBeenCalled())
    expect(screen.queryByTestId('cert-learner')).toBeNull()
    expect(get.mock.calls.every(([url]) => String(url).includes('certificate-lifecycle'))).toBe(
      true,
    )
    fireEvent.click(screen.getByText(t.t('l9.cert.reissue')))
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(send.mock.calls[0]![2]).not.toHaveProperty('learnerId')
  })
})
