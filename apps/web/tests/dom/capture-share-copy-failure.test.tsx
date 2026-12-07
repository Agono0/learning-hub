/**
 * A copy on the share page that wrote nothing says so (#5661).
 *
 * `copyScan` caught the clipboard rejection and set `copied` false, so a refused copy looked
 * exactly like a button nobody had pressed: the label stayed "Copy" and nothing else changed. The
 * guard reports whether anything was written, and the page now draws its own failure line.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import CaptureSharePage from '../../app/capture/share/page'

let writeText: ReturnType<typeof vi.fn>

beforeEach(() => {
  writeText = vi.fn(async () => {
    throw new Error('denied')
  })
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    ),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('CaptureSharePage copy', () => {
  it('says the copy failed instead of leaving the button unchanged', async () => {
    render(<CaptureSharePage />)
    const input = await screen.findByLabelText(/scanned text/i)
    fireEvent.change(input, { target: { value: 'https://example.com/a' } })
    const copyButtons = screen.getAllByRole('button', { name: /copy/i })
    fireEvent.click(copyButtons[0])
    await screen.findByRole('alert')
    expect(screen.getByRole('alert').textContent).toMatch(/could not copy/i)
  })
})
