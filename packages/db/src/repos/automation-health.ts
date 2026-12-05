/**
 * Streak notices, missed-trigger counts and the workspace automation index
 * (spec 14.108 AFN-001/002, 14.119 AIX-001/002).
 *
 * The index is a VIEW: it reads rules, runs, events and endpoints and writes nothing
 * (AIX-001 rule 4). State changes still happen on the rule itself.
 *
 * The notice is an in-app record for the rule's owner. The spec asks for an email; sending
 * mail as the user's assistant needs a notification channel and a recorded scope that do not
 * exist yet, so the record is written here and the mail is a follow-up on the notification
 * lane. The record carries only an error class and an action type (AFN-001 rule 7).
 */
import { randomUUID } from 'node:crypto'
import { and, asc, desc, eq, gt, gte, inArray, isNull, sql } from 'drizzle-orm'
import {
  FAILURE_NOTICE_THRESHOLD,
  classifyRule,
  errorClassOf,
  shouldNotifyStreak,
  sortForAttention,
  type IndexRow,
} from '@learning-hub/core/automations'
import { getDb, type LearningHubDB } from '../client'
import {
  automationNotices,
  automationRules,
  automationRuns,
  hubEvents,
  webhookEndpoints,
  type AutomationNoticeRow,
  type AutomationRuleRow,
} from '../schema'
import { getRule } from './automations'

/** Failed runs at the head of the history, newest first, with the oldest one's id as the key. */
function currentStreak(db: LearningHubDB, rule: AutomationRuleRow) {
  const recent = db
    .select()
    .from(automationRuns)
    .where(
      and(
        eq(automationRuns.ruleId, rule.id),
        gte(automationRuns.startedAt, rule.streakResetAt ?? 0),
      ),
    )
    .orderBy(desc(automationRuns.startedAt))
    .limit(60)
    .all()
  const failed: typeof recent = []
  for (const r of recent) {
    if (r.status === 'failed') failed.push(r)
    else if (r.status === 'running' || r.status === 'retrying') continue
    else break
  }
  return { failed, key: failed.length > 0 ? failed[failed.length - 1]!.id : null }
}

/** Call after a run ends for good as a failure. Writes at most one notice per kind and streak. */
export function afterFailedRun(
  ruleId: string,
  db: LearningHubDB = getDb(),
  now = Date.now(),
): AutomationNoticeRow[] {
  const rule = getRule(ruleId, db)
  if (!rule) return []
  const streak = currentStreak(db, rule)
  const made: AutomationNoticeRow[] = []
  const noticed = (kind: 'failing' | 'paused') =>
    new Set(
      db
        .select({ k: automationNotices.streakKey })
        .from(automationNotices)
        .where(and(eq(automationNotices.ruleId, ruleId), eq(automationNotices.kind, kind)))
        .all()
        .map((r) => r.k),
    )
  const last = streak.failed[0]
  const failedStep = (last?.steps as { outcome?: string; type?: string }[] | undefined)?.find(
    (s) => s.outcome === 'failed',
  )
  const write = (kind: 'failing' | 'paused') => {
    const row = {
      id: randomUUID(),
      ruleId,
      workspaceId: rule.workspaceId,
      ownerId: rule.ownerId,
      kind,
      streakKey: streak.key!,
      errorClass: errorClassOf(last?.error),
      actionType: failedStep?.type ?? 'unknown',
      failures: streak.failed.length,
      createdAt: now,
      dismissedAt: null,
    } satisfies AutomationNoticeRow
    db.insert(automationNotices).values(row).onConflictDoNothing().run()
    made.push(row)
  }
  if (
    shouldNotifyStreak({
      failures: streak.failed.length,
      streakKey: streak.key,
      noticed: noticed('failing'),
    })
  ) {
    write('failing')
  }
  // The engine paused the rule for failures: one final notice for this streak (AFN-001 rule 8).
  if (
    rule.pausedReason === 'failures' &&
    streak.key !== null &&
    !noticed('paused').has(streak.key)
  ) {
    write('paused')
  }
  return made
}

/** The owner's open notices, newest first. */
export function listNotices(ownerId: string, db: LearningHubDB = getDb()): AutomationNoticeRow[] {
  return db
    .select()
    .from(automationNotices)
    .where(and(eq(automationNotices.ownerId, ownerId), isNull(automationNotices.dismissedAt)))
    .orderBy(desc(automationNotices.createdAt))
    .all()
}

