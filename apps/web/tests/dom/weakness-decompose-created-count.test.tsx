/**
 * A split that created nothing is not a decomposed card (#2549, #3055).
 *
 * On main the page ignored what the route answered: it marked the leech "Decomposed", took the Apply
 * button away and toasted "Created N" with the candidate count, even when every candidate already
 * existed, nothing was written and the leech was left active. Now the page follows the route's answer:
 * when the original was suspended it reports the created count, otherwise it says nothing new was
 * made and keeps the button. The route half (it used to say the original was suspended whenever an id
 * was sent) is tested in `tests/cognitive-expansion-routes.test.ts`. This mounts the real page
 * against a stubbed transport; no browser and no Arabic render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/a11-weakness-radar'
import { ToastProvider } from '@/ui'

const answer = { current: { createdCount: 0, originalSuspended: false } as Record<string, unknown> }

const leech = {
  cardId: 42,
  lapses: 8,
  originalFront: 'Overloaded front',
  originalBack: 'Fact 1. Fact 2.',
  candidates: [
    { front: 'Part 1', back: 'Fact 1', format: 'basic', rationale: 'one fact' },
    { front: 'Part 2', back: 'Fact 2', format: 'basic', rationale: 'one fact' },
  ],
}

const apiGet = vi.fn(async (path: string) => {
  if (path === '/api/curriculum/skills/weakness-v2') {
    return {
      ok: true,
      confusionPairs: [],
      topicForecasts: [],
      leechDecompositions: [leech],
      totalCards: 5,
      leechCount: 1,
    }
  }
  return {}
})
const apiSend = vi.fn(async () => answer.current)

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...original,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [])),
  }
})

// The history panel has its own tests and its own read; it is not what this test is about.
vi.mock('../../src/components/WeaknessHistoryPanel', () => ({ WeaknessHistoryPanel: () => null }))

import WeaknessRadarPage from '../../app/weakness/page'

// The strings below are ICU messages, not templates with a `{count}` hole: the tab label is a
// plural, so `replace('{count}', '1')` left the plural's own braces in the expected name and the
// case could never find the tab it was looking for. Format them the way the page does.
const t = createTranslator('en').t
const applyName = t('a11.weakness.leeches.applySplit', { count: 2 })

async function applySplit() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <WeaknessRadarPage />
      </ToastProvider>
    </QueryClientProvider>,
  )
  fireEvent.click(
    await screen.findByRole('tab', {
      name: t('a11.weakness.tab.leeches', { count: 1 }),
    }),
  )
  fireEvent.click(await screen.findByRole('button', { name: applyName }))
}

describe('/weakness apply split follows what the route did', () => {
  beforeEach(() => {
    ;(globalThis as unknown as { React: unknown }).React = React
    window.localStorage.clear()
    apiSend.mockClear()
  })
  afterEach(cleanup)

  it('says nothing new was created and keeps the Apply button when every candidate existed', async () => {
    answer.current = {
      ok: true,
      createdCount: 0,
      skippedDuplicateCount: 2,
      originalSuspended: false,
    }
    await applySplit()

    expect(await screen.findByText(en['a11.weakness.toast.nothingNew'])).toBeTruthy()
    expect(screen.queryByText(en['a11.weakness.leeches.decomposed'])).toBeNull()
    expect(screen.getByRole('button', { name: applyName })).toBeTruthy()
  })

  it('marks the card decomposed and reports the created count when the original was suspended', async () => {
    answer.current = {
      ok: true,
      createdCount: 1,
      skippedDuplicateCount: 1,
      originalSuspended: true,
    }
    await applySplit()

    expect(await screen.findByText(en['a11.weakness.leeches.decomposed'])).toBeTruthy()
    expect(
      await screen.findByText(t('a11.weakness.toast.decomposedBody', { count: 1 })),
    ).toBeTruthy()
  })
})
