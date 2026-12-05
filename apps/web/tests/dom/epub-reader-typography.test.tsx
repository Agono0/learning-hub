/**
 * The epub reader opens, and keeps its typography choice (spec 18/04 RDG-003).
 *
 * It used to read four setting ids the registry never declared, and the settings store throws on an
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

const KEY = 'lh-epub-typography-v1'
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

  it('applies a stored choice after mount and clamps what is out of range', async () => {
    window.localStorage.setItem(KEY, JSON.stringify({ fontScale: 99, lineHeight: 1.9 }))
    renderReader()
    // 99 is clamped to the 1.6 limit, shown as 160%.
    await waitFor(() => expect(screen.getByText('160%')).toBeDefined())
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
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? '{}').fontScale).toBeGreaterThan(1)
  })
})
