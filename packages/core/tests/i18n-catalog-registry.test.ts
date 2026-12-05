/**
 * The live catalog registry (src/i18n/catalogs/registry.ts).
 *
 * English is in the browser bundle; every other locale arrives through `ensureCatalog`. These tests
 * hold the properties the split depends on, without depending on which catalogs a test run happens
 * to have registered: a locale can be filled in place, a translator built before the fill sees the
 * words afterwards, and a locale that ships no catalog says so instead of throwing.
 */
import { describe, expect, it, vi } from 'vitest'
import {
  CATALOGS,
  createTranslator,
  ensureCatalog,
  isCatalogLoaded,
  layerCatalogs,
  registerCatalog,
} from '../src/i18n/index'

describe('catalog registry', () => {
  it('fills a locale in place, and a translator built earlier resolves it afterwards', () => {
    const before = createTranslator('zz')
    expect(before.t('splitprobe-probe')).toBe('splitprobe-probe')

    registerCatalog('zz', { 'splitprobe-probe': 'later words' })

    // The same translator object, built before the catalog existed: it reads CATALOGS live.
    expect(before.t('splitprobe-probe')).toBe('later words')
    expect(createTranslator('zz').t('splitprobe-probe')).toBe('later words')
    expect(isCatalogLoaded('zz')).toBe(true)
  })

  it('keeps one object identity, so a registered locale is visible to every holder of CATALOGS', () => {
    const held = CATALOGS
    registerCatalog('yy', { 'splitprobe-held': 'held words' })
    expect(held.yy?.['splitprobe-held']).toBe('held words')
  })

  it('resolves a region tag to its base language', () => {
    registerCatalog('zz-EG', { 'splitprobe-region': 'base language words' })
    expect(isCatalogLoaded('zz-eg')).toBe(true)
    expect(createTranslator('zz-EG').t('splitprobe-region')).toBe('base language words')
  })

  it('reports a locale that ships no catalog instead of throwing', async () => {
    expect(isCatalogLoaded('qq')).toBe(false)
    await expect(ensureCatalog('qq')).resolves.toBe(false)
  })

  it('loads Arabic on demand and leaves it in the registry', async () => {
    await expect(ensureCatalog('ar')).resolves.toBe(true)
    expect(isCatalogLoaded('ar')).toBe(true)
    expect(Object.keys(CATALOGS.ar ?? {}).length).toBeGreaterThan(0)
  })

  it('layers a surface own keys over the live catalog, so a translator built before the load resolves it', () => {
    const own = layerCatalogs({ yy: { 'splitlayer-own': 'own words' } })
    const before = createTranslator('yy', own)
    expect(before.t('splitlayer-own')).toBe('own words')
    expect(before.t('splitlayer-shared')).toBe('splitlayer-shared')

    // The shared catalog lands after the translator exists, the way an Arabic chunk does.
    registerCatalog('yy', { 'splitlayer-shared': 'shared words', 'splitlayer-own': 'shared loses' })

    expect(before.t('splitlayer-shared')).toBe('shared words')
    // The surface's own key wins over the shared one.
    expect(before.t('splitlayer-own')).toBe('own words')
  })

  it('is one object across module instances, the way a Next build loads this module twice', async () => {
    // A Next build does not share a module instance between the react-server graph (where
    // `app/layout.tsx` imports `register-catalogs.ts`) and the ssr graph that renders the client
    // components' HTML. Two instances, one process: a registration made in the first has to be
    // visible to the second, or every prerendered page ships raw keys. `vi.resetModules()` is how a
    // test gets the second instance.
    const first = await import('../src/i18n/catalogs/registry')
    vi.resetModules()
    const second = await import('../src/i18n/catalogs/registry')

    expect(second.CATALOGS).toBe(first.CATALOGS)

    first.registerWholeEnglish({ 'splitprobe-second-instance': 'words from the other graph' })
    expect(second.CATALOGS.en?.['splitprobe-second-instance']).toBe('words from the other graph')
  })
})
