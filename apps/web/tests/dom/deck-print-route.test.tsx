/**
 * The deck print route: it lays the deck out as sheets, and the sheet range on it narrows what
 * prints - a usable range prints those sheets, a range the document does not have keeps Print off.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const get = vi.fn()
vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => get(...args),
}))

import PrintPage from '../../app/print/page'

const card = (id: number) => ({
  id,
  type: 'basic',
  content: { front: `front ${id}`, back: `back ${id}` },
})

beforeEach(() => {
  get.mockImplementation(async (path: string) => {
    if (path === '/api/cards') return { cards: Array.from({ length: 12 }, (_, i) => card(i + 1)) }
    if (path === '/api/decks') return { decks: [{ id: 7, name: 'Biology' }] }
    return {}
  })
  // The route measures each face to paginate; without a height every row would fit on one page.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    height: 400,
    width: 700,
    top: 0,
    left: 0,
    bottom: 400,
    right: 700,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  get.mockReset()
})

const printButton = () => screen.getByRole('button', { name: /print/i }) as HTMLButtonElement

describe('the deck print route', () => {
  it('lays the deck out as sheets and offers the whole document to print', async () => {
    render(<PrintPage />)
    // The route measures the faces before it can say how many sheets there are, so Print stays off
    // until that measurement lands.
    await waitFor(() => expect(printButton().disabled).toBe(false))
    // The sheet count is the one line that reads "N sheets · A4"; the two range labels also say
    // "sheet", so the count is matched by its own shape.
    expect(screen.getByText(/^\d+ sheets? · /)).toBeTruthy()
  })

  it('prints only the sheet range that was typed', async () => {
    render(<PrintPage />)
    await waitFor(() => expect(printButton()).toBeTruthy())
    fireEvent.change(screen.getByLabelText('from sheet'), { target: { value: '2' } })
    fireEvent.change(screen.getByLabelText('to sheet'), { target: { value: '2' } })
    await waitFor(() => expect(screen.getByText(/^1 sheet ·/)).toBeTruthy())
    expect(printButton().disabled).toBe(false)
  })

  it('keeps Print off while the range is not on the document', async () => {
    render(<PrintPage />)
    // The page has no sheets until it has measured the faces, and an unmeasured document reports
    // "no sheets" rather than a bad range, so the measurement has to land before a range is typed.
    await waitFor(() => expect(screen.getByText(/^\d+ sheets? · /)).toBeTruthy())
    fireEvent.change(screen.getByLabelText('from sheet'), { target: { value: '9' } })
    fireEvent.change(screen.getByLabelText('to sheet'), { target: { value: '2' } })
    await waitFor(() => expect(printButton().disabled).toBe(true))
    expect(screen.getByRole('status').textContent).toMatch(/range is not on it/)
  })
})
