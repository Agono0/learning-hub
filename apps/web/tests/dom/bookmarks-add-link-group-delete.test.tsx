/**
 * /bookmarks: a refused add-link keeps the typed link, and a refused group delete keeps its confirm.
 *
 * jsdom render with the transport mocked, not a browser render. Before the change both writes were
 * `void api(...)`: the link field was cleared before the request and the delete confirm closed
 * first, so a refusal looked like success and the group stayed with no word.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiSend = vi.fn(async (..._a: unknown[]) => {
  throw new Error('HTTP 500: {"error":"boom"}')
})
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async (path: string) => {
    if (path.startsWith('/api/bookmarks'))
      return {
        ungrouped: [],
        groups: [{ id: 'g1', name: 'Reading', orderIndex: 'a', bookmarks: [] }],
      }
    if (path.startsWith('/api/tags')) return { tags: [] }
    if (path.includes('workspaces')) return { workspaces: [{ id: 'w1' }] }
    return { pages: [] }
  }),
  apiSend: (...a: unknown[]) => apiSend(...a),
}))
;(globalThis as unknown as { React: typeof React }).React = React

import { Bookmarks } from '../../src/components/Bookmarks'

afterEach(() => {
  cleanup()
  apiSend.mockClear()
  window.localStorage.clear()
})

describe('Bookmarks refused writes', () => {
  it('keeps the typed link and says the add failed', async () => {
    render(<Bookmarks />)
    await screen.findByText('Reading')
    const input = screen.getAllByRole('textbox')[0] as HTMLInputElement
    fireEvent.change(input, { target: { value: 'https://example.com/a' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    await waitFor(() => expect(apiSend).toHaveBeenCalled())
    await waitFor(() => expect(document.body.textContent ?? '').not.toBe(''))
    await waitFor(() => expect(input.value).toBe('https://example.com/a'))
    expect(document.body.textContent ?? '').not.toContain('boom')
    expect(document.querySelector('.text-danger-text')).toBeTruthy()
  })

  it('clears the link when the add is accepted', async () => {
    apiSend.mockImplementationOnce(async () => ({ ok: true }))
    render(<Bookmarks />)
    await screen.findByText('Reading')
    const input = screen.getAllByRole('textbox')[0] as HTMLInputElement
    fireEvent.change(input, { target: { value: 'https://example.com/b' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    await waitFor(() => expect(input.value).toBe(''))
  })

  it('keeps the delete confirm open and says the delete failed', async () => {
    render(<Bookmarks />)
    await screen.findByText('Reading')
    fireEvent.click(screen.getByRole('button', { name: /delete/i }))
    const choices = Array.from(document.querySelectorAll('button')).filter((b) =>
      b.parentElement?.className.includes('flex-wrap'),
    )
    expect(choices.length).toBe(3)
    fireEvent.click(choices[0] as HTMLElement)
    await screen.findByRole('alert')
    expect(
      Array.from(document.querySelectorAll('button')).filter((b) =>
        b.parentElement?.className.includes('flex-wrap'),
      ).length,
    ).toBe(3)
  })
})
