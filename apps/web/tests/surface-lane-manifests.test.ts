/**
 * Every surface lane manifest against the files it covers.
 *
 * `check:surface-lanes` fails a call site whose key sits in a lane the surface's manifest does not
 * name. That is one direction, and it only holds for a surface that has a manifest at all. This test
 * holds the rest of the claim:
 *
 *  - each manifest is derived from its own files, not guessed: the list equals the lanes those files
 *    mention, so a lane the surface pays for and never paints fails here,
 *  - a key that no lane, no legacy entry and no catalog of the surface's own defines fails here
 *    rather than being skipped, because the gate skips those on purpose (they are
 *    `check-i18n-keys-used.mjs`'s business) and a silent skip would make the first check vacuous.
 *    A surface catalog is found by the convention that script already reads - a `strings.ts`,
 *    `*-strings.ts` or `*-copy.ts` beside the components, or a module that layers catalogs itself -
 *    and its keys belong to the surface whose manifest directory owns it, so a catalog in a
 *    directory with no manifest owns nothing and a call site painting its keys still fails,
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
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { codeWithoutComments } from '../../../scripts/lib/surface-lane-keys.mjs'
import { resolveSurfaceRegistrations } from '../../../scripts/lib/surface-lane-registrations.mjs'
import { isSurfaceCatalog, surfaceCatalogKeys } from '../../../scripts/lib/i18n-surface-catalog.mjs'
// The fixture below registers this lane, and it names the real module rather than a bare `en`: a
// registration the source scan cannot resolve to a module is a second source for the tag, which is
// what `check:lane-registrations` refuses.
import { en as en_a16_capture_scan } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-scan'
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
const SKIP = new Set([
  'node_modules',
  '.next',
  'dist',
  '.git',
  'coverage',
  '.render-preview',
  // A test file cannot render a surface (#3341), and the surface gate skips the same two directories
  // (scripts/check-surface-lanes.mjs, #3776), so the two cannot disagree about a violation.
  'tests',
  '__tests__',
  // Generated per-surface subsets (`scripts/gen-surface-catalogs.mjs`). They register catalogs and
  // call nothing, and they all live under `src/ui`, so counting their keys as this surface's paint
  // would credit every lane in the repo to `src/ui`. Their coverage is checked at the end of this file.
  'subsets',
])
/**
 * The surface gate's key pattern (`SURFACE_KEY` in scripts/lib/surface-lane-keys.mjs), character
 * for character: the first segment may carry a hyphen or an underscore, because lanes are named
 * that way. This file refused the hyphen until now, so every key of a lane like `bil-integrity`
 * or `s5-rv5x-importer` was invisible to the derivation while the gate saw it - the manifest
 * named a lane the test could not derive, and the two disagreed about the same tree.
 */
const KEY = /^[a-z][A-Za-z0-9_-]*(\.[A-Za-z0-9][A-Za-z0-9_-]*)+$/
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

/**
 * Violations this widening exposed and the repo has not paid down yet, one entry per
 * `kind|file|key` (see scripts/check-surface-lanes.mjs). The gate and this test read the same file,
 * so they cannot disagree about what is known: an entry here is allowed, anything else fails. The
 * ratchet only goes down, and `node scripts/check-surface-lanes.mjs --write-baseline` records the
 * current set.
 */
const BASELINE_PATH = join(WEB, '..', '..', 'scripts', 'surface-lane-baseline.json')
const baselineFile = JSON.parse(readFileSync(BASELINE_PATH, 'utf8')) as {
  entries: string[]
  literalOnlyLanes?: Record<string, string[]>
}
const baselineEntries = new Set<string>(baselineFile.entries)
/**
 * Lanes a surface mentions only as a literal string, never through `t()` in a file it owns. The
 * derived set below counts literal mentions, so those lanes read as missing from a manifest while
 * the gate, which only sees `t()` calls, has no entry for them. Recorded per surface and ratcheted
 * the same way: a lane may only leave a surface's list.
 */
const literalOnlyLanes = baselineFile.literalOnlyLanes ?? {}
/** The gate keys files from the repo root; this suite keys them from apps/web. */
const baselineKey = (kind: 'orphan' | 'uncovered', where: string, key: string): string =>
  `${kind}|apps/web/${where}|${key}`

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

