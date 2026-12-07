/**
 * CNV-001 and CNV-007 on the inbox row (spec 17.09): the badge carries the count in text, the report
 * lists only kinds with a count, a clean conversion is the single line, a capture typed by hand
 * shows nothing, and dismissing hides the report for that item alone.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ConversionBadge, ConversionReport } from '../../src/components/capture/ConversionReport'

const LOSSY = {
  state: 'lossy',
  losses: { link: 3, image: 2, table: 1 },
  sourceChars: 18420,
  textChars: 12960,
}

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

describe('the conversion badge', () => {
  it('counts what the page lost, in text', () => {
    render(<ConversionBadge conversion={LOSSY} />)
    expect(screen.getByText('6 lost')).toBeTruthy()
  })

  it('says nothing for a clean conversion or a capture typed by hand', () => {
    const { container, rerender } = render(
      <ConversionBadge conversion={{ ...LOSSY, state: 'clean', losses: {} }} />,
    )
    expect(container.textContent).toBe('')
    rerender(<ConversionBadge conversion={null} />)
    expect(container.textContent).toBe('')
  })
})

describe('the conversion report', () => {
  it('lists each kind with its count, most lost first, with the two character counts', () => {
    render(<ConversionReport id={901} conversion={LOSSY} />)
    expect(screen.getByText('What conversion kept')).toBeTruthy()
    const items = screen.getAllByRole('listitem').map((li) => li.textContent ?? '')
    expect(items[0]).toContain('3')
    expect(items[0]).toContain('links kept as text only')
    expect(items[2]).toContain('tables flattened')
    expect(screen.getByText('18420 characters in, 12960 stored')).toBeTruthy()
    // CNV-008: no snapshot is kept yet, and the report says so instead of offering a dead action.
    // The line is the snapshot panel's own (s6l), keyed by state, not the old capture.conversion one.
    expect(screen.getByTestId('snapshot-line').textContent).toBe(
      'The cleaned source is no longer kept.',
    )
    expect(screen.queryByText('Open the stored source')).toBeNull()
  })

  it('shows the single line for a page that converted fully', () => {
    render(
      <ConversionReport
        id={903}
        conversion={{ state: 'clean', losses: {}, sourceChars: 2400, textChars: 2380 }}
      />,
    )
    expect(screen.getByText('This page converted fully.')).toBeTruthy()
    // Rule 4: the counts are in the report in this shape too, not only beside the list.
    expect(screen.getByText('2400 characters in, 2380 stored')).toBeTruthy()
    expect(screen.queryByRole('list')).toBeNull()
  })

  it('says parts were not kept when a degraded capture recorded no kind, and badges it', () => {
    const degraded = { state: 'degraded', losses: {}, sourceChars: 18420, textChars: 1200 }
    render(<ConversionBadge conversion={degraded} />)
    expect(screen.getByText('Not fully kept')).toBeTruthy()
    cleanup()
    render(<ConversionReport id={905} conversion={degraded} />)
    expect(screen.getByText('Parts of this page were not kept as text.')).toBeTruthy()
    expect(screen.getByText('18420 characters in, 1200 stored')).toBeTruthy()
    expect(screen.queryByText('This page converted fully.')).toBeNull()
    expect(screen.queryByRole('list')).toBeNull()
  })

  it('shows nothing for a capture typed by hand', () => {
    const { container } = render(<ConversionReport id={902} conversion={null} />)
    expect(container.textContent).toBe('')
  })

  it('hides the report for that item once dismissed, and not for the next item', () => {
    const first = render(<ConversionReport id={901} conversion={LOSSY} />)
    fireEvent.click(screen.getByText('Hide this report'))
    expect(first.container.textContent).toBe('')
    cleanup()
    render(<ConversionReport id={901} conversion={LOSSY} />)
    expect(screen.queryByText('What conversion kept')).toBeNull()
    cleanup()
    render(<ConversionReport id={904} conversion={LOSSY} />)
    expect(screen.getByText('What conversion kept')).toBeTruthy()
  })
})

describe('the inbox row reads it', () => {
  it('imports the badge and the report and renders both on the row', () => {
    const page = readFileSync(join(__dirname, '..', '..', 'app', 'inbox', 'page.tsx'), 'utf8')
    expect(page).toContain("from '@/components/capture/ConversionReport'")
    expect(page).toContain('<ConversionBadge conversion={item.conversion} />')
    expect(page).toContain('<ConversionReport id={item.id} conversion={item.conversion} />')
  })

  it('says the kept source did not load instead of claiming nothing is kept', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('nope', { status: 500 })),
    )
    const { container } = render(<ConversionReport id={902} conversion={LOSSY} />)
    const details = container.querySelector('details')
    expect(details).toBeTruthy()
    // jsdom does not fire the toggle itself; setting `open` and dispatching it is what opening the
    // report does in a browser, and the snapshot read only runs then.
    details!.open = true
    fireEvent(details!, new Event('toggle'))

    // The read has to settle before anything is asserted: a test that times out on a missing
    // element proves nothing, so wait for the empty claim to go, then read the sentence.
    await waitFor(() => expect(screen.queryByTestId('snapshot-line')).toBeNull())
    const failure = screen.getByTestId('localized-load-failure')
    expect(failure.textContent).toMatch(/couldn't load the kept source/i)

    vi.unstubAllGlobals()
  })
})
