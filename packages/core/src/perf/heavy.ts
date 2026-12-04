/**
 * The heavy packages and where they may be imported eagerly (SPD-003 rule 2, rule 4).
 *
 * The rule this module encodes is small and absolute: a package in this table may not be imported
 * statically by a module that the root layout or a page reaches eagerly. It has to sit behind
 * `next/dynamic` or a plain `import()`, so a route that never opens it never downloads it. The list is
 * short on purpose — a package earns a place here by being both large and used on a minority of
 * surfaces, which is exactly the case where laziness costs nothing.
 *
 * Two packages are exempt and the exemption is written down rather than implied: framer-motion (the
 * app's own motion layer, needed on first paint, and deferring it would animate after the frame) and
 * radix-ui (the component kit, needed the first time a control opens).
 *
 * `eagerOn` is where a static import is accepted. Every entry there is a stated exception with a
 * reason; an empty list means "nowhere", which is the default and the goal.
 */
import table from './heavy-modules.json'

export interface HeavyPackage {
  readonly pkg: string
  /** Published tarball weight, for ranking only. Not the bundled cost. */
  readonly publishedUnpackedKb: number
  readonly why: string
  /** Route prefixes where a static import is accepted. Empty means none. */
  readonly eagerOn: readonly string[]
}

export interface ExemptPackage {
  readonly pkg: string
  readonly why: string
}

export interface HeavyTable {
  readonly version: number
  readonly spec: string
  readonly entries: string
  readonly rule: string
  readonly packages: readonly HeavyPackage[]
  readonly alwaysEagerAllowed: readonly ExemptPackage[]
  readonly serverOnly: { readonly note: string; readonly globs: readonly string[] }
}

export function parseHeavyTable(raw: unknown): HeavyTable {
  const value = raw as Partial<HeavyTable> | null
  if (!value || typeof value !== 'object') throw new Error('perf: heavy table is not an object')
  if (!Array.isArray(value.packages) || value.packages.length === 0)
    throw new Error('perf: heavy table has no packages')
  const seen = new Set<string>()
  for (const entry of value.packages) {
    if (!entry || typeof entry.pkg !== 'string')
      throw new Error('perf: heavy entry without a package')
    if (seen.has(entry.pkg))
      throw new Error(`perf: "${entry.pkg}" appears twice in the heavy table`)
    seen.add(entry.pkg)
    if (!Number.isFinite(entry.publishedUnpackedKb) || entry.publishedUnpackedKb <= 0)
      throw new Error(`perf: "${entry.pkg}" has no published weight`)
    for (const prefix of entry.eagerOn ?? []) {
      if (!prefix.startsWith('/'))
        throw new Error(`perf: "${entry.pkg}" eagerOn "${prefix}" has no slash`)
    }
  }
  for (const exempt of value.alwaysEagerAllowed ?? []) {
    if (seen.has(exempt.pkg))
      throw new Error(`perf: "${exempt.pkg}" is both heavy and exempt, which cannot both be true`)
  }
  return value as HeavyTable
}

export const HEAVY_TABLE: HeavyTable = parseHeavyTable(table)

const HEAVY = new Map<string, HeavyPackage>(HEAVY_TABLE.packages.map((entry) => [entry.pkg, entry]))
const EXEMPT = new Map<string, ExemptPackage>(
  HEAVY_TABLE.alwaysEagerAllowed.map((entry) => [entry.pkg, entry]),
)

/**
 * The heavy package an import specifier belongs to, or null. Subpaths count: `gsap/ScrollTrigger`
 * and `three/examples/jsm/…` are the same package as `gsap` and `three`.
 */
export function heavyPackageFor(specifier: string): HeavyPackage | null {
  for (const entry of HEAVY_TABLE.packages) {
    if (specifier === entry.pkg || specifier.startsWith(`${entry.pkg}/`)) return entry
  }
  return null
}

/** True when the specifier is a package the table exempts from the eager rule. */
export function isExemptPackage(specifier: string): boolean {
  for (const entry of HEAVY_TABLE.alwaysEagerAllowed) {
    if (specifier === entry.pkg || specifier.startsWith(`${entry.pkg}/`)) return true
  }
  return false
}

/**
 * Whether an eager import of `pkg` on `routePath` is accepted. The route prefixes in `eagerOn` match
 * on a segment boundary, the same way the budget classifier matches. The table is a parameter so a test
 * can exercise a rule without editing the shipped one.
 */
export function isEagerAllowedOn(
  pkg: string,
  routePath: string,
  table: HeavyTable = HEAVY_TABLE,
): boolean {
  const exempt = table.alwaysEagerAllowed.some(
    (entry) => pkg === entry.pkg || pkg.startsWith(`${entry.pkg}/`),
  )
  if (exempt) return true
  const entry = table.packages.find((candidate) => candidate.pkg === pkg)
  if (!entry) return true // not a heavy package: nothing to allow
  return entry.eagerOn.some((prefix) => routePath === prefix || routePath.startsWith(`${prefix}/`))
}

/** The table as the screen shows it: ranked by weight, heaviest first. */
export function heavyRows(): HeavyPackage[] {
  return [...HEAVY_TABLE.packages].sort((a, b) => b.publishedUnpackedKb - a.publishedUnpackedKb)
}