/**
 * Names the tree carries: file names and every identifier that appears in a scanned file. The reason
 * check below reads them; nothing else does.
 */
const treeNames = new Set<string>()
const treeFiles = new Set<string>()

for (const file of scanned) {
  const surface = surfaces.get(owner(file) ?? '')
  if (!surface) continue
  const where = relative(WEB, file)
  const text = readFileSync(file, 'utf8')
  // A docstring that shows the shape of a key is not a call (#6037); a lane named in a comment is
  // still a lane the surface mentions, so only the call scan reads the stripped text.
  const code = codeWithoutComments(text)
  treeFiles.add(file.split(sep).pop() ?? '')
  for (const name of code.matchAll(/[A-Za-z_][A-Za-z0-9_]{2,}/g)) treeNames.add(name[0])
  for (const pattern of CALLS) {
    for (const match of code.matchAll(pattern)) {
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

for (const file of manifests) {
  treeFiles.add(file.split(sep).pop() ?? '')
  for (const name of readFileSync(file, 'utf8').matchAll(/[A-Za-z_][A-Za-z0-9_]{2,}/g)) {
    treeNames.add(name[0])
  }
}

/**
 * Keys a surface declares in a catalog of its own, by the convention `check-i18n-keys-used.mjs`
 * reads: a `strings.ts`, a `*-strings.ts` or a `*-copy.ts` beside the components, or a module that
 * layers catalogs itself. The keys belong to the surface whose manifest directory owns the module,
 * which is `owner`'s answer and not the module's own directory, so `practice-studio/strings.ts`
 * answers for `src/components` and a catalog under a directory with no manifest owns nothing at all.
 * Ownership is the whole guard: a key declared here classifies for that surface and for no other,
 * so a catalog cannot be parked somewhere and painted from anywhere.
 */
const localCatalogKeys = new Map<string, Set<string>>()
for (const file of scanned) {
  const text = readFileSync(file, 'utf8')
  if (!isSurfaceCatalog(file, text)) continue
  const surfaceDir = owner(file)
  if (!surfaceDir) continue
  const keys = surfaceCatalogKeys(text, (key) => KEY.test(key))
  if (keys.size === 0) continue
  const owned = localCatalogKeys.get(surfaceDir) ?? new Set<string>()
  for (const key of keys) owned.add(key)
  localCatalogKeys.set(surfaceDir, owned)
}

/**
 * Does this reason name anything the tree carries: a file by name, a path that exists, or an
 * identifier that appears in a file the scan already read. Loose on purpose - it is here to catch a
 * reason that names nothing at all ("kept pending owner review"), not to judge whether the thing it
 * names is the reason. A row that passes still needs a reader.
 */
function namesSomething(reason: string): boolean {
  for (const match of reason.matchAll(/([A-Za-z0-9_][A-Za-z0-9_-]*\.(?:tsx?|mjs|cjs|json))/g)) {
    if (treeFiles.has(match[1])) return true
  }
  for (const match of reason.matchAll(/\b((?:src|app|scripts|packages)\/[A-Za-z0-9_./-]+)/g)) {
    if (existsSync(join(WEB, match[1])) || existsSync(join(WEB, '..', '..', match[1]))) return true
  }
  const IDENTIFIER = /`([A-Za-z_][A-Za-z0-9_]*)`|\b([A-Z][A-Za-z0-9_]{3,}|[a-z][A-Za-z0-9_]*[A-Z][A-Za-z0-9_]*)\b/g
  for (const match of reason.matchAll(IDENTIFIER)) {
    const name = match[1] ?? match[2]
    if (treeNames.has(name)) return true
  }
  return false
}

describe('the surface lane manifests', () => {
  it('credits only registrations reachable from the surface import graph', () => {
    const files = new Map<string, string>([
      [
        '/fixture/apps/web/app/reading/page.tsx',
        "import './reader'\nt('capture.scan.settings.title')\n",
      ],
      ['/fixture/apps/web/app/reading/reader.tsx', "import '@/lane-catalogs/reading'\n"],
      [
        '/fixture/apps/web/src/lane-catalogs/reading.ts',
        `registerLaneCatalogs({ 'a16-capture-scan': en_a16_capture_scan })\n`,
      ],
      ['/fixture/apps/web/app/settings/page.tsx', "import './panel'\n"],
      ['/fixture/apps/web/app/settings/panel.tsx', "export const key = 'missing'\n"],
      [
        '/fixture/apps/web/src/lane-catalogs/unreachable.ts',
        "registerLaneCatalogs({ 'fixture-unreachable': en })\n",
      ],
    ])
    const result = resolveSurfaceRegistrations({
      surfaces: new Map([
        ['/fixture/apps/web/app/reading', ['/fixture/apps/web/app/reading/page.tsx']],
        ['/fixture/apps/web/app/settings', ['/fixture/apps/web/app/settings/page.tsx']],
      ]),
      readFile: (path) => files.get(path) ?? '',
      isFile: (path) => files.has(path),
      aliases: ['/fixture/apps/web/src'],
    })
    const reading = result.get('/fixture/apps/web/app/reading')!
    const settings = result.get('/fixture/apps/web/app/settings')!
    const laneForKey = new Map([['capture.scan.settings.title', 'a16-capture-scan']])
    const covers = (manifest: Set<string>, reachable: Set<string>) =>
      manifest.has(laneForKey.get('capture.scan.settings.title')!) ||
      reachable.has(laneForKey.get('capture.scan.settings.title')!)
    const beforeCovered = covers(new Set(), new Set())
    const afterCovered = covers(new Set(), reading.lanes)
    expect(beforeCovered).toBe(false)
    expect(afterCovered).toBe(true)
    expect([...reading.lanes]).toEqual(['a16-capture-scan'])
    expect([...settings.lanes]).toEqual([])
    expect([...reading.lanes]).not.toContain('fixture-unreachable')
  })

  it('finds a manifest for every directory that calls a lane key', () => {
    const orphans: string[] = []
    for (const file of scanned) {
      if (file.startsWith(SERVER_ONLY + sep)) continue
      if (owner(file)) continue
      const text = readFileSync(file, 'utf8')
      for (const pattern of CALLS) {
        for (const match of codeWithoutComments(text).matchAll(pattern)) {
          if (!KEY.test(match[1]) || !lanesOfKey.has(match[1])) continue
          if (baselineEntries.has(baselineKey('orphan', relative(WEB, file), match[1]))) continue
          orphans.push(`${relative(WEB, file)}: t('${match[1]}')`)
        }
      }
    }
    expect(orphans, 'a surface that renders lane keys without a *-lanes.ts').toEqual([])
  })
})

const registrationRoots = new Map(
  [...surfaces].map(([dir]) => [dir, scanned.filter((file) => owner(file) === dir)]),
)
const registrationCoverage = resolveSurfaceRegistrations({
  surfaces: registrationRoots,
  readFile: (file) => readFileSync(file, 'utf8'),
  isFile: existsSync,
  aliases: [join(WEB, 'src')],
})
for (const [dir, result] of registrationCoverage) {
  for (const fallback of result.fallbacks) {
    console.info(`FALLBACK ${relative(WEB, dir)}: ${fallback}`)
  }
}

for (const surface of [...surfaces.values()].sort((a, b) => a.dir.localeCompare(b.dir))) {
  const label = relative(WEB, surface.dir) || '.'
  const manifest = new Set(surface.lanes)
  // Eager lanes are left out of the derivation: the shell loads them in every route, so a file that
  // mentions one of their keys says nothing about what this surface has to carry.
  const dirRel = relative(WEB, surface.dir)
  const baselinedHere = [...baselineEntries].filter((entry) =>
    entry.startsWith(`uncovered|apps/web/${dirRel}/`),
  )
  // Lanes this surface mentions only through a baselined key are the ratchet: the widening exposed
  // them, the manifest does not name them yet, and the entry is what allows that until it is paid.
  const baselinedLanesHere = new Set(
    baselinedHere.flatMap((entry) => lanesOfKey.get(entry.split('|')[2]) ?? []),
  )
  const derived = [
    ...new Set([...surface.mentioned.keys()].flatMap((key) => lanesOfKey.get(key) ?? [])),
  ]
    .filter(
      (lane) =>
        !EAGER_LANE_TAGS.includes(lane) &&
        // A lane the manifest already names is always in the derivation. The ratchet only relaxes
        // lanes the manifest does not name yet: those reach it through a baselined key or through a
        // literal mention the gate never sees.
        (manifest.has(lane) ||
          (!baselinedLanesHere.has(lane) && !(literalOnlyLanes[dirRel] ?? []).includes(lane))),
    )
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
      const reachable = registrationCoverage.get(surface.dir)?.lanes ?? new Set()
      for (const [key, where] of surface.called) {
        if (!KEY.test(key) || legacy.has(key)) continue
        const lanes = lanesOfKey.get(key) ?? []
        if (lanes.length === 0) continue // no lane defines it: check-i18n-keys-used.mjs's business
        if (
          lanes.some(
            (lane) => manifest.has(lane) || reachable.has(lane) || EAGER_LANE_TAGS.includes(lane),
          )
        )
          continue
        if (baselineEntries.has(baselineKey('uncovered', where[0], key))) continue
        uncovered.push(`${where[0]}: t('${key}') is in ${lanes.join(', ')}, not in ${label}`)
      }
      expect(uncovered).toEqual([])
    })

    it('classifies every key its files call as a lane key, a legacy key or a key of its own catalog', () => {
      // The pre-widening pattern on purpose. Widening `KEY` above is about which lanes a surface
      // declares; this assertion is about a key existing in a catalog at all, which is
      // check-i18n-keys-used.mjs's job. Widening it here would turn a surface-lane gate into a
      // missing-translation gate and hide the missing keys behind a lane baseline.
      //
      // A catalog the surface keeps itself is the one addition, and it is not a widening of that
      // kind: the key is defined, just not in a lane, and the reading is the one the surface makes
      // at runtime - its own translator layers the catalog before the screen paints. The keys are
      // this surface's alone (see `localCatalogKeys`), so a key declared next door still fails.
      const CLASSIFIED = /^[a-z][a-z0-9]*(\.[a-z0-9][a-z0-9_-]*)+$/
      const own = localCatalogKeys.get(surface.dir) ?? new Set<string>()
      const unclassified = [...surface.called.keys()].filter(
        (key) => CLASSIFIED.test(key) && !lanesOfKey.has(key) && !legacy.has(key) && !own.has(key),
      )
      expect(
        unclassified,
        'a key no lane, no legacy entry and no catalog of this surface defines',
      ).toEqual([])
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
  'src/components/tasks': {
    'u1-duration-units':
      'TaskSummaryTable and TaskIndicators call formatIntervalParts from src/lib/interval-label, whose unit map picks unit.duration.* from the unit on the interval at runtime; the key calls belong to lib-lanes but task rendering needs these units before first paint.',
  },
  'src/components/forms': {
    's4-s50':
      'registered by forms-lane-catalogs.ts (f8e569e0); no s4-s50 key is painted by a file under src/components/forms - the lane is painted by PrimingHistoryPanel and its neighbours in src/components - so the derivation has nothing to see here. What would settle it: a render path from src/components/forms into PrimingHistoryPanel, or moving the registration to the surface the panel lives on. Until one of those exists this row holds the question, not an answer.',
  },
  'app/review': {
    'u1-duration-units':
      'the interval badge is built by formatIntervalParts (src/lib/interval-label), which picks unit.duration.* at runtime from the unit on the interval, so this surface holds no literal key the derivation can see (#3222)',
    'm1-state-messages':
      "no m1 key is painted by any file reachable from this surface, and the lane's painters (src/components/comments/OrphanReviewSection.tsx, src/components/ElementInteractivityStudio.tsx) are rendered from elsewhere: app/comments/page.tsx renders OrphanReviewSection, and its panel imports comments-lane-catalogs, which registers the lane, so the lane is alive and painted on that route. The open question is #8486: whether this surface needs the registration at all, or inherited it from the comments work",
  },
  'app/practice': {
    'u1-duration-units':
      'the interval badge is built by formatIntervalParts (src/lib/interval-label), which picks unit.duration.* at runtime from the unit on the interval, so this surface holds no literal key the derivation can see (#3222)',
  },
  'app/arena-3d': {
    'u1-duration-units':
      'the interval badge is built by formatIntervalParts (src/lib/interval-label), which picks unit.duration.* at runtime from the unit on the interval, so this surface holds no literal key the derivation can see (#3222)',
  },
  app: {
    'l9b-tutor-attendance':
      'app/rooms/rooms-lane-catalogs.ts registers the lanes the room route paints: /rooms/[code] mounts RoomScreen from src/components/rooms, whose seat, host and chat copy lives in this lane, and no file under app/ names one of its keys',
    'wiring-S6-AE':
      'its keys are l9.ratings.*, qry.scrollToMatch.*, srl.save.*, stale.age.* and vaultkeys.atrest.* - every segment is lowercase, so the earlier camelCase reading was wrong. The lane is painted by components under src/components that the shell renders (TutorSessionsPanel carries it), and no file in app/ paints one, which is why the derivation cannot name it here.',
  },
  'app/print': {
    'l11b-print':
      'the print sheets are lazy components (src/components/print; PrintDeckSheet.tsx and PrintSheetSwitch.tsx paint the lane) that register nothing themselves; this module is the route graph that carries their lane',
  },
  'app/settings': {
    'l15-security-settings':
      'settings/security/page.tsx renders SecurityPolicyPanel (src/components/SecurityPolicyPanel.tsx), which paints the l15 security.policy.* keys; no l15 key is visible to the derivation under this surface',
    'a15-settings-a11y':
      'settings/page.tsx imports Toggle from the kit, and src/ui/Toggle.tsx paints ui.toggle.on/off as t(toggleStateKey(checked)), so this surface holds no literal key of the lane',
    'a16-capture-scan':
      'settings/capture/page.tsx renders CaptureSettingsPanel (src/components/capture/CaptureSettingsPanel.tsx), which paints the capture.scan.* keys; no a16 key is visible to the derivation under this surface',
    'c4-focus-scene':
      "no file under app/settings paints a c4 key and packages/core/src/settings/registry.ts carries none of them: the lane's painters are FocusLockPanel and ImmersiveFocusScene in src/components/focus, rendered by app/focus/page.tsx, and settings-lane-catalogs.ts registers the whole lane. No render path from app/settings into those panels was found by reading, so whether this surface needs the registration is open.",
    's6am-surgery-prefs':
      'app/settings/page.tsx renders EditorPrefsSection (src/components/editor-prefs), whose rows carry labelKey s6am.vim.label and hintKey s6am.vim.hint from packages/core/src/blocks/editor-prefs-rows.ts, so the surface holds no literal s6am key; the passage and urlPaste copy in this lane is painted by src/components/pages/PageSurgeryPanel.tsx and BlockEditor.tsx, which this surface does not render, and settings-lane-catalogs.ts registers the whole lane',
  },
  'app/workspace-admin': {
    'l7-forms-export':
      'page.tsx renders WorkspaceAdminConsole (src/components/workspace-admin), whose panels paint the l7 keys - DangerZonePanel, MembersPanel, DomainPanel, PlanLimitsPanel and OwnershipPanel all call them; no l7 key is visible to the derivation under this surface',
  },
  'src/components': {
    's4-ar-leftovers':
      'no file under src/components calls a key in this lane, so the derivation cannot name it; the lane is named by app/shell-lanes.ts, and this module carries the registration so a component rendered through the shell does not paint its keys raw. What would settle it: a component the shell renders that paints an s4-ar key. There is none today, so the registration is the only thing keeping the lane in the shell graph.',
    't2-plan-sharing':
      'its keys are planShare.import.*, painted by src/components/tasks/PlanImportPanel.tsx, and src/components/tasks/tasks-lanes.ts carries the lane; this module carries the registration from the #4073 union so a component rendered through the shell does not paint the lane raw',
  },
  'src/components/focus': {
    'a15-settings-a11y':
      'ui.toggle.on/off are built at runtime as t(toggleStateKey(checked)) in src/ui/Toggle.tsx, which SessionStartSummary.tsx renders; no literal key of this lane exists under this surface',
    's4-english-leftovers':
      'registered by focus-lane-catalogs.ts; the failure sentence comes from lib/localized-failure through LocalizedLoadFailure (SessionReportPanel), so no file under focus names the key and the derivation cannot see it (#6161)',
  },
  'src/components/planner': {
    'axs-planner-keyboard':
      'its keys are painted by src/components/tasks/TaskPlannerBoard.tsx and planner-keyboard.ts, which this surface renders',
    'foc-block-start':
      'the lane is painted by src/components/focus/FocusLifecycle.tsx and app/focus/page.tsx, neither of which any planner component imports, so no focBlockStart key is painted here. The open question is #8486: a planner block start panel was meant to render the lifecycle copy, or the registration is a fossil',
  },
  'src/components/reading': {
    'l18-ocr-text-layer':
      'read.ocr.* keys are built at runtime by kindLabelKey/bandLabelKey (DocTextSearch, which also registers the lane itself)',
  },
  'src/ui': {
    'a15-settings-a11y':
      'ui.toggle.on/off are built at runtime as t(toggleStateKey(checked)) in Toggle.tsx, documented in the catalogs file',
  },
  'src/lib': {
    '*': 'the manifest cannot name this directory: lib modules hold no route of their own, they are imported by the surfaces that paint them, so a lane they register has no key literal the derivation can see here. One reason for the whole directory rather than seventeen variations of it.',
  },
  'app/games': {
    's4-english-leftovers':
      'games-lane-catalogs.ts registers it for failure copy this surface renders but never spells: <LoadFailure> builds its retry label in src/lib/load-failure.ts and src/lib/localized-failure.ts, which the derivation cannot see from app/games',
  },
  'app/schedule': {
    's4-english-leftovers':
      'the same shape as app/games: <LoadFailure> reads its retry label from src/lib/load-failure.ts and src/lib/localized-failure.ts, so the surface pays for the lane without holding a literal the derivation can see',
  },
}

const CATALOGS_NOT_NEEDED: Record<string, Record<string, string>> = {
  'src/components': {
    'l2-pages-collab':
      "CourseSubmissionPanel compares API error codes (submission.opened, submission.consent, ...) that collide with this lane's key names; they are string comparisons against a response, not t() calls, so no key of the lane reaches a screen from this surface",
  },
}

/**
 * A surface registers its lanes in one of two shapes: a single `*-lane-catalogs.ts` module that
 * imports every lane the manifest names, or, where a component carries only the words it paints
 * (#2260), one module per lane under `lane-catalogs/`. Both are this surface's registrations, and a
 * module belongs to the surface whose manifest is nearest at or above it - the same rule the
 * derivation uses for the files themselves.
 */
/** The generator's slug, kept identical so the test cannot look in the wrong file. */
const subsetSlug = (dir: string): string =>
  relative(WEB, dir)
    .split(sep)
    .join('-')
    .replace(/[^a-zA-Z0-9-]/g, '-') || 'root'

const surfaceBySlug = new Map(
  [...surfaces.values()].map((surface) => [subsetSlug(surface.dir), surface.dir]),
)

/**
 * A subset belongs to the surface its own filename names, not to the manifest nearest above it.
 *
 * The subsets live under `src/ui/lane-catalogs/subsets`, whose nearest manifest at or above is
 * `src/ui`'s, so attributing by directory made all 583 of them `src/ui` registrations: the `src/ui`
 * row could never fail, and a subset belonging to one surface silently satisfied another surface's
 * assertion. The filename already carries the surface - `app--failure-what`, `src-components--l16-foo`
 * - so the surface comes from the slug before the last `--`.
 */
const subsetOwner = (file: string): string | undefined => {
  const match = /lane-catalogs[\\/]subsets[\\/](.+)\.ts$/.exec(file)
  if (!match) return undefined
  const stem = match[1]
  const cut = stem.lastIndexOf('--')
  return cut > 0 ? surfaceBySlug.get(stem.slice(0, cut)) : undefined
}

const catalogsFiles = files.filter(
  (file) =>
    /-lane-catalogs\.ts$/.test(file.split(sep).pop() ?? '') ||
    /(?:^|[\\/])lane-catalogs[\\/][^\\/]+\.ts$/.test(file),
)
const registrations = new Map<string, string[]>()
for (const file of catalogsFiles) {
  const surface = subsetOwner(file) ?? owner(file)
  if (!surface) continue
  const text = readFileSync(file, 'utf8')
  const registered = registrations.get(surface) ?? []
  // A catalogs file may import a generated subset instead of the whole lane; the lanes that subset
  // declares are registered by that import, and only by it.
  for (const imp of text.matchAll(/^import '@\/ui\/lane-catalogs\/subsets\/([^']+)'/gm)) {
    const subset = join(WEB, 'src', 'ui', 'lane-catalogs', 'subsets', `${imp[1]}.ts`)
    if (!existsSync(subset)) continue
    for (const m of readFileSync(subset, 'utf8').matchAll(/^ {2}"([^"]+)": \{$/gm))
      registered.push(m[1])
  }
  for (const block of text.matchAll(/registerLaneCatalogs\(\{([^}]*)\}\)/gs)) {
    for (const match of block[1].matchAll(/['"]([^'"]+)['"]\s*:/g)) registered.push(match[1])
  }
  registrations.set(surface, registered)
}

/**
 * A generated subset a component imports is that surface's registration too (#5365).
 *
 * The per-component shape #2260 split out - one module per lane under `lane-catalogs/` - was
 * superseded by the generated subsets: the component that paints a lane imports
 * `./lane-catalogs/subsets/<surface>--<lane>`, and the whole-lane module beside it was imported by
 * nothing. Counting only `*-lane-catalogs.ts` files read those lanes as unregistered, and ten dead
 * modules were kept alive to satisfy this suite. The subset is the narrower, current registration,
 * so it counts wherever it is imported from.
 */
for (const file of scanned) {
  const surface = owner(file)
  if (!surface) continue
  const text = readFileSync(file, 'utf8')
  const registered = registrations.get(surface) ?? []
  for (const imp of text.matchAll(/^import '[^']*lane-catalogs\/subsets\/([^']+)'/gm)) {
    const subset = join(WEB, 'src', 'ui', 'lane-catalogs', 'subsets', `${imp[1]}.ts`)
    if (!existsSync(subset)) continue
    for (const lane of readFileSync(subset, 'utf8').matchAll(/^ {2}"([^"]+)": \{$/gm)) {
      registered.push(lane[1])
    }
  }
  registrations.set(surface, registered)
}

it('every lane catalogs file belongs to a surface with a manifest', () => {
  const orphans = catalogsFiles.filter((file) => !owner(file))
  expect(orphans.map((file) => relative(WEB, file))).toEqual([])
})

for (const surface of [...surfaces.values()].sort((a, b) => a.dir.localeCompare(b.dir))) {
  const label = relative(WEB, surface.dir) || '.'
  const manifest = new Set(surface.lanes)
  const dirRel = relative(WEB, surface.dir)
  const registered = new Set(registrations.get(surface.dir) ?? [])
  const allowed = CATALOGS_EXTRAS[label] ?? {}
  const notNeeded = CATALOGS_NOT_NEEDED[label] ?? {}

  describe(`the ${label} lane catalogs`, () => {
    it('registers every lane the manifest names', () => {
      const missing = surface.lanes.filter((lane) => !registered.has(lane) && !(lane in notNeeded))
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
        (lane) => !manifest.has(lane) && !(lane in allowed) && !('*' in allowed),
      )
      expect(
        unexplained,
        'a registration the manifest cannot name belongs in CATALOGS_EXTRAS with its reason',
      ).toEqual([])
    })

    it('carries no stale exception', () => {
      // '*' is a grouped reason for a whole directory, not a lane name, so it is never stale.
      const stale = Object.keys(allowed).filter((lane) => lane !== '*' && !registered.has(lane))
      expect(
        stale,
        'a CATALOGS_EXTRAS entry for a lane the catalogs file no longer registers',
      ).toEqual([])
    })

    it('carries no exception the manifest has overtaken', () => {
      // An exception exists for a registration the derivation cannot see. Once the derivation sees
      // the lane, the manifest names it and the row stops describing anything: the next reader takes
      // a dead row for a live exemption, which is how a table of reasons turns into a table of noise.
      const overtaken = Object.keys(allowed).filter((lane) => lane !== '*' && manifest.has(lane))
      expect(overtaken, 'a CATALOGS_EXTRAS row for a lane the manifest now names').toEqual([])
    })

    it('carries no literal-only lane the manifest has overtaken', () => {
      // `literalOnlyLanes` is a one-way ratchet, and the same rule applies to it: a suppression for a
      // lane the manifest names is inert, and an inert ratchet entry misreports what is still owed.
      const overtaken = (literalOnlyLanes[dirRel] ?? []).filter((lane) => manifest.has(lane))
      expect(overtaken, 'a literalOnlyLanes row for a lane the manifest now names').toEqual([])
    })

    it('names a mechanism that exists in the tree', () => {
      // A proxy, not a proof. It fails a reason that names no file and no symbol the tree carries -
      // "kept pending owner review", "the same shape as l15 above" - and it cannot tell whether the
      // named mechanism is the real reason, or the only one. A row that passes still needs a reader.
      const silent = Object.entries(allowed)
        .filter(([lane, reason]) => lane !== '*' && !namesSomething(reason))
        .map(([lane]) => lane)
      expect(silent, 'a CATALOGS_EXTRAS row whose reason names nothing in the tree').toEqual([])
    })
  })
}

