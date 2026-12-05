/**
 * Legal holds (spec 11.33: PRM-370 to PRM-379).
 *
 * A hold is the one control that overrides a person's wish to delete. It prevents removal and
 * never grants access, and it never edits content. The rules this module holds:
 *
 * - Only a workspace owner places a hold, after a step-up proof, with a matter reference and a
 *   reason of at least 20 characters (PRM-370 rules 1 and 2).
 * - Four scope shapes: workspace, collection subtree, item list, and a person's messages in one
 *   workspace. Scope is never edited; a change is a new hold (PRM-373 rules 1 and 5).
 * - A subtree hold follows items moved in later. An item-list hold does not follow a copy, because
 *   a copy has a new id (PRM-373 rules 2 and 3).
 * - Deletion of a held item is refused with the code `held` and the matter reference. A bulk delete
 *   removes the rest and reports the held one. A collection with a held member is refused whole.
 *   A workspace with any active hold is refused (PRM-371).
 * - Releasing a hold deletes nothing. Review happens at 90 days, is a proposal, and never expires
 *   silently (PRM-375).
 * - Hold events carry the matter reference and the scope, never the content of a held item (PRM-378).
 */

export const HOLD_SCOPES = ['workspace', 'subtree', 'items', 'person_messages'] as const
export type HoldScope = (typeof HOLD_SCOPES)[number]

export const MIN_HOLD_REASON_LENGTH = 20
export const HOLD_REVIEW_MS = 90 * 24 * 60 * 60 * 1000
export const HELD_REFUSAL_CODE = 'held' as const

export type WorkspaceRole = 'owner' | 'admin' | 'member'

export interface Hold {
  readonly id: string
  readonly workspaceId: string
  readonly scope: HoldScope
  readonly scopeIds: readonly string[]
  readonly matterRef: string
  readonly reason: string
  readonly placedBy: string
  readonly placedAt: number
  readonly accountLevel: boolean
  readonly reviewedAt: number | null
  readonly releasedAt: number | null
  readonly releasedBy: string | null
  readonly releaseReason: string | null
}

/** A thing a hold can cover. `ancestorIds` lists its collections, nearest last. */
export interface HoldItem {
  readonly id: string
  readonly workspaceId: string
  readonly kind: 'item' | 'message'
  readonly ancestorIds: readonly string[]
  readonly authorId?: string
}

export type PlaceHoldError =
  | 'not_owner'
  | 'step_up_required'
  | 'matter_ref_missing'
  | 'reason_too_short'
  | 'scope_invalid'
  | 'scope_ids_missing'
  | 'account_confirmation_required'

export interface PlaceHoldInput {
  readonly id: string
  readonly workspaceId: string
  readonly actor: { readonly id: string; readonly role: WorkspaceRole }
  readonly scope: string
  readonly scopeIds: readonly string[]
  readonly matterRef: string
  readonly reason: string
  readonly stepUpVerified: boolean
  readonly accountLevel?: boolean
  readonly accountOwnerConfirmed?: boolean
  readonly now: number
}

export type PlaceHoldResult =
  | { readonly ok: true; readonly hold: Hold }
  | { readonly ok: false; readonly error: PlaceHoldError }

function isHoldScope(value: string): value is HoldScope {
  return (HOLD_SCOPES as readonly string[]).includes(value)
}

/** Places a hold. Pure: the caller stores the returned row (PRM-370). */
export function placeHold(input: PlaceHoldInput): PlaceHoldResult {
  if (input.actor.role !== 'owner') return { ok: false, error: 'not_owner' }
  if (!input.stepUpVerified) return { ok: false, error: 'step_up_required' }
  const matter = input.matterRef.trim()
  if (matter === '') return { ok: false, error: 'matter_ref_missing' }
  const reason = input.reason.trim()
  if (Array.from(reason).length < MIN_HOLD_REASON_LENGTH) return { ok: false, error: 'reason_too_short' }
  if (!isHoldScope(input.scope)) return { ok: false, error: 'scope_invalid' }
  const needsIds = input.scope !== 'workspace'
  if (needsIds && input.scopeIds.length === 0) return { ok: false, error: 'scope_ids_missing' }
  const accountLevel = input.accountLevel === true
  if (accountLevel && input.accountOwnerConfirmed !== true) {
    return { ok: false, error: 'account_confirmation_required' }
  }
  return {
    ok: true,
    hold: {
      id: input.id,
      workspaceId: input.workspaceId,
      scope: input.scope,
      scopeIds: [...input.scopeIds],
      matterRef: matter,
      reason,
      placedBy: input.actor.id,
      placedAt: input.now,
      accountLevel,
      reviewedAt: null,
      releasedAt: null,
      releasedBy: null,
      releaseReason: null,
    },
  }
}

