/**
 * NDG-008 prompt cases, under the names the entry gives. The function under test is `shouldPrompt`, which NDG-001
 * places in `src/prompts/policy.ts`; the entry's `src/prompts/tests.ts` would be a module with no caller, so the
 * cases live here instead.
 */

import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PROMPT_CAP,
  PROMPT_TYPES,
  recordShown,
  shouldPrompt,
  shownToday,
} from '../src/prompts/policy'
import type { PromptState } from '../src/prompts/policy'
import { promptHistory } from '../src/prompts/reset'

// Fake clock: Sunday 2026-11-29, local time, as the entry specifies.
const at = (hour: number, minute = 0, day = 29) => new Date(2026, 10, day, hour, minute)

const base: PromptState = {
  enabled: true,
  focusMode: false,
  examMode: false,
  dismissedForever: [],
  quietHours: { enabled: true, start: '22:00', end: '08:00' },
  cap: DEFAULT_PROMPT_CAP,
  shownToday: 0,
}

const quietOff = { enabled: false, start: '22:00', end: '08:00' }

describe('reading prompts (NDG-008)', () => {
  it('cap_2_third_suppressed', () => {
    expect(shouldPrompt('resume', { ...base, shownToday: 0 }, at(10))).toEqual({ show: true })
    expect(shouldPrompt('resume', { ...base, shownToday: 1 }, at(11))).toEqual({ show: true })
    expect(shouldPrompt('resume', { ...base, shownToday: 2 }, at(12))).toEqual({
      show: false,
      reason: 'daily_cap',
    })
  })

  it('cap_resets_midnight', () => {
    const ledger = { dayKey: '2026-11-29', shown: 2 }
    expect(shownToday(ledger, at(23, 59))).toBe(2)
    const next = recordShown(ledger, at(0, 0, 30))
    expect(shownToday(next, at(0, 0, 30))).toBe(1)
    // At 00:01 the cap has reset but quiet hours still apply, which is two different reasons and not a bug:
    expect(
      shouldPrompt('resume', { ...base, shownToday: shownToday(next, at(0, 1, 30)) }, at(0, 1, 30)),
    ).toEqual({
      show: false,
      reason: 'quiet_hours',
    })
    expect(
      shouldPrompt('resume', { ...base, shownToday: shownToday(next, at(9, 0, 30)) }, at(9, 0, 30)),
    ).toEqual({
      show: true,
    })
  })

  it('focus_mode_suppressed_not_queued', () => {
    expect(shouldPrompt('goal_reached', { ...base, focusMode: true }, at(10))).toEqual({
      show: false,
      reason: 'focus_mode',
    })
    // Nothing is queued: the next call after focus mode ends shows only if the cap allows, with no backlog.
    expect(shouldPrompt('goal_reached', { ...base, shownToday: 2 }, at(11))).toEqual({
      show: false,
      reason: 'daily_cap',
    })
  })

  it('exam_mode_suppressed', () => {
    expect(shouldPrompt('highlight_review', { ...base, examMode: true }, at(10))).toEqual({
      show: false,
      reason: 'exam_mode',
    })
  })

  it('quiet_2230_suppressed', () => {
    expect(shouldPrompt('resume', base, at(22, 30))).toEqual({ show: false, reason: 'quiet_hours' })
  })

  it('quiet_0800_allowed', () => {
    expect(shouldPrompt('resume', base, at(8, 0))).toEqual({ show: true })
  })

  it('dismiss_forever_one_type_only', () => {
    const state: PromptState = { ...base, dismissedForever: ['break_suggest'] }
    expect(shouldPrompt('break_suggest', state, at(10))).toEqual({
      show: false,
      reason: 'dismissed',
    })
    expect(shouldPrompt('resume', state, at(10))).toEqual({ show: true })
    const listed = promptHistory({ dismissedForever: state.dismissedForever, lastShown: {} })
    expect(listed.find((e) => e.type === 'break_suggest')?.dismissedForever).toBe(true)
    expect(listed.filter((e) => e.dismissedForever)).toHaveLength(1)
  })

  it('check_order_reasons', () => {
    const everything: PromptState = {
      ...base,
      enabled: false,
      focusMode: true,
      examMode: true,
      dismissedForever: ['resume'],
      shownToday: 9,
    }
    expect(shouldPrompt('resume', everything, at(23)).reason).toBe('off')
    expect(shouldPrompt('resume', { ...everything, enabled: true }, at(23)).reason).toBe(
      'focus_mode',
    )
    expect(
      shouldPrompt('resume', { ...everything, enabled: true, focusMode: false }, at(23)).reason,
    ).toBe('exam_mode')
    expect(
      shouldPrompt(
        'resume',
        { ...everything, enabled: true, focusMode: false, examMode: false },
        at(23),
      ).reason,
    ).toBe('dismissed')
    expect(
      shouldPrompt(
        'resume',
        { ...everything, dismissedForever: [], enabled: true, focusMode: false, examMode: false },
        at(23),
      ).reason,
    ).toBe('quiet_hours')
    expect(
      shouldPrompt(
        'resume',
        {
          ...everything,
          dismissedForever: [],
          enabled: true,
          focusMode: false,
          examMode: false,
          quietHours: quietOff,
        },
        at(23),
      ).reason,
    ).toBe('daily_cap')
  })

  it('feature_off_always_off', () => {
    for (const type of PROMPT_TYPES) {
      expect(shouldPrompt(type, { ...base, enabled: false }, at(12))).toEqual({
        show: false,
        reason: 'off',
      })
    }
  })
})
