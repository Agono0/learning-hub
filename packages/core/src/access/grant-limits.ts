/**
 * Grant limits (spec 09 COL-1175). A page carries at most fifty active grants and a member at most a
 * hundred across a workspace, so a page cannot become a mailing list. A young member's grant is
 * capped at comment and only a teacher may give one.
 */
import type { ShareLevel } from '../pages/share-levels'
import { levelAtMost } from './temporary'

export const MAX_ACTIVE_GRANTS_PER_PAGE = 50
export const MAX_GRANTS_PER_MEMBER_WORKSPACE = 100

/** A young member's grant is comment at most, whatever the picker offered. */
export const YOUNG_MAX_LEVEL: ShareLevel = 'comment'

export type GrantLimitProblem = 'grant_limit' | 'grant_young_role' | 'grant_young_actor'

export interface GrantLimitInput {
  activeOnPage: number
  activeForMemberInWorkspace: number
  level: ShareLevel
  /** True when the person receiving the grant is a young member. */
  granteeYoung: boolean
  /** True when the person giving the grant is a teacher. */
  actorTeacher: boolean
  /** True when the person giving the grant is a young member. */
  actorYoung: boolean
}

export type GrantLimitResult = { ok: true } | { ok: false; code: GrantLimitProblem }

/** Whether one more grant fits, and if not, which rule refused it. */
export function checkGrantLimits(input: GrantLimitInput): GrantLimitResult {
  if (input.activeOnPage >= MAX_ACTIVE_GRANTS_PER_PAGE) return { ok: false, code: 'grant_limit' }
  if (input.activeForMemberInWorkspace >= MAX_GRANTS_PER_MEMBER_WORKSPACE)
    return { ok: false, code: 'grant_limit' }
  if (input.granteeYoung) {
    if (!input.actorTeacher) return { ok: false, code: 'grant_young_actor' }
    if (!levelAtMost(input.level, YOUNG_MAX_LEVEL)) return { ok: false, code: 'grant_young_role' }
  }
  if (input.actorYoung && !levelAtMost(input.level, YOUNG_MAX_LEVEL))
    return { ok: false, code: 'grant_young_role' }
  return { ok: true }
}
