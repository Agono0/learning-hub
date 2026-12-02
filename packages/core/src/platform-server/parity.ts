/**
 * Host parity: the four hosts serve the same brain (spec PLAT-1770).
 *
 * The web app, the MCP server, the CLI and the headless REST server all sit on
 * packages/core and packages/db. The spec's rule is that they do, and the way
 * that rule breaks is quiet: one host gains a route or a tool the others never
 * learn about, and nothing fails, because no two hosts are compared.
 *
 * This compares declared surfaces. It says nothing about behaviour, and it
 * cannot see a host whose surface is generated at runtime: the inputs are the
 * lists each host declares.
 */

export type HostName = 'web' | 'mcp' | 'cli' | 'server'

/** One capability, named the way every host names it: `GET /decks`, `tool:decks.list`. */
export type SurfaceEntry = string

export interface ParityReport {
  /** Entries at least one host declares, sorted. */
  union: SurfaceEntry[]
  /** Entries declared by every host. */
  shared: SurfaceEntry[]
  /** Entries a host declares that at least one other host does not. */
  gaps: { entry: SurfaceEntry; missingFrom: HostName[] }[]
  /** Entries declared by exactly one host. */
  unique: { entry: SurfaceEntry; host: HostName }[]
}

/**
 * Compare the declared surfaces.
 *
 * A duplicate inside one host's list is collapsed: declaring the same route
 * twice is a route-table problem (see `duplicateRouteKeys`), not a parity one,
 * and reporting it here would bury the real gaps.
 */
export function compareSurfaces(
  surfaces: Partial<Record<HostName, readonly SurfaceEntry[]>>,
): ParityReport {
  const hosts = Object.keys(surfaces) as HostName[]
  const declared = new Map<SurfaceEntry, Set<HostName>>()
  for (const host of hosts) {
    for (const entry of new Set(surfaces[host] ?? [])) {
      const set = declared.get(entry) ?? new Set<HostName>()
      set.add(host)
      declared.set(entry, set)
    }
  }
  const union = [...declared.keys()].sort()
  const shared = union.filter((entry) => declared.get(entry)!.size === hosts.length)
  const gaps = union
    .filter((entry) => {
      const size = declared.get(entry)!.size
      return size > 1 && size < hosts.length
    })
    .map((entry) => ({
      entry,
      missingFrom: hosts.filter((host) => !declared.get(entry)!.has(host)),
    }))
  const unique = union
    .filter((entry) => declared.get(entry)!.size === 1)
    .map((entry) => ({ entry, host: [...declared.get(entry)!][0]! }))
  return { union, shared, gaps, unique }
}

/** One line per gap, for a report a person reads. */
export function describeParityGaps(report: ParityReport): string[] {
  return report.gaps.map((gap) => `${gap.entry} is missing from ${gap.missingFrom.join(', ')}`)
}

/** True when every host declares exactly the same set. */
export function isAtParity(report: ParityReport): boolean {
  return report.gaps.length === 0 && report.unique.length === 0
}
