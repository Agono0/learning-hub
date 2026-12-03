/**
 * The tax-exemption section, mounted the way the page mounts it.
 *
 * This is a behaviour test, not a rendering test. `ExemptionsSection` is mounted with no props and
 * does its own reads and writes through `@/lib/transport`, which is the only thing faked because the
 * route behind it is proved by `tests/billing-owner-api.test.ts` and the storage by
 * `packages/db/tests/billing-unit-c5-repo.test.ts`.
 *
 * What it proves: filing a claim sends the three fields the form holds with the workspace the section
 * resolved, and the sentence it prints says invoices keep charging tax until the claim is verified;
 * recording an outcome on a pending claim sends the manual-review shape; and the claim button stays
 * disabled until the three fields are filled, so an empty claim cannot be sent at all.
 *
 * What it does not prove: layout. There is no layout engine here, so overflow, Arabic direction and a
 * 360px screen are owed to a run that takes real pictures of the page.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const sent: { url: string; method: string; body: Record<string, unknown> }[] = []

const pendingClaim = {
  id: 'c1',
  kind: 'charity',
  authorityId: 'EG-TAX-1',
  evidenceRef: 'letter-2026-01.pdf',
  state: 'pending',
  claimedOn: '2026-05-01',
  decidedOn: null,
  decidedVia: null,
}

const exemptions = {
  current: { state: 'pending', kind: 'charity', taxLine: '' },
  claims: [pendingClaim],
}

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) =>
    Promise.resolve(
      url === '/api/admin/workspaces' ? { workspaces: [{ id: 'ws-1' }] } : exemptions,
    ),
  apiSend: (url: string, method: string, body: Record<string, unknown>) => {
    sent.push({ url, method, body })
    return Promise.resolve({})
  },
  HubApiError: class extends Error {},
}))

// Imported after the mock so the section picks up the faked transport.
import { ExemptionsSection } from '@/components/billing/ExemptionsSection'

beforeEach(() => {
  sent.length = 0
})

function mount() {
  // A fresh cache per mount: the section asks `useBillingWorkspace` which workspace to act on, and a
  // cache shared between tests would answer the second mount from the first one's data.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ExemptionsSection locale="en" />
    </QueryClientProvider>,
  )
}

const CLAIMED = 'The claim is filed and pending. Invoices keep charging tax until it is verified.'

describe('the tax-exemption section mounted as the page mounts it', () => {
  it('files a claim with the three fields the form holds, and says tax keeps charging', async () => {
    mount()
    await screen.findByText('EG-TAX-1')

    fireEvent.change(screen.getByLabelText('Exemption kind'), { target: { value: 'charity' } })
    fireEvent.change(screen.getByLabelText("Issuing authority's identifier"), {
      target: { value: 'EG-TAX-2' },
    })
    fireEvent.change(screen.getByLabelText('Evidence reference'), {
      target: { value: 'letter-2026-02.pdf' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'File the claim' }))

    expect(await screen.findByText(CLAIMED)).toBeTruthy()
    expect(sent).toHaveLength(1)
    expect(sent[0]!.url).toBe('/api/billing/exemptions')
    expect(sent[0]!.method).toBe('POST')
    expect(sent[0]!.body).toEqual({
      action: 'claim',
      workspaceId: 'ws-1',
      kind: 'charity',
      authorityId: 'EG-TAX-2',
      evidenceRef: 'letter-2026-02.pdf',
    })
  })

  it('records the outcome of a pending claim as a manual review', async () => {
    mount()
    await screen.findByText('EG-TAX-1')

    fireEvent.click(screen.getByRole('button', { name: 'Record the outcome' }))

    expect(
      await screen.findByText(
        'The claim is verified. It applies from the next invoice, never retroactively.',
      ),
    ).toBeTruthy()
    expect(sent).toHaveLength(1)
    expect(sent[0]!.body).toEqual({
      action: 'verify',
      workspaceId: 'ws-1',
      claimId: 'c1',
      verified: true,
      via: 'manual-review',
    })
  })

  it('keeps the claim button disabled while any one of the three fields is empty', async () => {
    mount()
    await screen.findByText('EG-TAX-1')

    const kindField = screen.getByLabelText('Exemption kind')
    const authorityField = screen.getByLabelText("Issuing authority's identifier")
    const evidenceField = screen.getByLabelText('Evidence reference')
    const button = screen.getByRole('button', { name: 'File the claim' }) as HTMLButtonElement

    expect(button.disabled, 'an empty form cannot be sent').toBe(true)

    fireEvent.change(kindField, { target: { value: 'charity' } })
    fireEvent.change(authorityField, { target: { value: 'EG-TAX-2' } })
    fireEvent.change(evidenceField, { target: { value: 'letter-2026-02.pdf' } })
    expect(button.disabled, 'three filled fields enable the claim').toBe(false)

    // Each of the three is required on its own, so clearing one at a time has to disable the button.
    fireEvent.change(kindField, { target: { value: '' } })
    expect(button.disabled, 'no kind').toBe(true)
    fireEvent.change(kindField, { target: { value: 'charity' } })

    fireEvent.change(authorityField, { target: { value: '' } })
    expect(button.disabled, 'no authority').toBe(true)
    fireEvent.change(authorityField, { target: { value: 'EG-TAX-2' } })

    fireEvent.change(evidenceField, { target: { value: '' } })
    expect(button.disabled, 'no evidence').toBe(true)
    fireEvent.change(evidenceField, { target: { value: 'letter-2026-02.pdf' } })

    // Spaces are not an identifier: the guard trims, so a blank-looking field still blocks the send.
    fireEvent.change(authorityField, { target: { value: '   ' } })
    expect(button.disabled, 'spaces only').toBe(true)
  })
})
