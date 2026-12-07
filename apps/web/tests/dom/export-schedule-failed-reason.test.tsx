/**
 * A failed scheduled export says why (#6055).
 *
 * The run row carried a "Failed" badge and a timestamp and nothing else, while the payload it
 * already fetched held `reasonClass` - the stable `AdminExportError` code, or `internal`. A person
 * who set a cadence and was not looking at the screen had to open the card and guess. The row now
 * reads the reason through the same `l7.export.err.<code>` family a failed call uses, and a code
 * with no sentence falls back to the generic error instead of printing the code.
 *
 * A render test against a stubbed lane API; no browser and no Arabic render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { CATALOGS } from '@learning-hub/core/i18n/catalogs/registry'

const stub = vi.hoisted(() => ({ exportSchedule: vi.fn(), bundles: vi.fn() }))

vi.mock('@/lib/l7-api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/l7-api')>()
  return { ...original, l7: { ...original.l7, bundles: stub.bundles, exportSchedule: stub.exportSchedule } }
})

import { BundlesCard } from '../../src/components/automations/BundlesCard'

const t = createTranslator('en', { en: CATALOGS.en }).t

const run = (over: Record<string, unknown>) => ({
  id: 'run-1',
  slotAt: Date.UTC(2026, 11, 7, 1),
  ranAt: Date.UTC(2026, 11, 7, 1, 2),
  status: 'failed' as const,
  attempts: 1,
  reasonClass: null as string | null,
  ...over,
})

const schedule = {
  enabled: true,
  cadence: 'weekly' as const,
  weekday: 1,
  dayOfMonth: 1,
  hour: 3,
  timeZone: 'Africa/Cairo',
  pausedReason: null as string | null,
  nextRunAt: Date.UTC(2026, 11, 14, 1),
}

beforeEach(() => {
  stub.bundles.mockReset().mockResolvedValue([])
  stub.exportSchedule.mockReset()
})
afterEach(cleanup)

const renderCard = async () => {
  render(<BundlesCard t={t} workspaceId="ws-1" actorId="actor-1" isOwner />)
  await screen.findByText('Failed')
}

describe('a failed scheduled export names its reason', () => {
  it('shows the sentence for the stored reason class, not only the badge', async () => {
    stub.exportSchedule.mockResolvedValue({
      schedule,
      runs: [run({ reasonClass: 'pin_limit' })],
    })
    await renderCard()
    // 'l7.export.err.pin_limit': 'You can keep up to 3 exports. Stop keeping one first.'
    expect(screen.getByText('You can keep up to 3 exports. Stop keeping one first.')).toBeTruthy()
  })

  it('falls back to the generic sentence for a reason with no key, and never prints the code', async () => {
    stub.exportSchedule.mockResolvedValue({
      schedule,
      runs: [run({ reasonClass: 'internal' })],
    })
    await renderCard()
    // 'l7.common.error': 'Something went wrong. Try again.'
    expect(screen.getByText('Something went wrong. Try again.')).toBeTruthy()
    expect(screen.queryByText('internal')).toBeNull()
  })

  it('says nothing extra about a run that succeeded', async () => {
    stub.exportSchedule.mockResolvedValue({
      schedule,
      runs: [run({ status: 'ok', reasonClass: null })],
    })
    render(<BundlesCard t={t} workspaceId="ws-1" actorId="actor-1" isOwner />)
    await screen.findByText('Done')
    expect(screen.queryByText('Something went wrong. Try again.')).toBeNull()
  })
})
