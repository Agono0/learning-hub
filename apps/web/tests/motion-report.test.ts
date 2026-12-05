import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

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
    // The invariant, not a total: every registered surface is in exactly one bucket, so the three
    // buckets account for the registry. A hardcoded 266 went stale the moment two surfaces were
    // retired, and bumping the number would have hidden whichever one was miscounted next time.
    expect(report.surfaces).toHaveLength(report.registered)
    expect(count('rendered') + count('declared') + count('unrendered')).toBe(report.registered)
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
