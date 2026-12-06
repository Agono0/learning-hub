/**
 * Mounting the focus page must not leave a rejection behind.
 *
 * The page builds the shared audio graph the first time it renders (`@/lib/audio-graph`: createGain,
 * a setValueAtTime on the master gain, createDynamicsCompressor and five more on the limiter). The
 * document's AudioContext had none of that, so the sound code threw inside a promise and the
 * rejection went unhandled while every assertion in a test still passed - a page that looks fine
 * and leaves a defect behind for whoever reads the console next.
 *
 * `tests/setup/webaudio.ts` fills that surface in. This file is the check that it is enough for the
 * real page, not just for the graph: it mounts `app/focus/page.tsx` and asserts the rejection count
 * is zero.
 */
import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// The page talks to the network on mount; an answer is not what this file is about.
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return { ...actual, apiGet: () => Promise.resolve({}), apiSend: () => Promise.resolve({}) }
})

vi.mock('@/platform/pwa', () => ({
  requestFocusPresentation: () => Promise.resolve(),
  releaseFocusPresentation: () => {},
}))

vi.mock('@/ui', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return { ...actual, useToast: () => ({ toast: () => {} }) }
})

;(globalThis as unknown as { React: typeof React }).React = React

describe('the focus page', () => {
  it('mounts without leaving an unhandled rejection', async () => {
    const rejections: unknown[] = []
    const onRejection = (reason: unknown) => rejections.push(reason)
    process.on('unhandledRejection', onRejection)
    try {
      const { GlobalTimerProvider } = await import('../../src/lib/use-global-timer')
      const page = await import('../../app/focus/page')
      const Page = page.default
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
      render(
        <QueryClientProvider client={client}>
          <GlobalTimerProvider>
            <Page />
          </GlobalTimerProvider>
        </QueryClientProvider>,
      )
      // Let the mount-time promises settle, and give a rejection the turn it needs to surface.
      await new Promise((resolve) => setTimeout(resolve, 250))
      cleanup()
    } finally {
      process.off('unhandledRejection', onRejection)
    }
    expect(rejections).toEqual([])
  })
})
