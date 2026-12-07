/**
 * The flow-readiness card on an Arabic page (#6012).
 *
 * The endpoint used to hand back an English sentence composed in core, and the card printed the zone
 * and phase enums with underscores turned into spaces - English prose and English enum words inside
 * an Arabic page, which no gate could see because the catalog was never consulted. This mounts the
 * card in Arabic and asserts the words the reader gets come from the catalog, in Arabic.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s54-hud-keys'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s54-hud-keys.ar'

const apiGet = vi.fn()

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar: laneAr, en: laneEn }),
}))
vi.mock('@/lib/transport', () => ({
  apiGet: (...a: unknown[]) => apiGet(...a),
  apiSend: vi.fn(async () => ({ ok: true })),
}))

import { FlowStatePanel } from '@/components/FlowStatePanel'

const flow = {
  zone: 'fatigue',
  flowScore: 22,
  challengeSkillRatio: 1.4,
  latencyKnown: false,
  ultradianPhase: 'restorative_break_due',
  remainingFocusMinutes: 0,
  // What core still carries for callers with no catalog. The card must not print this.
  recommendation: 'Ultradian limit approached. Working memory capacity is saturating.',
  recommendationCode: 'rest_due',
  suggestedAction: 'take_rest',
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <FlowStatePanel elapsedMinutes={88} accuracy={0.6} />
    </QueryClientProvider>,
  )
}

describe('the flow card on an Arabic page', () => {
  beforeEach(() => {
    apiGet.mockReset()
    apiGet.mockResolvedValue({ ok: true, flow })
  })
  afterEach(cleanup)

  it('prints the recommendation in Arabic, chosen by the code', async () => {
    mount()
    const sentence = await screen.findByText(laneAr['s54.flowstate.recommend.rest-due']!)
    expect(sentence).toBeTruthy()
    expect(document.body.textContent).not.toContain('Ultradian limit approached')
  })

  it('prints the zone, the phase and the suggested action in Arabic, not as underscored enum words', async () => {
    mount()
    await screen.findByText(laneAr['s54.flowstate.recommend.rest-due']!)
    const text = document.body.textContent ?? ''
    expect(text).toContain(laneAr['s54.flowstate.zone.fatigue']!)
    expect(text).toContain(laneAr['s54.flowstate.phase.restorative_break_due']!)
    expect(text).toContain(laneAr['s54.flowstate.action.take_rest']!)
    expect(text).not.toMatch(/restorative_break_due|take_rest/)
    expect(text).toContain(laneAr['s54.flowstate.title']!)
  })

  it('says the values are hand set, in Arabic', async () => {
    mount()
    await waitFor(() =>
      expect(document.body.textContent).toContain(laneAr['s54.flowstate.handSet']!),
    )
  })
})
