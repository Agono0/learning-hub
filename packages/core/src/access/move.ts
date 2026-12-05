/**
 * Moving a page changes who can read it (PRM-015). The decision is computed from
 * the old and new audiences, never copied, so Undo restores access by moving the
 * page back (PRM-015 rule 4).
 */
import { roleRank } from './effective-role'
import type { BuiltinRole } from '../workspace/capabilities'

export interface Audience {
  /** People with access through the parent chain, by principal id and role. */
  people: ReadonlyMap<string, BuiltinRole>
  /** True when a share link is on for an ancestor. */
  linkOn: boolean
}

export type MoveDecision =
  | { ok: true; widens: boolean; needsConfirm: boolean }
  | { ok: false; error: 'cross_workspace_move' }

/** True when any principal gains access or a higher role, or the link audience is added. */
export function audienceWidens(before: Audience, after: Audience): boolean {
  if (!before.linkOn && after.linkOn) return true
  for (const [id, role] of after.people) {
    const was = before.people.get(id)
    if (was === undefined || roleRank(role) > roleRank(was)) return true
  }
  return false
}

export function decideMove(input: {
  fromWorkspaceId: string
  toWorkspaceId: string
  before: Audience
  after: Audience
}): MoveDecision {
  if (input.fromWorkspaceId !== input.toWorkspaceId) {
    return { ok: false, error: 'cross_workspace_move' }
  }
  const widens = audienceWidens(input.before, input.after)
  // Rule 2: widening needs a confirmation, narrowing does not.
  return { ok: true, widens, needsConfirm: widens }
}

/** The sentence of rule 1: "12 people and anyone with the link". */
export function audienceCounts(a: Audience): { people: number; link: boolean } {
  return { people: a.people.size, link: a.linkOn }
}
