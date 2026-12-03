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
 * Server code and tests need every catalog synchronously, because an Arabic API response must not
 * come back English. They register the rest themselves, at the one place each of them already goes
 * through: `apps/web/src/lib/api.ts` for the API layer, the vitest setups for the suite, and the
 * parity script for the whole-catalog check. It is done there and not in a module of its own
 * because a module whose only job is that side effect reads as unreachable to the caller gate,
 * which counts name-level imports.
 */
import { en } from './en'

export type Catalog = Record<string, string>

/** Catalogs available to `createTranslator`, live and filled in place. */
export const CATALOGS: Record<string, Catalog> = { en, ar: {} }

/** Locales whose catalog is in memory. English is always here; the rest are not until loaded. */
const loaded = new Set<string>(['en'])

/** Base language subtag, lowercased: "ar-EG" becomes "ar". */
function base(locale: string): string {
  return locale.split('-')[0]!.toLowerCase()
}

/** Fills a locale's catalog in place. Called by `./eager` and by `ensureCatalog`. */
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
 * Loads a locale's catalog chunk if it is not in memory yet. Resolves true when the locale is
 * available afterwards, false when no catalog ships for it.
 *
 * The branches are written out one per locale rather than built from a template so a bundler can
 * see each chunk: `import('./ar')` is a split point, `import(`./${locale}`)` is a directory glob.
 */
export async function ensureCatalog(locale: string): Promise<boolean> {
  const tag = base(locale)
  if (loaded.has(tag)) return true
  if (tag === 'ar') {
    const module = await import('./ar')
    registerCatalog('ar', module.ar)
    return true
  }
  return false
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
