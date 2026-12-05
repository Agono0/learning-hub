/**
 * Workspace backup planning, scheduling, verifying, restoring and health
 * (spec PGS-340 to PGS-345). Pure logic: the caller does file and clock work.
 *
 * AS-BUILT: `export/` already builds notes archives with a manifest and an
 * FNV checksum (`bytesFingerprint`), and `packages/db/src/backup.ts` backs up
 * the whole database. This module adds the page workspace backup rules on top
 * and reuses the same checksum function so a manifest means one thing.
 */
import { bytesFingerprint } from '../export/hash'

export const BACKUP_SPLIT_ABOVE_BYTES = 2 * 1024 ** 3
export const BACKUP_PART_BYTES = 1024 ** 3
export const KEEP_MIN = 1
export const KEEP_MAX = 30
export const KEEP_DEFAULT = 7
export const RETRY_AFTER_MS = 15 * 60 * 1000
export const PAUSE_AFTER_FAILURES = 3
export const STALE_AFTER_DAYS = 14
export const BANNER_SNOOZE_DAYS = 7
export const BANNER_MIN_PAGES = 10
const DAY_MS = 86_400_000

// ---------------------------------------------------------------- manifest

export interface BackupManifestFile {
  path: string
  bytes: number
  checksum: string
}

export interface BackupManifest {
  appVersion: string
  schemaVersion: number
  createdAt: number
  scope: { kind: 'workspace' | 'space'; id: string }
  pages: number
  files: BackupManifestFile[]
}

export function buildBackupManifest(input: {
  appVersion: string
  schemaVersion: number
  createdAt: number
  scope: BackupManifest['scope']
  pages: number
  entries: ReadonlyMap<string, Uint8Array>
}): BackupManifest {
  const files = [...input.entries]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([path, bytes]) => ({ path, bytes: bytes.byteLength, checksum: bytesFingerprint(bytes) }))
  return {
    appVersion: input.appVersion,
    schemaVersion: input.schemaVersion,
    createdAt: input.createdAt,
    scope: input.scope,
    pages: input.pages,
    files,
  }
}

// -------------------------------------------------------------- build plan

/** Split a build into parts of at most 1 GB once it passes 2 GB (PGS-340 rule 4). */
export function planParts(totalBytes: number): number[] {
  if (totalBytes <= BACKUP_SPLIT_ABOVE_BYTES) return [totalBytes]
  const parts: number[] = []
  let left = totalBytes
  while (left > 0) {
    parts.push(Math.min(BACKUP_PART_BYTES, left))
    left -= BACKUP_PART_BYTES
  }
  return parts
}

export type BackupRefusal = 'not-admin' | 'vault-passphrase-wrong'

/** Only admins back up the whole workspace; a space backup needs edit rights there (PGS-340 rule 8). */
export function canBackup(
  scope: 'workspace' | 'space',
  role: 'admin' | 'member',
  canEditSpace: boolean,
) {
  if (scope === 'workspace')
    return role === 'admin'
      ? { ok: true as const }
      : { ok: false as const, reason: 'not-admin' as const }
  return canEditSpace || role === 'admin'
    ? { ok: true as const }
    : { ok: false as const, reason: 'not-admin' as const }
}

/** Vault items are left out unless the person opts in and the passphrase is right (PGS-340 rule 6). */
export function includeVault(
  optIn: boolean,
  passphraseOk: boolean,
): { include: boolean; note: string | null } {
  if (!optIn) return { include: false, note: null }
  return passphraseOk
    ? { include: true, note: null }
    : { include: false, note: 'vault-passphrase-wrong' }
}

// ------------------------------------------------------------ destinations

export type DestinationProblem =
  'empty' | 'traversal' | 'inside-app-data' | 'not-reachable' | 'read-only'

