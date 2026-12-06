/**
 * /palace: the walk-through overlay is a dialog (#2570).
 *
 * It was a bare `fixed inset-0` div: no role, no aria-modal, focus stayed on the "Walk through"
 * button behind it, nothing held Tab inside, and nothing gave focus back on close. It now uses the
 * shared FocusTrap and modal overlay hook. These cases fail on the bare div (code reading; this
 * file has never been executed locally). Same happy-dom layout stub as modal-overlay-mount.test.tsx.
 */
import React from 'react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/palace',
}))

const full = {
  palace: { id: 1, name: 'Home palace', description: null, layout: null },
  items: [
    { id: 1, palaceId: 1, lociIndex: 0, name: 'Front door', vividImage: 'a red door', cardId: null },
    { id: 2, palaceId: 1, lociIndex: 1, name: 'Kitchen', vividImage: null, cardId: null },
  ],
}

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn((url: string) => {
    if (url === '/api/palace') return Promise.resolve({ palaces: [full] })
    if (url === '/api/palace/1') return Promise.resolve(full)
    return Promise.resolve({ cards: [] })
  }),
  apiSend: vi.fn(() => Promise.resolve({})),
}))

import PalacePage from '../../app/palace/page'

beforeAll(() => {
  vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue({
    length: 1,
    item: () => null,
  } as unknown as DOMRectList)
})

afterEach(() => {
  cleanup()
  document.body.style.overflow = ''
})

async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30))
  })
}

async function openWalk(): Promise<HTMLElement> {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <PalacePage />
    </QueryClientProvider>,
  )
  fireEvent.click(await screen.findByText('Home palace'))
  const start = (await screen.findByText('Walk through')).closest('button') as HTMLButtonElement
  await vi.waitFor(() => expect(start.disabled).toBe(false))
  start.focus()
  fireEvent.click(start)
  await settle()
  return start
}

describe('/palace walk-through', () => {
  it('is a modal dialog and takes focus off the page behind it', async () => {
    const start = await openWalk()
    const dialog = screen.getByRole('dialog')
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.contains(document.activeElement)).toBe(true)
    expect(document.activeElement).not.toBe(start)
  })

  it('closes on Escape and gives focus back to the button that opened it', async () => {
    const start = await openWalk()
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    await settle()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(start)
  })
})
