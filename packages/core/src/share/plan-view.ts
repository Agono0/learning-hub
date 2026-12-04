/**
 * What a viewer of a shared plan receives (19.14, PLN-232, PLN-235) and who may ask for it
 * (PLN-230 rules 6 and 7, PLN-233 rules 1 and 5). The payload is built by naming each field that
 * may go out. A field that is not named cannot leak, whatever the snapshot holds.
 */
import { inviteGrant, type PlanInvite } from './plan-invite'
import {
  describeScope,
  hashShareToken,
  type PlanShare,
  type PlanShareMode,
  type ScopeField,
} from './plan-share'

/** The owner's last publish. Live edits are not here, so a viewer never sees them (PLN-230 rule 4). */
export interface PlanSnapshot {
  planId: string
  publishedAt: number
  title: string
  courseName: string | null
  /** ISO date, YYYY-MM-DD. */
  examDate: string | null
  blocks: { title: string; dailyTarget: number | null }[]
  completion: { done: number; total: number }
  /** Published units covered and published units in all. */
  coverage: { covered: number; total: number }
  /** Everything below is in the owner's data and must never go out. */
  [extra: string]: unknown
}

export interface SharedPlanPayload {
  mode: PlanShareMode
  publishedAt: number
  title?: string
  courseName?: string
  examDate?: string
  daysRemaining?: number
  blocks?: { title: string; dailyTarget?: number }[]
  completion?: { done: number; total: number }
  coverage?:
    | { percent: number; covered: number; total: number }
    | { percent: null; reason: 'no-coverage-data' }
  /** True when the plan is one block with no target, so the page says so (PLN-232 rule 7). */
  minimal?: boolean
  copyAllowed: boolean
  /** Message keys for the one-line statements the page carries. */
  notes: ('anyoneWithLink' | 'coverageNotPrediction')[]
  /** Fields the page lists as left out. */
  excluded: string[]
}

function dayNumber(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) return null
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000)
}

/** Whole days from `today` to the exam, never negative. Null if either date is not ISO. */
export function daysUntil(examDate: string, today: string): number | null {
  const a = dayNumber(examDate)
  const b = dayNumber(today)
  if (a === null || b === null) return null
  return Math.max(0, a - b)
}

function coverage(snapshot: PlanSnapshot): NonNullable<SharedPlanPayload['coverage']> {
  const { covered, total } = snapshot.coverage
  if (total <= 0) return { percent: null, reason: 'no-coverage-data' }
  return { percent: Math.round((Math.min(covered, total) / total) * 100), covered, total }
}

/**
 * Build the payload for a mode. `mode` is the share's own, or an accepted invite's override.
 * A countdown never carries block titles or targets (PLN-235 rule 2). When the owner left the exam
 * date out, the days remaining go too, because they would give the date away.
 */
export function buildSharedPayload(
  share: PlanShare,
  snapshot: PlanSnapshot,
  today: string,
  mode: PlanShareMode = share.scope.mode,
): SharedPlanPayload {
  const scope = { ...share.scope, mode }
  const out: SharedPlanPayload = {
    mode,
    publishedAt: snapshot.publishedAt,
    copyAllowed: scope.allowCopy && mode === 'plan',
    notes: [],
    excluded: describeScope(scope).excluded,
  }
  if (share.visibility === 'link' && share.groupId === null) out.notes.push('anyoneWithLink')
  if (scope.includeExamDate && snapshot.examDate) {
    out.examDate = snapshot.examDate
    const d = daysUntil(snapshot.examDate, today)
    if (d !== null) out.daysRemaining = d
  }
  if (mode === 'countdown') {
    out.coverage = coverage(snapshot)
    out.notes.push('coverageNotPrediction')
    return out
  }
  out.title = snapshot.title
  if (snapshot.courseName) out.courseName = snapshot.courseName
  out.blocks = snapshot.blocks.map((b) =>
    scope.includeTargets && b.dailyTarget !== null
      ? { title: b.title, dailyTarget: b.dailyTarget }
      : { title: b.title },
  )
  out.completion = { done: snapshot.completion.done, total: snapshot.completion.total }
  out.minimal = snapshot.blocks.length <= 1 && snapshot.blocks.every((b) => b.dailyTarget === null)
  return out
}

