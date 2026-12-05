/**
 * The heavy-package table and its eager rule (spec 16.40, SPD-003 rule 2).
 */
import { describe, expect, it } from 'vitest'
import {
  HEAVY_TABLE,
  heavyPackageFor,
  heavyRows,
  isEagerAllowedOn,
  isExemptPackage,
  parseHeavyTable,
} from '../src/perf/heavy'

describe('the shipped heavy table', () => {
  it('names each package once and gives each one a weight and a reason', () => {
    const names = HEAVY_TABLE.packages.map((entry) => entry.pkg)
    expect(new Set(names).size).toBe(names.length)
    for (const entry of HEAVY_TABLE.packages) {
      expect(entry.publishedUnpackedKb).toBeGreaterThan(0)
      expect(entry.why.length).toBeGreaterThan(20)
    }
  })

  it('does not list a package as both heavy and exempt', () => {
    const heavy = new Set(HEAVY_TABLE.packages.map((entry) => entry.pkg))
    for (const exempt of HEAVY_TABLE.alwaysEagerAllowed) expect(heavy.has(exempt.pkg)).toBe(false)
  })

  it('ranks the heaviest first for the screen', () => {
    const rows = heavyRows()
    for (let i = 1; i < rows.length; i += 1) {
      expect(rows[i - 1].publishedUnpackedKb).toBeGreaterThanOrEqual(rows[i].publishedUnpackedKb)
    }
  })
})

describe('heavyPackageFor', () => {
  it('matches the package and its subpaths', () => {
    expect(heavyPackageFor('three')?.pkg).toBe('three')
    expect(heavyPackageFor('three/examples/jsm/controls/OrbitControls')?.pkg).toBe('three')
    expect(heavyPackageFor('gsap/ScrollTrigger')?.pkg).toBe('gsap')
    expect(heavyPackageFor('@gsap/react')?.pkg).toBe('@gsap/react')
  })

  it('does not match a package whose name only starts the same way', () => {
    expect(heavyPackageFor('three-mesh-bvh')).toBeNull()
    expect(heavyPackageFor('cmdkx')).toBeNull()
    expect(heavyPackageFor('react')).toBeNull()
  })
})

describe('exemptions', () => {
  it('exempts the motion system and the component kit, with a reason', () => {
    expect(isExemptPackage('framer-motion')).toBe(true)
    expect(isExemptPackage('radix-ui')).toBe(true)
    expect(isExemptPackage('radix-ui/react-dialog')).toBe(true)
    expect(isExemptPackage('three')).toBe(false)
    expect(HEAVY_TABLE.alwaysEagerAllowed.every((entry) => entry.why.length > 30)).toBe(true)
  })
})

describe('isEagerAllowedOn', () => {
  it('allows nothing on a route by default', () => {
    expect(isEagerAllowedOn('cmdk', '/review')).toBe(false)
    expect(isEagerAllowedOn('react-markdown', '/review')).toBe(false)
  })

  it('accepts three on the one route that is itself a 3D scene', () => {
    expect(isEagerAllowedOn('three', '/palace-3d')).toBe(true)
    expect(isEagerAllowedOn('three', '/palace-3d/walk')).toBe(true)
    expect(isEagerAllowedOn('three', '/world')).toBe(false)
    expect(isEagerAllowedOn('three', '/palace-3d-viewer')).toBe(false)
  })

  it('allows an exempt package everywhere', () => {
    expect(isEagerAllowedOn('framer-motion', '/anywhere')).toBe(true)
  })

  it('allows anything that is not in the heavy table', () => {
    expect(isEagerAllowedOn('react', '/review')).toBe(true)
  })

  it('honours a route prefix in eagerOn on a segment boundary', () => {
    const table = parseHeavyTable({
      version: 1,
      spec: 'x',
      entries: 'x',
      rule: 'x',
      packages: [
        { pkg: 'three', publishedUnpackedKb: 100, why: 'a test entry', eagerOn: ['/scene'] },
      ],
      alwaysEagerAllowed: [],
      serverOnly: { note: 'x', globs: [] },
    })
    expect(isEagerAllowedOn('three', '/scene', table)).toBe(true)
    expect(isEagerAllowedOn('three', '/scene/walk', table)).toBe(true)
    expect(isEagerAllowedOn('three', '/scenes', table)).toBe(false)
    expect(isEagerAllowedOn('three', '/review', table)).toBe(false)
  })
})

describe('parseHeavyTable', () => {
  const base = {
    version: 1,
    spec: 'x',
    entries: 'x',
    rule: 'x',
    packages: [{ pkg: 'three', publishedUnpackedKb: 100, why: 'a test entry', eagerOn: [] }],
    alwaysEagerAllowed: [],
    serverOnly: { note: 'x', globs: [] },
  }

  it('rejects a package listed twice', () => {
    expect(() =>
      parseHeavyTable({ ...base, packages: [base.packages[0], { ...base.packages[0] }] }),
    ).toThrow(/appears twice/)
  })

  it('rejects a package with no weight', () => {
    expect(() =>
      parseHeavyTable({ ...base, packages: [{ ...base.packages[0], publishedUnpackedKb: 0 }] }),
    ).toThrow(/published weight/)
  })

  it('rejects an eagerOn entry that is not a route', () => {
    expect(() =>
      parseHeavyTable({
        ...base,
        packages: [{ ...base.packages[0], eagerOn: ['scene'] }],
      }),
    ).toThrow(/has no slash/)
  })

  it('rejects a package that is both heavy and exempt', () => {
    expect(() =>
      parseHeavyTable({
        ...base,
        alwaysEagerAllowed: [{ pkg: 'three', why: 'exempt for the test' }],
      }),
    ).toThrow(/both heavy and exempt/)
  })
})
