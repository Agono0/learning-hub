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
}

interface Report {
  registered: number
  used: number
  unused: string[]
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

  it('counts rendered surfaces and the unused ones consistently', () => {
    expect(report.used).toBe(report.registered - report.unused.length)
    for (const id of report.unused) {
      const row = report.surfaces.find((s) => s.id === id)
      expect(row?.files).toHaveLength(0)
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
