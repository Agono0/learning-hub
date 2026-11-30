/**
 * The catalog is the only source of permission copy (PRM-060 rules 2 and 3): the Permission Center
 * and the nudge read titles, summaries and denial impact from `PERMISSION_CATALOG`, and neither
 * component repeats a catalog sentence as its own literal.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PERMISSION_CATALOG, PERMISSION_IDS } from '@learning-hub/core/permissions/index'

const COMPONENTS = [
  'apps/web/src/components/PermissionCenter.tsx',
  'apps/web/src/components/PermissionNudge.tsx',
]

const read = (path: string) => readFileSync(join(process.cwd(), '..', '..', path), 'utf8')

describe('permission copy', () => {
  it('is read from the catalog, not written into a component', () => {
    for (const path of COMPONENTS) {
      const source = read(path)
      expect(source, `${path} imports the catalog`).toContain('PERMISSION_CATALOG')
      for (const id of PERMISSION_IDS) {
        const def = PERMISSION_CATALOG[id]
        expect(source, `${path} repeats the ${id} summary`).not.toContain(def.summary)
        for (const impact of def.deniedImpact) {
          expect(source, `${path} repeats a ${id} denial line`).not.toContain(impact)
        }
      }
    }
  })

  it('renders the whole catalog, including unsupported entries', () => {
    const source = read('apps/web/src/components/PermissionCenter.tsx')
    expect(source).toContain('PERMISSION_IDS.map')
    expect(source).toContain('unsupported')
  })
})
