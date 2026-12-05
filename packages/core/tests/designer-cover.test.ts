import { describe, expect, it } from 'vitest'
import { COVER_BAND_ASPECT, coverUrl, coverView, removeCover } from '../src/pages/cover'
import type { Page } from '../src/pages/types'

const page = (cover: Record<string, unknown> | null): Page => ({
  id: 'page-1',
  workspaceId: 'ws-1',
  parentId: null,
  kind: 'doc',
  title: 'A page',
  icon: 'file',
  cover,
  properties: { pinned: true },
  position: 'a0',
  locked: false,
  width: null,
  createdAt: 1,
  updatedAt: 2,
  deletedAt: null,
  deletedRootId: null,
})

describe('a cover at the top of a page (DSG-11900)', () => {
  it('draws above the name and keeps its own proportions', () => {
    const view = coverView({ cover: { url: '/files/cover.png' }, surface: 'page' })
    expect(view.src).toBe('/files/cover.png')
    expect(view.band).toEqual({ aspect: COVER_BAND_ASPECT })
    expect(view.fit).toBe('cover')
  })

  it('shows no band at all on a page with no cover', () => {
    const view = coverView({ cover: null, surface: 'page' })
    expect(view.src).toBeNull()
    expect(view.band).toBeNull()
    expect(view.empty).toBe(true)
  })

  it('never shows one page cover on another', () => {
    expect(coverUrl(page({ url: '/a.png' }).cover)).toBe('/a.png')
    expect(coverUrl(page(null).cover)).toBeNull()
    expect(coverUrl(page({ url: '  ' }).cover)).toBeNull()
  })

  it('shows no cover in a list row', () => {
    expect(coverView({ cover: { url: '/a.png' }, surface: 'list' }).src).toBeNull()
    expect(coverView({ cover: { url: '/a.png' }, surface: 'list' }).band).toBeNull()
  })

  it('carries no text and is never a link', () => {
    const view = coverView({ cover: { url: '/a.png' }, surface: 'page' })
    expect(view.alt).toBe('')
    expect(view.href).toBeNull()
  })
})

describe('removing a cover (DSG-11901)', () => {
  it('leaves the name, the blocks and the settings as they were', () => {
    const before = page({ url: '/a.png' })
    const after = removeCover(before)
    expect(after.cover).toBeNull()
    expect(after.title).toBe(before.title)
    expect(after.properties).toEqual(before.properties)
    expect(after.icon).toBe(before.icon)
    expect(after.position).toBe(before.position)
    expect(after.locked).toBe(before.locked)
  })

  it('leaves a plain top with no message', () => {
    const view = coverView({ cover: removeCover(page({ url: '/a.png' })).cover, surface: 'page' })
    expect(view.empty).toBe(true)
    expect(view.notice).toBeNull()
  })
})

describe('a cover in print and for a reader (DSG-11902)', () => {
  it('prints at the paper width in one piece', () => {
    const view = coverView({ cover: { url: '/a.png' }, surface: 'print' })
    expect(view.printWidth).toBe('100%')
    expect(view.pageBreakInside).toBe('avoid')
  })

  it('prints nothing where there is no cover', () => {
    expect(coverView({ cover: null, surface: 'print' }).src).toBeNull()
  })

  it('does not hold the page text back for the picture', () => {
    expect(coverView({ cover: { url: '/a.png' }, surface: 'page' }).loading).toBe('lazy')
  })
})

describe('a cover the device cannot show (DSG-11903)', () => {
  it('leaves the plain top with no frame, no line and no retry', () => {
    const view = coverView({ cover: { url: '/missing.png' }, surface: 'page', failed: true })
    expect(view.src).toBeNull()
    expect(view.band).toBeNull()
    expect(view.empty).toBe(true)
    expect(view.notice).toBeNull()
    expect(view.retry).toBe(false)
  })
})
