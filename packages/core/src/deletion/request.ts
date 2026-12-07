/**
 * A deletion request with a stated scope and a stated date (spec 22.17, REL-1901 and REL-1903).
 *
 * The request lists what will be deleted and what will be kept with counts, before it is confirmed
 * (REL-1901 rules 1 and 2). It records the scheduled date, which is the grace period end, and shows
 * that date rather than a countdown (rules 3 and REL-1903 rule 1). A request needs an authenticated
 * session (rule 5) and is refused while another request is open, with the open request's date shown
 * (rule 7). Nothing is deleted during the period, so a cancel never has to undo a partial deletion
 * (REL-1903 rule 4); cancelling is one action with no reason and loses nothing (rule 3). One reminder
 * goes out three days before the date and nothing else does (rule 6). The period is the same for
 * every account and no branch shortens it (rule 7).
 *
 * The registry is the caller's (see ./registry): this module decides the request, never the tables.
 */

import { deletionPlan, type DeletionPlan, type RegistryEntry } from './registry'

export const GRACE_PERIOD_DAYS = 30
export const REMINDER_DAYS_BEFORE = 3

export const DELETION_SCOPES = [
  'account',
  'reflection-text',
  'journal',
  'learning-history',
] as const
export type DeletionScope = (typeof DELETION_SCOPES)[number]

/**
 * REL-1901 rule 4: a partial request names one record group. The group is a rule over table names
 * in the registry the caller passed, so a scope that matches nothing in this tree is refused
 * (`scope-not-deletable`) instead of filing a request that would delete nothing.
 */
const SCOPE_TABLE_PATTERN: Record<Exclude<DeletionScope, 'account'>, RegExp> = {
  'reflection-text': /reflect/i,
  journal: /journal/i,
  'learning-history': /revlog|review|attempt|session|progress|enrol/i,
}

export type RequestState = 'scheduled' | 'cancelled' | 'completed' | 'paused' | 'failed'

export interface DeletionRequest {
  readonly id: string
  readonly userId: string
  readonly scope: DeletionScope
  readonly counts: Readonly<Record<string, number>>
  readonly requestedAt: string
  readonly scheduledFor: string
  readonly state: RequestState
}

export type RequestRefusal =
  'not-authenticated' | 'unknown-scope' | 'request-already-open' | 'scope-not-deletable'

export type RequestResult =
  | { readonly ok: true; readonly request: DeletionRequest; readonly plan: DeletionPlan }
  | {
      readonly ok: false
      readonly reason: RequestRefusal
      readonly openRequest?: DeletionRequest
    }

const DAY_MS = 86_400_000

function addDays(iso: string, days: number): string {
  return new Date(Date.parse(iso) + days * DAY_MS).toISOString()
}

/** Rules 1 to 3 and 5 to 7 of REL-1901, plus the fixed period from REL-1903. */
export function openRequest(input: {
  readonly id: string
  readonly userId: string
  readonly authenticated: boolean
  readonly scope: DeletionScope
  readonly counts: Readonly<Record<string, number>>
  readonly requestedAt: string
  readonly registry: readonly RegistryEntry[]
  readonly openRequests?: readonly DeletionRequest[]
}): RequestResult {
  if (!input.authenticated) return { ok: false, reason: 'not-authenticated' }
  if (!(DELETION_SCOPES as readonly string[]).includes(input.scope)) {
    return { ok: false, reason: 'unknown-scope' }
  }
  const open = (input.openRequests ?? []).find(
    (request) => request.state === 'scheduled' || request.state === 'paused',
  )
  if (open) return { ok: false, reason: 'request-already-open', openRequest: open }

  const plan = deletionPlan(input.counts, input.registry)
  const scoped = input.scope === 'account' ? plan : narrowToScope(plan, input.scope)
  // The refusal is for "nothing here is this account's", which is what `scope-not-deletable` was
  // written for: a request against content that belongs to someone else. It is not for "the rows are
  // anonymised or retained rather than deleted". An account whose only content is a page that would
  // be anonymised still has an account to delete, and refusing it told the person their own account
  // was not theirs (#3811).
  const holds = [...scoped.deletes, ...scoped.anonymises, ...scoped.keeps]
  if (!holds.some((line) => line.count > 0)) {
    return { ok: false, reason: 'scope-not-deletable' }
  }

  return {
    ok: true,
    plan: scoped,
    request: {
      id: input.id,
      userId: input.userId,
      scope: input.scope,
      counts: input.counts,
      requestedAt: input.requestedAt,
      scheduledFor: addDays(input.requestedAt, GRACE_PERIOD_DAYS),
      state: 'scheduled',
    },
  }
}

/** Rule 4: a partial request keeps its group's delete lines and every line that is kept anyway. */
function narrowToScope(plan: DeletionPlan, scope: DeletionScope): DeletionPlan {
  if (scope === 'account') return plan
  const pattern = SCOPE_TABLE_PATTERN[scope]
  return {
    deletes: plan.deletes.filter((line) => pattern.test(line.table)),
    anonymises: plan.anonymises,
    keeps: plan.keeps,
  }
}

/** REL-1903 rules 3 and 4: one action, no reason, nothing lost, nothing partially executed. */
export function cancelRequest(
  request: DeletionRequest,
  input: { readonly cancelledAt: string },
): {
  readonly request: DeletionRequest
  readonly lostNothing: true
  readonly deletedSoFar: 0
  readonly cancelledAt: string
} {
  return {
    request: { ...request, state: 'cancelled' },
    lostNothing: true,
    deletedSoFar: 0,
    cancelledAt: input.cancelledAt,
  }
}

/** Rule 6: exactly one reminder, three days before the date, and none once cancelled or done. */
export function remindersDue(
  request: DeletionRequest,
  input: { readonly now: string; readonly remindersSent?: number },
): number {
  if (request.state !== 'scheduled') return 0
  if ((input.remindersSent ?? 0) >= 1) return 0
  const remindAt = Date.parse(request.scheduledFor) - REMINDER_DAYS_BEFORE * DAY_MS
  return Date.parse(input.now) >= remindAt &&
    Date.parse(input.now) < Date.parse(request.scheduledFor)
    ? 1
    : 0
}

/** Rule 3 of REL-1903: the line in settings states the date, not a countdown. */
export function scheduledLine(request: Pick<DeletionRequest, 'scheduledFor'>): string {
  return `Deletion is scheduled for ${request.scheduledFor}. You can cancel until then.`
}

/** Rule 5 of REL-1903: a second request after a cancel starts a new period and a new date. */
export function isDue(request: DeletionRequest, now: string): boolean {
  return request.state === 'scheduled' && Date.parse(request.scheduledFor) <= Date.parse(now)
}
