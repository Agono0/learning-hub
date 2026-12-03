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
 */

import { DELETION_REGISTRY, deletionPlan, type DeletionPlan } from './registry'

export const GRACE_PERIOD_DAYS = 30
export const REMINDER_DAYS_BEFORE = 3

export const DELETION_SCOPES = [
  'account',
  'reflection-text',
  'journal',
  'learning-history',
] as const
export type DeletionScope = (typeof DELETION_SCOPES)[number]

export type RequestState = 'scheduled' | 'cancelled' | 'completed'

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
  readonly openRequests?: readonly DeletionRequest[]
}): RequestResult {
  if (!input.authenticated) return { ok: false, reason: 'not-authenticated' }
  if (!(DELETION_SCOPES as readonly string[]).includes(input.scope)) {
    return { ok: false, reason: 'unknown-scope' }
  }
  const open = (input.openRequests ?? []).find((request) => request.state === 'scheduled')
  if (open) return { ok: false, reason: 'request-already-open', openRequest: open }

  const plan = deletionPlan(input.counts, DELETION_REGISTRY)
  const scope: DeletionScope = input.scope
  const scoped =
    scope === 'account'
      ? plan
      : {
          deletes: plan.deletes.filter((line) => line.table.startsWith(scopePrefix(scope))),
          anonymises: plan.anonymises,
          keeps: plan.keeps,
        }
  if (scoped.deletes.every((line) => line.count === 0)) {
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

function scopePrefix(scope: Exclude<DeletionScope, 'account'>): string {
  if (scope === 'reflection-text') return 'reflection'
  if (scope === 'journal') return 'journal'
  return 'review'
}

/** REL-1903 rules 3 and 4: one action, no reason, nothing lost, nothing partially executed. */
export function cancelRequest(
  request: DeletionRequest,
  _input: { readonly cancelledAt: string },
): { readonly request: DeletionRequest; readonly lostNothing: true; readonly deletedSoFar: 0 } {
  return {
    request: { ...request, state: 'cancelled' },
    lostNothing: true,
    deletedSoFar: 0,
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
export function scheduledLine(request: DeletionRequest): string {
  return `Deletion is scheduled for ${request.scheduledFor}. You can cancel until then.`
}
