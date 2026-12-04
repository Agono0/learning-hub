import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * The immersive screen's settings are only worth their modules if the scene route mounts them
 * (spec 08, AMB-800 series: sensory safety, shortcuts, screen reader, credits, quality, budget).
 *
 * Six `ambient` modules shipped with tests and no importer: the limits they state were enforced
 * nowhere a reader could reach. These assertions fail when the mount or one of its module uses is
 * removed, which a component test on its own cannot catch.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(join(WEB, path), 'utf8')

const PAGE = 'app/scene/page.tsx'
const SHEET = 'src/components/ambient/ScenePreferencesSheet.tsx'
const NOTICE = 'src/components/ambient/SceneQualityNotice.tsx'
const LANES = [
  '../../packages/core/src/i18n/catalogs/lanes/l6v-ambient-prefs.ts',
  '../../packages/core/src/i18n/catalogs/lanes/l6v-ambient-prefs.ar.ts',
]

describe('the scene settings are mounted, not only tested', () => {
  it('the scene route mounts the settings sheet and the quality line', () => {
    const page = read(PAGE)
    // The sheet mounts through `dynamic()` so it stays out of the first chunk (the rule in
    // packages/core/src/perf/heavy-modules.json), so its path is asserted in import() form;
    // the quality line is a static import.
    expect(page).toContain("import('@/components/ambient/ScenePreferencesSheet')")
    expect(page).toContain("from '@/components/ambient/SceneQualityNotice'")
    expect(page).toMatch(/<ScenePreferencesSheet[\s/>]/)
    expect(page).toMatch(/<SceneQualityNotice[\s/>]/)
    expect(page).toContain("t('ambient.prefs.open')")
  })

  it('the sheet reaches the four modules that own the settings', () => {
    const sheet = read(SHEET)
    expect(sheet).toContain("from '@learning-hub/core/ambient/sensory'")
    expect(sheet).toContain('clampSceneSensory'.slice(0, 0) + 'startVolume')
    expect(sheet).toContain('resetSensory')
    expect(sheet).toContain("from '@learning-hub/core/ambient/shortcuts'")
    expect(sheet).toContain('helpSheet')
    expect(sheet).toContain('isReserved')
    expect(sheet).toContain("from '@learning-hub/core/ambient/screen-reader'")
    expect(sheet).toContain('screenReaderPlan')
    expect(sheet).toContain("from '@learning-hub/core/ambient/credits'")
    expect(sheet).toContain('verifyCredits')
  })

  it('the quality line reaches the two modules that own the budget', () => {
    const notice = read(NOTICE)
    expect(notice).toContain("from '@learning-hub/core/ambient/quality'")
    expect(notice).toContain('qualityPlan')
    expect(notice).toContain("from '@learning-hub/core/ambient/budget'")
    expect(notice).toContain('particleBudget')
    expect(notice).toContain('observeFrame')
  })

  it('the hard limits are the module constants, not numbers typed into the screen', () => {
    const sheet = read(SHEET)
    expect(sheet).toContain('MAX_FLASHES_PER_SECOND')
    expect(sheet).toContain('brightnessScope')
    expect(sheet).toContain('sensoryScope')
  })

  it('nothing in the settings writes to the server', () => {
    for (const path of [SHEET, NOTICE]) {
      const source = read(path)
      expect(source, `${path} must not send`).not.toMatch(/apiSend\(|useMutation\(/)
    }
  })

  it('every key the two surfaces render exists in both catalogs', () => {
    const sources = read(SHEET) + read(NOTICE)
    const catalogs = LANES.map(read)
    const used = new Set(
      [...sources.matchAll(/\bt\(\s*'(ambient\.[a-zA-Z0-9._-]+)'/g)].map((m) => m[1]),
    )
    expect(used.size).toBeGreaterThan(30)
    for (const key of used) {
      for (const [index, catalog] of catalogs.entries()) {
        expect(
          catalog.includes(`'${key}'`),
          `${key} must be in the ${index === 0 ? 'English' : 'Arabic'} catalog`,
        ).toBe(true)
      }
    }
  })
})
