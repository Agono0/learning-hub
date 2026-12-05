/**
 * The `s4-english-leftovers` lane reaches a failure sentence at runtime, and says so when it does not.
 *
 * `localizedFailureWords` (`src/lib/failure-words.ts`) reads the live registry slot directly rather
 * than going through `t()`, so it speaks Arabic only for a key that is in the catalog the browser
 * actually fetched. Several nouns a failure names live in the `s4-english-leftovers` lane rather than
 * in `failure-what`, and nothing proved that lane was in that catalog: a lane that silently stopped
 * shipping would leave those sentences English, which is what this file catches.
 *
 * Asserted in the order the browser does it:
 *  - the Arabic chunk the app fetches (`CATALOG_LOADERS.ar`, what `ensureCatalog` calls) carries
 *    every key of the lane, so the lane cannot be dropped without this failing;
 *  - before that chunk lands the same call falls back to the English sentence, and after it lands
 *    the sentence is the one the lane's own frame and noun build, so the resolution is real and not
 *    an accident of the suite registering every catalog up front.
 *
 * One limit this pins down rather than hides: the English fallback prints the key itself for a noun
 * outside `failure-what`, because `englishWhat` reads that catalog only. That is why the two text
 * factories are called with a `failure.what.*` noun and not with a lane key.
 *
 * Proven in the DOM (happy-dom), not in a browser.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writeFailureText, loadFailureText } from '../../src/lib/write-failure'

const REGISTRY_KEY = Symbol.for('learning-hub.i18n.catalogs')
const LANE = 's4-english-leftovers'
/** A noun that lives in that lane, so the sentence below exercises the lane and not `failure-what`. */
const LANE_NOUN = 's4.el.failure.what.decks'
/** Key-shaped and in no catalog: the control proving the assertions above can fail. */
const UNKNOWN_NOUN = 's4.el.failure.what.nothingDeclaresThis'
const NOT_FOUND = { name: 'ApiError', status: 404, message: 'x' }
const LATIN_WORD = /[A-Za-z]{2,}/

const realLanguages = Object.getOwnPropertyDescriptor(Navigator.prototype, 'languages')
const realLanguage = Object.getOwnPropertyDescriptor(Navigator.prototype, 'language')

/**
 * The registry as a fresh tab has it: no catalog but English. The suite's setup registers every
 * locale for the server's benefit, which would hide the window this file is about, so the state is
 * dropped and the module re-imported to rebuild it.
 */
async function freshRegistry() {
  delete (globalThis as unknown as Record<symbol, unknown>)[REGISTRY_KEY]
  vi.resetModules()
  return import('@learning-hub/core/i18n/catalogs/registry')
}

async function laneFiles() {
  const { LANE_FILES } = await import('@learning-hub/core/i18n/catalogs/lanes/files')
  return LANE_FILES
}

/** The sentence the lane's own catalog builds, so no catalog copy is typed into this test. */
function expected(catalog: Record<string, string>, frame: string): string {
  return catalog[frame]!.replace('{what}', catalog[LANE_NOUN]!)
}

describe('the s4-english-leftovers lane reaches the failure sentence', () => {
  beforeEach(() => {
    window.localStorage.clear()
    // A device that asks for Arabic: `readStoredSetting('language.locale')` falls back to it.
    Object.defineProperty(window.navigator, 'languages', {
      value: ['ar-EG', 'ar'],
      configurable: true,
    })
    Object.defineProperty(window.navigator, 'language', { value: 'ar-EG', configurable: true })
  })
  afterEach(() => {
    if (realLanguages) Object.defineProperty(Navigator.prototype, 'languages', realLanguages)
    if (realLanguage) Object.defineProperty(Navigator.prototype, 'language', realLanguage)
    delete (window.navigator as unknown as Record<string, unknown>).languages
    delete (window.navigator as unknown as Record<string, unknown>).language
    delete (globalThis as unknown as Record<symbol, unknown>)[REGISTRY_KEY]
    vi.resetModules()
  })

  it('is a registered lane with an Arabic half that holds the noun and the frames', async () => {
    const files = await laneFiles()
    const lane = files[LANE]
    expect(
      lane,
      `${LANE} is not in LANE_FILES: the lane was renamed or removed, and every noun in it now renders English`,
    ).toBeTruthy()
    for (const key of [LANE_NOUN, 's4.el.failure.writeTitle', 's4.el.failure.loadTitle']) {
      expect(lane!.ar[key], `${LANE} has no Arabic value for ${key}`).toBeTruthy()
    }
  })

  it('ships in the Arabic chunk the browser fetches', async () => {
    const registry = await freshRegistry()
    const files = await laneFiles()
    const chunk = await registry.CATALOG_LOADERS.ar!()
    const missing = Object.keys(files[LANE]!.ar).filter((key) => !(key in chunk))
    expect(
      missing,
      `${missing.length} keys of ${LANE} are missing from the Arabic chunk (${missing.slice(0, 5).join(', ')}): the lane is not merged into ar-lanes.ts`,
    ).toEqual([])
  })

  it('falls back to English before the chunk lands, and speaks the lane after', async () => {
    const registry = await freshRegistry()
    const files = await laneFiles()
    expect(
      registry.isCatalogLoaded('ar'),
      'Arabic was already in memory: this file cannot see the window it pins',
    ).toBe(false)

    // Nothing loaded: the English branch, which prints the key because `englishWhat` knows only
    // `failure.what.*`. Asserted as a substring so the English frame's punctuation is not typed here.
    expect(writeFailureText(NOT_FOUND, LANE_NOUN)).toContain(LANE_NOUN)

    expect(await registry.ensureCatalog('ar'), 'no Arabic catalog ships').toBe(true)
    expect(registry.isCatalogLoaded('ar')).toBe(true)

    const write = writeFailureText(NOT_FOUND, LANE_NOUN)
    expect(write.startsWith(expected(files[LANE]!.ar, 's4.el.failure.writeTitle'))).toBe(true)
    expect(write).not.toMatch(LATIN_WORD)

    const load = loadFailureText(NOT_FOUND, LANE_NOUN)
    expect(load.startsWith(expected(files[LANE]!.ar, 's4.el.failure.loadTitle'))).toBe(true)
    expect(load).not.toMatch(LATIN_WORD)
  })

  it('stays English for a key no catalog declares, even with Arabic loaded', async () => {
    const registry = await freshRegistry()
    await registry.ensureCatalog('ar')
    expect(writeFailureText(NOT_FOUND, UNKNOWN_NOUN)).toContain(UNKNOWN_NOUN)
  })
})
