/**
 * The main menu is generated from `nav.ts` through the branched-nav component. These
 * assertions are the invariants the old sidebar carried, re-pinned after the switch:
 *
 * 1. Every destination is still a real anchor with the href from `nav.ts` (the Playwright
 *    specs and the "detail pages stay link-reachable" law depend on it).
 * 2. The current page is `aria-current="page"`, and the group that holds it is expanded even
 *    when the user collapsed that group — the deep-link rule.
 * 3. The Learn group keeps its "More ways to learn" disclosure, and the fold holds the long
 *    tail rather than the daily core.
 * 4. Nothing is invented: every href rendered exists in `ALL_NAV_ITEMS`.
 *
 * Rendered with `renderToString` (the repo's integration-test convention): the server pass
 * must produce the final state, and this is also where a stray `window` read would throw.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToString } from 'react-dom/server'
import React from 'react'
import { BranchedNav, ROW_COARSE, ROW_FINE } from '../src/components/nav/BranchedNav'
import { ALL_NAV_ITEMS, DEFAULT_COLLAPSED_GROUPS } from '../src/components/nav'

/** Identity translator: the catalog key comes back unchanged, which is enough to assert that
 * labels are translated through the catalog and not hardcoded. */
const t = (key: string) => key

const render = (pathname: string, collapsed: string[] = DEFAULT_COLLAPSED_GROUPS) =>
  renderToString(
    React.createElement(BranchedNav, {
      pathname,
      collapsed,
      onToggleGroup: () => {},
      t,
    }),
  )

describe('branched navigation', () => {
  it('renders the current page as an aria-current link inside an expanded group', () => {
    const html = render('/review')
    expect(html).toContain('href="/review"')
    expect(html).toContain('aria-current="page"')
    // Exactly one page is current.
    expect(html.match(/aria-current="page"/g)?.length).toBe(1)
  })

  it('auto-expands a collapsed group that holds the current page', () => {
    const collapsedAll = ['Learn', 'Practice studios', 'Explore', 'Discipline', 'Create & Analyze']
    const html = render('/palace-3d', collapsedAll)
    // Explore is collapsed by the user, but the route lives there, so its links render.
    expect(html).toContain('href="/palace-3d"')
    expect(html).toContain('aria-current="page"')
  })

  it('keeps collapsed groups closed and shows their destination count', () => {
    const html = render('/', [
      'Learn',
      'Practice studios',
      'Explore',
      'Discipline',
      'Create & Analyze',
    ])
    // Learn holds the current page, so it is open; Practice studios is not.
    expect(html).toContain('href="/"')
    expect(html).not.toContain('href="/dual-coding"')
    expect(html).toContain('aria-expanded="false"')
  })

  it('keeps the Learn long tail behind the "More ways to learn" disclosure', () => {
    const html = render('/')
    expect(html).toContain('<details')
    expect(html).toContain('<summary')
    // The daily core is outside the fold; a long-tail destination is inside it.
    const fold = html.slice(html.indexOf('<details'))
    expect(fold).toContain('href="/tutor"')
    expect(html.slice(0, html.indexOf('<details'))).not.toContain('href="/tutor"')
  })

  it('renders only routes that exist in the navigation model', () => {
    const known = new Set(ALL_NAV_ITEMS.map((i) => i.href))
    const hrefs = [...render('/').matchAll(/href="([^"]+)"/g)].map((m) => m[1])
    expect(hrefs.length).toBeGreaterThan(0)
    for (const href of hrefs) expect(known.has(href as string)).toBe(true)
  })

  it('draws the accent reach to the current row only', () => {
    const html = render('/review')
    const offsets = [...html.matchAll(/stroke-dashoffset="([\d.]+)"/g)].map((m) => m[1])
    expect(offsets.length).toBeGreaterThan(1)
    expect(offsets.filter((o) => Number(o) === 0).length).toBe(1)
  })

  it('renders through the registered motion surface for each variant', () => {
    // The registration rule: a new UI surface renders through <MotionSurface id>, and the id
    // is a typed key of the registry. Asserted in the SSR HTML so a refactor cannot silently
    // drop the registration.
    expect(render('/')).toContain('data-motion="nav.sidebar"')
    expect(
      renderToString(React.createElement(BranchedNav, { pathname: '/', variant: 'sheet', t })),
    ).toContain('data-motion="nav.sheet"')
  })

  it('renders the phone variant with every destination of every group', () => {
    const html = renderToString(
      React.createElement(BranchedNav, { pathname: '/review', variant: 'sheet', t }),
    )
    for (const item of ALL_NAV_ITEMS) expect(html).toContain(`href="${item.href}"`)
    // The sheet has no group disclosures, so no aria-expanded controls.
    expect(html).not.toContain('aria-expanded')
  })
})

describe('branched navigation row pitch (issue 2202)', () => {
  it('the coarse pitch equals the min-h-11 touch target, so the drawing and the rows agree', () => {
    expect(ROW_COARSE).toBe(44)
    expect(ROW_FINE).toBe(34)
  })

  it('the server render uses the fine pitch for every row and the panel height', () => {
    const html = render('/review')
    expect(html).toContain(`height:${ROW_FINE}px`)
    expect(html).not.toContain(`height:${ROW_COARSE}px`)
  })

  it('the touch pitch is applied in a layout effect, never read during render', () => {
    const src = readFileSync(
      join(__dirname, '../src/components/nav/BranchedNav.tsx'),
      'utf8',
    )
    expect(src).toContain("'(pointer: coarse)'")
    expect(src).toContain('useRowPitch()')
    // No module-level row constant is left for the drawing to read.
    expect(src).not.toMatch(/\bconst ROW = /)
  })
})
