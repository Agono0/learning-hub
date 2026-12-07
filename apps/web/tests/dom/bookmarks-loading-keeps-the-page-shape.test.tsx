/**
 * /bookmarks: the loading state is the page's own shape, not three blocks standing in for it.
 *
 * The old loading state was a 192px stack of skeletons in a page that is 630px tall with a short
 * shelf, so the swap moved everything below it by 241px and the browser measured a 0.26 layout
 * shift (CLS 0.26 on /bookmarks, no recent input). What is pinned here is the shape: while the
 * shelf is still loading the page already shows its header and both of its forms, and the list
 * area it will fill is the same box in both states, so the rows replace the skeleton inside a
 * height that does not change.
 *
 * The layout itself is proven in the browser (`tests/browser/motion-entrances/bookmarks.mjs`); jsdom
 * has no layout, so all this can hold is the structure that makes the layout stable.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

// The list area is a fixed height that scrolls, not a minimum that grows: a shelf past 20rem used
// to grow the page as its rows arrived (#5871), which moved everything below it by the difference.
const LIST_AREA = '[class*="h-[20rem]"]'

let shelfAnswer: () => Promise<unknown> = () => new Promise(() => {})

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async (path: string) => {
    if (path.startsWith('/api/bookmarks')) return shelfAnswer()
    if (path.startsWith('/api/tags')) return { tags: [] }
    if (path.includes('workspaces')) return { workspaces: [{ id: 'w1' }] }
    return { pages: [] }
  }),
  apiSend: vi.fn(async () => ({ ok: true })),
}))
;(globalThis as unknown as { React: typeof React }).React = React

import { Bookmarks } from '../../src/components/Bookmarks'

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  shelfAnswer = () => new Promise(() => {})
})

describe('Bookmarks loading state', () => {
  it('shows the page header and both of its forms while the shelf is loading', () => {
    render(<Bookmarks />)
    const region = document.querySelector('[aria-busy="true"]')
    expect(region).toBeTruthy()
    // the header's own heading, not a skeleton standing in for it
    expect(region?.querySelector('header')).toBeTruthy()
    // the add-link field and the new-group field: the page's two forms, both usable-looking
    expect(region?.querySelectorAll('input').length).toBeGreaterThanOrEqual(2)
  })

  it('reserves the list area the shelf will fill, in both states', async () => {
    const loading = render(<Bookmarks />)
    const region = document.querySelector(LIST_AREA)
    expect(region).toBeTruthy()
    expect(region!.className).toContain('overflow-y-auto')
    loading.unmount()

    shelfAnswer = async () => ({
      ungrouped: [
        {
          id: 'bm-1',
          kind: 'page',
          target: 'page-1',
          title: 'Attention and memory',
          groupId: null,
          orderIndex: 'a0',
          broken: false,
          createdAt: '2026-12-06T08:00:00.000Z',
        },
      ],
      groups: [],
    })
    render(<Bookmarks />)
    await screen.findByText('Attention and memory')
    // the same reserved box the loading state drew, so the rows land inside it rather than growing
    // the page
    expect(document.querySelector(LIST_AREA)).toBeTruthy()
  })
})
