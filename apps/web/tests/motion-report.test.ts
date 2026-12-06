import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MOTION_SURFACES } from '../src/motion/surfaces'

const ROOT = resolve(import.meta.dirname, '../../..')

interface SurfaceRow {
  id: string
  archetype: string
  purpose: string
  tier: string
  reduced: string
  files: string[]
  implementedIn: string | null
  bucket: 'rendered' | 'declared' | 'unrendered'
}

interface Report {
  registered: number
  rendered: number
  declared: number
  unrendered: string[]
  declaredIds: string[]
  unknownIds: string[]
  surfaces: SurfaceRow[]
}

function runReport(): Report {
  const out = execFileSync(process.execPath, ['scripts/motion-report.mjs', '--json'], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  return JSON.parse(out) as Report
}

describe('motion report', () => {
  const report = runReport()

  it('lists every registered surface once', () => {
    expect(report.registered).toBeGreaterThan(0)
    expect(report.surfaces).toHaveLength(report.registered)
    expect(new Set(report.surfaces.map((s) => s.id)).size).toBe(report.registered)
  })

  it('gives every surface a real archetype and a purpose', () => {
    const archetypes = [
      'entrance',
      'list-stagger',
      'masked-reveal',
      'shared-layout',
      'press',
      'scrub-story',
      'static',
    ]
    for (const surface of report.surfaces) {
      expect(archetypes).toContain(surface.archetype)
      expect(surface.purpose.length).toBeGreaterThan(0)
      expect(['all', 'high-only']).toContain(surface.tier)
    }
  })

  it('puts every surface in exactly one of rendered, declared, unrendered', () => {
    const count = (bucket: SurfaceRow['bucket']) =>
      report.surfaces.filter((s) => s.bucket === bucket).length
    expect(report.rendered).toBe(count('rendered'))
    expect(report.declared).toBe(count('declared'))
    expect(report.unrendered).toHaveLength(count('unrendered'))
    expect(report.rendered + report.declared + report.unrendered.length).toBe(report.registered)
    // The registry's own size, which is what this pin is for: every key in `MOTION_SURFACES`,
    // counted from the type itself rather than written down here. It said 266 while the report could
    // only see 264 of them, because the id pattern in `scripts/motion-report.mjs` allowed one dot
    // and every `.page` / `.list` surface has two. Nineteen surfaces were missing from the report
    // and this number could not show it. A literal could not show the next drift either: it said 283
    // while the registry had 286, so the pin was three short on the day it was written. Comparing
    // against the type keeps the check and loses the miscount.
    expect(report.registered).toBe(Object.keys(MOTION_SURFACES).length)
  })

  it('finds the render site of a surface id with two dots (#3491)', () => {
    // The usage scan had the same one-dot pattern the registry scan had, so every `.page` and
    // `.list` surface that is rendered was reported as "not rendered yet". These render through
    // `<MotionSurface>` today; a one-dot pattern would put them back in `unrendered`.
    for (const id of ['backup.safety.page', 'notes.transfer.page', 'courses.page.list']) {
      const row = report.surfaces.find((s) => s.id === id)
      expect(row?.bucket, id).toBe('rendered')
      expect(row?.files.length, id).toBeGreaterThan(0)
    }
    expect(report.unrendered).toEqual([])
  })

  it('defines each bucket by its evidence', () => {
    for (const row of report.surfaces) {
      if (row.bucket === 'rendered') expect(row.files.length, row.id).toBeGreaterThan(0)
      if (row.bucket === 'declared') {
        expect(row.files, row.id).toHaveLength(0)
        expect(row.implementedIn, row.id).toBeTruthy()
        expect(report.declaredIds).toContain(row.id)
      }
      if (row.bucket === 'unrendered') {
        expect(row.files, row.id).toHaveLength(0)
        expect(report.unrendered).toContain(row.id)
      }
    }
  })

  it('reports no id that is rendered but missing from the registry', () => {
    expect(report.unknownIds).toEqual([])
  })

  it('finds the surfaces that are already rendering', () => {
    const rendered = new Set(report.surfaces.filter((s) => s.files.length).map((s) => s.id))
    for (const id of ['decks.color', 'cards.versions', 'nav.sidebar', 'nav.sheet']) {
      expect(rendered.has(id)).toBe(true)
    }
  })
})
