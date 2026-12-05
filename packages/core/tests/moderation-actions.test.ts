/** Enforcement rules: stated periods, the one irreversible action, writing vs reviewing, appeals. */
import { describe, expect, it } from 'vitest'
import {
  APPEAL_WINDOW_MS,
  MUTE_MAX_MS,
  SUSPEND_MAX_MS,
  actionState,
  applyAction,
  canAppeal,
  canDecideAppeal,
  canLift,
  isReversible,
  mayReview,
  mayWrite,
  type EnforcementAction,
} from '../src/moderation'

const NOW = Date.UTC(2026, 11, 1, 9, 0)
const base = { id: 'e1', target: 'ann', kind: 'mute', reason: 'spamming', appliedBy: 'lea' }

describe('applyAction', () => {
  it('needs a stated period for a mute and a suspend, inside the limit', () => {
    expect(applyAction(base, NOW)).toEqual({ ok: false, error: { code: 'expiry_required' } })
    expect(applyAction({ ...base, expiresAt: NOW - 1 }, NOW)).toEqual({
      ok: false,
      error: { code: 'expiry_in_past' },
    })
    expect(applyAction({ ...base, expiresAt: NOW + MUTE_MAX_MS + 1 }, NOW)).toEqual({
      ok: false,
      error: { code: 'expiry_too_long' },
    })
    expect(
      applyAction({ ...base, kind: 'suspend', expiresAt: NOW + SUSPEND_MAX_MS + 1 }, NOW),
    ).toEqual({ ok: false, error: { code: 'expiry_too_long' } })
  })

  it('keeps a warn and a removal without a period, and names the one irreversible action', () => {
    const warn = applyAction({ ...base, kind: 'warn' }, NOW)
    expect(warn.ok && warn.action.expiresAt).toBeNull()
    expect(isReversible('remove_content')).toBe(false)
    expect(isReversible('suspend')).toBe(true)
  })

  it('refuses an unknown kind and a missing reason', () => {
    expect(applyAction({ ...base, kind: 'ban' }, NOW)).toEqual({
      ok: false,
      error: { code: 'bad_kind' },
    })
    expect(applyAction({ ...base, reason: ' ' }, NOW)).toEqual({
      ok: false,
      error: { code: 'reason_required' },
    })
  })
})

describe('state and what an account may do', () => {
  const suspended = applyAction({ ...base, kind: 'suspend', expiresAt: NOW + 86_400_000 }, NOW)
  const action = (suspended.ok ? suspended.action : null) as EnforcementAction

  it('blocks writing and leaves reviews alone', () => {
    expect(mayWrite([action], 'ann', NOW)).toBe(false)
    expect(mayReview([action], 'ann', NOW)).toBe(true)
    expect(mayWrite([action], 'bob', NOW)).toBe(true)
  })

  it('ends at the stated expiry, and a lifted action reads lifted', () => {
    expect(actionState(action, NOW)).toBe('active')
    expect(actionState(action, NOW + 86_400_001)).toBe('expired')
    expect(actionState({ ...action, liftedAt: NOW }, NOW)).toBe('lifted')
    expect(mayWrite([{ ...action, liftedAt: NOW }], 'ann', NOW)).toBe(true)
  })
})

describe('appeals', () => {
  const muted = applyAction({ ...base, expiresAt: NOW + MUTE_MAX_MS }, NOW)
  const action = (muted.ok ? muted.action : null) as EnforcementAction

  it('opens once per action inside 14 days, and not for a warn', () => {
    expect(canAppeal(action, NOW + 1000)).toEqual({ ok: true })
    expect(canAppeal(action, NOW + APPEAL_WINDOW_MS + 1)).toEqual({
      ok: false,
      error: { code: 'appeal_window_closed' },
    })
    expect(canAppeal({ ...action, appealState: 'open' }, NOW)).toEqual({
      ok: false,
      error: { code: 'already_appealed' },
    })
    expect(canAppeal({ ...action, kind: 'warn' }, NOW)).toEqual({
      ok: false,
      error: { code: 'not_appealed' },
    })
  })

  it('refuses a self review and needs an open appeal', () => {
    const open = { ...action, appealState: 'open' as const }
    expect(canDecideAppeal(open, 'lea')).toEqual({ ok: false, error: { code: 'self_review' } })
    expect(canDecideAppeal(open, 'sam')).toEqual({ ok: true })
    expect(canDecideAppeal(action, 'sam')).toEqual({ ok: false, error: { code: 'not_appealed' } })
  })
})

describe('canLift', () => {
  it('lifts a mute and refuses content, which stays removed', () => {
    const muted = applyAction({ ...base, expiresAt: NOW + MUTE_MAX_MS }, NOW)
    const action = (muted.ok ? muted.action : null) as EnforcementAction
    expect(canLift(action)).toEqual({ ok: true })
    expect(canLift({ ...action, kind: 'remove_content' })).toEqual({
      ok: false,
      error: { code: 'irreversible' },
    })
    expect(canLift({ ...action, liftedAt: NOW })).toEqual({
      ok: false,
      error: { code: 'not_appealed' },
    })
  })
})
