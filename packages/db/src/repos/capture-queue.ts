/**
 * Server side capture queue (spec 17.08 CRL-007, board #2065 CAP-8, migration 629).
 *
 * Every read and write is scoped to `account`, so one person's queue never shows or moves another's.
 * Ordering, the five failure park, the front-of-line retry and the twenty a minute budget all come from
 * `@learning-hub/core/capture/queue-order`; this file only stores the result. The body is never held
 * here, `body_ref` points to it.
 *
 * States: queued, sending (taken by a drain), done, parked. `next_attempt_at` of a sending or done item
 * is when it was taken; `drainedInLastMinute` counts those, which is how two browsers share one budget.
 */
import { and, asc, eq, gt, inArray } from 'drizzle-orm'
import {
  PARK_AFTER_FAILURES,
  drainPlan,
  manualRetryToFront,
  recordFailure,
  retryDelayMs,
  serverEntry,
} from '@learning-hub/core/capture/queue-order'
import { getDb, type LearningHubDB } from '../client'
import { captureQueue, type CaptureQueueRow } from '../schema'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: Date }

const nowIso = (o: Opts) => (o.now ?? new Date()).toISOString()

export function enqueue(
  input: { account: string; clientId: string; path: string; bodyRef: string },
  opts: Opts = {},
): CaptureQueueRow {
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  const existing = db
    .select()
    .from(captureQueue)
    .where(and(eq(captureQueue.account, input.account), eq(captureQueue.clientId, input.clientId)))
    .get()
  if (existing) return existing
  const row: CaptureQueueRow = {
    id: globalThis.crypto.randomUUID(),
    account: input.account,
    clientId: input.clientId,
    path: input.path,
    bodyRef: input.bodyRef,
    attempts: 0,
    state: 'queued',
    parkedReason: null,
    queuedAt: at,
    nextAttemptAt: at,
  }
  db.insert(captureQueue).values(row).run()
  return row
}

/** The queue as the console shows it: waiting items in order, parked ones last. Finished items are left out. */
export function listQueue(account: string, opts: Opts = {}): CaptureQueueRow[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(captureQueue)
    .where(
      and(
        eq(captureQueue.account, account),
        inArray(captureQueue.state, ['queued', 'sending', 'parked']),
      ),
    )
    .orderBy(asc(captureQueue.queuedAt))
    .all()
  const rank = (r: CaptureQueueRow) => (r.state === 'parked' ? 1 : 0)
  return rows.sort((a, b) => rank(a) - rank(b) || Date.parse(a.queuedAt) - Date.parse(b.queuedAt))
}

/** Items taken in the last sixty seconds, by any device on the account. */
export function drainedInLastMinute(account: string, opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  const since = new Date((opts.now ?? new Date()).getTime() - 60_000).toISOString()
  return db
    .select({ id: captureQueue.id })
    .from(captureQueue)
    .where(
      and(
        eq(captureQueue.account, account),
        inArray(captureQueue.state, ['sending', 'done']),
        gt(captureQueue.nextAttemptAt, since),
      ),
    )
    .all().length
}

/** Take the next items to send, at most the budget allows. Returns them marked `sending`. */
export function drain(
  account: string,
  opts: Opts = {},
): { items: CaptureQueueRow[]; waitMs: number } {
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  return withTransaction(() => {
    const rows = db.select().from(captureQueue).where(eq(captureQueue.account, account)).all()
    const plan = drainPlan(rows, Date.parse(at), drainedInLastMinute(account, opts))
    const items: CaptureQueueRow[] = []
    for (const id of plan.ids) {
      db.update(captureQueue)
        .set({ state: 'sending', nextAttemptAt: at })
        .where(and(eq(captureQueue.id, id), eq(captureQueue.account, account)))
        .run()
      const r = rows.find((x) => x.id === id)
      if (r) items.push({ ...r, state: 'sending', nextAttemptAt: at })
    }
    return { items, waitMs: plan.waitMs }
  }, db)
}

export function complete(account: string, id: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const res = db
    .update(captureQueue)
    .set({ state: 'done' })
    .where(
      and(
        eq(captureQueue.id, id),
        eq(captureQueue.account, account),
        eq(captureQueue.state, 'sending'),
      ),
    )
    .run()
  return res.changes > 0
}

/**
 * A failed send. It keeps its place (rule 1) and waits out a back-off; the fifth failure parks it with
 * the error code (rule 3).
 */
export function fail(
  account: string,
  id: string,
  code: string | null,
  opts: Opts = {},
): CaptureQueueRow | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(captureQueue)
    .where(and(eq(captureQueue.id, id), eq(captureQueue.account, account)))
    .get()
  if (!row || row.state !== 'sending') return null
  const next = recordFailure(serverEntry(row), code)
  const patch = next.parked
    ? { state: 'parked', attempts: next.attempts, parkedReason: next.code ?? 'unknown' }
    : {
        state: 'queued',
        attempts: next.attempts,
        parkedReason: next.code,
        nextAttemptAt: new Date(
          (opts.now ?? new Date()).getTime() + retryDelayMs(next.attempts),
        ).toISOString(),
      }
  db.update(captureQueue).set(patch).where(eq(captureQueue.id, id)).run()
  return { ...row, ...patch }
}

/**
 * The user's retry (rule 2): a queued or parked item goes to the front of the account's line, is
 * unparked, and starts again from zero failures so one more error does not re-park it at once.
 */
export function retryToFront(
  account: string,
  id: string,
  opts: Opts = {},
):
  | { ok: true; item: CaptureQueueRow; template: string }
  | { ok: false; status: 404 | 409; error: string } {
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  return withTransaction(() => {
    const waiting = db
      .select()
      .from(captureQueue)
      .where(
        and(eq(captureQueue.account, account), inArray(captureQueue.state, ['queued', 'parked'])),
      )
      .all()
    const target = db
      .select()
      .from(captureQueue)
      .where(and(eq(captureQueue.id, id), eq(captureQueue.account, account)))
      .get()
    if (!target) return { ok: false as const, status: 404 as const, error: 'Queue item not found' }
    if (target.state !== 'queued' && target.state !== 'parked') {
      return {
        ok: false as const,
        status: 409 as const,
        error: 'Only a waiting or parked item can be retried',
      }
    }
    const moved = manualRetryToFront(waiting.map(serverEntry), id)
    const position = moved.entries.find((e) => e.id === id)?.position ?? Date.parse(target.queuedAt)
    const patch = {
      state: 'queued',
      attempts: 0,
      parkedReason: null,
      queuedAt: new Date(position).toISOString(),
      nextAttemptAt: at,
    }
    db.update(captureQueue).set(patch).where(eq(captureQueue.id, id)).run()
    return { ok: true as const, item: { ...target, ...patch }, template: moved.template }
  }, db)
}

export { PARK_AFTER_FAILURES }
