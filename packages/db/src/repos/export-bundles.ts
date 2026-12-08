/**
 * The export bundle store and its schedule (spec 15.84 SCX-001..003).
 *
 * One path builds a bundle: `createBundle`. A person's click and a scheduled run both call it
 * (SCX-001 rule 2). Owner only, because the audit log is owner only and a bundle carries it.
 * Bytes live in the row until the download expires, then they are cleared and the row stays.
 * Reason classes on failed runs are short words, never an error message that might hold data.
 */
import { and, asc, desc, eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import {
  AdminExportError,
  BUNDLE_TTL_MS,
  afterFailedAttempt,
  assertCanPin,
  buildBundle,
  bundleExpired,
  dueScheduledRun,
  nextScheduledRun,
  planRotation,
  toSchedule,
  type ExportScheduleSpec,
} from '@learning-hub/core/admin-export'
import { getDb, type LearningHubDB } from '../client'
import {
  exportBundles,
  exportScheduleRuns,
  exportSchedules,
  workspaceMembers,
  workspaces,
  type ExportBundleRow,
  type ExportScheduleRow,
  type ExportScheduleRunRow,
} from '../schema'
import { exportAuditLog, exportRoster } from './admin-export'
import { resolveWorkspaceEntitlements } from './plans-usage'
import { workspaceStorageBytes } from './storage-usage'
import { checkHostedWrite } from '@learning-hub/core/plans'

/** Days of audit log a bundle covers when no range is given, ending today. */
const DEFAULT_AUDIT_DAYS = 30
const DAY_MS = 86_400_000
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** A bundle row without its bytes, as the list shows it. */
export type BundleView = Omit<ExportBundleRow, 'bytesB64'> & { available: boolean }

const view = (r: ExportBundleRow): BundleView => {
  const { bytesB64, ...rest } = r
  return { ...rest, available: bytesB64 !== null && r.expiredAt === null }
}

/** The acting owner, active in the workspace, or a plain refusal. */
function requireOwner(db: LearningHubDB, workspaceId: string, actorId: string): void {
  const m = db
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.id, actorId)))
    .get()
  if (!m || m.state !== 'active' || m.removedAt !== null || m.role !== 'owner')
    throw new AdminExportError('not_owner', 'Only the workspace owner can export everything.')
}

/** Clear the bytes of every bundle past its expiry, keeping the record (SCX-002 rule 2). */
export function expireBundles(
  workspaceId: string,
  now = Date.now(),
  db: LearningHubDB = getDb(),
): number {
  let n = 0
  for (const r of db
    .select()
    .from(exportBundles)
    .where(eq(exportBundles.workspaceId, workspaceId))
    .all()) {
    if (r.expiredAt === null && bundleExpired(r, now)) {
      db.update(exportBundles)
        .set({ bytesB64: null, expiredAt: now })
        .where(eq(exportBundles.id, r.id))
        .run()
      n += 1
    }
  }
  return n
}

/**
 * The hosted-storage cap for an export, at the point both export paths pass (#2889 item 4).
 *
 * The manual route passes its own `beforeWrite`, so a refusal there is the API's limit body and the page
 * renders it. A scheduled run has no request to refuse: it gets this, the same check against the same
 * limit table, and a typed refusal the run row records - so a scheduled export over the cap refuses,
 * says so, and is not retried against a cap that will not move on its own.
 */
function refuseOverStorageCap(workspaceId: string, pending: number, now: number): void {
  const resolved = resolveWorkspaceEntitlements(new Date(now).toISOString(), { workspaceId })
  const check = checkHostedWrite({
    limitKey: 'hosted_storage_bytes',
    entitlements: resolved.set,
    usage: workspaceStorageBytes(workspaceId),
    pending,
  })
  if (!check.ok) throw new AdminExportError('over_storage_cap', check.refusal.message)
}

