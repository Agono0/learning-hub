/**
 * The scan artifact: what the eager-reach checker writes and what the screen reads (SPD-003 rule 2).
 *
 * The artifact is a snapshot, so it carries the commit it was taken on and the time it was taken.
 * A screen that reads it says when it was taken rather than presenting it as live; a stale snapshot is
 * still useful, a stale snapshot presented as current is not.
 *
 * `kind` is the part that matters for reading the report honestly:
 *
 * - `direct` — the entry module itself (the root layout or a page) imports the package, or a module it
 *   imports statically does. Nothing can tree-shake this away: the import is on the path the route
 *   takes. This is the part the gate fails on.
 * - `indirect` — the package is only reachable through a barrel that the entry imports. A bundler may
 *   drop it, because the export that pulls it in may be unused. It is reported as debt and not gated,
 *   because a check that cannot tell whether the bundler ships it must not pretend to.
 */
import { heavyPackageFor, type HeavyPackage } from './heavy'

export type EagerKind = 'direct' | 'indirect'

export interface EagerFinding {
  readonly pkg: string
  readonly kind: EagerKind
  /** How many routes reach it eagerly. */
  readonly routeCount: number
  /** Up to five example routes, so the report stays readable. */
  readonly routes: readonly string[]
  /** The shortest import chain from an entry to the importing file, repo-relative. */
  readonly via: readonly string[]
  /** The file that names the package in an import statement. */
  readonly importedBy: string
  /** Published tarball weight, copied so a reader of the artifact needs no second lookup. */
  readonly publishedUnpackedKb: number
}

export interface PerfScanReport {
  readonly version: number
  readonly generatedAt: string
  /** Commit the scan ran on, or null when git could not answer (shallow clone, no repo). */
  readonly commit: string | null
  readonly pages: number
  readonly entries: readonly string[]
  readonly findings: readonly EagerFinding[]
  readonly counts: { readonly direct: number; readonly indirect: number; readonly packages: number }
}

export const PERF_REPORT_VERSION = 1

export function parseReport(raw: unknown): PerfScanReport {
  const value = raw as Partial<PerfScanReport> | null
  if (!value || typeof value !== 'object') throw new Error('perf: report is not an object')
  if (value.version !== PERF_REPORT_VERSION)
    throw new Error(`perf: report version ${String(value.version)} is not ${PERF_REPORT_VERSION}`)
  if (!Array.isArray(value.findings)) throw new Error('perf: report has no findings list')
  for (const finding of value.findings) {
    if (!finding || typeof finding.pkg !== 'string')
      throw new Error('perf: finding without a package name')
    if (finding.kind !== 'direct' && finding.kind !== 'indirect')
      throw new Error(`perf: finding for "${finding.pkg}" has kind "${String(finding.kind)}"`)
  }
  return value as PerfScanReport
}

/** Heaviest first, then direct before indirect, then by name — a stable order for a screen. */
export function sortFindings(findings: readonly EagerFinding[]): EagerFinding[] {
  return [...findings].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'direct' ? -1 : 1
    if (b.publishedUnpackedKb !== a.publishedUnpackedKb)
      return b.publishedUnpackedKb - a.publishedUnpackedKb
    return a.pkg.localeCompare(b.pkg)
  })
}

/** The packages the gate fails on. */
export function gatedFindings(report: PerfScanReport): EagerFinding[] {
  return report.findings.filter((finding) => finding.kind === 'direct')
}

/**
 * One sentence for a screen or a PR body. It never says "clean" when the scan found debt: an indirect
 * finding is debt that the bundler may or may not drop, and saying "no eager heavy imports" over a
 * list of them would be the exact kind of claim this repo keeps catching.
 */
export function summarise(report: PerfScanReport): string {
  const direct = report.findings.filter((f) => f.kind === 'direct')
  const indirect = report.findings.filter((f) => f.kind === 'indirect')
  if (direct.length === 0 && indirect.length === 0)
    return `No heavy package reaches a route eagerly across ${report.pages} pages.`
  const parts: string[] = []
  if (direct.length)
    parts.push(
      `${direct.length} heavy ${direct.length === 1 ? 'package is' : 'packages are'} imported eagerly and cannot be tree-shaken (${direct.map((f) => f.pkg).join(', ')})`,
    )
  if (indirect.length)
    parts.push(
      `${indirect.length} more ${indirect.length === 1 ? 'is' : 'are'} reachable through a barrel, where the bundler may drop ${indirect.length === 1 ? 'it' : 'them'} (${indirect.map((f) => f.pkg).join(', ')})`,
    )
  return `${parts.join('; ')}. Scanned ${report.pages} pages.`
}

/** The heavy-table entry for a finding, for a screen that wants the reason in the reader's words. */
export function reasonFor(pkg: string): string | null {
  const entry: HeavyPackage | null = heavyPackageFor(pkg)
  return entry ? entry.why : null
}
