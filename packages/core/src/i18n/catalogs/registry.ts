/**
 * The live catalog registry: which locales are in the bundle, and how the rest arrive.
 *
 * English ships with the app because it is the fallback every screen resolves against on first
 * paint. Every other locale is a chunk of its own, loaded by {@link ensureCatalog} when a reader
 * needs it, so a screen pays for the language it reads and not for the other one. Measured with the
 * route-bytes gate on 688e0ba9c: the Arabic half of the merged catalog was 1,786,382 bytes inside
 * every route that translates, which is 1,745 KB of the median route's static eager reach.
 *
 * The object identity never changes: `CATALOGS` is built once and {@link registerCatalog} fills a
 * locale in place. A translator created before a locale lands therefore resolves that locale's keys
 * as soon as it does, which is what lets the client load a catalog after first paint without
 * rebuilding every translator on the page.
 *
 * A locale that is not loaded yet resolves as `{}`, so the existing fallback chain (requested
 * locale, base language, English, the key itself) carries the words until the chunk lands. It never
 * throws and never shows an empty string.
 *
 * English is loadable per lane in the same shape: {@link ensureLanes} imports a lane's English map
 * and merges it into `CATALOGS.en` in place. `CATALOGS.en` starts as `EN_CORE` (the legacy keys
 * plus {@link EAGER_LANE_TAGS}, the lanes the shell paints with); every other lane arrives here.
 *
 * Server code and tests need every catalog synchronously, because an Arabic API response must not
 * come back English. They register the rest themselves, at the one place each of them already goes
 * through: `apps/web/src/lib/api.ts` (lines 19-34) for the API layer, `packages/core/tests/setup/
 * i18n-catalogs.ts` and `apps/web/tests/setup/i18n-catalogs.ts` for the suite,
 * `apps/web/render-preview/support-entry.tsx` and `lock-entry.tsx` for the render previews, and
 * `scripts/check-i18n-parity.mjs` for the whole-catalog check. It is done there and not in a module
 * of its own because a module whose only job is that side effect reads as unreachable to the caller
 * gate, which counts name-level imports.
 */
import { LOCALE_CODES } from '../locales'
import { EN_CORE } from './en-core'

export type Catalog = Record<string, string>

/**
 * The registry's state, held once per PROCESS rather than once per module instance.
 *
 * A Next build does not have one copy of this module. Server components run in the "react-server"
 * graph and a client component's server render (the HTML a prerendered page ships) runs in a
 * separate "ssr" graph, each with its own instance of every module they share, inside one process.
 * A module-level object is therefore two objects, and a registration made in one is invisible to
 * the other: `app/layout.tsx` imports `src/server/register-catalogs.ts`, so the whole English
 * catalog landed in the react-server copy while the client components rendering the HTML read the
 * ssr copy and printed their keys (`scripts/check-prerender-raw-keys.mjs`: 152 occurrences across
 * 150 keys in 292 pages, unmoved by that import).
 *
 * Keeping the state on `globalThis` under a `Symbol.for` key is the same seam `pinned-fetch` and
 * `route-handler` use, and it is what makes one registration visible to every graph in the process.
 * A browser has one instance, so nothing changes there.
 *
 * Lifetime: this state is process-wide and is never reset, which is correct only because a catalog is
 * static once registered. Every writer here adds keys (`registerWholeEnglish`, `registerLaneCatalogs`)
 * or swaps one locale's map for another fixed one (`registerCatalog`), nothing removes a key, and no
 * reader's answer depends on who is asking. Nothing that varies per request may be added to this
 * seam: a tenant's overrides, a reader's own locale, or a loaded-lane set that should be released
 * would leak between requests and between graphs, and a long-running server would serve one
 * request's words to another. Per-request state belongs in a request-scoped container; this object
 * holds the immutable catalogs only.
 */
const REGISTRY_KEY = Symbol.for('learning-hub.i18n.catalogs')

interface RegistryState {
  /** Catalogs available to `createTranslator`, live and filled in place. */
  catalogs: Record<string, Catalog>
  /** Locales whose catalog is in memory. English is always here; the rest are not until loaded. */
  loaded: Set<string>
  /**
   * Which lane tag put each key into `catalogs.en`, for the conflict check in
   * `registerLaneCatalogs`. Optional because a state object created before this field existed is
   * still a valid registry.
   */
  laneKeyOwner?: Map<string, string>
}

