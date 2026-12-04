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

/**
 * The catalogs half of the split, checked against the manifest: the direction that shows a
 * person a raw key. A lane the manifest names but the surface's `*-lane-catalogs.ts` never
 * imports is not in the route's module graph, so it arrives after paint at best - and stayed a
 * key for good before `useAppTranslator` subscribed to the catalogs version. Every manifest
 * lane must be registered there.
 *
 * The reverse holds too, with named exceptions. A registration the manifest cannot name is a
 * lane whose keys the derivation cannot see: a camelCase segment or a hyphenated first segment
 * fails the scan's key shape, and a key built at runtime (`t(keyFor(x))`) is no literal at all.
 * Each exception below carries its reason, either a rendered page that showed the raw keys or a
 * note where it is registered. `scripts/gen-surface-manifests.mjs` regenerates the manifests
 * from the files; this list is what keeps a registration the generator can never explain from
 * drifting silently.
 */
const CATALOGS_EXTRAS: Record<string, Record<string, string>> = {
  app: {
    'a6f-focus-goal':
      'focusGoal.* keys are camelCase and invisible to the derivation; the render sweep found them raw on /focus/goals',
    'bulk-share-S6-U':
      'bulkShare.* keys are camelCase; the render sweep found them raw on /share/bulk',
    's6j-product-areas':
      'planShare.* keys are camelCase; the render sweep found them raw on /share/plan/accept and /shared/welcome',
    'wiring-S6-AE':
      'the render sweep found its keys raw on /srl; several are camelCase and invisible to the derivation',
  },
  'app/courses': {
    's6an-placement':
      'placementCheck.* keys are camelCase; the render sweep found them raw on /courses/placement',
  },
  'app/design': {
    'p1-designer-panels':
      'designerPanels.* keys are camelCase; the render sweep found them raw on /design/layouts',
  },
  'app/print': {
    'l11b-print':
      'the print sheets are lazy components (src/components/print) that register nothing themselves; this module is the route graph that carries their lane',
  },
  'app/reading': {
    'l6-reading-literals':
      'l6x.* keys are camelCase (l6x.page.addSource and friends) and invisible to the derivation; the reading library calls them through its idle translator',
  },
  'app/workspace-admin': {
    'l7-forms-export':
      'no key is visibly called under app/workspace-admin; kept pending owner review rather than risk a runtime-built key',
  },
  'src/components': {
    'a15-route-focus':
      'shell.skipNav fails the scan key shape (camelCase); the skip link AppShell paints, documented in the catalogs file',
  },
  'src/components/capture': {
    'a16-capture-accessibility':
      'the keys in use are camelCase (capture.a11y.notify.reasonFailed, capture.a11y.alt.savedPhoto) and invisible to the derivation',
    'a16-capture-ocr':
      'the render sweep found capture.ocr.* keys raw on /ingest; most of them are camelCase',
  },
  'src/components/designer': {
    'a15-route-focus':
      'shell.skipNav fails the scan key shape (camelCase); the skip link FocusManager paints, documented in the catalogs file',
  },
  'src/components/reading': {
    'l18-ocr-text-layer':
      'read.ocr.* keys are built at runtime by kindLabelKey/bandLabelKey (DocTextSearch, which also registers the lane itself)',
    'l6-source-trash':
      'l6.sourceTrash.* keys are camelCase and invisible to the derivation; SourceTrashPanel and ReadingSourceTools call them',
    's5-rv5x-importer':
      's5-rv5x-importer.contents.sectionCount fails the scan key shape (hyphenated first segment); ReaderBook renders it',
  },
  'src/ui': {
    'a15-settings-a11y':
      'ui.toggle.on/off are built at runtime as t(toggleStateKey(checked)) in Toggle.tsx, documented in the catalogs file',
    'l18-ocr-text-layer':
      'no key is visibly called under src/ui; kept pending owner review rather than risk a runtime-built key',
  },
}

const catalogsFiles = files.filter((file) =>
  /-lane-catalogs\.ts$/.test(file.split(sep).pop() ?? ''),
)
const registrations = new Map<string, string[]>()
for (const file of catalogsFiles) {
  const text = readFileSync(file, 'utf8')
  const registered: string[] = []
  for (const block of text.matchAll(/registerLaneCatalogs\(\{([^}]*)\}\)/gs)) {
    for (const match of block[1].matchAll(/['"]([^'"]+)['"]\s*:/g)) registered.push(match[1])
  }
  registrations.set(dirname(file), registered)
}

it('every lane catalogs file belongs to a surface with a manifest', () => {
  const orphans = catalogsFiles.filter((file) => !surfaces.has(dirname(file)))
  expect(orphans.map((file) => relative(WEB, file))).toEqual([])
})

for (const surface of [...surfaces.values()].sort((a, b) => a.dir.localeCompare(b.dir))) {
  const label = relative(WEB, surface.dir) || '.'
  const manifest = new Set(surface.lanes)
  const registered = new Set(registrations.get(surface.dir) ?? [])
  const allowed = CATALOGS_EXTRAS[label] ?? {}

  describe(`the ${label} lane catalogs`, () => {
    it('registers every lane the manifest names', () => {
      const missing = surface.lanes.filter((lane) => !registered.has(lane))
      expect(
        missing,
        'a manifest lane the catalogs file never imports renders as raw keys at first paint',
      ).toEqual([])
    })

    it('registers real lanes only', () => {
      const unknown = [...registered].filter((lane) => !laneKeys.has(lane))
      expect(unknown, 'catalogs lanes with no catalog file').toEqual([])
    })

    it('registers no lane the manifest cannot name, beyond the named exceptions', () => {
      const unexplained = [...registered].filter(
        (lane) => !manifest.has(lane) && !(lane in allowed),
      )
      expect(
        unexplained,
        'a registration the manifest cannot name belongs in CATALOGS_EXTRAS with its reason',
      ).toEqual([])
    })

    it('carries no stale exception', () => {
      const stale = Object.keys(allowed).filter((lane) => !registered.has(lane))
      expect(
        stale,
        'a CATALOGS_EXTRAS entry for a lane the catalogs file no longer registers',
      ).toEqual([])
    })
  })
}
