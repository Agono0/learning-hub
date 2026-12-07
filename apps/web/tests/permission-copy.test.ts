/**
 * The catalog is the only source of permission copy (PRM-060 rules 2 and 3): the Permission Center
 * and the nudge read titles, summaries and denial impact from `PERMISSION_CATALOG`, and neither
 * component repeats a catalog sentence as its own literal.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { PERMISSION_CATALOG, PERMISSION_IDS } from '@learning-hub/core/permissions/index'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const COMPONENTS = [
  'apps/web/src/components/PermissionCenter.tsx',
  'apps/web/src/components/PermissionNudge.tsx',
]
/** Components read catalog copy through this helper, which falls back to PERMISSION_CATALOG. */
const COPY_HELPER = 'apps/web/src/lib/permission-copy.ts'

const read = (path: string) => readFileSync(join(WEB, '..', '..', path), 'utf8')

describe('permission copy', () => {
  it('translates the notification nudge summary and first denied impact in Arabic', () => {
    expect(ar['permission.notifications.summary']).toBeDefined()
    expect(ar['permission.notifications.summary']).not.toBe(
      PERMISSION_CATALOG.notifications.summary,
    )
    expect(ar['permission.notifications.summary']).toMatch(/[\u0600-\u06FF]/)

    expect(ar['permission.notifications.denied.0']).toBeDefined()
    expect(ar['permission.notifications.denied.0']).not.toBe(
      PERMISSION_CATALOG.notifications.deniedImpact[0],
    )
    expect(ar['permission.notifications.denied.0']).toMatch(/[\u0600-\u06FF]/)
  })

  it('is read from the catalog, not written into a component', () => {
    expect(read(COPY_HELPER), 'the helper falls back to the catalog').toContain(
      'PERMISSION_CATALOG',
    )
    for (const path of [...COMPONENTS, COPY_HELPER]) {
      const source = read(path)
      if (path !== COPY_HELPER) {
        expect(source, `${path} reads copy through the helper`).toContain('usePermissionCopy')
      }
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
