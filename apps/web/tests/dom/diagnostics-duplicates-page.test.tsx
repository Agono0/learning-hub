/**
 * /diagnostics/duplicates, mounted with its real translator and real UI parts; only the transport
 * is a stub (REL-1003). What a screenshot of this page would show, asserted instead:
 *  - a clean report says clean, and still lists what it could not check (a health screen that drops
 *    a set reads as an all-clear);
 *  - a dirty report says dirty, one row per finding, and tells a data problem (index present) from
 *    a schema problem (index absent);
 *  - a failed read says so and does not draw the clean state or the recheck button;
 * Stubbed payloads are invented but shaped by the page's own DuplicateReport type.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return { ...actual, apiGet: stub.get }
})

import { HubApiError } from '@/lib/transport'
import { en as enDiag } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import DuplicatesPage from '../../app/diagnostics/duplicates/page'

const T = {
  clean: enDiag['diagnostics.duplicates.state.clean']!,
  cleanTitle: enDiag['diagnostics.duplicates.clean.title']!,
  present: enDiag['diagnostics.duplicates.constraint.present']!,
  absent: enDiag['diagnostics.duplicates.constraint.absent']!,
  error: enDiag['diagnostics.duplicates.error']!,
}

// No beforeEach that touches the stub: with one in place, the failed-read test below fails with the
// stubbed HubApiError as an unhandled error, although the same test passes without it. Every test
// sets its own stub value instead.
// The reason is server-supplied, and the page never prints it: it maps the set key to catalog copy
// and falls back to a generic line for a key it does not know. The fixture keeps an opaque token so
// the test can prove that token never reaches the screen.
const UNCHECKED_REASON = 'reason-token-1'

const base = {
  checkedAt: '2026-12-05T10:00:00.000Z',
  limit: 100,
  findings: [] as unknown[],
  unchecked: [{ key: 'some-set', reason: UNCHECKED_REASON }],
  uncheckedIndexes: ['idx_missing_one'],
  liveConstraints: [{ key: 'owner-per-guild', index: 'guild_owner_unique' }],
  reachedLimit: false,
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <DuplicatesPage />
    </QueryClientProvider>,
  )
}

afterEach(cleanup)

describe('/diagnostics/duplicates', () => {
  it('a clean report says clean and still lists what it could not check', async () => {
    stub.get.mockResolvedValue(base)
    mount()
    await screen.findByText(T.clean)
    await screen.findByText(T.cleanTitle)
    const unchecked = await screen.findByTestId('duplicates-unchecked')
    expect(stub.get).toHaveBeenCalledWith('/api/diagnostics/duplicates')
    expect(within(unchecked).getByText('some-set')).toBeTruthy()
    // An unknown set key gets the generic line, and the server's own reason string is never printed.
    expect(unchecked.textContent).toContain(
      enDiag['diagnostics.duplicates.unchecked.reason.unknown']!,
    )
    expect(unchecked.textContent).not.toContain(UNCHECKED_REASON)
    expect(unchecked.textContent).toContain('idx_missing_one')
    // clean: no finding rows
    expect(document.querySelectorAll('[data-testid^="duplicate-"]').length).toBe(0)
  })

  it('a set the page knows the reason for says that reason', async () => {
    stub.get.mockResolvedValue({
      ...base,
      unchecked: [
        ...base.unchecked,
        { key: 'accepted-answer-per-question', reason: 'reason-token-2' },
      ],
    })
    mount()
    const unchecked = await screen.findByTestId('duplicates-unchecked')
    expect(unchecked.textContent).toContain(
      enDiag['diagnostics.duplicates.unchecked.reason.acceptedAnswer']!,
    )
    expect(unchecked.textContent).not.toContain('reason-token-2')
  })

  it('a dirty report shows one row per finding and tells data from schema problems', async () => {
    stub.get.mockResolvedValue({
      ...base,
      findings: [
        {
          key: 'owner-per-guild',
          groupValue: 'guild-1',
          count: 2,
          earliestAt: '2026-12-01T00:00:00.000Z',
          latestAt: '2026-12-02T00:00:00.000Z',
          severity: 'S2',
          constraintPresent: true,
        },
        {
          key: 'certificate-per-learner-course',
          groupValue: 'learner-9:course-3',
          count: 3,
          earliestAt: '2026-12-01T00:00:00.000Z',
          latestAt: '2026-12-03T00:00:00.000Z',
          severity: 'ticket',
          constraintPresent: false,
        },
      ],
    })
    mount()
    const guild = await screen.findByTestId('duplicate-owner-per-guild')
    const cert = await screen.findByTestId('duplicate-certificate-per-learner-course')
    expect(
      document.querySelectorAll(
        '[data-testid^="duplicate-"]:not([data-testid="duplicates-recheck"]):not([data-testid="duplicates-unchecked"])',
      ).length,
    ).toBe(2)
    expect(guild.textContent).toContain(T.present)
    expect(cert.textContent).toContain(T.absent)
    expect(guild.textContent).toContain('guild-1')
    expect(cert.textContent).toContain('learner-9:course-3')
    // the two rows differ in the index badge: present for one, absent for the other
    expect(guild.textContent).not.toBe(cert.textContent)
    // the live index name is shown only where the live-constraints list names the set
    expect(guild.textContent).toContain('guild_owner_unique')
    expect(cert.textContent).not.toContain('guild_owner_unique')
  })

  it('a failed read says so and does not draw the clean state', async () => {
    stub.get.mockRejectedValue(new HubApiError(500, 'boom'))
    mount()
    await screen.findByText(T.error)
    expect(screen.queryByTestId('duplicates-recheck')).toBeNull()
    expect(screen.queryByTestId('duplicates-unchecked')).toBeNull()
    expect(document.body.textContent).not.toContain(T.clean)
    expect(document.body.textContent).not.toContain(T.cleanTitle)
  })
})
