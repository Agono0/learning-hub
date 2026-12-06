/**
 * Graph history with no pages yet (first-run lane).
 *
 * The page used to draw the slider, the play control and a "0 pages · 0 links" line and then stop:
 * a new space looked broken instead of new. These render the real component through its state seam
 * so the empty branch, the drawn branch, both languages and the Arabic plural forms are covered
 * without a workspace behind it.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { GraphHistory } from '../src/components/graph/GraphHistory'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const RANGE = { from: Date.UTC(2025, 0, 1), to: Date.UTC(2026, 0, 1) }

const EMPTY = { date: '2026-01-01', incomplete: false, nodes: [], links: [] }
const DRAWN = {
  date: '2026-01-01',
  incomplete: false,
  nodes: [
    { id: 'p1', title: 'First page' },
    { id: 'p2', title: 'Second page' },
  ],
  links: [{ sourceId: 'p1', targetId: 'p2' }],
}

type Snapshot = {
  date: string
  incomplete: boolean
  nodes: { id: string; title: string }[]
  links: { sourceId: string; targetId: string }[]
}

const withNodes = (n: number): Snapshot => ({
  date: '2026-01-01',
  incomplete: false,
  nodes: Array.from({ length: n }, (_, i) => ({ id: `p${i}`, title: `Page ${i}` })),
  links: [],
})

const html = (locale: string, at: Snapshot) =>
  stripIsolates(
    renderToStaticMarkup(
      React.createElement(GraphHistory, {
        t: createTranslator(locale).t,
        locale,
        initialRange: RANGE,
        initialAt: at,
      }),
    ).replace(/<!-- -->/g, ''),
  )

describe('GraphHistory empty state', () => {
  it('explains a space with no pages instead of drawing nothing', () => {
    const out = html('en', EMPTY)
    expect(out).toContain('Nothing to draw yet')
    expect(out).toContain('This graph draws the links between your pages over time.')
    expect(out).toContain('href="/notes"')
    expect(out).toContain('Open your notes')
    // The counts line still tells the truth about the date being looked at, as language.
    expect(out).toContain('no pages · no links')
    // No graph drawing: the only svg left is the empty state's icon.
    expect(out).not.toContain('viewBox="0 0 520 520"')
  })

  it('says the same thing in Arabic, from the catalog rather than the fallback', () => {
    const out = html('ar', EMPTY)
    expect(out).toContain('لا شيء لرسمه بعد')
    expect(out).toContain('افتح ملاحظاتك')
    expect(out).not.toContain('Nothing to draw yet')
    expect(out).not.toContain('Open your notes')
  })

  it('uses Arabic plural forms for zero, not a count of nothing', () => {
    const out = html('ar', EMPTY)
    expect(out).toContain('لا صفحات · لا روابط')
    expect(out).not.toContain('0 صفحة')
    expect(out).not.toContain('0 رابط')
  })

  it('uses Arabic dual and few forms once there are pages', () => {
    const out = html('ar', DRAWN)
    expect(out).toContain('صفحتان · رابط واحد')
  })

  it('writes the speed in the form Arabic gives each number', () => {
    const ar = html('ar', EMPTY)
    expect(ar).toContain('يوم واحد في الثانية')
    expect(ar).toContain('يومان في الثانية')
    expect(ar).toContain('أيام في الثانية')
    expect(ar).not.toContain('1 أيام')
    const en = html('en', EMPTY)
    expect(en).toContain('5 days per second')
  })

  it('localises the date on an Arabic page', () => {
    expect(html('ar', EMPTY)).toContain('يناير')
    expect(html('en', EMPTY)).toContain('Jan')
  })

  it('writes every Arabic count form, and leaves no placeholder behind', () => {
    expect(html('ar', withNodes(1))).toContain('صفحة واحدة')
    expect(html('ar', withNodes(2))).toContain('صفحتان')
    expect(html('ar', withNodes(3))).toContain('3 صفحات')
    expect(html('ar', withNodes(11))).toContain('11 صفحة')
    for (const n of [0, 1, 2, 3, 11]) {
      expect(html('ar', withNodes(n))).not.toMatch(/\{[a-zA-Z]/)
      expect(html('en', withNodes(n))).not.toMatch(/\{[a-zA-Z]/)
    }
  })

  it('draws the graph, and no empty state, once there are pages', () => {
    const out = html('en', DRAWN)
    expect(out).toContain('<svg')
    expect(out).toContain('First page')
    expect(out).not.toContain('Nothing to draw yet')
    expect(out).toContain('2 pages · 1 link')
  })
})