export function dismissNotice(
  id: string,
  ownerId: string,
  db: LearningHubDB = getDb(),
  now = Date.now(),
): boolean {
  const res = db
    .update(automationNotices)
    .set({ dismissedAt: now })
    .where(
      and(
        eq(automationNotices.id, id),
        eq(automationNotices.ownerId, ownerId),
        isNull(automationNotices.dismissedAt),
      ),
    )
    .run()
  return res.changes > 0
}

/**
 * Triggers that arrived while a rule was paused (AFN-002 rule 2): events of its trigger type
 * published in its workspace after the pause. Counted from the event stream, never replayed
 * (rule 1). Schedule rules have no event stream, so they report none.
 */
export function missedTriggers(rule: AutomationRuleRow, db: LearningHubDB = getDb()): number {
  if (rule.pausedReason === null || rule.triggerKind !== 'event' || rule.triggerEvent === '')
    return 0
  const row = db
    .select({ n: sql<number>`count(*)` })
    .from(hubEvents)
    .where(
      and(
        eq(hubEvents.workspaceId, rule.workspaceId),
        eq(hubEvents.type, rule.triggerEvent),
        gt(hubEvents.createdAt, rule.updatedAt),
      ),
    )
    .get()
  return row?.n ?? 0
}

export interface IndexEntry extends IndexRow {
  ownerId: string
  triggerKind: string
  triggerEvent: string
  missedTriggers: number
}

/**
 * Every live rule in a workspace with its health, trouble first (AIX-001). Passing `viewerId`
 * limits the list to that person's own rules, the narrower view a plain member gets
 * (AIX-001 rule 5); leaving it out is the owner/admin view of everything.
 */
export function listIndex(
  workspaceId: string,
  opts: { viewerId?: string; db?: LearningHubDB } = {},
): IndexEntry[] {
  const db = opts.db ?? getDb()
  const rules = db
    .select()
    .from(automationRules)
    .where(and(eq(automationRules.workspaceId, workspaceId), isNull(automationRules.deletedAt)))
    .orderBy(asc(automationRules.createdAt))
    .all()
    .filter((r) => opts.viewerId === undefined || r.ownerId === opts.viewerId)
  if (rules.length === 0) return []
  const ids = rules.map((r) => r.id)
  const runs = db
    .select()
    .from(automationRuns)
    .where(inArray(automationRuns.ruleId, ids))
    .orderBy(desc(automationRuns.startedAt))
    .all()
  const endpoints = new Set(
    db
      .select({ id: webhookEndpoints.id })
      .from(webhookEndpoints)
      .where(eq(webhookEndpoints.workspaceId, workspaceId))
      .all()
      .map((e) => e.id),
  )
  const open = new Set(
    db
      .select({ r: automationNotices.ruleId })
      .from(automationNotices)
      .where(and(inArray(automationNotices.ruleId, ids), isNull(automationNotices.dismissedAt)))
      .all()
      .map((n) => n.r),
  )
  const entries = rules.map((rule) => {
    const mine = runs.filter((r) => r.ruleId === rule.id)
    const last = mine[0]
    const streak = currentStreak(db, rule)
    // A send_webhook action whose endpoint was deleted fires into a void (AIX-002 rule 2).
    const gone = (rule.actions as { type?: string; params?: { endpointId?: string } }[]).some(
      (a) =>
        a.type === 'send_webhook' && a.params?.endpointId && !endpoints.has(a.params.endpointId),
    )
    const row = classifyRule(
      {
        id: rule.id,
        name: rule.name,
        enabled: rule.enabled,
        pausedReason: rule.pausedReason,
        consecutiveFailures: streak.failed.length,
        runCount: mine.length,
        lastRunAt: last?.startedAt ?? null,
        lastRunStatus: last?.status ?? null,
        destinationGone: gone,
        noticeOpen: open.has(rule.id),
      },
      FAILURE_NOTICE_THRESHOLD,
    )
    return {
      ...row,
      ownerId: rule.ownerId,
      triggerKind: rule.triggerKind,
      triggerEvent: rule.triggerEvent,
      missedTriggers: missedTriggers(rule, db),
    }
  })
  const order = new Map(sortForAttention(entries).map((e, i) => [e.id, i]))
  return entries.sort((a, b) => order.get(a.id)! - order.get(b.id)!)
}
