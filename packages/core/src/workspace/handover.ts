/**
 * Workspace handover (WHO-001 to WHO-003, spec 15.21).
 *
 * What a leaving person still holds, named before they leave, so nothing quietly
 * dies with their account.
 *
 * The rules this module holds:
 *
 * - The check names every orphaned item with its name and last-used time where one
 *   exists (WHO-001 rule 1), and each item is one of three: transferable, safe to
 *   disable, or needing a decision (rule 2).
 * - An automation with no remaining owner is offered a transfer rather than
 *   silently paused (rule 3), and a key unused for the stated period is offered for
 *   revocation because a key belongs to a system, not a person (rule 4).
 * - A webhook is listed with its last delivery result (rule 5), a billing contact
 *   who is leaving blocks the transfer until replaced (rule 6), and pending invites
 *   are listed with their dates (rule 7).
 * - The screen states which items block and which advise (WHO-002 rule 2), a
 *   partial handover is remembered (rule 3), a blocking item with no eligible member
 *   offers an invite instead of dead-ending (rule 4), and each resolution is
 *   recorded with who and when (rule 5).
 */

export const STALE_API_KEY_DAYS = 90

/** Every resolution a handover item can take (WHO-002 rule 1). */
export const HANDOVER_ACTIONS = [
  'transfer',
  'disable',
  'revoke',
  'decide',
  'revoke_invite',
  'replace',
] as const
export type HandoverAction = (typeof HANDOVER_ACTIONS)[number]

export interface HandoverItem {
  id: string
  kind: 'automation' | 'api_key' | 'webhook' | 'billing_contact' | 'pending_invite'
  name: string
  lastUsedAt: string | null
  /** WHO-002 rule 2. */
  blocking: boolean
  action: HandoverAction
  detail: string
}

/** WHO-001: the list of everything the leaving person still holds. */
export function handoverCheck(input: {
  leavingMemberId: string
  automations: readonly {
    id: string
    name: string
    lastRunAt: string | null
    ownedOnlyByLeaving: boolean
  }[]
  apiKeys: readonly { id: string; name: string; lastUsedAt: string | null }[]
  webhooks: readonly { id: string; url: string; lastDelivery: { at: string; ok: boolean } | null }[]
  billingContactId: string | null
  pendingInvites: readonly { id: string; address: string; sentOn: string }[]
  todayIso: string
}): { items: HandoverItem[]; blockingCount: number } {
  const items: HandoverItem[] = []
  for (const automation of input.automations) {
    if (!automation.ownedOnlyByLeaving) continue
    items.push({
      id: automation.id,
      kind: 'automation',
      name: automation.name,
      lastUsedAt: automation.lastRunAt,
      blocking: false,
      action: 'transfer',
      detail:
        'This automation has no other owner. Transfer it, or it pauses when the member leaves.',
    })
  }
  for (const key of input.apiKeys) {
    const stale =
      key.lastUsedAt === null ||
      Date.parse(input.todayIso) - Date.parse(key.lastUsedAt) > STALE_API_KEY_DAYS * 86_400_000
    items.push({
      id: key.id,
      kind: 'api_key',
      name: key.name,
      lastUsedAt: key.lastUsedAt,
      blocking: false,
      action: stale ? 'revoke' : 'transfer',
      detail: stale
        ? `Unused for more than ${STALE_API_KEY_DAYS} days. A key belongs to a system, not a person, so revoke it.`
        : 'In use recently. Transfer it to a member who will keep using it.',
    })
  }
  for (const hook of input.webhooks) {
    items.push({
      id: hook.id,
      kind: 'webhook',
      name: hook.url,
      lastUsedAt: hook.lastDelivery ? hook.lastDelivery.at : null,
      blocking: false,
      action: 'transfer',
      detail: hook.lastDelivery
        ? `Last delivery ${hook.lastDelivery.ok ? 'succeeded' : 'failed'} at ${hook.lastDelivery.at}.`
        : 'This endpoint has never received a delivery.',
    })
  }
  if (input.billingContactId && input.billingContactId === input.leavingMemberId) {
    items.push({
      id: 'billing_contact',
      kind: 'billing_contact',
      name: 'Billing contact',
      lastUsedAt: null,
      blocking: true,
      action: 'replace',
      detail:
        'An invoice cannot be addressed to someone who has left. Name another billing contact first.',
    })
  }
  for (const invite of input.pendingInvites) {
    items.push({
      id: invite.id,
      kind: 'pending_invite',
      name: invite.address,
      lastUsedAt: null,
      blocking: false,
      action: 'revoke_invite',
      detail: `Invited on ${invite.sentOn} and not accepted.`,
    })
  }
  return { items, blockingCount: items.filter((i) => i.blocking).length }
}

export interface HandoverState {
  resolved: Record<string, { action: HandoverAction; byMemberId: string; at: string }>
}

/** WHO-002 rules 1 to 5: any order, remembered between visits, with no dead ends. */
export function resolveHandoverItem(input: {
  state: HandoverState
  itemId: string
  action: HandoverAction
  byMemberId: string
  at: string
  eligibleMembers: readonly string[]
}): { ok: boolean; state: HandoverState; reason: string; offerInvite: boolean } {
  if (
    (input.action === 'transfer' || input.action === 'replace') &&
    input.eligibleMembers.length === 0
  ) {
    return {
      ok: false,
      state: input.state,
      reason: 'There is no other member to hand this to yet.',
      offerInvite: true,
    }
  }
  return {
    ok: true,
    state: {
      resolved: {
        ...input.state.resolved,
        [input.itemId]: { action: input.action, byMemberId: input.byMemberId, at: input.at },
      },
    },
    reason: '',
    offerInvite: false,
  }
}

/** WHO-002 rule 2: what must be done before the transfer, and what is only advice. */
export function handoverProgress(
  items: readonly HandoverItem[],
  state: HandoverState,
): {
  blocking: HandoverItem[]
  advisory: HandoverItem[]
  remainingBlocking: number
  canTransfer: boolean
} {
  const blocking = items.filter((i) => i.blocking)
  const advisory = items.filter((i) => !i.blocking)
  const remainingBlocking = blocking.filter((i) => !state.resolved[i.id]).length
  return { blocking, advisory, remainingBlocking, canTransfer: remainingBlocking === 0 }
}
