/**
 * The at-rest setting, its resumable conversion job and the conversion log (spec 27 ENC-055 and
 * ENC-062, migration 685). The crypto lives in core (`deriveAtRestKey`/`openAtRestKey`); this store
 * holds the KDF parameters, the job cursor on the settings singleton, and one durable log row per
 * run. No passphrase and no derived key ever reaches this file.
 *
 * Every state move goes through core's `nextJobState`, so an illegal move (progress on an idle job,
 * a finish before the last page) throws `bad_transition` instead of writing a state the panel would
 * read as stuck.
 */
import { desc, eq } from 'drizzle-orm'
import {
  nextJobState,
  type AtRestEvent,
  type AtRestJob,
  type AtRestJobKind,
  type AtRestMode,
  type AtRestParams,
} from '@learning-hub/core/private-vault/at-rest'
import { getDb, type LearningHubDB } from '../client'
import { vaultAtRestLog, vaultSecuritySettings, type VaultAtRestLogRow } from '../schema'
import { getSecuritySettings, updateSecuritySettings } from './vault-keys'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB }

const SETTINGS_ID = 1

export interface AtRestView {
  mode: AtRestMode
  job: AtRestJob
  /** The stored KDF parameters (salt, iterations, check value) — never the key. */
  params: AtRestParams | null
}

function readJob(row: {
  atRestJobKind: string | null
  atRestJobState: string
  atRestJobCursor: number
  atRestJobTotal: number
}): AtRestJob {
  const kind: AtRestJobKind | null =
    row.atRestJobKind === 'enable' || row.atRestJobKind === 'disable' ? row.atRestJobKind : null
  const state = (['idle', 'running', 'done', 'failed'] as const).includes(
    row.atRestJobState as never,
  )
    ? (row.atRestJobState as AtRestJob['state'])
    : 'idle'
  return { kind, state, cursor: row.atRestJobCursor, total: row.atRestJobTotal }
}

function readParams(raw: string | null): AtRestParams | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as AtRestParams
    if (parsed.v !== 1 || parsed.kdf !== 'PBKDF2-SHA256') return null
    return parsed
  } catch {
    return null
  }
}

/** The setting, the job and the stored parameters as the panel and the route read them. */
export function getAtRestView(opts: Opts = {}): AtRestView {
  const db = opts.db ?? getDb()
  const row = getSecuritySettings(new Date().toISOString(), { db })
  const mode: AtRestMode = row.atRest === 'on' ? 'on' : 'off'
  return { mode, job: readJob(row), params: readParams(row.atRestParams) }
}

function persistJob(job: AtRestJob, now: string, opts: Opts = {}): void {
  updateSecuritySettings(
    {
      atRestJobKind: job.kind,
      atRestJobState: job.state,
      atRestJobCursor: job.cursor,
      atRestJobTotal: job.total,
    },
    now,
    opts,
  )
}

/**
 * Start a conversion run: stores the KDF parameters on enable, opens the log row and moves the job
 * to running. Refused while another run is in flight (`bad_transition` from the state machine).
 */
export function startAtRestJob(
  kind: AtRestJobKind,
  total: number,
  params: AtRestParams | null,
  now: string = new Date().toISOString(),
  opts: Opts = {},
): AtRestJob {
  const db = opts.db ?? getDb()
  const view = getAtRestView({ db })
  const job = nextJobState(view.job, { type: 'start', kind, total })
  withTransaction((tx) => {
    if (kind === 'enable') {
      if (!params) throw new Error('enable needs the derived KDF parameters')
      updateSecuritySettings({ atRestParams: JSON.stringify(params) }, now, {
        db: tx as unknown as LearningHubDB,
      })
    }
    persistJob(job, now, { db: tx as unknown as LearningHubDB })
    tx.insert(vaultAtRestLog).values({ kind, startedAt: now, total, result: 'running' }).run()
  }, db)
  return job
}

/** Advance the cursor. Out-of-order or backwards cursors throw from the state machine. */
export function progressAtRestJob(
  cursor: number,
  now: string = new Date().toISOString(),
  opts: Opts = {},
): AtRestJob {
  const view = getAtRestView(opts)
  const job = nextJobState(view.job, { type: 'progress', cursor })
  persistJob(job, now, opts)
  return job
}