/**
 * The people who hear about a placement, once each (PRM-370 rule 4). Owners and the affected
 * people are merged and de-duplicated.
 */
export function placementRecipients(ownerIds: readonly string[], affectedIds: readonly string[]): string[] {
  return [...new Set([...ownerIds, ...affectedIds])]
}

export function isActive(hold: Hold): boolean {
  return hold.releasedAt === null
}

/** Whether a hold covers an item right now (PRM-373). */
export function holdCovers(hold: Hold, item: HoldItem): boolean {
  if (!isActive(hold)) return false
  if (hold.workspaceId !== item.workspaceId) return false
  switch (hold.scope) {
    case 'workspace':
      return true
    case 'subtree':
      return hold.scopeIds.some((id) => id === item.id || item.ancestorIds.includes(id))
    case 'items':
      return hold.scopeIds.includes(item.id)
    case 'person_messages':
      return (
        item.kind === 'message' &&
        item.authorId !== undefined &&
        hold.scopeIds.includes(item.authorId)
      )
  }
}

/** The holds that apply to an item. */
export function holdsOn(item: HoldItem, holds: readonly Hold[]): Hold[] {
  return holds.filter((hold) => holdCovers(hold, item))
}

export interface HeldRefusal {
  readonly code: typeof HELD_REFUSAL_CODE
  readonly itemId: string
  readonly holdId: string
  readonly matterRef: string
}

export interface BulkDeleteResult {
  readonly removed: readonly string[]
  readonly refused: readonly HeldRefusal[]
}

/** Bulk delete: each item is judged alone, so one held item does not block the rest (PRM-371 rule 2). */
export function deleteItems(items: readonly HoldItem[], holds: readonly Hold[]): BulkDeleteResult {
  const removed: string[] = []
  const refused: HeldRefusal[] = []
  for (const item of items) {
    const [first] = holdsOn(item, holds)
    if (first) {
      refused.push({ code: HELD_REFUSAL_CODE, itemId: item.id, holdId: first.id, matterRef: first.matterRef })
    } else {
      removed.push(item.id)
    }
  }
  return { removed, refused }
}

export interface CollectionDeleteResult {
  readonly removed: readonly string[]
  readonly refused: readonly HeldRefusal[]
}

/**
 * Collection delete: if any member is held the whole collection is refused, because a partial
 * collection delete would surprise the person (PRM-371 rule 3).
 */
export function deleteCollection(
  collectionId: string,
  members: readonly HoldItem[],
  holds: readonly Hold[],
): CollectionDeleteResult {
  const refused: HeldRefusal[] = []
  for (const member of members) {
    for (const hold of holdsOn(member, holds)) {
      refused.push({ code: HELD_REFUSAL_CODE, itemId: member.id, holdId: hold.id, matterRef: hold.matterRef })
    }
  }
  if (refused.length > 0) return { removed: [], refused }
  return { removed: [collectionId, ...members.map((m) => m.id)], refused: [] }
}

/** Workspace delete: refused while any hold in that workspace is active, and names them (PRM-371 rule 4). */
export function deleteWorkspace(
  workspaceId: string,
  holds: readonly Hold[],
): { ok: true } | { ok: false; code: typeof HELD_REFUSAL_CODE; holdIds: string[]; matterRefs: string[] } {
  const active = holds.filter((h) => h.workspaceId === workspaceId && isActive(h))
  if (active.length === 0) return { ok: true }
  return {
    ok: false,
    code: HELD_REFUSAL_CODE,
    holdIds: active.map((h) => h.id),
    matterRefs: active.map((h) => h.matterRef),
  }
}

/**
 * A scheduled closure is paused while a hold applies and resumes on its next check once the
 * hold is released (PRM-371 rule 5).
 */
export function closureState(workspaceId: string, holds: readonly Hold[]): 'paused' | 'proceed' {
  return holds.some((h) => h.workspaceId === workspaceId && isActive(h)) ? 'paused' : 'proceed'
}

export interface HoldReviewRow {
  readonly hold: Hold
  readonly ageDays: number
}

