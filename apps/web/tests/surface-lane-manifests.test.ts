/**
 * Every surface lane manifest against the files it covers.
 *
 * `check:surface-lanes` fails a call site whose key sits in a lane the surface's manifest does not
 * name. That is one direction, and it only holds for a surface that has a manifest at all. This test
 * holds the rest of the claim:
 *
 *  - each manifest is derived from its own files, not guessed: the list equals the lanes those files
 *    mention, so a lane the surface pays for and never paints fails here,
 *  - a key that no lane and no legacy entry defines fails here rather than being skipped, because
 *    the gate skips those on purpose (they are `check-i18n-keys-used.mjs`'s business) and a silent
 *    skip would make the first check vacuous,
 *  - the tags are real lanes, once each, in order, and never an eager one, which the registry loads
 *    anyway,
 *  - every manifest loads through `ensureLanes` without rejecting, so a name the gate accepts is a
 *    name a chunk actually exists for,
 *  - every file under `src/` and `app/` that calls a lane key belongs to a surface, so a directory
 *    that renders words cannot be left out of the split by nobody writing its manifest.
 *
 * The last one is the one that fails on a new surface: the fix is a `*-lanes.ts` next to the files,
 * not an exemption. `src/server` is the single exception and is named below.
 *
 * A key resolved at runtime from a variable (`t(report.progressKey)`) is not visible to a text scan,
 * so the scan is a floor and not the whole proof - the same caveat the reading surface's own test
 * carries.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { LEGACY_EN } from '@learning-hub/core/i18n/catalogs/en'
import { LANE_FILES } from '@learning-hub/core/i18n/catalogs/lanes/files'
import {
  EAGER_LANE_TAGS,
  ensureLanes,
  isLaneLoaded,
} from '@learning-hub/core/i18n/catalogs/registry'

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const ROOTS = [join(WEB, 'src'), join(WEB, 'app')]
const SOURCE = /\.(ts|tsx)$/
const MANIFEST = /-lanes\.ts$/
const SKIP = new Set(['node_modules', '.next', 'dist', '.git', 'coverage', '.render-preview'])
/** Same shape as the surface gate's key pattern, so the two cannot disagree about what a key is. */
const KEY = /^[a-z][a-z0-9]*(\.[a-z0-9][a-z0-9_-]*)+$/
const CALLS = [/\bt\(\s*'([^'\\]{1,120})'\s*[,)]/g, /\bt\(\s*"([^"\\]{1,120})"\s*[,)]/g]
const LITERALS = [/'([^'\\\n]{1,120})'/g, /"([^"\\\n]{1,120})"/g]
/**
 * Server code registers the whole Arabic catalog synchronously (`apps/web/src/lib/api.ts`) and
 * renders inside a request, not in a route's client bundle, so the lane split does not apply to it:
 * a handler that called `ensureLanes` would be loading a chunk to answer a request. Named here
 * instead of silently absent, because a directory that renders words and has no manifest is
 * otherwise a failure.
 */
const SERVER_ONLY = join(WEB, 'src', 'server')

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name)) return []
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sources(path)
    return SOURCE.test(entry.name) ? [path] : []
  })
}

const files = ROOTS.flatMap((root) => sources(root))
const manifests = files.filter((file) => MANIFEST.test(file.split(sep).pop() ?? ''))
const scanned = files.filter((file) => !MANIFEST.test(file.split(sep).pop() ?? ''))
const manifestDirs = new Set(manifests.map((file) => dirname(file)))

/** The nearest manifest directory at or above a file, so a nested manifest owns its subtree. */
function owner(file: string): string | undefined {
  for (let dir = dirname(file); ; dir = dirname(dir)) {
    if (manifestDirs.has(dir)) return dir
    if (dir === dirname(dir) || dir === WEB) return undefined
  }
}

const laneKeys = new Map<string, Set<string>>(
  Object.entries(LANE_FILES).map(([lane, maps]) => [lane, new Set(Object.keys(maps.en))]),
)
const lanesOfKey = new Map<string, string[]>()
for (const [lane, keys] of laneKeys) {
  for (const key of keys) lanesOfKey.set(key, [...(lanesOfKey.get(key) ?? []), lane])
}
const legacy = new Set(Object.keys(LEGACY_EN))

type Surface = {
  dir: string
  file: string
  name: string
  lanes: string[]
  /** Every lane-key-shaped string its files mention, and the files that mention it. */
  mentioned: Map<string, string[]>
  /** Every `t('k')` call in the surface, classified or not. */
  called: Map<string, string[]>
}