const registry: RegistryState = ((
  globalThis as unknown as Record<symbol, RegistryState | undefined>
)[REGISTRY_KEY] ??= {
  // English is the eager core; every other manifest locale starts as an empty placeholder that
  // `registerCatalog` fills in place, so adding a locale to the manifest needs no edit here.
  catalogs: Object.fromEntries(
    LOCALE_CODES.map((code): [string, Catalog] => [code, code === 'en' ? { ...EN_CORE } : {}]),
  ),
  loaded: new Set(['en']),
  laneKeyOwner: new Map(),
})

/** Catalogs available to `createTranslator`, live and filled in place. */
export const CATALOGS: Record<string, Catalog> = registry.catalogs

/** Locales whose catalog is in memory. English is always here; the rest are not until loaded. */
const loaded = registry.loaded

/** Base language subtag, lowercased: "ar-EG" becomes "ar". */
function base(locale: string): string {
  return locale.split('-')[0]!.toLowerCase()
}

/** Fills a locale's catalog in place. Called by `ensureCatalog` and by the server and test setups listed in the header. */
export function registerCatalog(locale: string, catalog: Catalog): void {
  const tag = base(locale)
  CATALOGS[tag] = catalog
  loaded.add(tag)
}

/** True when the locale's catalog is in memory, so a caller can tell a miss from a load. */
export function isCatalogLoaded(locale: string): boolean {
  return loaded.has(base(locale))
}

/**
 * One loader per shipped non-English locale. The entries are written out, one `import()` each,
 * rather than built from a template, so a bundler sees every chunk: `import('./ar')` is a split
 * point, `import(`./${locale}`)` is a directory glob. `scripts/new-locale.mjs` inserts a line at
 * the anchor below, and `packages/core/tests/locales.test.ts` fails when a manifest locale has no
 * loader or a loader has no manifest locale.
 */
export const CATALOG_LOADERS: Record<string, () => Promise<Catalog>> = {
  ar: async () => (await import('./ar')).ar,
  // new-locale:loader
}

/**
 * Loads a locale's catalog chunk if it is not in memory yet. Resolves true when the locale is
 * available afterwards, false when no catalog ships for it.
 */
export async function ensureCatalog(locale: string): Promise<boolean> {
  const tag = base(locale)
  if (loaded.has(tag)) return true
  const load = CATALOG_LOADERS[tag]
  if (!load) return false
  registerCatalog(tag, await load())
  return true
}

/**
 * A surface's own keys over the shared catalogs, read live.
 *
 * `{ ...CATALOGS.ar, ...own }` copies whatever the Arabic catalog holds at that moment, and an
 * Arabic reader's copy is taken before the chunk has landed, so a translator memoized on it stays
 * English for good. This view looks each key up in the surface's own map first and then in the live
 * catalog, so a translator built before a locale loads resolves it as soon as it does.
 */
export function layerCatalogs(own: Record<string, Catalog>): Record<string, Catalog> {
  const layers = new Map<string, Catalog>()
  const layer = (tag: string): Catalog => {
    let hit = layers.get(tag)
    if (!hit) {
      hit = new Proxy({} as Catalog, {
        get: (_, key) =>
          typeof key === 'string' ? (own[tag]?.[key] ?? CATALOGS[tag]?.[key]) : undefined,
        has: (_, key) =>
          typeof key === 'string' &&
          (own[tag]?.[key] !== undefined || CATALOGS[tag]?.[key] !== undefined),
      })
      layers.set(tag, hit)
    }
    return hit
  }
  return new Proxy({} as Record<string, Catalog>, {
    get: (_, tag) => (typeof tag === 'string' ? layer(tag) : undefined),
  })
}

/**
 * Lanes the shell paints with in every route (nav labels, route titles, announcements). They stay
 * in the eager English core, so a surface never lists them in its manifest and never waits on them.
 */
export const EAGER_LANE_TAGS: readonly string[] = ['a16-nav', 'a15-route-titles', 'a15-announce']

export type LaneLoaders = () => Promise<Record<string, () => Promise<{ en: Catalog }>>>

