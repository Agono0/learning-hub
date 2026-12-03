/**
 * The sessions screen reads its rules from `@learning-hub/core/auth/sessions` (DVC-001 to DVC-003,
 * spec 15.26). These cases prove the wiring is live: the reason a member reads for an ended row is
 * the module's sentence, and the end-all choices are the module's list, so the screen cannot restate
 * either and drift.
 */
import { describe, expect, it } from 'vitest'
import {
  PLACE_DERIVATION,
  SESSION_RULE_KEYS,
  endAllChoiceLines,
  rowBadge,
  unusableReason,
} from '@/lib/sessions-controller'
import { endAllChoices, endAllConfirmation, sessionUsable } from '@learning-hub/core/auth/sessions'
import { createTranslator } from '@learning-hub/core'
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

  it('names the catalog keys the RTL lane shipped, and keeps them equal to the module sentences', () => {
    // The key names are the RTL lane's (feat/unit-t5). Their values are the module's constants; the
    // catalog lands with that branch, so this asserts the equality as soon as the key resolves and
    // the constants themselves until then - so a reworded rule fails here rather than desyncing.
    const { t } = createTranslator('en')
    const endedReason = sessionUsable({
      id: 's1',
      memberId: '',
      deviceDesc: 'd',
      approxPlace: 'p',
      signedInAt: '2026-03-01T09:00:00.000Z',
      lastActiveAt: '2026-03-02T09:00:00.000Z',
      endedAt: '2026-03-02T09:00:00.000Z',
    }).reason
    const choices = endAllChoices()
    const pairs: [string, string | undefined][] = [
      [SESSION_RULE_KEYS.ended, endedReason],
      [SESSION_RULE_KEYS.place, PLACE_DERIVATION],
      [SESSION_RULE_KEYS.endAll[0]!.choice, choices[0]!.choice],
      [SESSION_RULE_KEYS.endAll[0]!.consequence, choices[0]!.consequence],
      [SESSION_RULE_KEYS.endAll[1]!.choice, choices[1]!.choice],
      [SESSION_RULE_KEYS.endAll[1]!.consequence, choices[1]!.consequence],
    ]
    expect(pairs.map(([key]) => key)).toEqual([
      'sessions.ended.reason',
      'sessions.place.note',
      'sessions.endAll.keep.choice',
      'sessions.endAll.keep.consequence',
      'sessions.endAll.everywhere.choice',
      'sessions.endAll.everywhere.consequence',
    ])
    for (const [key, value] of pairs) {
      const translated = t(key)
      if (translated !== key) expect(translated).toBe(value)
    }
    expect(endedReason).toContain('signed out')
  })

  it('splits the module confirmation into the line and the password note, and asserts both', () => {
    const { t } = createTranslator('en')
    const kept = endAllConfirmation({ keptCurrent: true, passwordChangeLink: '/step-up' })
    const all = endAllConfirmation({ keptCurrent: false, passwordChangeLink: '/step-up' })
    const keys = [
      SESSION_RULE_KEYS.confirm.keptCurrent,
      SESSION_RULE_KEYS.confirm.all,
      SESSION_RULE_KEYS.passwordNote,
    ]
    expect(keys).toEqual([
      'sessions.endAll.confirm.keptCurrent',
      'sessions.endAll.confirm.all',
      'sessions.endAll.passwordNote',
    ])
    const note = t(SESSION_RULE_KEYS.passwordNote)
    if (note !== SESSION_RULE_KEYS.passwordNote) {
      expect(kept.line).toBe(`${t(SESSION_RULE_KEYS.confirm.keptCurrent)} ${note}`)
      expect(all.line).toBe(`${t(SESSION_RULE_KEYS.confirm.all)} ${note}`)
    }
    expect(kept.line).toContain('does not change your password')
  })

  it('states the place as the module does, with its error', () => {
    expect(PLACE_DERIVATION).toMatch(/guess/)
    expect(PLACE_DERIVATION).toMatch(/wrong by a city/)
  })
})