/** Validate a destination path (PGS-342 rule 4). Pure string checks only. */
export function validateDestinationPath(
  path: string,
  appDataDir: string,
): { ok: true } | { ok: false; problem: DestinationProblem } {
  const p = path.trim()
  if (p.length === 0) return { ok: false, problem: 'empty' }
  const parts = p.split(/[\\/]+/)
  if (parts.includes('..')) return { ok: false, problem: 'traversal' }
  const norm = (s: string) =>
    s
      .replace(/[\\/]+/g, '/')
      .replace(/\/$/, '')
      .toLowerCase()
  const a = norm(appDataDir)
  const n = norm(p)
  if (a && (n === a || n.startsWith(a + '/'))) return { ok: false, problem: 'inside-app-data' }
  return { ok: true }
}

/** Free space under twice the estimate blocks the run (PGS-342 rule 3). */
export function spaceCheck(
  freeBytes: number | null,
  estimateBytes: number,
): { ok: true; warn: boolean } | { ok: false; needed: number } {
  if (freeBytes === null) return { ok: true, warn: true }
  const needed = estimateBytes * 2
  return freeBytes >= needed ? { ok: true, warn: false } : { ok: false, needed }
}

// --------------------------------------------------------------- scheduling

export type Frequency = 'daily' | 'weekly' | 'monthly'

export function validateKeep(n: number): { ok: true } | { ok: false; range: [number, number] } {
  return Number.isInteger(n) && n >= KEEP_MIN && n <= KEEP_MAX
    ? { ok: true }
    : { ok: false, range: [KEEP_MIN, KEEP_MAX] }
}

/**
 * Next run after `after`, at `hour` in the workspace zone. `parts` gives the zone's
 * calendar parts for a time so this stays free of a timezone library.
 * Monthly runs on day 31 clamp to the last day of shorter months (PGS-341 rule 1).
 */
export function nextRunDay(
  freq: Frequency,
  last: { y: number; m: number; d: number },
  dayOfMonth = 1,
): { y: number; m: number; d: number } {
  const dim = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()
  if (freq === 'monthly') {
    let y = last.y
    let m = last.m + 1
    if (m > 12) {
      m = 1
      y++
    }
    return { y, m, d: Math.min(dayOfMonth, dim(y, m)) }
  }
  const step = freq === 'daily' ? 1 : 7
  const t = new Date(Date.UTC(last.y, last.m - 1, last.d + step))
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }
}

/**
 * The next run after `now`, as an epoch millisecond: the next `freq` step from today's date at
 * `hour` local, which is the rule the schedule route has always used. One definition, so a PUT that
 * sets the stored next run and a finished run that advances it cannot drift apart.
 */
export function nextBackupRunAt(freq: Frequency, hour: number, now: number): number {
  const today = new Date(now)
  const next = nextRunDay(
    freq,
    { y: today.getFullYear(), m: today.getMonth() + 1, d: today.getDate() },
    today.getDate(),
  )
  return new Date(next.y, next.m - 1, next.d, hour, 0, 0, 0).getTime()
}

export interface ScheduleState {
  failures: number
  paused: boolean
  lastGoodAt: number | null
  running: boolean
}

export const initialSchedule: ScheduleState = {
  failures: 0,
  paused: false,
  lastGoodAt: null,
  running: false,
}

export type ScheduleEvent =
  | { type: 'start' }
  | { type: 'success'; at: number }
  | { type: 'failure'; at: number }
  | { type: 'resume' }

/** Failures retry once after 15 minutes, then notice admins; three in a row pause (PGS-341 rules 4 and 5). */
export function reduceSchedule(s: ScheduleState, e: ScheduleEvent): ScheduleState {
  switch (e.type) {
    case 'start':
      return { ...s, running: true }
    case 'success':
      return { ...s, running: false, failures: 0, lastGoodAt: e.at }
    case 'failure': {
      const failures = s.failures + 1
      return { ...s, running: false, failures, paused: failures >= PAUSE_AFTER_FAILURES }
    }
    case 'resume':
      return { ...s, paused: false, failures: 0 }
  }
}

