/**
 * Dependency audit, updates, reproducibility, runtime rules and registry
 * policy (spec 22/11 REL-1302, 1304, 1306, 1307, 1308).
 *
 * Pure decisions over plain data. Nothing here reaches a registry or a
 * network; callers pass what they read from the lockfile and the advisory
 * source, and a run that could not read the source says so.
 */

const DAY_MS = 86_400_000

/* ---------------------------------------------------------------- REL-1302 */

export type AdvisorySeverity = 'low' | 'moderate' | 'high' | 'critical'
const SEVERITY_ORDER: readonly AdvisorySeverity[] = ['low', 'moderate', 'high', 'critical']

/** Findings at or above this block the next release gate. */
export const AUDIT_BLOCK_THRESHOLD: AdvisorySeverity = 'high'
export const ACCEPTED_FINDINGS_CAP = 10

export interface AuditFinding {
  readonly pkg: string
  readonly version: string
  readonly advisory: string
  readonly severity: AdvisorySeverity
  readonly fixedIn?: string
}

export interface AcceptedFinding {
  readonly advisory: string
  readonly reason: string
  readonly reviewBy: number
}

export interface AuditRun {
  /** False when the advisory source could not be reached. */
  readonly reachedSource: boolean
  readonly findings: readonly AuditFinding[]
  /** Packages the advisory source does not cover. */
  readonly uncovered: readonly string[]
}

export interface AuditVerdict {
  readonly state: 'clean' | 'findings' | 'blocked' | 'not-run'
  readonly blocking: readonly AuditFinding[]
  readonly accepted: readonly AuditFinding[]
  readonly unchecked: readonly string[]
  readonly problems: readonly string[]
}

function atLeast(severity: AdvisorySeverity, threshold: AdvisorySeverity): boolean {
  return SEVERITY_ORDER.indexOf(severity) >= SEVERITY_ORDER.indexOf(threshold)
}

export function evaluateAudit(
  run: AuditRun,
  accepted: readonly AcceptedFinding[],
  now: number,
): AuditVerdict {
  if (!run.reachedSource) {
    return {
      state: 'not-run',
      blocking: [],
      accepted: [],
      unchecked: run.uncovered,
      problems: ['Advisory source unreachable: recorded as not run, not clean.'],
    }
  }
  const problems: string[] = []
  if (accepted.length > ACCEPTED_FINDINGS_CAP)
    problems.push(`More than ${ACCEPTED_FINDINGS_CAP} accepted findings.`)
  const live = new Map(accepted.map((a) => [a.advisory, a]))
  const acceptedHere: AuditFinding[] = []
  const blocking: AuditFinding[] = []
  for (const finding of run.findings) {
    const ok = live.get(finding.advisory)
    if (ok && !finding.fixedIn && ok.reviewBy > now && ok.reason.trim()) {
      acceptedHere.push(finding)
      continue
    }
    if (ok && ok.reviewBy <= now)
      problems.push(`Acceptance of ${finding.advisory} is past its review date.`)
    if (atLeast(finding.severity, AUDIT_BLOCK_THRESHOLD)) blocking.push(finding)
  }
  const state = blocking.length
    ? 'blocked'
    : run.findings.length > acceptedHere.length
      ? 'findings'
      : 'clean'
  return { state, blocking, accepted: acceptedHere, unchecked: run.uncovered, problems }
}

/* ---------------------------------------------------------------- REL-1304 */

export const STALE_DEPENDENCY_DAYS = 365

export interface InstalledDependency {
  readonly name: string
  readonly version: string
  readonly lastReleaseAt: number
}

/** Dependencies not updated in 12 months, oldest first, from installed versions only. */
export function staleDependencies(
  installed: readonly InstalledDependency[],
  now: number,
): { name: string; ageDays: number }[] {
  return installed
    .map((d) => ({ name: d.name, ageDays: Math.floor((now - d.lastReleaseAt) / DAY_MS) }))
    .filter((d) => d.ageDays >= STALE_DEPENDENCY_DAYS)
    .sort((a, b) => b.ageDays - a.ageDays)
}

export interface UpdateChange {
  readonly name: string
  readonly from: string
  readonly to: string
  readonly reason: string
  readonly advisory?: string
  readonly securityUpdate?: boolean
}

export function reviewUpdate(changes: readonly UpdateChange[], movesTogether = false): string[] {
  const problems: string[] = []
  if (changes.length > 1 && !movesTogether)
    problems.push('One update per change, unless the set must move together and says so.')
  for (const c of changes) {
    if (!c.reason.trim()) problems.push(`${c.name}: no reason.`)
    if (c.securityUpdate && !c.advisory)
      problems.push(`${c.name}: a security update links the advisory.`)
  }
  return problems
}

export function isMajorUpdate(from: string, to: string): boolean {
  return from.split('.')[0] !== to.split('.')[0]
}

/** A major update merges only after the full gate, never a partial run. */
export function mayMerge(change: UpdateChange, ranFullGate: boolean, gatePassed: boolean): boolean {
  if (!gatePassed) return false
  return isMajorUpdate(change.from, change.to) ? ranFullGate : true
}