/** Build and store one bundle. The one code path for manual and scheduled runs. */
export function createBundle(
  workspaceId: string,
  actorId: string,
  opts: {
    scheduled?: boolean
    now?: number
    range?: { from: string; to: string }
    /**
     * Called with the bundle's stored size once it is built and before the row exists, so the caller
     * can refuse the write on the plan's storage cap. A throw leaves nothing behind (#2889).
     */
    beforeWrite?: (sizeBytes: number) => void
  } = {},
  db: LearningHubDB = getDb(),
): BundleView {
  const now = opts.now ?? Date.now()
  requireOwner(db, workspaceId, actorId)
  const ws = db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).get()
  const actor = db.select().from(workspaceMembers).where(eq(workspaceMembers.id, actorId)).get()
  if (!ws || !actor) throw new AdminExportError('not_found', 'Workspace not found.')
  const range = opts.range ?? { from: day(now - (DEFAULT_AUDIT_DAYS - 1) * DAY_MS), to: day(now) }
  const iso = new Date(now).toISOString()
  const roster = exportRoster(workspaceId, actorId, { db, now: iso })
  const audit = exportAuditLog(workspaceId, actorId, range, { db, now: iso })
  const { bytes, manifest } = buildBundle({
    workspaceId,
    workspaceName: ws.name,
    exportedBy: actor.displayName,
    exportedAt: iso,
    scheduled: opts.scheduled === true,
    rosterCsv: roster.csv,
    rosterRows: roster.rowCount,
    auditCsv: audit.csv,
    auditRows: audit.rowCount,
    auditRange: range,
  })
  const row: ExportBundleRow = {
    id: `bun_${randomUUID().replace(/-/g, '').slice(0, 20)}`,
    workspaceId,
    createdBy: actorId,
    kind: opts.scheduled ? 'scheduled' : 'manual',
    createdAt: now,
    expiresAt: now + BUNDLE_TTL_MS,
    expiredAt: null,
    pinned: false,
    sizeBytes: bytes.length,
    manifest: manifest as unknown as Record<string, unknown>,
    bytesB64: Buffer.from(bytes).toString('base64'),
  }
  const beforeWrite =
    opts.beforeWrite ?? ((sizeBytes: number) => refuseOverStorageCap(workspaceId, sizeBytes, now))
  beforeWrite(row.sizeBytes)
  db.insert(exportBundles).values(row).run()
  rotate(workspaceId, db)
  return view(row)
}

/** Drop the oldest unpinned records past the list limit (SCX-002 rule 2). */
function rotate(workspaceId: string, db: LearningHubDB): void {
  const rows = db
    .select()
    .from(exportBundles)
    .where(eq(exportBundles.workspaceId, workspaceId))
    .all()
  for (const id of planRotation(rows))
    db.delete(exportBundles).where(eq(exportBundles.id, id)).run()
}

/** The workspace's bundles, newest first. Expired bytes are cleared first. */
export function listBundles(
  workspaceId: string,
  actorId: string,
  now = Date.now(),
  db: LearningHubDB = getDb(),
): BundleView[] {
  requireOwner(db, workspaceId, actorId)
  expireBundles(workspaceId, now, db)
  return db
    .select()
    .from(exportBundles)
    .where(eq(exportBundles.workspaceId, workspaceId))
    .orderBy(desc(exportBundles.createdAt), desc(exportBundles.id))
    .all()
    .map(view)
}

/** The zip bytes, or a plain refusal once the download has expired. */
export function getBundleBytes(
  workspaceId: string,
  actorId: string,
  id: string,
  now = Date.now(),
  db: LearningHubDB = getDb(),
): { bytes: Uint8Array; row: BundleView } {
  requireOwner(db, workspaceId, actorId)
  expireBundles(workspaceId, now, db)
  const r = db
    .select()
    .from(exportBundles)
    .where(and(eq(exportBundles.id, id), eq(exportBundles.workspaceId, workspaceId)))
    .get()
  if (!r) throw new AdminExportError('not_found', 'That export does not exist.')
  if (r.bytesB64 === null || r.expiredAt !== null)
    throw new AdminExportError('expired', 'This export has expired. Run a new one.')
  return { bytes: new Uint8Array(Buffer.from(r.bytesB64, 'base64')), row: view(r) }
}

/** Pin or unpin a bundle. A pin survives rotation, not expiry. */
export function setPinned(
  workspaceId: string,
  actorId: string,
  id: string,
  pinned: boolean,
  db: LearningHubDB = getDb(),
): BundleView {
  requireOwner(db, workspaceId, actorId)
  const rows = db
    .select()
    .from(exportBundles)
    .where(eq(exportBundles.workspaceId, workspaceId))
    .all()
  const r = rows.find((x) => x.id === id)
  if (!r) throw new AdminExportError('not_found', 'That export does not exist.')
  if (pinned && !r.pinned) assertCanPin(rows)
  db.update(exportBundles).set({ pinned }).where(eq(exportBundles.id, id)).run()
  return view({ ...r, pinned })
}

/* ------------------------------------------------------------------ */
/* The schedule                                                        */
/* ------------------------------------------------------------------ */

export interface ScheduleView extends ExportScheduleRow {
  nextRunAt: number | null
}

const specOf = (r: ExportScheduleRow): ExportScheduleSpec => ({
  cadence: r.cadence,
  hour: r.hour,
  timeZone: r.timeZone,
  ...(r.weekday !== null ? { weekday: r.weekday } : {}),
  ...(r.dayOfMonth !== null ? { dayOfMonth: r.dayOfMonth } : {}),
})