/**
 * Builds a lane loader that fills `target` in place, so the object a translator reads never
 * changes identity. Exported for tests; the registry's own is {@link ensureLanes}.
 */
export function createLaneLoader(
  target: Catalog,
  loaders: LaneLoaders,
  eager: readonly string[] = EAGER_LANE_TAGS,
): {
  ensureLanes: (tags: readonly string[]) => Promise<void>
  isLaneLoaded: (tag: string) => boolean
  markLoaded: (tag: string) => void
} {
  const done = new Set<string>(eager)
  const pending = new Map<string, Promise<void>>()
  const load = (tag: string): Promise<void> => {
    if (done.has(tag)) return Promise.resolve()
    let hit = pending.get(tag)
    if (!hit) {
      hit = loaders()
        .then((table) => {
          const loader = table[tag]
          if (!loader) throw new Error(`unknown catalog lane: ${tag}`)
          return loader()
        })
        .then((module) => {
          Object.assign(target, module.en)
          done.add(tag)
        })
        .finally(() => pending.delete(tag))
      pending.set(tag, hit)
    }
    return hit
  }
  return {
    ensureLanes: async (tags) => {
      await Promise.all(tags.map(load))
    },
    isLaneLoaded: (tag) => done.has(tag),
    markLoaded: (tag) => {
      done.add(tag)
    },
  }
}

/**
 * Where the registry's own loader finds a lane: the generated table of one `import()` per English
 * lane. It is itself loaded on demand, so a route that never asks for a lane never fetches the
 * table, and the lane modules are chunks of their own. Nothing static imports the lanes any more
 * (`CATALOGS.en` starts from `EN_CORE`), which is what lets the bundler cut them. Manifest tags are
 * checked against the lane files by `scripts/check-surface-lanes.mjs`.
 */
const LANE_TABLE: LaneLoaders = async () => (await import('./lanes/lane-loaders')).LANE_LOADERS

const lanes = createLaneLoader(CATALOGS.en!, LANE_TABLE)

/**
 * Loads the English lanes a surface renders, merging them into `CATALOGS.en` in place. A translator
 * built before the lanes land resolves them afterwards through {@link layerCatalogs}. A key whose
 * lane is not loaded renders as the key itself, so `scripts/check-surface-lanes.mjs` fails a surface
 * that calls a key outside its manifest. The loader created by `createLaneLoader` rejects on a tag that names no lane.
 */
export const ensureLanes = lanes.ensureLanes

/** True when the lane's English map is in `CATALOGS.en`. Eager lanes always are. */
export const isLaneLoaded = lanes.isLaneLoaded

/**
 * Loads every English lane. For a caller that has no lane manifest of its own: it keeps the old
 * behaviour (every key resolves) without putting the lanes in the route's static graph.
 */
export async function ensureAllLanes(): Promise<void> {
  await ensureLanes(Object.keys(await LANE_TABLE()))
}

/**
 * Which lane tag put each key into `CATALOGS.en`, so a second registration of the same key can be
 * compared instead of silently overwriting the first one. Held on the registry state rather than in
 * this module, for the reason the header gives: a Next build has one copy of this module per graph,
 * and the catalog they share must have one owner per key. A key with no owner came from `EN_CORE` or
 * a whole-catalog registration, and a lane is allowed to shadow those.
 */
const laneKeyOwner: Map<string, string> = (registry.laneKeyOwner ??= new Map<string, string>())

/**
 * Fills `CATALOGS.en` in place from a whole English catalog. For server code, tests and scripts,
 * which need every key synchronously and never ship in a route (see the header). `registerCatalog`
 * is not used because it replaces the object the lane loader and the live views hold.
 *
 * A key a lane already owns keeps the lane's words (#3799). A whole catalog is a copy of the bundle
 * as it was built, and a lane registers when its surface renders, so the lane is the newer of the
 * two by construction; assigning over it is how a stale copy reverted a lane's sentence with
 * nothing logged and nothing failing. A key with no lane owner is written as before.
 */
export function registerWholeEnglish(whole: Catalog): void {
  const en = CATALOGS.en!
  for (const [key, value] of Object.entries(whole)) {
    if (laneKeyOwner.has(key)) continue
    en[key] = value
  }
}