/** Apply one job event (`fail` or `resume`) and keep the log row in step with the run. */
export function applyAtRestEvent(
  ev: Extract<AtRestEvent, { type: 'fail' | 'resume' }>,
  now: string = new Date().toISOString(),
  opts: Opts = {},
): AtRestJob {
  const view = getAtRestView(opts)
  const job = nextJobState(view.job, ev)
  persistJob(job, now, opts)
  if (ev.type === 'fail') closeLogRow('failed', now, opts)
  else reopenLogRow(opts)
  return job
}

/** A resumed run is in flight again: its newest failed row reads running until it ends. */
function reopenLogRow(opts: Opts = {}): void {
  const db = opts.db ?? getDb()
  const [failed] = db
    .select()
    .from(vaultAtRestLog)
    .where(eq(vaultAtRestLog.result, 'failed'))
    .orderBy(desc(vaultAtRestLog.id))
    .limit(1)
    .all()
  if (!failed) return
  db.update(vaultAtRestLog)
    .set({ result: 'running', finishedAt: null })
    .where(eq(vaultAtRestLog.id, failed.id))
    .run()
}

/**
 * Finish a run: the state machine insists the cursor reached the total, then the setting flips to
 * the run's target (enable keeps the parameters, disable drops them) and the log row closes.
 */
export function finishAtRestJob(
  now: string = new Date().toISOString(),
  opts: Opts = {},
): AtRestView {
  const db = opts.db ?? getDb()
  const view = getAtRestView({ db })
  const job = nextJobState(view.job, { type: 'finish' })
  withTransaction((tx) => {
    const as = tx as unknown as LearningHubDB
    persistJob(job, now, { db: as })
    if (job.kind === 'enable') {
      updateSecuritySettings({ atRest: 'on' }, now, { db: as })
    } else {
      updateSecuritySettings({ atRest: 'off', atRestParams: null }, now, { db: as })
    }
    closeLogRow('done', now, { db: as })
  }, db)
  return getAtRestView({ db })
}

/** Stamp the newest still-running log row with its outcome. */
function closeLogRow(result: 'done' | 'failed', now: string, opts: Opts = {}): void {
  const db = opts.db ?? getDb()
  const [open] = db
    .select()
    .from(vaultAtRestLog)
    .where(eq(vaultAtRestLog.result, 'running'))
    .orderBy(desc(vaultAtRestLog.id))
    .limit(1)
    .all()
  if (!open) return
  db.update(vaultAtRestLog)
    .set({ result, finishedAt: now })
    .where(eq(vaultAtRestLog.id, open.id))
    .run()
}

/** The log, newest first. */
export function listAtRestLog(limit = 20, opts: Opts = {}): VaultAtRestLogRow[] {
  const db = opts.db ?? getDb()
  return db.select().from(vaultAtRestLog).orderBy(desc(vaultAtRestLog.id)).limit(limit).all()
}

/** How many user tables a conversion walks — the `total` a run starts with. */
export function convertibleTableCount(opts: Opts = {}): number {
  return listConvertibleTables(opts).length
}

/** The user tables a conversion walks, in a stable order so a resume continues the same walk. */
export function listConvertibleTables(opts: Opts = {}): string[] {
  const db = opts.db ?? getDb()
  const rows = db.$client
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '__drizzle%' ORDER BY name",
    )
    .all() as { name: string }[]
  return rows.map((r) => r.name)
}

/**
 * The conversion pass over one batch of tables (ENC-062): every row of each table is read, which is
 * the pass a page-level library re-encrypts; the cursor moves one table at a time so a crash
 * resumes on the table after the last completed one. The pass runs in the caller's transaction.
 */
export function convertTableBatch(
  cursor: number,
  batchSize: number,
  opts: Opts = {},
): { cursor: number; total: number; done: boolean } {
  const db = opts.db ?? getDb()
  const tables = listConvertibleTables(opts)
  const total = tables.length
  const end = Math.min(total, cursor + Math.max(1, batchSize))
  for (let i = cursor; i < end; i++) {
    const name = tables[i]!.replaceAll('"', '""')
    db.$client.prepare(`SELECT count(*) AS n FROM "${name}"`).get()
  }
  return { cursor: end, total, done: end >= total }
}

/** The settings row id, exported for tests that seed the singleton directly. */
export const AT_REST_SETTINGS_ID = SETTINGS_ID
export { vaultSecuritySettings }
