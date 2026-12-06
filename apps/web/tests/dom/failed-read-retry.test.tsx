/**
 * A read that fails offers the read again (pilot, shape B).
 *
 * The three panels here all showed something when their read failed, but none of them let the
 * reader try the read again without reloading the page. Each test makes the first read fail, then
 * checks that the failure is on screen with a retry, that the retry runs the read again, and that
 * the panel fills in when the second read works.
 *
 * RecertificationPanel also keeps its one legitimate silence: the route refuses anyone who is not
 * course staff with a 403, and the panel stays out of the page for them.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiGet = vi.fn(async (_path: string) => ({}) as Record<string, unknown>)
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))
const apiDownload = vi.fn(async (_path: string, _name?: string) => '')
const pagesRequest = vi.fn(async (_name: string) => ({}) as Record<string, unknown>)

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
    apiDownload: (...args: unknown[]) => apiDownload(...(args as [string, string])),
  }
})

vi.mock('../../src/lib/pages-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/pages-api')>()
  return { ...actual, pagesRequest: (...args: unknown[]) => pagesRequest(...(args as [string])) }
})

import { HubApiError } from '../../src/lib/transport'
import { BillingRecordsPanel } from '../../src/components/billing/BillingRecordsPanel'
import { OrphanReviewSection } from '../../src/components/comments/OrphanReviewSection'
import { RecertificationPanel } from '../../src/components/RecertificationPanel'

beforeEach(() => {
  apiGet.mockReset()
  apiSend.mockReset()
  apiDownload.mockReset()
  pagesRequest.mockReset()
})

describe('the billing records panel', () => {
  const snapshot = {
    canWrite: false,
    currency: 'USD',
    number: { number: 'INV-2026-000002' },
    identity: {
      seller: { ok: true, line: 'Agono Ltd', missing: [] },
      buyer: 'Billed to a@b.example',
    },
    retention: { line: { key: 'billing.records.retention.legal' }, kept: [] },
    method: { present: false, line: { key: 'billing.records.method.none' } },
    mail: { replyTo: null, replyProblem: null, languageNote: '' },
    delivery: { mailTransportConnected: false, rows: [] },
    archivePresets: ['this-year', 'all'],
    records: [],
    exemptionStates: ['none'],
    correctionReasons: [],
  }

  it('offers the read again after a failed read, and fills in when it works', async () => {
    apiGet.mockRejectedValueOnce(new Error('Failed to fetch')).mockResolvedValueOnce(snapshot)

    render(<BillingRecordsPanel workspaceId="ws1" />)

    expect(await screen.findByText(/billing records could not be loaded/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    await waitFor(() =>
      expect(screen.queryByText(/billing records could not be loaded/i)).toBeNull(),
    )
    await waitFor(() => expect(apiGet).toHaveBeenCalledTimes(2))
    expect(apiGet).toHaveBeenLastCalledWith('/api/billing/records?workspaceId=ws1')
  })
})

describe('the orphan review section', () => {
  it('offers the read again after a failed read, and shows the empty list when it works', async () => {
    pagesRequest.mockResolvedValue({ workspaces: [{ id: 'ws1' }] })
    apiGet
      .mockRejectedValueOnce(new Error('Failed to fetch'))
      .mockResolvedValueOnce({ orphans: [] })

    render(<OrphanReviewSection />)

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain("Couldn't load the orphaned comments.")
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('No orphaned comments')).toBeTruthy()
    await waitFor(() => expect(apiGet).toHaveBeenCalledTimes(2))
    expect(apiGet).toHaveBeenLastCalledWith('/api/comments/orphans', { workspaceId: 'ws1' })
  })
})

describe('the re-certification panel', () => {
  const preview = {
    wouldReissue: 4,
    wouldFail: 0,
    alreadyCurrent: 2,
    skipped: 0,
    total: 6,
    failures: {},
    batches: 1,
  }

  it('says the read failed and offers it again when the failure is not a refusal', async () => {
    apiGet
      .mockRejectedValueOnce(new Error('Failed to fetch'))
      .mockResolvedValueOnce({ ok: true, preview, run: null })

    render(<RecertificationPanel />)

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain("Couldn't load Re-issue certificates in bulk.")
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('Would re-issue')).toBeTruthy()
    await waitFor(() => expect(apiGet).toHaveBeenCalledTimes(2))
    expect(apiGet).toHaveBeenLastCalledWith('/api/curriculum/recertification')
  })

  it('stays out of the page for someone the route refuses', async () => {
    apiGet.mockRejectedValue(
      new HubApiError(403, 'Only course staff can do that', undefined, 'staff_only'),
    )

    const { container } = render(<RecertificationPanel />)

    await waitFor(() => expect(apiGet).toHaveBeenCalledTimes(1))
    await waitFor(() =>
      expect(container.textContent).not.toContain('Re-issue certificates in bulk'),
    )
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