/** What to do after a failure: retry (first failure of a run), notify admins, or stay paused. */
export function afterFailure(s: ScheduleState): 'retry' | 'notify-admins' | 'paused' {
  if (s.paused) return 'paused'
  return s.failures % 2 === 1 ? 'retry' : 'notify-admins'
}

/** Only one backup runs at a time per workspace; a second waits (PGS-341 rule 8). */
export function canStartBackup(s: ScheduleState): boolean {
  return !s.running && !s.paused
}

/** A run missed while the app was off runs at next start and says it was late (PGS-341 rule 6). */
export function isLate(dueAt: number, now: number): boolean {
  return now > dueAt
}

/** Delete older backups only after a newer one verifies (PGS-341 rule 2). Returns names to delete. */
export function prune(
  backups: readonly { name: string; createdAt: number; verified: boolean | null }[],
  keep: number,
): string[] {
  const sorted = [...backups].sort((a, b) => b.createdAt - a.createdAt)
  const newestVerified = sorted.findIndex((b) => b.verified === true)
  if (newestVerified === -1) return []
  // Failed verifies do not count toward keep (PGS-343 rule 4). The newest
  // verified backup is never deleted, so a bad newer run cannot empty the set.
  const counted = sorted.filter((b) => b.verified !== false)
  const kept = new Set(counted.slice(0, keep).map((b) => b.name))
  const guard = sorted[newestVerified]!.name
  return sorted
    .slice(newestVerified + 1)
    .filter((b) => b.verified !== false && !kept.has(b.name) && b.name !== guard)
    .map((b) => b.name)
}

// ------------------------------------------------------------------ verify

export interface VerifyReport {
  ok: number
  missing: number
  corrupt: number
  /** First 20 problems named (PGS-343 rule 3). */
  problems: { path: string; problem: 'missing' | 'corrupt' }[]
  verdict: 'verified' | 'failed' | 'no-manifest'
}

export const VERIFY_PROBLEMS_SHOWN = 20

/** Check every file against its manifest checksum. Vault payloads are checked by checksum only. */
export function verifyBackup(
  manifest: BackupManifest | null,
  files: ReadonlyMap<string, Uint8Array>,
): VerifyReport {
  if (!manifest) return { ok: 0, missing: 0, corrupt: 0, problems: [], verdict: 'no-manifest' }
  let ok = 0
  let missing = 0
  let corrupt = 0
  const problems: VerifyReport['problems'] = []
  for (const f of manifest.files) {
    const bytes = files.get(f.path)
    if (!bytes) {
      missing++
      if (problems.length < VERIFY_PROBLEMS_SHOWN)
        problems.push({ path: f.path, problem: 'missing' })
    } else if (bytes.byteLength !== f.bytes || bytesFingerprint(bytes) !== f.checksum) {
      corrupt++
      if (problems.length < VERIFY_PROBLEMS_SHOWN)
        problems.push({ path: f.path, problem: 'corrupt' })
    } else ok++
  }
  return {
    ok,
    missing,
    corrupt,
    problems,
    verdict: missing + corrupt === 0 ? 'verified' : 'failed',
  }
}

/** Text report without file contents, only names and counts (PGS-343 rule 8). */
export function verifyReportText(r: VerifyReport): string {
  const lines = [
    `verdict: ${r.verdict}`,
    `ok: ${r.ok}`,
    `missing: ${r.missing}`,
    `corrupt: ${r.corrupt}`,
  ]
  for (const p of r.problems) lines.push(`${p.problem}: ${p.path}`)
  if (r.missing + r.corrupt > r.problems.length)
    lines.push(`and ${r.missing + r.corrupt - r.problems.length} more`)
  return lines.join('\n')
}

// ----------------------------------------------------------------- restore

