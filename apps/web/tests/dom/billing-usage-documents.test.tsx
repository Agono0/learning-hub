/**
 * The usage section, the over-limit state, and the invoice download on /billing (B2, B6; spec 15:
 * USE-001, USE-004, LMT-002, INR-003).
 *
 * Meters measured, not measured and over; a warning that is dismissed through the real route; the
 * refusal the AI gate throws read into a named state with its reset date; and a download button
 * that asks the transport for the stored document and says so when it fails.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

const apiGet = vi.fn(async (_path: string) => ({}) as Record<string, unknown>)
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))
const apiDownload = vi.fn(async (_path: string, _name?: string) => '')

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
    apiDownload: (...args: unknown[]) => apiDownload(...(args as [string, string])),
  }
})

import { BillingUsageSection } from '../../src/components/billing/BillingUsageSection'
import { PlanLimitNotice } from '../../src/components/billing/PlanLimitNotice'
import { BillingRecordsPanel } from '../../src/components/billing/BillingRecordsPanel'

const meter = (over: Record<string, unknown>) => ({
  limitKey: 'ai_requests_monthly',
  unit: 'requests',
  value: 10,
  measured: true,
  state: 'under',
  effectiveLimit: 100,
  resetAt: '2027-01-01T00:00:00.000Z',
  ...over,
})

const serve = (meters: unknown[], warnings: unknown[] = []) =>
  apiGet.mockImplementation(async (path: string) =>
    path === '/api/usage'
      ? { plan: 'free', meters }
      : path === '/api/usage/warnings'
        ? { warnings }
        : {},
  )

beforeEach(() => {
  cleanup()
  apiGet.mockReset()
  apiSend.mockReset()
  apiDownload.mockReset()
})

describe('the usage section', () => {
  it('shows over first, then near, and a meter nobody recorded as "Not measured", not a zero', async () => {
    serve([
      meter({
        limitKey: 'published_pages',
        unit: 'count',
        value: null,
        measured: false,
        effectiveLimit: 3,
        resetAt: null,
      }),
      meter({
        limitKey: 'workspace_seats',
        unit: 'seats',
        value: 2,
        effectiveLimit: 5,
        resetAt: null,
      }),
      meter({
        limitKey: 'automation_runs_monthly',
        value: 480,
        state: 'near',
        effectiveLimit: 500,
      }),
      meter({ limitKey: 'ai_requests_monthly', value: 120, state: 'over', effectiveLimit: 100 }),
    ])
    render(<BillingUsageSection />)
    const rows = await waitFor(() => {
      const found = screen.getAllByRole('listitem')
      expect(found.length).toBe(4)
      return found
    })
    expect(rows.map((row) => row.getAttribute('data-state'))).toEqual([
      'over',
      'near',
      'under',
      'not-measured',
    ])
    expect(within(rows[0] as HTMLElement).getByText('Over the limit')).toBeTruthy()
    expect(within(rows[0] as HTMLElement).getByText('120 of 100')).toBeTruthy()
    expect(within(rows[0] as HTMLElement).getByText(/Resets on January 1, 2027/)).toBeTruthy()
    const unmeasured = rows[3] as HTMLElement
    expect(within(unmeasured).getByText('Not measured')).toBeTruthy()
    expect(within(unmeasured).getByText(/Nothing has been recorded/)).toBeTruthy()
    expect(within(unmeasured).queryByRole('progressbar')).toBeNull()
    expect(within(unmeasured).getByText(/No reset/)).toBeTruthy()
  })

  it('writes bytes in units and an unlimited meter without a bar', async () => {
    serve([
      meter({
        limitKey: 'hosted_storage_bytes',
        unit: 'bytes',
        value: 1536,
        effectiveLimit: 'unlimited',
        resetAt: null,
      }),
    ])
    render(<BillingUsageSection />)
    await waitFor(() => expect(screen.getByText('1.5 KB, no limit on this plan')).toBeTruthy())
    expect(screen.queryByRole('progressbar')).toBeNull()
  })

  it('dismisses an approaching-limit warning through the route and removes it', async () => {
    serve(
      [meter({ value: 85, state: 'near' })],
      [
        {
          limitKey: 'ai_requests_monthly',
          share: 0.8,
          cycle: '2026-12',
          usage: 80,
          limit: 100,
          visible: true,
        },
        {
          limitKey: 'published_pages',
          share: 0.8,
          cycle: '2026-12',
          usage: 4,
          limit: 5,
          visible: false,
        },
      ],
    )
    render(<BillingUsageSection />)
    const button = await screen.findByRole('button', {
      name: 'Dismiss the warning for AI requests this month',
    })
    expect(screen.getByText(/at 80 of 100, 80% of the limit/)).toBeTruthy()
    fireEvent.click(button)
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('/api/usage/warnings/dismiss', 'POST', {
        limitKey: 'ai_requests_monthly',
        share: 0.8,
        cycle: '2026-12',
      }),
    )
    await waitFor(() => expect(screen.queryByText(/80% of the limit/)).toBeNull())
  })

  it('says it could not load, with a retry, instead of an empty screen', async () => {
    apiGet.mockRejectedValue(new Error('down'))
    render(<BillingUsageSection />)
    expect(await screen.findByText('Usage could not be loaded.')).toBeTruthy()
    serve([meter({})])
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(screen.getByText('Within the limit')).toBeTruthy())
  })
})

describe('the over-limit state', () => {
  it('names the limit, the numbers and the reset date, and links to the usage section', () => {
    render(
      <PlanLimitNotice
        error={{
          code: 'plan.limit.exceeded',
          detail: {
            limitKey: 'ai_requests_monthly',
            usage: 100,
            limit: 100,
            resetAt: '2027-01-01T00:00:00.000Z',
          },
        }}
      />,
    )
    expect(screen.getByText('The limit on AI requests this month is used up')).toBeTruthy()
    expect(screen.getByText(/100 of 100 are used\. It resets on January 1, 2027\./)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'See usage' }).getAttribute('href')).toBe(
      '/billing#usage',
    )
  })

  it('renders nothing for a failure that is not the plan refusal', () => {
    const { container } = render(<PlanLimitNotice error={new Error('boom')} />)
    expect(container.textContent).toBe('')
  })
})

describe('the invoice download', () => {
  const snapshot = {
    canWrite: true,
    currency: 'USD',
    number: { number: 'INV-2026-000002' },
    identity: {
      seller: { ok: true, line: 'Agono Ltd', missing: [] },
      buyer: 'Billed to a@b.example',
    },
    retention: { line: { key: 'billing.records.retention.legal' }, kept: [] },
    method: { present: false, line: { key: 'billing.records.method.none' } },
    mail: { replyTo: null, replyProblem: null, languageNote: '' },
    delivery: {
      mailTransportConnected: false,
      rows: [
        {
          number: 'INV-2026-000001',
          state: 'not-sent',
          problem: null,
          line: { key: 'billing.documents.delivery.by-hand' },
        },
      ],
    },
    archivePresets: ['this-year', 'all'],
    records: [
      {
        id: 'inv_1',
        number: 'INV-2026-000001',
        kind: 'invoice',
        state: 'unpaid',
        totalMinor: 13680,
        currency: 'USD',
        issuedOn: '2026-12-02',
      },
    ],
    exemptionStates: ['none'],
    correctionReasons: [],
  }

  beforeEach(() => {
    apiGet.mockImplementation(async () => snapshot)
  })

  it('asks for the stored document, and says by hand rather than claiming a delivery', async () => {
    render(<BillingRecordsPanel workspaceId="ws1" />)
    const button = await screen.findByRole('button', { name: 'Download invoice INV-2026-000001' })
    expect(
      screen.getByText('No mail is sent from here. Download the invoice and send it yourself.'),
    ).toBeTruthy()
    expect(screen.queryByText(/^Mail: /)).toBeNull()
    fireEvent.click(button)
    await waitFor(() =>
      expect(apiDownload).toHaveBeenCalledWith(
        '/api/billing/invoices/inv_1/document?workspaceId=ws1',
        'INV-2026-000001.html',
      ),
    )
  })

  it('asks for the archive of the chosen period', async () => {
    render(<BillingRecordsPanel workspaceId="ws1" />)
    fireEvent.click(
      await screen.findByRole('button', { name: /Download the year|Download this year/i }),
    )
    await waitFor(() =>
      expect(apiDownload).toHaveBeenCalledWith(
        '/api/billing/invoices/archive?workspaceId=ws1&preset=this-year',
        'invoices-this-year.zip',
      ),
    )
  })

  it('says a fixed sentence when a download fails, and never leaks the raw route message', async () => {
    const raw = 'Invoice INV-1 is inconsistent'
    const err = new Error(raw)
    apiDownload.mockRejectedValue(err)
    render(<BillingRecordsPanel workspaceId="ws1" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Download invoice INV-2026-000001' }))
    // b631d32b5: a failed action says a fixed sentence, not the raw error. A download names the
    // download, not the write helper's "couldn't save that change".
    expect(
      await screen.findByText(
        /^The invoice could not be downloaded: The file never reached your device\. /,
      ),
    ).toBeTruthy()
    expect(document.body.textContent ?? '').not.toContain("Couldn't save that change")
    expect(document.body.textContent ?? '').not.toContain(raw)
  })
})

describe('the automation meter', () => {
  it('shows the engine count and the rule cap, not "not measured"', async () => {
    apiGet.mockImplementation(async (path: string) =>
      path === '/api/usage'
        ? {
            plan: 'free',
            meters: [meter({ limitKey: 'automation_runs_monthly', value: null, measured: false })],
          }
        : path === '/api/usage/warnings'
          ? { warnings: [] }
          : path === '/api/workspaces'
            ? { workspaces: [{ id: 'ws-1' }] }
            : {},
    )
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          limit: 100,
          unreadable: false,
          used: 42,
          periodStart: '2026-12-01T00:00:00.000Z',
          resetAt: '2027-01-01T00:00:00.000Z',
          drops: [],
          perRule: [],
          enabled: { count: 3, cap: 10, unreadable: false },
        }),
      })),
    )
    render(<BillingUsageSection />)
    await waitFor(() => expect(screen.getByText(/42 of 100/)).toBeTruthy())
    expect(screen.getByText(/3 of 10 automation rules are on/)).toBeTruthy()
    expect(screen.queryByText('Not measured')).toBeNull()
    vi.unstubAllGlobals()
  })
})