/** Holds past their 90-day review point, oldest first (PRM-375 rule 1). A proposal, never an expiry. */
export function reviewQueue(holds: readonly Hold[], now: number): HoldReviewRow[] {
  return holds
    .filter((h) => isActive(h))
    .map((hold) => ({ hold, ageMs: now - (hold.reviewedAt ?? hold.placedAt) }))
    .filter((row) => row.ageMs >= HOLD_REVIEW_MS)
    .sort((a, b) => b.ageMs - a.ageMs)
    .map((row) => ({ hold: row.hold, ageDays: Math.floor(row.ageMs / (24 * 60 * 60 * 1000)) }))
}

export type HoldActionError = 'not_owner' | 'reason_missing' | 'hold_released'

/** Extension keeps the hold and needs a new reason (PRM-375 rule 2). */
export function extendHold(
  hold: Hold,
  actor: { id: string; role: WorkspaceRole },
  reason: string,
  now: number,
): { ok: true; hold: Hold } | { ok: false; error: HoldActionError } {
  if (actor.role !== 'owner') return { ok: false, error: 'not_owner' }
  if (!isActive(hold)) return { ok: false, error: 'hold_released' }
  const text = reason.trim()
  if (Array.from(text).length < MIN_HOLD_REASON_LENGTH) return { ok: false, error: 'reason_missing' }
  return { ok: true, hold: { ...hold, reviewedAt: now, reason: text } }
}

/**
 * Release needs an owner and a reason. It writes the release time and deletes nothing
 * (PRM-375 rules 3 and 4). The return value has no removal list, so the caller has nothing to run.
 */
export function releaseHold(
  hold: Hold,
  actor: { id: string; role: WorkspaceRole },
  reason: string,
  now: number,
): { ok: true; hold: Hold; removedItemCount: 0 } | { ok: false; error: HoldActionError } {
  if (actor.role !== 'owner') return { ok: false, error: 'not_owner' }
  if (!isActive(hold)) return { ok: false, error: 'hold_released' }
  const text = reason.trim()
  if (text === '') return { ok: false, error: 'reason_missing' }
  return {
    ok: true,
    hold: { ...hold, releasedAt: now, releasedBy: actor.id, releaseReason: text },
    removedItemCount: 0,
  }
}

export const HOLD_EVENT_KINDS = ['placed', 'reviewed', 'extended', 'released', 'delete_refused', 'request_blocked'] as const
export type HoldEventKind = (typeof HOLD_EVENT_KINDS)[number]

/** The audit row for a hold event (PRM-378). It has no field that can hold item content. */
export interface HoldEvent {
  readonly action: `hold.${HoldEventKind}`
  readonly holdId: string
  readonly workspaceId: string
  readonly matterRef: string
  readonly scope: HoldScope
  readonly actorId: string
  readonly at: number
  readonly count?: number
}

export function holdEvent(kind: HoldEventKind, hold: Hold, actorId: string, at: number, count?: number): HoldEvent {
  const base = {
    action: `hold.${kind}` as const,
    holdId: hold.id,
    workspaceId: hold.workspaceId,
    matterRef: hold.matterRef,
    scope: hold.scope,
    actorId,
    at,
  }
  return count === undefined ? base : { ...base, count }
}

/**
 * The limits of a hold, stated so nobody promises more than the product keeps (PRM-379).
 * The English and Arabic lists are written separately, and each has the same five points.
 */
export const HOLD_LIMITS: Readonly<Record<'en' | 'ar', readonly string[]>> = {
  en: [
    'A hold cannot keep content the service never had, such as a draft that was never saved or a record on a device that never synced.',
    'A hold cannot keep a copy the person made outside the product before the hold was placed.',
    'A hold cannot bring back content deleted before the hold, unless it is still inside the version history window.',
    'A hold cannot keep encrypted content whose key no longer exists. A lost key is a lost record, with or without a hold.',
    'A hold is not a seal. It cannot stop a person who already had access from reading held content.',
  ],
  ar: [
    'لا يستطيع التعليق حفظ محتوى لم تحفظه الخدمة قط، مثل مسودة لم تُحفظ أو سجل على جهاز لم تتم مزامنته.',
    'لا يستطيع التعليق حفظ نسخة صنعها الشخص خارج المنتج قبل وضع التعليق.',
    'لا يستطيع التعليق استعادة محتوى حُذف قبل وضعه، إلا إذا كان ما يزال ضمن نافذة سجل النسخ.',
    'لا يستطيع التعليق حفظ محتوى مشفّر فقد مفتاحه. المفتاح المفقود يعني سجلاً مفقوداً، سواء وُجد تعليق أم لا.',
    'التعليق ليس ختماً. لا يمنع شخصاً يملك الوصول أصلاً من قراءة المحتوى المعلّق.',
  ],
}
