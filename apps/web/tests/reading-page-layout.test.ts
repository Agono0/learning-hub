/**
 * The reading page layout (lane 07, issue 2369 and the #3209 pick).
 *
 * The shelf used to be a 260px column with the session bar inside it, and the reader was second in
 * the source order. These source-level assertions pin the shape the redesign ships: the session bar
 * is outside the shelf grid, the reader is the first column, the shelf can be shown or hidden, the
 * passage comes before the slider, and the three data panels sit in one collapsible group. Nothing
 * here renders the page; the layout itself is proven by the CI screenshot job, not by this file.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(join(WEB, path), 'utf8')

const PAGE = read('app/reading/page.tsx')
const EN = read('../../packages/core/src/i18n/catalogs/lanes/l6-reading-literals.ts')
const AR = read('../../packages/core/src/i18n/catalogs/lanes/l6-reading-literals.ar.ts')

const indexOf = (needle: string) => {
  const at = PAGE.indexOf(needle)
  expect(at, `missing in page.tsx: ${needle}`).toBeGreaterThanOrEqual(0)
  return at
}

describe('reading page layout', () => {
  it('no longer renders the direction proposals in place of the page', () => {
    expect(PAGE).not.toContain('ReadingDirections')
    expect(PAGE).not.toContain('useDirectionParam')
    expect(PAGE).not.toContain('?direction=')
  })

  it('keeps the session bar outside the shelf grid', () => {
    const grid = indexOf('grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]')
    const bar = indexOf('<GuestSessionBar />')
    expect(bar).toBeLessThan(grid)
    // Nothing between the grid opening and its close may render the bar again.
    const gridClose = PAGE.indexOf('</MotionSurface>', grid)
    expect(PAGE.slice(grid, gridClose)).not.toContain('<GuestSessionBar')
  })

  it('puts the reader in the first column and the shelf after it', () => {
    expect(PAGE).toContain('<section className="order-1 min-w-0 space-y-3">')
    expect(PAGE).toContain('order-2 min-w-0 space-y-2')
    expect(indexOf('order-1 min-w-0')).toBeLessThan(indexOf('order-2 min-w-0'))
  })

  it('gives the shelf a toggle that reports its state and controls it', () => {
    expect(PAGE).toContain('aria-controls="reading-shelf"')
    expect(PAGE).toContain('aria-expanded={shelfOpen}')
    expect(PAGE).toContain('id="reading-shelf"')
    expect(PAGE).toContain("tIdle('l6x.page.shelfToggle', { count: librarySources.length })")
    // Shown by default only when no passage is open; the member's choice wins once made.
    expect(PAGE).toContain('const shelfOpen = shelfOpenChoice ?? !(source && fragment)')
  })

  it('puts the passage before the position slider in the incremental panel', () => {
    const passage = indexOf('max-h-[60vh] overflow-y-auto')
    const slider = indexOf("label={tIdle('l6.rpage.position')}")
    expect(passage).toBeLessThan(slider)
    // The old position, below the gloss list, is gone: exactly one passage block in that panel.
    expect(PAGE.split('max-h-[60vh] overflow-y-auto').length - 1).toBe(1)
  })

  it('groups the three data panels under one "Your data" disclosure', () => {
    const details = indexOf('<details className="panel p-4">')
    const detailsEnd = PAGE.indexOf('</details>', details)
    const group = indexOf("tIdle('l6x.page.yourData')")
    expect(group).toBeGreaterThan(details)
    expect(group).toBeLessThan(detailsEnd)
    expect(PAGE.slice(details, group)).toContain('<summary')
    for (const panel of ['<LibraryProgressPanel', '<SourceTrashPanel', '<ReadingPrivacyPanel']) {
      const at = indexOf(panel)
      expect(at).toBeGreaterThan(group)
      expect(at).toBeLessThan(detailsEnd)
    }
  })

  it('keeps the page header links and the shelf title key the other reading tests pin', () => {
    for (const href of ['/reading/studio', '/reading/lists', '/reading/split', '/reading/tools']) {
      expect(PAGE).toContain(`href="${href}"`)
    }
    expect(PAGE).toContain("tIdle('l6.rpage.title')")
  })

  it('has the new copy in both locales with the same placeholders', () => {
    for (const key of ['l6x.page.shelfToggle', 'l6x.page.yourData']) {
      expect(EN).toContain(`'${key}'`)
      expect(AR).toContain(`'${key}'`)
    }
    expect(EN).toContain(
      "'l6x.page.shelfToggle': 'Shelf: {count, plural, one {# source} other {# sources}}'",
    )
    expect(AR).toContain(
      "'قائمة المصادر: {count, plural, zero {لا مصادر} one {مصدر واحد} two {مصدران} few {# مصادر} many {# مصدرًا} other {# مصدر}}'",
    )
  })

  it('no longer tells the member the shelf is on a fixed side', () => {
    expect(EN).not.toContain('Pick a source on the left')
    expect(AR).not.toContain('من القائمة على اليمين')
    expect(EN).toContain("'l6x.page.pickPrefix': 'Pick a source from the shelf, or click'")
  })
})
