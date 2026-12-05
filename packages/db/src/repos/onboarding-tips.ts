/**
 * Onboarding tip state (spec 13.1328 replay, 13.1339 reset): one row per account per tip.
 *
 * Storage only. The rules are in `@learning-hub/core/onboarding-tips/tips`, and every write here
 * applies one of them: `markSeen`, `silenceTip`, `replayTip` or `resetTips`. The row is keyed by the
 * account because a dismissal has to outlive the workspace the tip appeared in (COL-151 rule 10).
 */
import { and, eq } from 'drizzle-orm'
import {
  emptyTip,
  markSeen,
  replayTip,
  resetTips,
  silenceTip,
  TIP_IDS,
  type TipState,
} from '@learning-hub/core/onboarding-tips/tips'
import { getDb, type LearningHubDB } from '../client'
import { onboardingTips } from '../schema'

type Row = typeof onboardingTips.$inferSelect

function toState(row: Row): TipState {
  return {
    tipId: row.tipId,
    seenCount: row.seenCount,
    lastSeenAt: row.lastSeenAt,
    silencedAt: row.silencedAt,
  }
}

function readRow(ownerId: string, tipId: string, db: LearningHubDB): Row | undefined {
  return db
    .select()
    .from(onboardingTips)
    .where(and(eq(onboardingTips.ownerId, ownerId), eq(onboardingTips.tipId, tipId)))
    .get()
}

function write(ownerId: string, state: TipState, nowIso: string, db: LearningHubDB): void {
  const values = {
    ownerId,
    tipId: state.tipId,
    seenCount: state.seenCount,
    lastSeenAt: state.lastSeenAt,
    silencedAt: state.silencedAt,
    updatedAt: nowIso,
  }
  if (readRow(ownerId, state.tipId, db)) {
    db.update(onboardingTips)
      .set({
        seenCount: values.seenCount,
        lastSeenAt: values.lastSeenAt,
        silencedAt: values.silencedAt,
        updatedAt: nowIso,
      })
      .where(and(eq(onboardingTips.ownerId, ownerId), eq(onboardingTips.tipId, state.tipId)))
      .run()
  } else {
    db.insert(onboardingTips).values(values).run()
  }
}

/**
 * Every tip this build ships, with the account's state for it. A tip with no row reads as never
 * shown and never silenced, which is what it is.
 */
export function tipStates(ownerId: string, opts: { db?: LearningHubDB } = {}): TipState[] {
  const db = opts.db ?? getDb()
  const rows = db.select().from(onboardingTips).where(eq(onboardingTips.ownerId, ownerId)).all()
  const byId = new Map(rows.map((r) => [r.tipId, toState(r)]))
  return TIP_IDS.map((id) => byId.get(id) ?? emptyTip(id))
}

/** Whether this account silenced a tip. Used for the workspace welcome checklist (COL-151 rule 3). */
export function isTipSilenced(
  ownerId: string,
  tipId: string,
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  return (readRow(ownerId, tipId, db)?.silencedAt ?? null) !== null
}

export function recordTipSeen(
  ownerId: string,
  tipId: string,
  nowIso: string,
  opts: { db?: LearningHubDB } = {},
): TipState {
  const db = opts.db ?? getDb()
  const current = readRow(ownerId, tipId, db)
  const next = markSeen(current ? toState(current) : emptyTip(tipId), nowIso)
  write(ownerId, next, nowIso, db)
  return next
}

export function silenceTipFor(
  ownerId: string,
  tipId: string,
  nowIso: string,
  opts: { db?: LearningHubDB } = {},
): TipState {
  const db = opts.db ?? getDb()
  const current = readRow(ownerId, tipId, db)
  const next = silenceTip(current ? toState(current) : emptyTip(tipId), nowIso)
  write(ownerId, next, nowIso, db)
  return next
}

export function replayTipFor(
  ownerId: string,
  tipId: string,
  nowIso: string,
  opts: { db?: LearningHubDB } = {},
): TipState {
  const db = opts.db ?? getDb()
  const current = readRow(ownerId, tipId, db)
  const next = replayTip(current ? toState(current) : emptyTip(tipId))
  write(ownerId, next, nowIso, db)
  return next
}

/** Reset every tip this account hid, and change nothing else (13.1339 VOC-005 rule 3). */
export function resetTipsFor(
  ownerId: string,
  nowIso: string,
  opts: { db?: LearningHubDB } = {},
): TipState[] {
  const db = opts.db ?? getDb()
  const before = tipStates(ownerId, opts)
  const after = resetTips(before, nowIso)
  for (const state of after) {
    const was = before.find((b) => b.tipId === state.tipId)
    if (!was) continue
    if (was.silencedAt === state.silencedAt && was.lastSeenAt === state.lastSeenAt) continue
    write(ownerId, state, nowIso, db)
  }
  return after
}
