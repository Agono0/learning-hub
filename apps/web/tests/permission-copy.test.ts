/**
 * The catalog is the only source of permission copy (PRM-060 rules 2 and 3): the Permission Center
 * and the nudge read titles, summaries and denial impact from `PERMISSION_CATALOG`, and neither
 * component repeats a catalog sentence as its own literal.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { PERMISSION_CATALOG, PERMISSION_IDS } from '@learning-hub/core/permissions/index'
import { LANE_FILES } from '@learning-hub/core/i18n/catalogs/lanes/files'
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

/**
 * Every sentence `usePermissionCopy` can ask for, built the way the helper builds it
 * (`permission.<id>.<kind>.<index>`).
 */
const COPY_KEYS = PERMISSION_IDS.flatMap((id) => {
  const def = PERMISSION_CATALOG[id]
  const pair = (key: string, sentence: string) => [key, sentence] as [string, string]
  return [
    pair(`permission.${id}.title`, def.title),
    pair(`permission.${id}.summary`, def.summary),
    ...def.deniedImpact.map((line, i) => pair(`permission.${id}.denied.${i}`, line)),
    ...def.enables.map((line, i) => pair(`permission.${id}.enable.${i}`, line)),
    ...Object.entries(def.grantSteps).flatMap(([platform, steps]) =>
      (steps as readonly string[]).map((step, i) => pair(`permission.${id}.step.${platform}.${i}`, step)),
    ),
  ]
})

/**
 * The fallback is what an Arabic reader met (#5913): the nudge and the Permission Center ask the
 * catalog first and fall back to `PERMISSION_CATALOG`, and only the titles were in a lane, so the
 * summary, the denial lines, the enabled-feature list and every OS step came out English inside an
 * Arabic sentence. This fails on any of them going missing again, on the English side drifting from
 * the catalog, and on an Arabic value that is still the English sentence.
 */
describe('permission copy in the lane catalog', () => {
  it('carries every sentence the helper asks for, in both locales, and the Arabic one is Arabic', () => {
    const lane = LANE_FILES['l3-designer-settings']
    const drifted: string[] = []
    const missingAr: string[] = []
    const english: string[] = []
    for (const [key, sentence] of COPY_KEYS) {
      if (lane.en[key] !== sentence) drifted.push(`${key} = ${lane.en[key] ?? '(missing)'}`)
      const ar = lane.ar[key]
      if (ar === undefined) {
        missingAr.push(key)
        continue
      }
      if (ar === sentence || !/[\u0600-\u06FF]/.test(ar)) english.push(`${key} = ${ar}`)
    }
    expect(drifted, 'English values match PERMISSION_CATALOG').toEqual([])
    expect(missingAr, 'every key is in the Arabic lane').toEqual([])
    expect(english, 'no Arabic value is the English sentence').toEqual([])
  })
})
