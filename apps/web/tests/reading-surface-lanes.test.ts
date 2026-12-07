/**
 * The reading surface's lane manifest against the files it covers.
 *
 * `components/reading/reading-lanes.ts` decides which English lanes `/reading` pays for, and a key
 * outside the list renders as the key itself - in English as well as Arabic, because the fallback
 * chain ends at the key. `npm run check:surface-lanes` fails a call site whose key is outside the
 * list; this test holds the other direction and the derivation itself:
 *
 *  - the list is derived from the files, not guessed, so a lane no reading file uses fails here
 *    (the surface would download a lane it never paints),
 *  - a key that no lane and no legacy entry defines fails here rather than being skipped, because
 *    the gate skips those on purpose (they are `check-i18n-keys-used.mjs`'s business) and a silent
 *    skip would make the first check vacuous,
 *  - the tags are real lanes and not eager ones, which the registry would load anyway.
 *
 * A key resolved at runtime from a variable (`t(report.progressKey)`) is not visible to a text
 * scan. Those keys live in the reading core (`packages/core/src/reading/**`), whose lanes are all in
 * the list, so the scan is a floor and not the whole proof.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { codeWithoutComments } from '../../../scripts/lib/surface-lane-keys.mjs'
import { LEGACY_EN } from '@learning-hub/core/i18n/catalogs/en'
import { LANE_FILES } from '@learning-hub/core/i18n/catalogs/lanes/files'
import {
  EAGER_LANE_TAGS,
  ensureLanes,
  isLaneLoaded,
} from '@learning-hub/core/i18n/catalogs/registry'
import { READING_LANES } from '../src/components/reading/reading-lanes'

const SURFACE = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'components', 'reading')
const SOURCE = /\.(ts|tsx)$/
const SKIP = new Set(['node_modules', '.next', 'dist', '.git', 'coverage'])
/**
 * The surface gate's key pattern, copied from `scripts/check-surface-lanes.mjs` character for
 * character: that file decides what a key is at the call site, and this test holds the other
 * direction against the same shape. Change both or neither.
 *
 * The camelCase segments are load-bearing. `l6.sourceTrash.title` is a key, and a lowercase-only
 * pattern reads it as a string no lane paints, which is how this test once reported the trash lane
 * as both underived and unused while two files painted it.
 */
const KEY = /^[a-z][A-Za-z0-9]*(\.[A-Za-z0-9][A-Za-z0-9_-]*)+$/
const CALLS = [/\bt\(\s*'([^'\\]{1,120})'\s*[,)]/g, /\bt\(\s*"([^"\\]{1,120})"\s*[,)]/g]
const LITERALS = [/'([^'\\\n]{1,120})'/g, /"([^"\\\n]{1,120})"/g]

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name)) return []
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sources(path)
    // A manifest is data, not a screen: the gate skips it too, and its prose quotes `t('k')`.
    if (entry.name.endsWith('-lanes.ts')) return []
    return SOURCE.test(entry.name) ? [path] : []
  })
}

const laneKeys = new Map<string, Set<string>>(
  Object.entries(LANE_FILES).map(([lane, maps]) => [lane, new Set(Object.keys(maps.en))]),
)
const lanesOfKey = new Map<string, string[]>()
for (const [lane, keys] of laneKeys) {
  for (const key of keys) lanesOfKey.set(key, [...(lanesOfKey.get(key) ?? []), lane])
}
const legacy = new Set(Object.keys(LEGACY_EN))

/** Every lane-key-shaped string in the surface, and the files that mention it. */
const mentioned = new Map<string, string[]>()
/** Every `t('k')` call in the surface, classified or not: the gate's own input. */
const called = new Map<string, string[]>()
const record = (into: Map<string, string[]>, key: string, where: string) => {
  into.set(key, [...(into.get(key) ?? []), where])
}
for (const file of sources(SURFACE)) {
  const text = readFileSync(file, 'utf8')
  // A docstring that shows the shape of a key is not a call (#6037); a lane named in a comment is
  // still a lane the surface mentions, so only the call scan reads the stripped text.
  const code = codeWithoutComments(text)
  const where = relative(join(SURFACE, '..', '..', '..'), file)
  for (const pattern of CALLS) {
    for (const match of code.matchAll(pattern)) record(called, match[1], where)
  }
  for (const pattern of LITERALS) {
    for (const match of text.matchAll(pattern)) {
      const key = match[1]
      if (KEY.test(key) && (lanesOfKey.has(key) || legacy.has(key))) record(mentioned, key, where)
    }
  }
}

const manifest = new Set<string>(READING_LANES)
const derived = [
  ...new Set([...mentioned.keys()].flatMap((key) => lanesOfKey.get(key) ?? [])),
].sort()

describe('the reading surface lane manifest', () => {
  it('names real lanes, once each, in order, and never an eager one', () => {
    expect([...READING_LANES]).toEqual([...READING_LANES].sort())
    expect(new Set(READING_LANES).size).toBe(READING_LANES.length)
    const unknown = READING_LANES.filter((lane) => !laneKeys.has(lane))
    expect(unknown, 'manifest lanes with no catalog file').toEqual([])
    const eager = READING_LANES.filter((lane) => EAGER_LANE_TAGS.includes(lane))
    expect(eager, 'eager lanes are always loaded, so listing one only costs a line').toEqual([])
  })

  it('is derived from the reading files: the list is exactly the lanes they mention', () => {
    expect([...READING_LANES].sort()).toEqual(derived)
  })

  it('pays for no lane the surface never paints', () => {
    const unused = READING_LANES.filter(
      (lane) => ![...(laneKeys.get(lane) ?? [])].some((key) => mentioned.has(key)),
    )
    expect(unused, 'manifest lanes whose keys no reading file mentions').toEqual([])
  })

  it('covers every key a reading file calls', () => {
    const uncovered: string[] = []
    for (const [key, files] of called) {
      if (!KEY.test(key) || legacy.has(key)) continue
      const lanes = lanesOfKey.get(key) ?? []
      if (lanes.length === 0) continue // no lane defines it: check-i18n-keys-used.mjs's business
      if (lanes.some((lane) => manifest.has(lane) || EAGER_LANE_TAGS.includes(lane))) continue
      uncovered.push(`${files[0]}: t('${key}') is in ${lanes.join(', ')}, not in reading-lanes.ts`)
    }
    expect(uncovered).toEqual([])
  })

  it('classifies every key a reading file calls as a lane key or a legacy key', () => {
    const unclassified = [...called.keys()].filter(
      (key) => KEY.test(key) && !lanesOfKey.has(key) && !legacy.has(key),
    )
    expect(unclassified, 'a key no lane and no legacy entry defines').toEqual([])
  })

  it('loads through the registry without rejecting', async () => {
    await ensureLanes(READING_LANES)
    expect(READING_LANES.filter((lane) => !isLaneLoaded(lane))).toEqual([])
  })
})
