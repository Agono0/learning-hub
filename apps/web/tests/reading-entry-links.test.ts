/**
 * Every screen of the reading surface is a screen a reader can reach (slice S15, READ-1).
 *
 * The studio and the tools existed as routes reachable by typing the URL and by nothing else:
 * `href="/reading/studio"` appeared zero times in the app, and `href="/reading/tools"` appeared once,
 * inside `/reading/tools` itself. `/reading/tools` has since been deleted (#2386) - a page built from
 * constants that the nav presented as a tool - so the surface has three ways in, not four. The nav
 * below is what `/reading` renders, so rendering it is what proves they exist; the source assertions then prove the shelf really renders it and
 * keeps its own header links, which a component render on its own cannot see.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ReadingSubNav } from '@/components/reading/ReadingSubNav'

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(join(WEB, path), 'utf8')

const SHELF = 'app/reading/page.tsx'
const SCREENS = [
  'app/reading/page.tsx',
  'app/reading/studio/page.tsx',
  'app/reading/lists/page.tsx',
  'app/reading/split/page.tsx',
  // Pen settings was reachable by typing `/reading/pen` and by nothing else; highlights by one card
  // at the foot of the shelf. Both are screens of the surface, so both are held to the same rule.
  'app/reading/pen/page.tsx',
  'app/reading/highlights/page.tsx',
]

/** The route a page file serves, which is also what it passes to the nav. */
const routeOf = (screen: string) =>
  screen.replace('app/reading', '/reading').replace('/page.tsx', '')

describe('the reading surface has a way in', () => {
  const html = renderToString(h(ReadingSubNav, { current: '/reading' }))

  it('the shelf links to the studio, the lists and the split view', () => {
    for (const href of ['/reading/studio', '/reading/lists', '/reading/split']) {
      expect(html, `the reading nav must link to ${href}`).toContain(`href="${href}"`)
    }
  })

  it('the shelf is the current screen in the nav it renders', () => {
    expect(html).toContain('aria-current="page"')
  })

  it('the shelf keeps its own header links to the studio and the lists', () => {
    const shelf = read(SHELF)
    for (const href of ['/reading/studio', '/reading/lists', '/reading/split']) {
      expect(shelf, `${SHELF} must keep a header link to ${href}`).toContain(`href="${href}"`)
    }
  })

  it('every screen of the surface renders the same nav, marked with itself', () => {
    for (const screen of SCREENS) {
      expect(read(screen), `${screen} must render the reading nav`).toContain(
        `<ReadingSubNav current="${routeOf(screen)}" />`,
      )
    }
  })

  it('no route under the surface is URL-only', () => {
    for (const target of SCREENS.map(routeOf)) {
      expect(html, `the nav must reach ${target}`).toContain(`href="${target}"`)
    }
  })

  it('the shelf and the studio do not share a title', () => {
    expect(read(SHELF)).toContain("tIdle('l6.rpage.title')")
    expect(read('app/reading/studio/page.tsx')).toContain("t('l6d.studio.title')")
    expect(read(SHELF)).not.toContain('title="Reading Studio"')
  })
})
