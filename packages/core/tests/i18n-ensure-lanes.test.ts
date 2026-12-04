/**
 * English per lane (catalogs/registry.ts `ensureLanes`).
 *
 * A surface loads the lanes it renders and nothing else. These tests hold what that depends on: a
 * lane's keys arrive in the same object, a translator built before the lane lands resolves it
 * afterwards, the shell's lanes are already in the core, and the manifest names stay real.
 */
import { describe, expect, it } from 'vitest'
import {
  CATALOGS,
  createTranslator,
  ensureLanes,
  isLaneLoaded,
  layerCatalogs,
} from '../src/i18n/index'
import { createLaneLoader, EAGER_LANE_TAGS } from '../src/i18n/catalogs/registry'
import { en } from '../src/i18n/catalogs/en'
import { EN_CORE } from '../src/i18n/catalogs/en-core'
import { LANE_FILES } from '../src/i18n/catalogs/lanes/files'
import { LANE_LOADERS } from '../src/i18n/catalogs/lanes/lane-loaders'

describe('ensureLanes', () => {
  it('has one loader per registered lane, and each loads that lane English map', async () => {
    expect(Object.keys(LANE_LOADERS).sort()).toEqual(Object.keys(LANE_FILES).sort())
    for (const tag of ['l6b-reading-panels', 'a16-nav']) {
      const mod = await LANE_LOADERS[tag]!()
      expect(mod.en).toBe(LANE_FILES[tag]!.en)
    }
  })

  it('keeps the shell lanes in the core and every other lane out of it', () => {
    for (const tag of EAGER_LANE_TAGS) {
      for (const key of Object.keys(LANE_FILES[tag]!.en)) expect(EN_CORE[key]).toBeDefined()
    }
    const reading = Object.keys(LANE_FILES['l6b-reading-panels']!.en)
    expect(reading.length).toBeGreaterThan(0)
    expect(reading.some((key) => EN_CORE[key] === undefined)).toBe(true)
    expect(Object.keys(EN_CORE).length).toBeLessThan(Object.keys(en).length)
  })

  it('fills the target in place and a translator built earlier resolves the lane afterwards', async () => {
    const target = { ...EN_CORE }
    const identity = target
    const loader = createLaneLoader(target, async () => LANE_LOADERS)
    const key = Object.keys(LANE_FILES['l6b-reading-panels']!.en).find(
      (k) => EN_CORE[k] === undefined,
    )!
    const t = createTranslator('en', layerCatalogs({ en: {} }))
    // Reads the live registry, which still holds the whole catalog, so build on the core instead.
    const view = createTranslator('en', { en: target })
    expect(view.t(key)).toBe(key)
    expect(loader.isLaneLoaded('l6b-reading-panels')).toBe(false)
    await loader.ensureLanes(['l6b-reading-panels', 'l6b-reading-panels'])
    expect(target).toBe(identity)
    expect(loader.isLaneLoaded('l6b-reading-panels')).toBe(true)
    expect(view.t(key)).toBe(LANE_FILES['l6b-reading-panels']!.en[key])
    expect(t.locale).toBe('en')
  })

  it('rejects a tag that names no lane, and treats eager lanes as already loaded', async () => {
    const loader = createLaneLoader({ ...EN_CORE }, async () => LANE_LOADERS)
    await expect(loader.ensureLanes(['no-such-lane'])).rejects.toThrow('unknown catalog lane')
    await expect(loader.ensureLanes([...EAGER_LANE_TAGS])).resolves.toBeUndefined()
    expect(loader.isLaneLoaded('a16-nav')).toBe(true)
  })

  it('the registry loader is a no-op on the whole English catalog today', async () => {
    const size = Object.keys(CATALOGS.en!).length
    await ensureLanes(['l6b-reading-panels'])
    expect(isLaneLoaded('l6b-reading-panels')).toBe(true)
    expect(Object.keys(CATALOGS.en!).length).toBe(size)
  })
})