const surfaces = new Map<string, Surface>()
for (const file of manifests) {
  const text = readFileSync(file, 'utf8')
  const declaration = /export\s+const\s+(\w+)\s*(?::[^=]+)?=\s*\[([^\]]*)\]/.exec(text)
  if (!declaration) throw new Error(`${relative(WEB, file)}: no exported lane array`)
  surfaces.set(dirname(file), {
    dir: dirname(file),
    file,
    name: declaration[1],
    lanes: [...declaration[2].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]),
    mentioned: new Map(),
    called: new Map(),
  })
}

for (const file of scanned) {
  const surface = surfaces.get(owner(file) ?? '')
  if (!surface) continue
  const where = relative(WEB, file)
  const text = readFileSync(file, 'utf8')
  for (const pattern of CALLS) {
    for (const match of text.matchAll(pattern)) {
      surface.called.set(match[1], [...(surface.called.get(match[1]) ?? []), where])
    }
  }
  for (const pattern of LITERALS) {
    for (const match of text.matchAll(pattern)) {
      const key = match[1]
      if (KEY.test(key) && (lanesOfKey.has(key) || legacy.has(key))) {
        surface.mentioned.set(key, [...(surface.mentioned.get(key) ?? []), where])
      }
    }
  }
}

describe('the surface lane manifests', () => {
  it('finds a manifest for every directory that calls a lane key', () => {
    const orphans: string[] = []
    for (const file of scanned) {
      if (file.startsWith(SERVER_ONLY + sep)) continue
      if (owner(file)) continue
      const text = readFileSync(file, 'utf8')
      for (const pattern of CALLS) {
        for (const match of text.matchAll(pattern)) {
          if (KEY.test(match[1]) && lanesOfKey.has(match[1])) {
            orphans.push(`${relative(WEB, file)}: t('${match[1]}')`)
          }
        }
      }
    }
    expect(orphans, 'a surface that renders lane keys without a *-lanes.ts').toEqual([])
  })
})

for (const surface of [...surfaces.values()].sort((a, b) => a.dir.localeCompare(b.dir))) {
  const label = relative(WEB, surface.dir) || '.'
  const manifest = new Set(surface.lanes)
  // Eager lanes are left out of the derivation: the shell loads them in every route, so a file that
  // mentions one of their keys says nothing about what this surface has to carry.
  const derived = [
    ...new Set([...surface.mentioned.keys()].flatMap((key) => lanesOfKey.get(key) ?? [])),
  ]
    .filter((lane) => !EAGER_LANE_TAGS.includes(lane))
    .sort()

  describe(`the ${label} lane manifest`, () => {
    it('names real lanes, once each, in order, and never an eager one', () => {
      expect([...surface.lanes]).toEqual([...surface.lanes].sort())
      expect(new Set(surface.lanes).size).toBe(surface.lanes.length)
      const unknown = surface.lanes.filter((lane) => !laneKeys.has(lane))
      expect(unknown, 'manifest lanes with no catalog file').toEqual([])
      const eager = surface.lanes.filter((lane) => EAGER_LANE_TAGS.includes(lane))
      expect(eager, 'eager lanes are always loaded, so listing one only costs a line').toEqual([])
    })

    it('is derived from its files: the list is exactly the lanes they mention', () => {
      expect([...surface.lanes].sort()).toEqual(derived)
    })

    it('covers every key its files call', () => {
      const uncovered: string[] = []
      for (const [key, where] of surface.called) {
        if (!KEY.test(key) || legacy.has(key)) continue
        const lanes = lanesOfKey.get(key) ?? []
        if (lanes.length === 0) continue // no lane defines it: check-i18n-keys-used.mjs's business
        if (lanes.some((lane) => manifest.has(lane) || EAGER_LANE_TAGS.includes(lane))) continue
        uncovered.push(`${where[0]}: t('${key}') is in ${lanes.join(', ')}, not in ${label}`)
      }
      expect(uncovered).toEqual([])
    })

    it('classifies every key its files call as a lane key or a legacy key', () => {
      const unclassified = [...surface.called.keys()].filter(
        (key) => KEY.test(key) && !lanesOfKey.has(key) && !legacy.has(key),
      )
      expect(unclassified, 'a key no lane and no legacy entry defines').toEqual([])
    })

    it('loads through the registry without rejecting', async () => {
      const module = (await import(pathToFileURL(surface.file).href)) as Record<string, unknown>
      const exported = Object.values(module).filter(Array.isArray)
      expect(exported.length, `${surface.name} is the manifest's only array export`).toBe(1)
      expect(exported[0]).toEqual([...surface.lanes])
      await ensureLanes(surface.lanes)
      expect(surface.lanes.filter((lane) => !isLaneLoaded(lane))).toEqual([])
    })
  })
}
