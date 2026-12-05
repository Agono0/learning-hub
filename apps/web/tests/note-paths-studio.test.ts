/**
 * Notes > Paths: the workspace by namespace, the titles that cannot be a path,
 * and what a link reads like (spec KNW-561 and the link display rules).
 *
 * The screen exists because a note's title is its path and nothing showed that:
 * a title that could not be a path failed silently, and a namespace had no
 * place to be seen. These cases hold the two pure decisions the screen makes -
 * which titles are broken and why, and what a link to a target says to this
 * reader - and then render the screen so the listing, the collapsed deeper
 * notes and the panels are actually there.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const LONG_SEGMENT = 'x'.repeat(90)

const PAGES = {
  pages: [
    { id: 'p1', title: 'Exams', updatedAt: '2026-12-01T10:00:00.000Z' },
    { id: 'p2', title: 'Exams/Quant/Percentages', updatedAt: '2026-12-02T10:00:00.000Z' },
    { id: 'p3', title: 'Exams/Quant/Ratios', updatedAt: '2026-11-20T10:00:00.000Z' },
    { id: 'p4', title: 'Exams/Verbal', updatedAt: '2026-11-10T10:00:00.000Z' },
    { id: 'p5', title: 'Reading List', updatedAt: '2026-10-10T10:00:00.000Z' },
    { id: 'p6', title: '/Leading', updatedAt: '2026-10-01T10:00:00.000Z' },
    { id: 'p7', title: LONG_SEGMENT, updatedAt: '2026-10-02T10:00:00.000Z' },
    { id: 'p8', title: 'a/b/c/d/e/f/g', updatedAt: '2026-10-03T10:00:00.000Z' },
  ],
}

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: PAGES, isLoading: false, error: null }),
}))
vi.mock('@/lib/transport', () => ({ apiGet: async () => PAGES }))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))

import { NotePathsStudio, linkPreview, pathProblems } from '../src/components/notes/NotePathsStudio'

const html = () =>
  renderToStaticMarkup(React.createElement(NotePathsStudio)).replace(/<!-- -->/g, '')

describe('which titles cannot be a path', () => {
  it('names each broken title with its own reason', () => {
    const broken = pathProblems(PAGES.pages.map((page) => ({ title: page.title })))
    const byTitle = new Map(broken.map((item) => [item.title, item.problem]))
    expect(byTitle.get('/Leading')).toBe('empty-segment')
    expect(byTitle.get(LONG_SEGMENT)).toBe('segment-too-long')
    expect(byTitle.get('a/b/c/d/e/f/g')).toBe('too-many-segments')
    expect(byTitle.has('Exams/Quant/Ratios')).toBe(false)
  })
})

describe('what a link says', () => {
  const notes = PAGES.pages.map((page) => ({ title: page.title }))

  it('treats a title in the list as present', () => {
    const view = linkPreview(notes, 'Exams/Quant/Ratios', 'Private note')
    expect(view.state).toBe('ok')
    expect(view.text).toBe('Exams/Quant/Ratios')
    expect(view.broken).toBe(false)
  })

  it('treats a title that is not in the list as missing, and offers a fix', () => {
    const view = linkPreview(notes, 'Exams/Quant/Decimals', 'Private note')
    expect(view.state).toBe('missing')
    expect(view.text).toBe('Exams/Quant/Decimals')
    expect(view.offersFix).toBe(true)
  })

  it('never claims a note is private from a list that cannot show one', () => {
    const view = linkPreview(notes, 'Exams/Quant/Decimals', 'Private note')
    expect(view.state).not.toBe('private')
    expect(view.text).not.toBe('Private note')
  })
})

describe('the screen', () => {
  it('lists the top level with the deeper notes collapsed into a count', () => {
    const out = html()
    expect(out).toContain('data-testid="namespace-listing"')
    expect(out).toContain('Top level')
    expect(out).toContain('Exams')
    expect(out).toContain('Reading List')
    expect(out).toContain('3 deeper notes')
  })

  it('shows the broken titles rather than dropping them', () => {
    const out = html()
    expect(out).toContain('data-testid="broken-paths"')
    expect(out).toContain('a segment is empty')
    expect(out).toContain('there are too many segments')
  })

  it('offers the link preview and the four display modes', () => {
    const out = html()
    expect(out).toContain('data-testid="link-preview"')
    for (const mode of ['Title', 'Alias', 'Custom', 'Card']) expect(out).toContain(mode)
  })

  it('shows the four modes before a target is typed, and claims no preview yet', () => {
    // The modes are the point of the section, so they are on the screen from the
    // first paint; the preview itself waits for a title, and the hint says so
    // rather than leaving an empty panel that looks broken.
    const out = html()
    expect(out).toContain('data-testid="display-modes"')
    expect(out).toContain('data-testid="link-preview-hint"')
    expect(out).toContain('Type a note title above')
    expect(out).not.toContain('data-testid="display-text"')
  })
})
