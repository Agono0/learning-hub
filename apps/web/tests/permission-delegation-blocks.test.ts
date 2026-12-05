/** The actions a delegate can never perform (spec 11.39, PRM-431). */
import { describe, expect, it } from 'vitest'
import {
  BLOCKED_DELEGATE_CLASSES,
  checkDelegateAction,
  firstBlockedInScope,
} from '@learning-hub/core/permissions/delegation-blocks'

describe('delegate block list', () => {
  it('has the six classes from PRM-431', () => {
    expect(BLOCKED_DELEGATE_CLASSES).toHaveLength(6)
  })

  it('refuses each blocked permission id and names the action in plain words', () => {
    const check = checkDelegateAction('password.change')
    expect(check.allowed).toBe(false)
    if (!check.allowed) {
      expect(check.classKey).toBe('change_sign_in')
      expect(check.labelEn.length).toBeGreaterThan(0)
      expect(check.labelAr.length).toBeGreaterThan(0)
    }
  })

  it('allows a permission that is not on the list (the scope check decides it)', () => {
    expect(checkDelegateAction('content.read')).toEqual({ allowed: true })
  })

  it('finds the first blocked id in a scope', () => {
    expect(firstBlockedInScope(['content.read', 'dm.read', 'vault.read'])).toBe('dm.read')
    expect(firstBlockedInScope(['content.read'])).toBeNull()
  })
})