/** What a set of lane maps would do to the catalog, worked out without doing it. */
export interface LaneCatalogInspection {
  /** Keys the call would add, which the catalog does not have yet. */
  added: string[]
  /** Keys whose words would change over a core or whole-catalog value, which is allowed. */
  changed: { key: string; from: string; to: string }[]
  /**
   * Keys claimed twice with different words: either by two lanes, or by two maps for one lane. The
   * first claim is the one already in the catalog, or the earlier entry of the same call.
   */
  conflicts: {
    key: string
    first: string
    firstTag: string | undefined
    second: string
    secondTag: string
  }[]
}

/**
 * Reads a set of lane maps against the live catalog and says what registering them would do. Pure:
 * nothing is merged and no lane is marked loaded, so a surface can check its own wiring in a test
 * without changing the words every other test in the file reads.
 */
export function inspectLaneCatalogs(entries: Record<string, Catalog>): LaneCatalogInspection {
  const report: LaneCatalogInspection = { added: [], changed: [], conflicts: [] }
  const claimed = new Map<string, { tag: string | undefined; value: string | undefined }>()
  for (const [tag, map] of Object.entries(entries)) {
    for (const [key, value] of Object.entries(map)) {
      const prior = claimed.get(key) ?? {
        tag: laneKeyOwner.get(key),
        value: CATALOGS.en![key] as string | undefined,
      }
      if (prior.value === undefined) {
        report.added.push(key)
      } else if (prior.value !== value) {
        if (prior.tag === undefined) {
          report.changed.push({ key, from: prior.value, to: value })
        } else {
          report.conflicts.push({
            key,
            first: prior.value,
            firstTag: prior.tag,
            second: value,
            secondTag: tag,
          })
        }
      }
      claimed.set(key, { tag, value })
    }
  }
  return report
}

/**
 * Fills `CATALOGS.en` in place from a surface's own English lane maps, statically imported by the
 * surface itself (its `*-lane-catalogs.ts`, named by the surface's lane manifest). This is the
 * wiring half of the per-surface split: the surface carries the lanes it paints in its own module
 * graph, so its server render and its first client paint both have words instead of keys, and no
 * shared module imports every lane. Each tag is marked loaded so a later {@link ensureLanes} for
 * the same lane resolves without fetching a chunk the surface already carries. Merging is in
 * place, for the same reason as {@link registerWholeEnglish}: the lane loader and the live
 * `layerCatalogs` views hold this object.
 *
 * Two registrations of one key are only allowed to agree. A lane may shadow a core key (that is how
 * a surface customises a shared string) and a lane may repeat its own map (the same module reached
 * from two surfaces), but two lanes claiming one key with different words would leave the words a
 * reader sees decided by whichever module registered last. Nothing catches that today: the two maps
 * merge, the second wins, and the screen prints the other lane's sentence. So it throws here, before
 * anything is merged, naming both tags and both words. {@link inspectLaneCatalogs} answers the same
 * question without throwing, for a test that wants the whole list.
 */
export function registerLaneCatalogs(entries: Record<string, Catalog>): void {
  const report = inspectLaneCatalogs(entries)
  const [conflict] = report.conflicts
  if (conflict) {
    const detail =
      conflict.firstTag === conflict.secondTag
        ? `two maps for lane "${conflict.secondTag}" disagree on "${conflict.key}": ` +
          `"${conflict.first}" then "${conflict.second}". Register the lane module the surface ` +
          'imports, not a copy of it.'
        : `lanes "${conflict.firstTag}" and "${conflict.secondTag}" both claim "${conflict.key}" ` +
          `with different words: "${conflict.first}" then "${conflict.second}". Rename the key, or ` +
          'make the two lanes agree.'
    const others = report.conflicts.length - 1
    throw new Error(others > 0 ? `${detail} (and ${others} more like it)` : detail)
  }
  for (const [tag, map] of Object.entries(entries)) {
    for (const [key, value] of Object.entries(map)) {
      laneKeyOwner.set(key, tag)
      CATALOGS.en![key] = value
    }
    // An empty map carries no words, so it must not stop ensureLanes from fetching the real chunk
    // (#3802): the lane would read as present and every key in it would render as the key itself.
    if (Object.keys(map).length > 0) lanes.markLoaded(tag)
  }
}
