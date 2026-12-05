/**
 * What a person reads when a bulk invite, a delete check, a duplicates scan or a leaderboard sync
 * fails. Each map is held to every value it knows and to its fallback, and each key it returns must
 * exist in both locales: a key missing from the catalog prints as the raw key on the screen.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  dangerReasonKey,
  importFailureKey,
  syncFailureText,
  uncheckedReasonKey,
} from '../src/lib/failure-reason-keys'
import { blockerKey, outstandingKey } from '../src/components/CourseModerationPanel'

const en = createTranslator('en')
const ar = createTranslator('ar')
const defined = (key: string) => {
  expect(en.t(key), `${key} in en`).not.toBe(key)
  expect(ar.t(key), `${key} in ar`).not.toBe(key)
  expect(ar.t(key), `${key} ar differs from en`).not.toBe(en.t(key))
}

// A blocker code, taken from its catalog key so the test holds no user-facing literal.
const HELD = 'l9.mod.status.held'.match(/[^.]+$/u)![0]

describe('importFailureKey', () => {
  it('words every import failure code, and an unknown one as refused, never as itself', () => {
    const cases: Record<string, string> = {
      no_seat: 'admin.import.failed.noSeat',
      rate_limited: 'admin.import.failed.rateLimited',
      invalid: 'admin.import.failed.invalid',
      refused: 'admin.import.failedRefused',
      'no_seat: this workspace has no free seat; ask an owner to raise the limit':
        'admin.import.failedRefused',
      '': 'admin.import.failedRefused',
    }
    for (const [code, key] of Object.entries(cases)) {
      expect(importFailureKey(code)).toBe(key)
      defined(key)
    }
  })
})

describe('dangerReasonKey', () => {
  it('reads each fixed delete refusal from the catalog and falls back to a generic line', () => {
    const known = [
      'only an owner can delete the workspace',
      'a delete is already scheduled; cancel it first or wait for confirmation time',
      'type the workspace name exactly to schedule its deletion',
      'type the workspace name exactly to delete it',
      'this workspace has content or history; use the scheduled delete with its grace period instead (danger zone)',
    ]
    for (const sentence of known) {
      const key = dangerReasonKey(sentence)
      expect(key).not.toBe('l7.admin.danger.reason.generic')
      defined(key)
    }
    expect(dangerReasonKey('something core reworded')).toBe('l7.admin.danger.reason.generic')
    defined('l7.admin.danger.reason.generic')
  })
})

describe('uncheckedReasonKey', () => {
  it('keys the known set and gives an unknown one the generic line', () => {
    expect(uncheckedReasonKey('accepted-answer-per-question')).toBe(
      'diagnostics.duplicates.unchecked.reason.acceptedAnswer',
    )
    expect(uncheckedReasonKey('a-new-set')).toBe('diagnostics.duplicates.unchecked.reason.unknown')
    defined('diagnostics.duplicates.unchecked.reason.acceptedAnswer')
    defined('diagnostics.duplicates.unchecked.reason.unknown')
  })
})

describe('syncFailureText', () => {
  it('turns each parser sentence into a plain line and never echoes an unknown one', () => {
    for (const raw of [
      'unrecognized gist url',
      'gist fetch failed',
      'gist fetch refused',
      'gist has no files',
      'gist is not JSON',
      'not an lh-stats/v1 envelope',
    ]) {
      expect(syncFailureText(raw)).not.toBe(raw)
      expect(syncFailureText(raw)).not.toBe('the stats could not be read')
    }
    expect(syncFailureText('ECONNRESET 10.0.0.5:443')).toBe('the stats could not be read')
  })
})

describe('moderation blocker keys', () => {
  it('words every release blocker and every outstanding mark in both locales', () => {
    for (const code of [
      'first_mark',
      'second_mark',
      'adjudication',
      'unmarked_criterion',
      HELD,
    ]) {
      expect(blockerKey(code)).toBe(`l9.mod.blocker.${code}`)
      defined(blockerKey(code))
    }
    expect(blockerKey('something_new')).toBe('l9.mod.blocker.unknown')
    defined('l9.mod.blocker.unknown')
    expect(outstandingKey('second_missing')).toBe('l9.mod.blocker.second_mark')
    expect(outstandingKey('disagreement')).toBe('l9.mod.blocker.adjudication')
    expect(outstandingKey(undefined)).toBe('l9.mod.blocker.first_mark')
  })
})
