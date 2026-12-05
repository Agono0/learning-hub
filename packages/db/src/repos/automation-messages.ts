/**
 * In-app messages from the `send_notification` action. A message belongs to the rule's owner
 * and stays on the Overview until dismissed. Two limits keep a runaway rule from burying the
 * owner: text is capped, and one rule may write at most MESSAGE_RATE_LIMIT messages an hour.
 */
import { and, desc, eq, gte, isNull } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { getDb, type LearningHubDB } from '../client'
import { automationMessages, type AutomationMessageRow } from '../schema'

export const MESSAGE_TITLE_MAX = 120
export const MESSAGE_BODY_MAX = 500
/** Most messages one rule may write per hour. The next one is refused, not queued. */
export const MESSAGE_RATE_LIMIT = 20
const HOUR_MS = 3_600_000

/** Write one message. Returns the row, or null when the rule is over its hourly limit. */
export function addMessage(
  input: {
    ruleId: string
    workspaceId: string
    ownerId: string
    title: string
    body?: string
    now?: number
  },
  db: LearningHubDB = getDb(),
): AutomationMessageRow | null {
  const now = input.now ?? Date.now()
  const recent = db
    .select()
    .from(automationMessages)
    .where(
      and(
        eq(automationMessages.ruleId, input.ruleId),
        gte(automationMessages.createdAt, now - HOUR_MS),
      ),
    )
    .all().length
  if (recent >= MESSAGE_RATE_LIMIT) return null
  const row: AutomationMessageRow = {
    id: `msg_${randomUUID().replace(/-/g, '').slice(0, 20)}`,
    ruleId: input.ruleId,
    workspaceId: input.workspaceId,
    ownerId: input.ownerId,
    title: input.title.trim().slice(0, MESSAGE_TITLE_MAX),
    body: (input.body ?? '').trim().slice(0, MESSAGE_BODY_MAX),
    createdAt: now,
    dismissedAt: null,
  }
  db.insert(automationMessages).values(row).run()
  return row
}

/** The owner's open messages, newest first. */
export function listMessages(
  ownerId: string,
  limit = 50,
  db: LearningHubDB = getDb(),
): AutomationMessageRow[] {
  return db
    .select()
    .from(automationMessages)
    .where(and(eq(automationMessages.ownerId, ownerId), isNull(automationMessages.dismissedAt)))
    .orderBy(desc(automationMessages.createdAt))
    .limit(Math.min(Math.max(limit, 1), 200))
    .all()
}

/** Dismiss one message. Only its owner can; false when it is not theirs or already gone. */
export function dismissMessage(
  id: string,
  ownerId: string,
  db: LearningHubDB = getDb(),
  now = Date.now(),
): boolean {
  const res = db
    .update(automationMessages)
    .set({ dismissedAt: now })
    .where(
      and(
        eq(automationMessages.id, id),
        eq(automationMessages.ownerId, ownerId),
        isNull(automationMessages.dismissedAt),
      ),
    )
    .run()
  return res.changes > 0
}
