/**
 * The role a page grant stores (spec 11 PRM-004, PRM-006).
 *
 * The dialog's widest level is `full` and its role is `owner`, because the dialog's top row is the
 * owner row. A stored grant never confers ownership, so `full` stores `admin` and reads back as
 * `full`. A row written before migration 504 has no role and takes the same path.
 */
import { describe, expect, it } from 'vitest'
import { grantRoleForLevel, levelForGrantRole } from '../src/access/grant-role'

describe('grant roles', () => {
  it('caps the dialog level full at admin', () => {
    expect(grantRoleForLevel('full')).toBe('admin')
    expect(levelForGrantRole('admin')).toBe('full')
  })

  it('maps the other levels one to one', () => {
    expect(grantRoleForLevel('edit')).toBe('editor')
    expect(grantRoleForLevel('comment')).toBe('commenter')
    expect(grantRoleForLevel('view')).toBe('viewer')
    expect(levelForGrantRole('editor')).toBe('edit')
    expect(levelForGrantRole('commenter')).toBe('comment')
    expect(levelForGrantRole('viewer')).toBe('view')
  })

  it('round-trips every level, so a stored row and a dialog row agree', () => {
    for (const level of ['full', 'edit', 'comment', 'view'] as const) {
      expect(levelForGrantRole(grantRoleForLevel(level))).toBe(level)
    }
  })

  it('reads a stored owner as full, which is what the dialog showed before the mapping existed', () => {
    expect(levelForGrantRole('owner')).toBe('full')
  })
})
