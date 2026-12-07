/**
 * #2378 — the studio mounts five panels that all read the shelf, and each one used to keep its own
 * copy of the library: its own read, its own mapping and its own word count for every document, on
 * every render. The read belongs to the screen.
 *
 * `sources` identity is the thing the panels actually share, so that is what these tests pin: inside
 * the studio both panels hold the same array, and re-rendering the screen does not rebuild it.
 */
import React from 'react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'

const apiGet = vi.fn()

vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiSend: vi.fn(),
}))

import { StudioSourcesProvider, useStudioSources } from '@/components/reading/studio/use-studio-sources'
import { StudioSourcesError } from '@/components/reading/studio/ReadingStudio'
import type { StudioSource } from '@/components/reading/studio/use-studio-sources'

const seen: Record<string, StudioSource[]> = {}

function Panel({ name }: { name: string }) {
  const { sources, loading } = useStudioSources()
  seen[name] = sources
  return <span data-testid={name}>{loading ? 'loading' : `${sources.length}:${sources[0]?.title ?? ''}`}</span>
}

const ROW = {
  id: 7,
  kind: 'article',
  title: 'A slow essay',
  url: null,
  content: 'one two three',
  priority: 0,
  position: 0,
  positionWord: null,
  status: 'reading',
  addedAt: '2026-12-01T00:00:00.000Z',
  lastReadAt: null,
}

beforeEach(() => {
  apiGet.mockReset()
  apiGet.mockResolvedValue({ sources: [ROW] })
  for (const key of Object.keys(seen)) delete seen[key]
})

describe('studio shelf read (#2378)', () => {
  it('hands every panel the same shelf from one read', async () => {
    render(
      <StudioSourcesProvider>
        <Panel name="shelf" />
        <Panel name="progress" />
      </StudioSourcesProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('shelf').textContent).toBe('1:A slow essay'))
    expect(screen.getByTestId('progress').textContent).toBe('1:A slow essay')
    expect(apiGet).toHaveBeenCalledTimes(1)
    expect(seen.shelf).toBe(seen.progress)
  })

  it('keeps the shelf across a re-render instead of re-mapping every document', async () => {
    function Screen() {
      const [tick, setTick] = React.useState(0)
      return (
        <StudioSourcesProvider>
          <button type="button" onClick={() => setTick((n) => n + 1)}>
            {`tick ${tick}`}
          </button>
          <Panel name="shelf" />
          <Panel name="progress" />
        </StudioSourcesProvider>
      )
    }
    render(<Screen />)
    await waitFor(() => expect(screen.getByTestId('shelf').textContent).toBe('1:A slow essay'))
    const first = seen.shelf
    act(() => {
      screen.getByRole('button').click()
    })
    expect(screen.getByRole('button').textContent).toBe('tick 1')
    expect(seen.shelf).toBe(first)
    expect(apiGet).toHaveBeenCalledTimes(1)
  })

  it('still reads the library for a panel rendered without the studio', async () => {
    render(<Panel name="shelf" />)
    await waitFor(() => expect(screen.getByTestId('shelf').textContent).toBe('1:A slow essay'))
    expect(apiGet).toHaveBeenCalledTimes(1)
  })

  it('reports a failed shelf read once for the screen, not once per panel', async () => {
    apiGet.mockRejectedValue(new Error('down'))
    function Screen() {
      const { error, reload } = useStudioSources()
      return (
        <>
          <StudioSourcesError error={error} reload={reload} />
          <Panel name="shelf" />
          <Panel name="progress" />
        </>
      )
    }
    render(
      <StudioSourcesProvider>
        <Screen />
      </StudioSourcesProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('studio-sources-error')).toBeTruthy())
    expect(screen.getAllByTestId('studio-sources-error')).toHaveLength(1)
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(apiGet).toHaveBeenCalledTimes(1)
  })
})
