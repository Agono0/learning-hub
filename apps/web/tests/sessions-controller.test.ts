/**
 * The sessions screen reads its rules from `@learning-hub/core/auth/sessions` (DVC-001 to DVC-003,
 * spec 15.26). These cases prove the wiring is live: the reason a member reads for an ended row is
 * the module's sentence, and the end-all choices are the module's list, so the screen cannot restate
 * either and drift.
 */
import { describe, expect, it } from 'vitest'
import {
  PLACE_DERIVATION,
  endAllChoiceLines,
  rowBadge,
  unusableReason,
} from '@/lib/sessions-controller'
import { endAllChoices, sessionUsable } from '@learning-hub/core/auth/sessions'
import type { AuthSessionRow } from '@learning-hub/core/auth/index'

function row(over: Partial<AuthSessionRow> = {}): AuthSessionRow {
  return {
    id: 's1',
    deviceLabel: 'Chrome on macOS',
    kind: 'browser',
    region: 'Cairo',
    createdAt: '2026-03-01T09:00:00.000Z',
    lastSeenAt: '2026-03-02T09:00:00.000Z',
    current: false,
    state: 'active',
    stale: false,
    minutesLeft: null,
    ...over,
  } as AuthSessionRow
}

describe('the sessions screen takes its rules from the core module', () => {
  it('gives an ended row the module sentence, not one the screen wrote', () => {
    const revoked = unusableReason(row({ state: 'revoked' }))
    const expected = sessionUsable({
      id: 's1',
      memberId: '',
      deviceDesc: 'Chrome on macOS',
      approxPlace: 'Cairo',
      signedInAt: '2026-03-01T09:00:00.000Z',
      lastActiveAt: '2026-03-02T09:00:00.000Z',
      endedAt: '2026-03-02T09:00:00.000Z',
    })
    expect(revoked).toBe(expected.reason)
    expect(revoked).toContain('signed out')
  })

  it('says nothing about a row that is still usable', () => {
    expect(unusableReason(row())).toBeNull()
    expect(rowBadge(row({ current: true }))).toBe('current')
  })

  it('lists the end-all choices and consequences from the module', () => {
    const choices = endAllChoiceLines()
    expect(choices).toEqual(endAllChoices())
    expect(choices).toHaveLength(2)
    for (const choice of choices) {
      expect(choice.consequence.length).toBeGreaterThan(10)
    }
  })

  it('states the place as the module does, with its error', () => {
    expect(PLACE_DERIVATION).toMatch(/guess/)
    expect(PLACE_DERIVATION).toMatch(/wrong by a city/)
  })
})