export type SchemaCheck =
  | { kind: 'same' }
  | { kind: 'migrate'; from: number; to: number; steps: number[] }
  | { kind: 'refuse-newer'; backup: number; app: number }

/** A newer schema is refused; an older one is migrated in memory with named steps (PGS-344 rules 5 and 6). */
export function checkBackupSchema(backup: number, app: number): SchemaCheck {
  if (backup > app) return { kind: 'refuse-newer', backup, app }
  if (backup === app) return { kind: 'same' }
  return {
    kind: 'migrate',
    from: backup,
    to: app,
    steps: Array.from({ length: app - backup }, (_, i) => backup + i + 1),
  }
}

export interface RestorePage {
  id: string
  parentId: string | null
  links: string[]
}

export interface RestorePlan {
  /** old id to new id, only for pages whose id already exists (PGS-344 rule 3). */
  idMap: Map<string, string>
  /** Pages with links rewritten to the new ids. */
  pages: RestorePage[]
  /** Links to pages that were not restored, kept as dead links (rule 4). */
  deadLinks: { from: string; to: string }[]
}

/**
 * Plan a restore of selected pages into an existing workspace. A page whose id
 * exists gets a new id from `newId`. Links among restored pages follow the map;
 * links to pages not restored stay as dead links.
 */
export function planRestore(
  selected: readonly RestorePage[],
  existingIds: ReadonlySet<string>,
  newId: (old: string) => string,
): RestorePlan {
  const idMap = new Map<string, string>()
  for (const p of selected) if (existingIds.has(p.id)) idMap.set(p.id, newId(p.id))
  const restoredOld = new Set(selected.map((p) => p.id))
  const deadLinks: RestorePlan['deadLinks'] = []
  const pages = selected.map((p) => {
    const id = idMap.get(p.id) ?? p.id
    const links = p.links.map((l) => {
      if (restoredOld.has(l)) return idMap.get(l) ?? l
      deadLinks.push({ from: id, to: l })
      return l
    })
    const parent =
      p.parentId && restoredOld.has(p.parentId) ? (idMap.get(p.parentId) ?? p.parentId) : null
    return { id, parentId: parent, links }
  })
  return { idMap, pages, deadLinks }
}

// ------------------------------------------------------------------ health

export interface BackupHealthInput {
  now: number
  lastBackupAt: number | null
  lastBackupBytes?: number
  verifyState?: 'verified' | 'failed' | 'unverified'
  pages: number
  isAdmin: boolean
  onSettingsPage: boolean
  snoozedUntil?: number
  restoredAt?: number
  paused?: boolean
}

/** One banner on the settings page, for admins only, after 14 days without a backup (PGS-345). */
export function showBackupBanner(i: BackupHealthInput): boolean {
  if (!i.isAdmin || !i.onSettingsPage || i.pages < BANNER_MIN_PAGES) return false
  if (i.snoozedUntil !== undefined && i.now < i.snoozedUntil) return false
  const base = Math.max(i.lastBackupAt ?? 0, i.restoredAt ?? 0)
  return base === 0 || i.now - base > STALE_AFTER_DAYS * DAY_MS
}

export function snoozeUntil(now: number): number {
  return now + BANNER_SNOOZE_DAYS * DAY_MS
}

/** The one sentence health line parts. A paused schedule says paused. */
export function healthLine(i: BackupHealthInput): {
  kind: 'none' | 'paused' | 'ok' | 'failed'
  lastBackupAt: number | null
  bytes?: number
  verify?: string
} {
  if (i.paused) return { kind: 'paused', lastBackupAt: i.lastBackupAt }
  if (i.lastBackupAt === null) return { kind: 'none', lastBackupAt: null }
  return {
    kind: i.verifyState === 'failed' ? 'failed' : 'ok',
    lastBackupAt: i.lastBackupAt,
    bytes: i.lastBackupBytes,
    verify: i.verifyState ?? 'unverified',
  }
}
