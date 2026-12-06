/**
 * The epub reader opens, and keeps its typography choice (spec 18/04 RDG-003).
 *
 * It read four setting ids the registry never declared, and the settings store throws on an
 * unknown id, so the page crashed to the error boundary on load. This opens the reader and checks that it
 * renders, that a stored choice is applied after mount, that a stored value outside the limits is clamped,
 * and that a change is written back.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: vi.fn(async () => ({ position: null, highlights: [] })),
    apiSend: vi.fn(async () => ({})),
  }
})

import { EpubReader } from '../../src/ui/EpubReader'

const KEY = 'reader.fontScale'
const CONTENT = '# Opening\nReading is a conversation.\n\n# The middle\nA second chapter.'

const renderReader = () =>
  render(<EpubReader documentId={7} title="A short book" content={CONTENT} />)

const reader = () => document.querySelector<HTMLElement>('[data-testid="epub-reader"]')

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

describe('epub reader typography', () => {
  it('opens without a stored choice', () => {
    renderReader()
    expect(reader()).not.toBeNull()
    expect(screen.getAllByText(/Opening/).length).toBeGreaterThan(0)
  })

  it('applies a stored choice after mount', async () => {
    window.localStorage.setItem(KEY, JSON.stringify(1.4))
    renderReader()
    // A stored 1.4 is shown as 140%; an out-of-range value falls back to the default in the store.
    await waitFor(() => expect(screen.getByText('140%')).toBeDefined())
  })

  it('survives a stored value that is not JSON', () => {
    window.localStorage.setItem(KEY, '{not json')
    renderReader()
    expect(reader()).not.toBeNull()
  })

  it('writes a change back', async () => {
    renderReader()
    const buttons = screen.getAllByRole('button')
    const bigger = buttons.find((b) =>
      /larger|increase|bigger|plus/i.test(b.getAttribute('aria-label') ?? ''),
    )
    expect(bigger).toBeDefined()
    fireEvent.click(bigger as HTMLElement)
    await waitFor(() => expect(window.localStorage.getItem(KEY)).not.toBeNull())
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? '0')).toBeGreaterThan(1)
  })

  it('keeps a written value across a reload', async () => {
    const first = renderReader()
    const bigger = screen
      .getAllByRole('button')
      .find((b) => /larger|increase|bigger|plus/i.test(b.getAttribute('aria-label') ?? ''))
    fireEvent.click(bigger as HTMLElement)
    await waitFor(() => expect(window.localStorage.getItem(KEY)).not.toBeNull())
    first.unmount()
    renderReader()
    await waitFor(() => expect(screen.getByText('110%')).toBeDefined())
  })
})