/* ---------------------------------------------------------------- REL-1306 */

export const REPRO_EXCLUSION_CAP = 5

export interface ArtefactHash {
  readonly name: string
  readonly hash: string
}

export interface ReproExclusion {
  readonly name: string
  readonly reason: string
}

export interface ReproReport {
  readonly state: 'reproducible' | 'not-reproducible'
  readonly differing: readonly string[]
  readonly compared: readonly string[]
  readonly notCompared: readonly string[]
  readonly problems: readonly string[]
  /** A toolchain change is expected to change hashes. */
  readonly expectedChange: boolean
}

export const REPRO_PLATFORMS = [
  'web-bundle',
  'worker-bundle',
  'android',
  'windows',
  'macos',
] as const

export function compareBuilds(
  first: readonly ArtefactHash[],
  second: readonly ArtefactHash[],
  exclusions: readonly ReproExclusion[],
  toolchainChanged = false,
): ReproReport {
  const problems: string[] = []
  if (exclusions.length > REPRO_EXCLUSION_CAP)
    problems.push(`More than ${REPRO_EXCLUSION_CAP} exclusions.`)
  for (const e of exclusions)
    if (!e.reason.trim()) problems.push(`Exclusion ${e.name} has no reason.`)
  const skip = new Set(exclusions.map((e) => e.name))
  const other = new Map(second.map((a) => [a.name, a.hash]))
  const compared: string[] = []
  const differing: string[] = []
  for (const a of first) {
    if (skip.has(a.name)) continue
    compared.push(a.name)
    if (other.get(a.name) !== a.hash) differing.push(a.name)
  }
  const notCompared = REPRO_PLATFORMS.filter((p) => !compared.includes(p))
  return {
    state: differing.length ? 'not-reproducible' : 'reproducible',
    differing,
    compared,
    notCompared,
    problems,
    expectedChange: toolchainChanged,
  }
}

/* ---------------------------------------------------------------- REL-1307 */

export const RUNTIME_RULE_CATEGORIES = [
  'sends-user-content',
  'tracking-or-analytics',
  'reads-outside-own-paths',
  'native-addon',
  'install-script',
] as const
export type RuntimeRule = (typeof RUNTIME_RULE_CATEGORIES)[number]

export interface PackageScan {
  readonly name: string
  readonly scanned: boolean
  readonly flags: readonly RuntimeRule[]
  readonly nativeAddonReason?: string
}

export interface ScanVerdict {
  readonly refused: readonly { name: string; rules: readonly RuntimeRule[] }[]
  readonly installScripts: readonly string[]
  readonly unscanned: readonly string[]
}

/** A package that fails a rule is refused. Install scripts are listed, not refused. */
export function evaluateScans(scans: readonly PackageScan[]): ScanVerdict {
  const refused: { name: string; rules: RuntimeRule[] }[] = []
  const installScripts: string[] = []
  for (const s of scans) {
    if (!s.scanned) continue
    if (s.flags.includes('install-script')) installScripts.push(s.name)
    const rules = s.flags.filter((f) => {
      if (f === 'install-script') return false
      if (f === 'native-addon') return !s.nativeAddonReason?.trim()
      return true
    })
    if (rules.length) refused.push({ name: s.name, rules })
  }
  return { refused, installScripts, unscanned: scans.filter((s) => !s.scanned).map((s) => s.name) }
}

/** A new post install step shows up as a difference from the kept list. */
export function newInstallScripts(kept: readonly string[], found: readonly string[]): string[] {
  const known = new Set(kept)
  return found.filter((name) => !known.has(name))
}

/* ---------------------------------------------------------------- REL-1308 */

export const MAX_FETCH_RETRIES = 2

export function mayRetryFetch(retriesSoFar: number): boolean {
  return retriesSoFar < MAX_FETCH_RETRIES
}

/** The cache is keyed on the lockfile hash, so a stale cache cannot serve other versions. */
export function cacheKeyFor(lockfileHash: string, nodeVersion: string, os: string): string {
  return `npm-${os}-node${nodeVersion}-${lockfileHash}`
}

export interface InstallOutcome {
  readonly ok: boolean
  readonly pkg?: string
  readonly reason?: string
  readonly servedFromCache: boolean
  readonly registry: string
}

export function describeInstall(
  outcome: InstallOutcome,
  expectedRegistry: string,
): { state: string; problems: string[] } {
  const problems: string[] = []
  if (outcome.registry !== expectedRegistry)
    problems.push('A different registry is a different supply chain.')
  if (!outcome.ok) {
    return {
      state: `failed: ${outcome.pkg ?? 'unknown package'}: ${outcome.reason ?? 'unknown reason'}`,
      problems,
    }
  }
  return { state: outcome.servedFromCache ? 'ok (cache served)' : 'ok', problems }
}

/** A deploy never installs from the registry. */
export function deployMayInstall(): false {
  return false
}
