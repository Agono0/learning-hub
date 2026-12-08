/**
 * The guard that keeps a failed read from being drawn as an empty answer.
 *
 * The class this pins (#2854): a read fails, the surface draws the empty sentence it wrote for a
 * successful read that found nothing, and the person is told a fact about their own data that
 * nobody established. `ReadOutcome` is the one guard the surfaces share, so these cases are the
 * rule for all of them:
 *
 * - failed: the load-failure notice, with a retry, and never the empty sentence;
 * - loading: the loading node, and never the empty sentence;
 * - ready and empty: the empty sentence, and no failure notice;
 * - ready and not empty: the content, drawn from the payload itself.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react'
import { ReadOutcome } from '@/components/ReadOutcome'
import type { ReadResult } from '@/lib/read-state'
import { useReadResult } from '@/lib/read-state'

afterEach(cleanup)

const emptySentence = 'No versions yet'
const noMatchSentence = 'Nothing matched this filter.'

describe('ReadOutcome', () => {
  it('says the read failed, offers the retry, and does not draw the empty sentence', () => {
    const onRetry = vi.fn()
    render(
      <ReadOutcome
        state={{ status: 'failed', error: new Error('boom') }}
        what="your versions"
        onRetry={onRetry}
        isEmpty={() => true}
        empty={<p>{emptySentence}</p>}
      >
        {(rows: string[]) => <p>{rows.length} versions</p>}
      </ReadOutcome>,
    )
    expect(screen.getByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText(emptySentence)).toBeNull()
    fireEvent.click(screen.getByRole('button'))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('draws the empty sentence only when the read answered and the answer is empty', () => {
    render(
      <ReadOutcome
        state={{ status: 'ready', data: [] as string[] }}
        what="your versions"
        isEmpty={(rows) => rows.length === 0}
        empty={<p>{emptySentence}</p>}
      >
        {(rows) => <p>{rows.length} versions</p>}
      </ReadOutcome>,
    )
    expect(screen.getByText(emptySentence)).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('draws the content from the payload when the read answered with something', () => {
    render(
      <ReadOutcome
        state={{ status: 'ready', data: ['a', 'b'] }}
        what="your versions"
        isEmpty={(rows) => rows.length === 0}
        empty={<p>{emptySentence}</p>}
      >
        {(rows) => <p>{rows.length} versions</p>}
      </ReadOutcome>,
    )
    expect(screen.getByText('2 versions')).toBeTruthy()
    expect(screen.queryByText(emptySentence)).toBeNull()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('a read still in flight is loading, and says neither thing', () => {
    render(
      <ReadOutcome
        state={{ status: 'loading' }}
        what="your versions"
        loading={<p>Loading versions</p>}
        isEmpty={(rows) => rows.length === 0}
        empty={<p>{emptySentence}</p>}
      >
        {(rows) => <p>{rows.length} versions</p>}
      </ReadOutcome>,
    )
    expect(screen.getByText('Loading versions')).toBeTruthy()
    expect(screen.queryByText(emptySentence)).toBeNull()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('tells "nothing here" apart from "nothing matched"', () => {
    // The pair the older `ReadGate` carried and this one did not (#6564): a successful read whose
    // rows all fall outside the view's filter is not the same sentence as a library with nothing in
    // it, and the two branches have to be reachable in that order - empty first, then no-match.
    render(
      <ReadOutcome
        state={{ status: 'ready', data: ['x'] }}
        what="your rows"
        isEmpty={(rows) => rows.length === 0}
        empty={<p>{emptySentence}</p>}
        isNoMatch={(rows) => !rows.includes('match')}
        noMatch={<p>{noMatchSentence}</p>}
      >
        {(rows) => <p>{rows[0]}</p>}
      </ReadOutcome>,
    )
    expect(screen.getByText(noMatchSentence)).toBeTruthy()
    expect(screen.queryByText(emptySentence)).toBeNull()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('draws the empty sentence rather than the no-match one when there are no rows at all', () => {
    render(
      <ReadOutcome
        state={{ status: 'ready', data: [] as string[] }}
        what="your rows"
        isEmpty={(rows) => rows.length === 0}
        empty={<p>{emptySentence}</p>}
        isNoMatch={(rows) => rows.every((row) => !row.includes('match'))}
        noMatch={<p>{noMatchSentence}</p>}
      >
        {(rows) => <p>{rows.length}</p>}
      </ReadOutcome>,
    )
    expect(screen.getByText(emptySentence)).toBeTruthy()
    expect(screen.queryByText(noMatchSentence)).toBeNull()
  })

  it('cannot be given an empty sentence without saying what empty means', () => {
    // @ts-expect-error `empty` without `isEmpty` is a guard that never looked at the payload.
    const broken = (
      <ReadOutcome
        state={{ status: 'ready', data: [] } as ReadResult<string[]>}
        what="x"
        empty={<p>nothing</p>}
      >
        {() => null}
      </ReadOutcome>
    )
    expect(broken).toBeTruthy()
  })
})

describe('useReadResult', () => {
  it('lands in ready with the answer', async () => {
    const { result } = renderHook(() => useReadResult(async () => ['a'], 'k'))
    expect(result.current.state.status).toBe('loading')
    await waitFor(() => expect(result.current.state.status).toBe('ready'))
    expect(result.current.state).toEqual({ status: 'ready', data: ['a'] })
  })

  it('lands in failed, and a reload runs the read again', async () => {
    let calls = 0
    const load = async () => {
      calls += 1
      if (calls === 1) throw new Error('boom')
      return ['a']
    }
    const { result } = renderHook(() => useReadResult(load, 'k'))
    await waitFor(() => expect(result.current.state.status).toBe('failed'))
    act(() => result.current.reload())
    await waitFor(() => expect(result.current.state.status).toBe('ready'))
    expect(calls).toBe(2)
  })

  it('runs the read again when its key changes', async () => {
    const load = async () => ['a']
    const { result, rerender } = renderHook(({ key }) => useReadResult(load, key), {
      initialProps: { key: 'one' },
    })
    await waitFor(() => expect(result.current.state.status).toBe('ready'))
    rerender({ key: 'two' })
    expect(result.current.state.status).toBe('loading')
    await waitFor(() => expect(result.current.state.status).toBe('ready'))
  })
})
