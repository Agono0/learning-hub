/**
 * The refusal codes the members screen explains in the reader's language (#2901 follow-up).
 *
 * `refusalCodeFor` matches reason strings produced in four other files - the removal decision, the
 * self-demotion decision, the member-role decision and the two repository throws. That is the shape of
 * defect that goes quiet: somebody rewords a reason, every throw site still compiles, the code stops
 * matching, and the screen goes back to showing an English sentence nobody notices because the refusal
 * is rare. So each code is pinned to the exact strings it answers to, and a reason that matches nothing
 * is pinned to no code at all.
 */
import { describe, expect, it } from 'vitest'
import { refusalCodeFor } from '@learning-hub/db'

describe('refusalCodeFor', () => {
  it('answers last_owner for every last-owner reason', () => {
    // packages/db/src/repos/principals.ts (suspend), workspace/removal.ts:61, workspace/members.ts:137
    expect(refusalCodeFor('this is the last owner; transfer ownership first')).toBe('last_owner')
    expect(refusalCodeFor('this is the last owner; transfer ownership first, then remove')).toBe(
      'last_owner',
    )
    expect(
      refusalCodeFor(
        'this is the last owner; transfer ownership to another member first (ownership panel), then change the role',
      ),
    ).toBe('last_owner')
  })

  it('answers last_admin for every last-admin reason', () => {
    // workspace-admin.ts:762 (removal), self-demotion.ts:63, members.ts:120
    expect(
      refusalCodeFor('this is the last admin; another admin must stay to restore access'),
    ).toBe('last_admin')
    expect(
      refusalCodeFor('you are the last admin; make someone else an admin before you step down'),
    ).toBe('last_admin')
    expect(
      refusalCodeFor(
        'you are the last admin; make another member an admin first, then lower your own role. You cannot undo this yourself.',
      ),
    ).toBe('last_admin')
  })

  it('answers owner_removal for the owner-removal reason', () => {
    // workspace/removal.ts:67
    expect(refusalCodeFor('the owner cannot be removed; transfer ownership first')).toBe(
      'owner_removal',
    )
  })

  it('answers nothing for a reason it does not know, rather than a wrong code', () => {
    expect(refusalCodeFor('a suspended or removed member cannot act')).toBeUndefined()
    expect(refusalCodeFor('your role does not include "members.remove"')).toBeUndefined()
    expect(refusalCodeFor('this is the last owner; transfer ownership first ')).toBeUndefined()
    expect(refusalCodeFor('')).toBeUndefined()
  })
})
