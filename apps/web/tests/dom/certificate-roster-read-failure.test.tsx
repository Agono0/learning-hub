/**
 * The certificate panel's learner list, when the roster read fails (#5662 census).
 *
 * The roster read caught its rejection and wrote `[]`, so a staff member whose roster never came
 * back saw no picker at all: the same view as a course with nobody enrolled. The failure is drawn
 * as a failure now, and the picker is still what a course with no learners looks like.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

const get = vi.fn()
const send = vi.fn()

vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => get(...args),
  apiSend: (...args: unknown[]) => send(...args),
}))

import { CertificatePanel } from '../../src/components/CertificatePanel'

const cert = {
  courseTitle: 'Drawing',
  code: 'LH-ABCDE-FGHJK2',
  state: 'issued' as const,
  issuedAt: '2026-01-10T00:00:00.000Z',
  reissuedAt: null,
  expiresAt: null,
  holderName: null,
  history: [],
  reissueDue: false,
  validityMonths: null,
}

afterEach(() => {
  cleanup()
  get.mockReset()
  send.mockReset()
})

const lifecycle = () => Promise.resolve({ staff: true, certificate: { ...cert } })

describe('certificate learner list', () => {
  it('says the list did not load instead of showing a course with nobody enrolled', async () => {
    get.mockImplementation((url: string) =>
      String(url).includes('certificate-lifecycle') ? lifecycle() : Promise.reject(new Error('offline')),
    )
    render(<CertificatePanel courseId={7} />)

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toMatch(/couldn't load the learner list/i)
    expect(screen.queryByTestId('cert-learner')).toBeNull()
  })

  it('draws no failure when the roster answered with learners', async () => {
    get.mockImplementation((url: string) =>
      String(url).includes('certificate-lifecycle')
        ? lifecycle()
        : Promise.resolve({ learners: [{ userId: 'learner-b' }] }),
    )
    render(<CertificatePanel courseId={7} />)

    expect(await screen.findByTestId('cert-learner')).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('draws no failure when the roster answered with nobody', async () => {
    get.mockImplementation((url: string) =>
      String(url).includes('certificate-lifecycle')
        ? lifecycle()
        : Promise.resolve({ learners: [] }),
    )
    render(<CertificatePanel courseId={7} />)

    await screen.findByTestId('certificate-panel')
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
    expect(screen.queryByTestId('cert-learner')).toBeNull()
  })
})