/** Turn the schedule on or replace it. Re-arms from now: never a backlog (SCX-003 rule 4). */
export function setSchedule(
  workspaceId: string,
  actorId: string,
  spec: ExportScheduleSpec,
  now = Date.now(),
  db: LearningHubDB = getDb(),
): ScheduleView {
  requireOwner(db, workspaceId, actorId)
  toSchedule(spec)
  const row: ExportScheduleRow = {
    workspaceId,
    cadence: spec.cadence,
    weekday: spec.cadence === 'weekly' ? (spec.weekday ?? null) : null,
    dayOfMonth: spec.cadence === 'monthly' ? (spec.dayOfMonth ?? null) : null,
    hour: spec.hour,
    timeZone: spec.timeZone,
    enabled: true,
    armedAt: now,
    lastSlotAt: null,
    consecutiveFailedRuns: 0,
    pausedReason: null,
    createdBy: actorId,
    updatedAt: now,
  }
  db.insert(exportSchedules)
    .values(row)
    .onConflictDoUpdate({ target: exportSchedules.workspaceId, set: row })
    .run()
  return { ...row, nextRunAt: nextScheduledRun(spec, now) }
}

/** Turn the schedule off. History and past bundles stay (SCX-003 rule 4). */
export function clearSchedule(
  workspaceId: string,
  actorId: string,
  now = Date.now(),
  db: LearningHubDB = getDb(),
): boolean {
  requireOwner(db, workspaceId, actorId)
  const res = db
    .update(exportSchedules)
    .set({ enabled: false, updatedAt: now })
    .where(eq(exportSchedules.workspaceId, workspaceId))
    .run()
  return res.changes > 0
}

export function getSchedule(
  workspaceId: string,
  actorId: string,
  now = Date.now(),
  db: LearningHubDB = getDb(),
): ScheduleView | null {
  requireOwner(db, workspaceId, actorId)
  const r = db
    .select()
    .from(exportSchedules)
    .where(eq(exportSchedules.workspaceId, workspaceId))
    .get()
  if (!r) return null
  return {
    ...r,
    nextRunAt: r.enabled && r.pausedReason === null ? nextScheduledRun(specOf(r), now) : null,
  }
}

/** Run history, newest first. */
export function listScheduleRuns(
  workspaceId: string,
  actorId: string,
  limit = 20,
  db: LearningHubDB = getDb(),
): ExportScheduleRunRow[] {
  requireOwner(db, workspaceId, actorId)
  return db
    .select()
    .from(exportScheduleRuns)
    .where(eq(exportScheduleRuns.workspaceId, workspaceId))
    .orderBy(desc(exportScheduleRuns.slotAt))
    .limit(Math.min(Math.max(limit, 1), 100))
    .all()
}

/** A short word for why a run failed. Never the message, which could carry data. */
function reasonClass(e: unknown): string {
  if (e instanceof AdminExportError) return e.code
  return 'internal'
}

/**
 * The scheduler hook. For each enabled, unpaused schedule whose slot is due and inside its
 * window: build the bundle through `createBundle` (the manual path), retry once on failure,
 * record the run, and pause after a second failed run in a row (SCX-003). `create` is a seam
 * for tests; the default is the real path.
 */
export function tickExportSchedules(
  now = Date.now(),
  db: LearningHubDB = getDb(),
  create: typeof createBundle = createBundle,
): { ok: number; failed: number } {
  const out = { ok: 0, failed: 0 }
  for (const s of db
    .select()
    .from(exportSchedules)
    .where(eq(exportSchedules.enabled, true))
    .orderBy(asc(exportSchedules.workspaceId))
    .all()) {
    if (s.pausedReason !== null) continue
    const since = s.lastSlotAt ?? s.armedAt
    const slot = dueScheduledRun(specOf(s), since, now)
    if (slot === null) continue
    let attempts = 0
    let bundleId: string | null = null
    let reason: string | null = null
    for (;;) {
      attempts += 1
      try {
        bundleId = create(s.workspaceId, s.createdBy, { scheduled: true, now }, db).id
        break
      } catch (e) {
        reason = reasonClass(e)
        // A cap refusal is a decision, not a fault: retrying inside the same tick asks the same question
        // again and gets the same answer. The run is recorded as refused and the schedule keeps its slot.
        if (reason === 'over_storage_cap') break
        if (
          afterFailedAttempt({ attempt: attempts, priorFailedRuns: s.consecutiveFailedRuns }) !==
          'retry'
        )
          break
      }
    }
    const ok = bundleId !== null
    db.insert(exportScheduleRuns)
      .values({
        id: `run_${randomUUID().replace(/-/g, '').slice(0, 20)}`,
        workspaceId: s.workspaceId,
        slotAt: slot,
        ranAt: now,
        status: ok ? 'ok' : 'failed',
        attempts,
        bundleId,
        reasonClass: ok ? null : reason,
      })
      .run()
    const failedRuns = ok ? 0 : s.consecutiveFailedRuns + 1
    db.update(exportSchedules)
      .set({
        lastSlotAt: slot,
        consecutiveFailedRuns: failedRuns,
        // Two failed runs in a row pause the schedule; the page shows why (SCX-003 rule 3).
        pausedReason: failedRuns >= 2 ? (reason ?? 'internal') : null,
        updatedAt: now,
      })
      .where(eq(exportSchedules.workspaceId, s.workspaceId))
      .run()
    out[ok ? 'ok' : 'failed'] += 1
  }
  return out
}
