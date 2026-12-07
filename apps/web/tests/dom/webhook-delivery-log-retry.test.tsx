/**
 * A delivery log that failed to read offers the way to ask again (#2854 category B).
 *
 * The log drew "Something went wrong. Try again." with nothing to press: the sentence asked the
 * reader for an action the panel did not offer. It keeps the same sentence and now carries the
 * retry, and the retry clears the failure before it asks again so the notice cannot sit over rows
 * that arrived.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { CATALOGS, createTranslator, registerCatalog } from '@learning-hub/core/i18n'
import { LANE_FILES } from '@learning-hub/core/i18n/catalogs/lanes/files'
import { en as webhookEn } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export'

const listDeliveries = vi.fn()
vi.mock('@/lib/webhooks-manage-api', () => ({
  listDeliveries: (...args: unknown[]) => listDeliveries(...args),
  createEndpoint: vi.fn(),
  deleteEndpoint: vi.fn(),
  listEndpoints: vi.fn(),
  replayDelivery: vi.fn(),
  rotateEndpoint: vi.fn(),
  setEndpointEnabled: vi.fn(),
}))

import { DeliveryLog } from '@/components/settings/WebhookSubscriptionsPanel'

const LANES = Object.values(LANE_FILES)
const EN: Record<string, string> = Object.assign({}, ...LANES.map((l) => l.en))
const t = createTranslator('en').t as unknown as React.ComponentProps<typeof DeliveryLog>['t']

beforeEach(() => {
  listDeliveries.mockReset()
  registerCatalog('en', { ...CATALOGS.en, ...EN })
})

afterEach(cleanup)

const renderLog = () =>
  render(<DeliveryLog t={t} workspaceId="ws-1" endpoint={{ id: 'e1' } as never} />)

describe('the webhook delivery log', () => {
  it('keeps its sentence and offers the retry the sentence asks for', async () => {
    listDeliveries.mockRejectedValueOnce(new Error('offline'))
    renderLog()
    expect(await screen.findByText(webhookEn['l7.wmg.error']!)).toBeTruthy()
    expect(screen.getByRole('button', { name: webhookEn['l7.wmg.retry']! })).toBeTruthy()
    expect(screen.queryByText(webhookEn['l7.wmg.deliveries.empty']!)).toBeNull()
  })

  it('asks again when the retry is pressed, and the answered state replaces the failure', async () => {
    listDeliveries.mockRejectedValueOnce(new Error('offline'))
    renderLog()
    await screen.findByText(webhookEn['l7.wmg.error']!)
    listDeliveries.mockResolvedValueOnce([])
    fireEvent.click(screen.getByRole('button', { name: webhookEn['l7.wmg.retry']! }))
    await waitFor(() => expect(screen.queryByText(webhookEn['l7.wmg.error']!)).toBeNull())
    expect(await screen.findByText(webhookEn['l7.wmg.deliveries.empty']!)).toBeTruthy()
    expect(listDeliveries).toHaveBeenCalledTimes(2)
  })
})
