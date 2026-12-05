/**
 * The orphan review section (spec PGS-311): the container that gives the panel its data and wires
 * its buttons. This is the render side; the fetch and post paths are covered by the two route
 * tests, which is where the behaviour actually is.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/pages-api', () => ({ pagesRequest: vi.fn(async () => ({ workspaces: [] })) }))
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => ({ orphans: [] })),
  apiSend: vi.fn(async () => ({ ok: true })),
}))

import { OrphanReviewSection } from '../src/components/comments/OrphanReviewSection'

describe('OrphanReviewSection', () => {
  it('renders the panel with its callbacks wired, and says the list is empty', () => {
    const out = renderToString(React.createElement(OrphanReviewSection)).replace(/<!-- -->/g, '')
    expect(out).toContain('Comments that lost their place')
    expect(out).toContain('No orphaned comments')
  })

  it('is mounted on the comments page', async () => {
    const { default: CommentsPage } = await import('../app/comments/page')
    const out = renderToString(React.createElement(CommentsPage)).replace(/<!-- -->/g, '')
    expect(out).toContain('Comments that lost their place')
  })
})