/**
 * The subset half of the split. `scripts/gen-surface-catalogs.mjs` writes one catalog per surface
 * under `src/ui/lane-catalogs/subsets/`, holding only the keys that surface paints, and the surface
 * imports that module instead of the whole lane. The win is bytes; the risk is a key the surface
 * calls that the generated subset leaves out, which renders as a raw key and no test above would
 * catch, because the manifest still names the lane and the lane still exists.
 *
 * So the subset is checked against the calls, not against itself: every lane-key the surface calls,
 * in a lane its subset declares, must be in that subset. Deleting a key from a subset fails here.
 */
const SUBSETS = join(WEB, 'src', 'ui', 'lane-catalogs', 'subsets')
for (const surface of [...surfaces.values()].sort((a, b) => a.dir.localeCompare(b.dir))) {
  const prefix = `${subsetSlug(surface.dir)}--`
  const files = existsSync(SUBSETS)
    ? readdirSync(SUBSETS)
        .filter((name) => name.startsWith(prefix) && name.endsWith('.ts'))
        .map((name) => join(SUBSETS, name))
    : []
  if (files.length === 0) continue
  const label = relative(WEB, surface.dir) || '.'
  const manifest = new Set(surface.lanes)
  const declared = new Map<string, Set<string>>()
  let current: Set<string> | undefined
  for (const file of files) {
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const lane = /^ {2}"([^"]+)": \{$/.exec(line)
      if (lane) {
        current = new Set<string>()
        declared.set(lane[1], current)
        continue
      }
      if (/^ {2}\},?$/.test(line)) {
        current = undefined
        continue
      }
      const key = /^ {4}"([^"]+)":/.exec(line)
      if (key && current) current.add(key[1])
    }
  }

  describe(`the ${label} subset catalogs`, () => {
    it('covers every key the surface calls in the lanes it subsets', () => {
      const missing: string[] = []
      for (const [key, where] of surface.called) {
        if (!KEY.test(key) || legacy.has(key)) continue
        const lanes = (lanesOfKey.get(key) ?? []).filter((lane) => declared.has(lane))
        if (lanes.length === 0) continue
        if (lanes.some((lane) => declared.get(lane)?.has(key))) continue
        missing.push(`${where[0]}: t('${key}') is in ${lanes.join(', ')}, omitted by its subset`)
      }
      expect(missing, 'a subset key missing here is a raw key on screen').toEqual([])
    })

    it('subsets only lanes the manifest names', () => {
      const unknown = [...declared.keys()].filter(
        (lane) => !manifest.has(lane) && !(lane in (CATALOGS_EXTRAS[label] ?? {})),
      )
      expect(unknown, 'a subset lane the manifest cannot name').toEqual([])
    })
  })
}
