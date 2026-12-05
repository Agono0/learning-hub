/**
 * The role a page grant stores (spec 11 PRM-004, PRM-006).
 *
 * The share dialog speaks in four levels and `../pages/share-levels.ts` maps them to roles. That
 * table's widest level is `full`, and its role is `owner`, because the dialog's top row IS the
 * owner row. A stored GRANT is a different thing: it names what one principal may do on one page,
 * and no page grant makes anyone the owner of a workspace. Ownership moves by transfer only
 * (PRM-105, PRM-096).
 *
 * So the stored role is the dialog role with ownership capped at admin: `full` stores `admin`, and
 * everything else stores what the dialog table says. Reading goes the other way, so a row written
 * before this mapping existed (`role` NULL, `level` set) resolves to the same role a fresh write
 * would produce.
 */
import type { ShareLevel } from '../pages/share-levels'
import { levelForRole, roleForLevel } from '../pages/share-levels'
import type { BuiltinRole } from '../workspace/capabilities'

/** A role a page grant may store: every built-in role except ownership. */
export type GrantRole = Exclude<BuiltinRole, 'owner'>

/** The role a grant stores for a dialog level. `full` is admin, never owner. */
export function grantRoleForLevel(level: ShareLevel): GrantRole {
  const role = roleForLevel(level)
  return role === 'owner' ? 'admin' : role
}

/**
 * The dialog level for a stored grant role. Admin reads as `full` because that is the widest level
 * the dialog offers, and a stored `owner` reads the same way: ownership is not a level, so a row
 * that says owner is showing the widest page role.
 */
export function levelForGrantRole(role: BuiltinRole): ShareLevel {
  if (role === 'admin' || role === 'owner') return 'full'
  return levelForRole(role)
}
