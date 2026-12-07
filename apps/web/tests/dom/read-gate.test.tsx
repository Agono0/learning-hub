/**
 * `ReadGate`: the empty state is unreachable without an answer.
 *
 * The bug this exists for: a panel writes `data?.rows ?? []`, renders its "nothing here yet" line
 * for the empty array, and a failed read draws the same line - a fact about the reader made from a
 * read that never arrived. Here the failure branch comes first, and `empty` and `children` are only
 * reachable from resolved data.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { ReadGate, type ReadGateQuery } from '@/components/ReadGate'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { en as s4S50En } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'

const EMPTY = 'fixture empty state'
const NO_MATCH = 'Nothing matched this filter.'
const ROW = 'a row'

function q<T>(over: Partial<ReadGateQuery<T>>): ReadGateQuery<T> {
  return {
    isPending: false,
    isError: false,
    error: null,
    data: undefined,
    refetch: vi.fn(),
    ...over,
  }
}

afterEach(cleanup)

describe('ReadGate', () => {
  it('draws the failure, not the empty state, when the read failed', () => {
    const refetch = vi.fn()
    render(
      <ReadGate
        query={q<{ rows: string[] }>({
          isError: true,
          error: new Error('Request failed (500)'),
          refetch,
        })}
        what="your rows"
        isEmpty={(d) => d.rows.length === 0}
        empty={<p>{EMPTY}</p>}
      >
        {(d) => <p>{d.rows[0]}</p>}
      </ReadGate>,
    )

    const notice = screen.getByTestId('localized-load-failure')
    expect(notice.textContent).toContain('your rows')
    expect(screen.queryByText(EMPTY)).toBeNull()
    fireEvent.click(within(notice).getByRole('button'))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('names the noun, adds the recovery clause, and offers one retry control', () => {
    render(
      <ReadGate
        query={q<{ rows: string[] }>({
          isError: true,
          // A 500 classifies as `server`, the code whose recovery sentence this test is about.
          error: { status: 500, message: 'request failed: 500' },
          refetch: vi.fn(),
        })}
        what="your rows"
      >
        {() => <p>{ROW}</p>}
      </ReadGate>,
    )

    const notice = screen.getByTestId('localized-load-failure')
    const sentence = notice.querySelector('span')!.textContent ?? ''
    const title = s4En['s4.el.failure.loadTitle']!.replace('{what}', 'your rows')
    expect(sentence.startsWith(title)).toBe(true)
    // The control is the only place the action is named, so the sentence never repeats it.
    const retry = s4S50En['s4.failure.retry']!.toLowerCase()
    expect(sentence.toLowerCase().split(retry)).toHaveLength(1)

    const controls = within(notice).getAllByRole('button')
    expect(controls).toHaveLength(1)
    expect(controls[0]!.textContent).toBe(s4S50En['s4.failure.retry'])
  })

  it('draws the empty state only for a resolved empty answer', () => {
    render(
      <ReadGate
        query={q<{ rows: string[] }>({ data: { rows: [] } })}
        what="your rows"
        isEmpty={(d) => d.rows.length === 0}
        empty={<p>{EMPTY}</p>}
      >
        {(d) => <p>{d.rows[0]}</p>}
      </ReadGate>,
    )
    expect(screen.getByText(EMPTY)).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('tells "nothing here" apart from "nothing matched"', () => {
    render(
      <ReadGate
        query={q<{ rows: string[] }>({ data: { rows: ['x'] } })}
        what="your rows"
        isEmpty={(d) => d.rows.length === 0}
        empty={<p>{EMPTY}</p>}
        isNoMatch={(d) => !d.rows.includes('match')}
        noMatch={<p>{NO_MATCH}</p>}
      >
        {(d) => <p>{d.rows[0]}</p>}
      </ReadGate>,
    )
    expect(screen.getByText(NO_MATCH)).toBeTruthy()
    expect(screen.queryByText(EMPTY)).toBeNull()
  })

  it('draws the skeleton while in flight, and nothing when no skeleton is given', () => {
    const { container, rerender } = render(
      <ReadGate
        query={q<{ rows: string[] }>({ isPending: true })}
        what="your rows"
        skeleton={<p>loading</p>}
      >
        {() => <p>{ROW}</p>}
      </ReadGate>,
    )
    expect(screen.getByText('loading')).toBeTruthy()

    rerender(
      <ReadGate query={q<{ rows: string[] }>({ isPending: true })} what="your rows">
        {() => <p>{ROW}</p>}
      </ReadGate>,
    )
    expect(container.textContent).toBe('')
  })

  it('hands the resolved data to children, so they cannot read undefined', () => {
    render(
      <ReadGate query={q<{ rows: string[] }>({ data: { rows: [ROW] } })} what="your rows">
        {(d) => <p>{d.rows[0]}</p>}
      </ReadGate>,
    )
    expect(screen.getByText(ROW)).toBeTruthy()
  })
})
