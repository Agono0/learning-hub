/**
 * A failed certificate read offered to issue a certificate (census: the one surface whose failed
 * read invites a write).
 *
 * The panel drew `live.length > 0 ? issued : not-issued`, and `live` comes from
 * `certificatesQuery.data?.certificates ?? []`. On a failed read that array is empty, so the panel
 * said "not accredited, check required" and put the **Issue certificate** button in front of the
 * reader — inviting a POST for a certificate they may already hold.
 *
 * The assertions are that the read's failure replaces both claims: no not-issued sentence, and no
 * Issue control at all. A notice beside a live Issue button would be the same bug with better
 * manners.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as examEn } from '@learning-hub/core/i18n/catalogs/lanes/are-disputes'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

import { ExamResultView } from '../../src/components/exam-profiles/ExamResultView'

/** The smallest attempt the panel draws: one submitted paper, no score, no sections. */
const attemptView = {
  attempt: {
    id: 7,
    profileId: 1,
    status: 'submitted' as const,
    startedAt: '2026-12-01T09:00:00.000Z',
    endsAt: '2026-12-01T11:00:00.000Z',
    submittedAt: '2026-12-01T10:30:00.000Z',
    score: null,
    passed: null,
    bandNameEn: null,
    bandNameAr: null,
  },
  profile: { nameEn: 'Paper A', nameAr: 'ورقة أ', language: 'en' as const },
  sections: [],
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ExamResultView attemptId={7} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  stub.get.mockReset()
  stub.send.mockReset()
  stub.get.mockImplementation((path: string) =>
    path === '/api/exam-attempts/certificates'
      ? Promise.reject(new Error('Request failed (500)'))
      : Promise.resolve(attemptView),
  )
})
afterEach(cleanup)

describe('the certificate panel', () => {
  it('states that the certificates could not be read, and offers no Issue control', async () => {
    mount()
    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(failureEn['failure.what.examCertificate'])
    expect(screen.queryByRole('button', { name: examEn['exam.certificate.issue'] })).toBeNull()
    expect(screen.queryByText(examEn['exam.certificate.notAccredited'])).toBeNull()
    expect(stub.send).not.toHaveBeenCalled()
  })
})
