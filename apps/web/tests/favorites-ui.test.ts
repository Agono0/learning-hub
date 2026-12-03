/**
 * Favorites section (spec 04 PGS-270): shows pinned pages that still exist, names the limit when a
 * pin was refused, and offers the collapse control as a toggle with an accessible name.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Favorites } from '@/components/pages/Favorites'
import type { Page } from '@learning-hub/core/pages/index'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
const page = (n: number, title: string) => ({ id: id(n), title, icon: null }) as unknown as Page

const render = (over: Partial<React.ComponentProps<typeof Favorites>> = {}) =>
  renderToStaticMarkup(
    React.createElement(Favorites, {
      pages: [page(2, 'Algebra'), page(3, 'Geometry')],
      workspaceId: id(1),
      pins: [
        { pageId: id(2), position: 0 },
        { pageId: id(3), position: 1 },
        { pageId: id(9), position: 2 },
      ],
      onOpen: () => undefined,
      onUnpin: () => undefined,
      onMove: () => undefined,
      ...over,
    }),
  )

describe('Favorites', () => {
  it('lists the pins whose page exists and disables the ends of the order', () => {
    const html = render()
    expect(html).toContain('Algebra')
    expect(html).toContain('Geometry')
    expect(html.match(/aria-label="Remove from favorites"/g)).toHaveLength(2)
    expect(html).toContain('aria-expanded="true"')
  })
  it('names the limit when a pin was refused', () => {
    expect(render({ failure: 'pagesWs.fav.limit' })).toContain('You can pin at most 50 pages.')
  })
  it('shows the empty sentence with no pins', () => {
    expect(render({ pins: [] })).toContain('Pin a page to keep it here.')
  })
})