/** Every key a payload may carry. A test holds payloads to this list. */
export const PAYLOAD_KEYS: readonly (keyof SharedPlanPayload)[] = [
  'mode',
  'publishedAt',
  'title',
  'courseName',
  'examDate',
  'daysRemaining',
  'blocks',
  'completion',
  'coverage',
  'minimal',
  'copyAllowed',
  'notes',
  'excluded',
]

export type ShareLookup = { found: true; share: PlanShare; mode: PlanShareMode } | { found: false }

export interface ShareRequest {
  token: string
  now: number
  /** The handle of the signed-in account, or null for a viewer with no account. */
  signedInHandle: string | null
  /** Live membership of the requester in the share's group. Checked on each request. */
  isGroupMember: (groupId: string) => boolean
}

/**
 * Resolve a link request. Every refusal is the same `found: false`, so a dead token, a withdrawn
 * share, a stranger on an invite share and a removed group member are indistinguishable
 * (PLN-230 rule 7, PLN-234 rule 2). Invite shares need a live accepted invite for this account,
 * and the link alone grants nothing (PLN-231 rule 1).
 */
export function resolveShareRequest(
  shares: readonly PlanShare[],
  invites: readonly PlanInvite[],
  req: ShareRequest,
): ShareLookup {
  const hash = hashShareToken(req.token)
  const share = shares.find((s) => s.tokenHash === hash)
  if (!share || share.revokedAt !== null) return { found: false }
  if (share.groupId !== null) {
    return req.isGroupMember(share.groupId)
      ? { found: true, share, mode: share.scope.mode }
      : { found: false }
  }
  if (share.visibility === 'invite') {
    const g = inviteGrant(share, invites, req.signedInHandle)
    return g.granted ? { found: true, share, mode: g.mode } : { found: false }
  }
  return { found: true, share, mode: share.scope.mode }
}

/** A viewer's edit attempt gets a read-only state, not a permission error (PLN-230 rule 6). */
export function viewerEditOutcome(): { kind: 'read-only' } {
  return { kind: 'read-only' }
}

export interface CopiedPlan {
  id: string
  ownerId: string
  title: string
  courseName: string | null
  blocks: { title: string; dailyTarget: number | null }[]
  examDate: string | null
}

export type CopyResult =
  { ok: true; plan: CopiedPlan } | { ok: false; refusal: 'copy-off' | 'countdown-has-no-plan' }

/**
 * Copy a shared plan into the viewer's account (PLN-232 rules 4 and 5). Off unless the owner
 * turned it on. The copy has a new id, belongs to the viewer and carries no share id, plan id or
 * owner id from the source. It holds only what the viewer was allowed to see.
 */
export function copySharedPlan(
  share: PlanShare,
  snapshot: PlanSnapshot,
  viewerId: string,
  newPlanId: string,
  today: string,
  mode: PlanShareMode = share.scope.mode,
): CopyResult {
  if (mode === 'countdown') return { ok: false, refusal: 'countdown-has-no-plan' }
  if (!share.scope.allowCopy) return { ok: false, refusal: 'copy-off' }
  const p = buildSharedPayload(share, snapshot, today, mode)
  return {
    ok: true,
    plan: {
      id: newPlanId,
      ownerId: viewerId,
      title: p.title ?? '',
      courseName: p.courseName ?? null,
      blocks: (p.blocks ?? []).map((b) => ({ title: b.title, dailyTarget: b.dailyTarget ?? null })),
      examDate: p.examDate ?? null,
    },
  }
}

export type { ScopeField }
