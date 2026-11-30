/**
 * Link access states (spec PGS-322).
 *
 * The link row has three states with exact meaning. Off means only the listed
 * people and groups open the page. Workspace means any signed in member opens it
 * at the chosen level and a guest does not. Anyone with the link means no sign in
 * is needed, at view or comment and never edit, with a one line warning that the
 * link can be forwarded. A page holding a private vault item cannot go to anyone
 * and the option is disabled with the reason. Changing the state keeps the
 * address; revoking makes a new one. A link level can differ from the best direct
 * level, and the higher of the two applies to a person.
 *
 * The link role rule itself lives in `../access/share-link.ts`, which already
 * refuses a role above comment.
 */
import { checkLinkRole } from '../access/share-link'
import { levelRank, widerLevel, type ShareLevel } from './share-levels'

export type LinkState = 'off' | 'workspace' | 'anyone'

export const LINK_STATES: readonly LinkState[] = ['off', 'workspace', 'anyone']

export interface LinkAccess {
  state: LinkState
  /** A link grants view or comment, never edit. */
  level: 'view' | 'comment'
  address: string
}

export interface StateOption {
  state: LinkState
  enabled: boolean
  reasonKey: string | null
}

/** Anyone is offered but disabled when the page holds a private vault item. */
export function availableStates(input: { hasPrivateVaultItem: boolean }): StateOption[] {
  return LINK_STATES.map((state) => {
    if (state === 'anyone' && input.hasPrivateVaultItem) {
      return { state, enabled: false, reasonKey: 'share.link.vault-blocks-anyone' }
    }
    return { state, enabled: true, reasonKey: null }
  })
}

export type SetStateResult =
  | { ok: true; link: LinkAccess; warningKey: string | null }
  | { ok: false; key: 'share.link.state-unavailable' | 'share.link.role-not-allowed' }

/** Changing the state keeps the address; anyone carries the forwarded warning. */
export function setLinkState(input: {
  link: LinkAccess
  state: LinkState
  hasPrivateVaultItem: boolean
}): SetStateResult {
  const option = availableStates({ hasPrivateVaultItem: input.hasPrivateVaultItem }).find(
    (entry) => entry.state === input.state,
  )
  if (!option || !option.enabled) return { ok: false, key: 'share.link.state-unavailable' }
  const role = checkLinkRole(input.link.level === 'comment' ? 'commenter' : 'viewer')
  if (!role.ok) return { ok: false, key: 'share.link.role-not-allowed' }
  return {
    ok: true,
    link: { ...input.link, state: input.state },
    warningKey: input.state === 'anyone' ? 'share.link.anyone-warning' : null,
  }
}

/**
 * What a person actually gets: the higher of the link level and their direct
 * level. A workspace link skips a guest, and an off link grants nothing.
 */
export function effectiveLevelForPerson(input: {
  link: LinkAccess
  direct: ShareLevel | null
  isWorkspaceMember: boolean
}): ShareLevel | null {
  if (input.link.state === 'off') return input.direct
  if (input.link.state === 'workspace' && !input.isWorkspaceMember) return input.direct
  if (input.direct === null) return input.link.level
  return widerLevel(input.direct, input.link.level)
}

/** Revoking keeps the state and level and makes a new address, so old links die. */
export function revokeLink(link: LinkAccess, newAddress: string): LinkAccess {
  return { ...link, address: newAddress }
}

/** Openers in the last 7 days, or null when analytics are off. */
export function openersLast7Days(count: number, analyticsOn: boolean): number | null {
  if (!analyticsOn) return null
  return Math.max(0, Math.trunc(count))
}

/** True when the link level is below the best direct level, which the row notes. */
export function linkLevelDiffers(link: LinkAccess, bestDirect: ShareLevel | null): boolean {
  if (bestDirect === null) return false
  return levelRank(link.level) !== levelRank(bestDirect)
}
