/**
 * The focus page at phone width: the task field comes before the control that starts the session
 * (#2256). The summary's Start is the one control that starts a session (AMB-2700 rule 5), and the
 * task it starts on lives in the draft panel, so on a phone the panel has to render first.
 *
 * A source assertion rather than a rendered one: the ordering is a class on the panel and a
 * position in the page's own tree, and jsdom has no layout to read a computed order from. This
 * catches the regression that matters - someone moving the panel back below the lifecycle, or
 * dropping the phone-only class and reordering desktop with it.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// Resolved from this file, not from process.cwd(), so it reads the same page from the repo root.
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(WEB, 'app', 'focus', 'page.tsx'), 'utf8')

describe('/focus phone start order', () => {
  it('puts the draft panel before the session lifecycle under max-sm only', () => {
    const panel = source.indexOf('<MotionSurface id="focus.page" when="view" className="max-sm:order-first">')
    const lifecycle = source.indexOf('<FocusLifecycle')
    expect(panel).toBeGreaterThan(-1)
    expect(lifecycle).toBeGreaterThan(-1)
    // The panel sits after the lifecycle in the source (desktop order) and is pulled in front of
    // it by an order class that only applies below the sm breakpoint.
    expect(panel).toBeGreaterThan(lifecycle)
    expect(source).not.toMatch(/className="order-first"/)
  })

  it('keeps the task field inside that panel', () => {
    const panel = source.indexOf('className="max-sm:order-first"')
    const taskField = source.indexOf("tShared('focPhone.draft.taskPlaceholder')")
    const panelEnd = source.indexOf('</MotionSurface>', panel)
    expect(taskField).toBeGreaterThan(panel)
    expect(panelEnd).toBeGreaterThan(taskField)
  })
})
