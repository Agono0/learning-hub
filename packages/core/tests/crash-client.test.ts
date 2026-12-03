/**
 * The app side of a crash report (spec 22/23 REL-2501 … REL-2508).
 */
import { describe, expect, it } from 'vitest'
import {
  CLIENT_CRASH_LIMITS,
  CRASH_COPY,
  HOLD_HOURS,
  REPORT_FIELDS,
  buildReport,
  copyKeysMatch,
  crashCopy,
  crashScreenDecision,
  decideSend,
  interpretResponse,
  mayBuildReport,
  nextAfterHold,
  stripIdentifiers,
  undeclaredFields,
} from '../src/crash-client'

const HOUR = 3_600_000
const NOW = Date.UTC(2026, 11, 1)
const crash = {
  errorName: 'TypeError',
  errorMessage: 'boom',
  appVersion: '1.0.0',
  platform: 'web' as const,
}

describe('one screen per crash (REL-2501, REL-2504)', () => {
  const base = {
    crashId: 'c1',
    screenOff: false,
    alreadyAskedFor: new Set<string>(),
    inOnboarding: false,
  }

  it('shows once, then never for the same crash', () => {
    expect(crashScreenDecision(base)).toBe('show')
    expect(crashScreenDecision({ ...base, alreadyAskedFor: new Set(['c1']) })).toBe('none')
  })

  it('waits for the end of onboarding', () => {
    expect(crashScreenDecision({ ...base, inOnboarding: true })).toBe('after-onboarding')
  })

  it('shows nothing when the setting is off', () => {
    expect(crashScreenDecision({ ...base, screenOff: true })).toBe('none')
  })

  it('builds a report only after an explicit send', () => {
    expect(mayBuildReport(null)).toBe(false)
    expect(mayBuildReport('not-now')).toBe(false)
    expect(mayBuildReport('send')).toBe(true)
  })
})

describe('what a report holds (REL-2502)', () => {
  it('keeps card text and an account id out of the payload', () => {
    const payload = buildReport({
      ...crash,
      cardText: 'mitochondria is...',
      accountId: 'acct-9',
      email: 'a@b.co',
    })
    expect(JSON.stringify(payload)).not.toContain('mitochondria')
    expect(JSON.stringify(payload)).not.toContain('acct-9')
    expect(undeclaredFields(payload)).toEqual([])
  })

  it('strips addresses and long ids from the message before it leaves', () => {
    expect(stripIdentifiers('user a@b.co id 123e4567-e89b-12d3-a456-426614174000')).toBe(
      'user [email] id [id]',
    )
    expect(buildReport({ ...crash, errorMessage: 'fail for a@b.co' }).errorMessage).toBe(
      'fail for [email]',
    )
  })

  it('trims fields to the bounds', () => {
    const payload = buildReport({
      ...crash,
      errorMessage: 'x'.repeat(5000),
      breadcrumbs: Array.from({ length: 80 }, (_, i) => `step ${i}`),
    })
    expect(payload.errorMessage.length).toBe(CLIENT_CRASH_LIMITS.errorMessage)
    expect(payload.breadcrumbs.length).toBe(CLIENT_CRASH_LIMITS.breadcrumbs)
    expect(payload.breadcrumbs.at(-1)).toBe('step 79')
  })

  it('lists every field it can carry by name', () => {
    expect(REPORT_FIELDS.length).toBe(8)
    for (const locale of ['en', 'ar'] as const) {
      for (const field of REPORT_FIELDS)
        expect(CRASH_COPY[locale].fieldLabels[field].length).toBeGreaterThan(2)
    }
  })
})

describe('size and speed (REL-2503)', () => {
  it('trims the stack, then breadcrumbs, to stay under the body cap', () => {
    const big = buildReport({
      ...crash,
      stack: 'é'.repeat(16000),
      breadcrumbs: Array.from({ length: 50 }, () => 'ب'.repeat(500)),
    })
    expect(new TextEncoder().encode(JSON.stringify(big)).length).toBeLessThanOrEqual(
      CLIENT_CRASH_LIMITS.bodyBytes,
    )
  })

  it('retries once and then drops', () => {
    const ctx = {
      online: true,
      metered: false,
      avoidMetered: false,
      screenOff: false,
      createdAt: NOW,
      now: NOW,
      failures: 0,
    }
    expect(decideSend(ctx).action).toBe('send')
    expect(decideSend({ ...ctx, failures: 1 }).action).toBe('send')
    expect(decideSend({ ...ctx, failures: 2 })).toEqual({ action: 'drop', reason: 'failed-twice' })
  })

  it('drops a report older than the hold period instead of sending it late', () => {
    const ctx = {
      online: true,
      metered: false,
      avoidMetered: false,
      screenOff: false,
      createdAt: NOW,
      now: NOW + (HOLD_HOURS + 1) * HOUR,
      failures: 0,
    }
    expect(decideSend(ctx)).toEqual({ action: 'drop', reason: 'expired' })
  })

  it('does not send on a metered connection the person asked to avoid, and says why', () => {
    const ctx = {
      online: true,
      metered: true,
      avoidMetered: true,
      screenOff: false,
      createdAt: NOW,
      now: NOW,
      failures: 0,
    }
    expect(decideSend(ctx)).toEqual({ action: 'skip', reason: 'metered-connection' })
    expect(crashCopy('en').notSentMetered).toMatch(/mobile data/)
  })
})

describe('offline and refusals (REL-2505)', () => {
  it('holds offline, then sends exactly once when back', () => {
    const ctx = {
      online: false,
      metered: false,
      avoidMetered: false,
      screenOff: false,
      createdAt: NOW,
      now: NOW,
      failures: 0,
    }
    expect(decideSend(ctx)).toEqual({ action: 'hold', reason: 'offline' })
    const held = { crashId: 'c1', createdAt: NOW }
    expect(nextAfterHold(held, false, NOW + HOUR)).toBe('wait')
    expect(nextAfterHold(held, true, NOW + HOUR)).toBe('send-once')
    expect(nextAfterHold(held, true, NOW + 25 * HOUR)).toBe('drop')
    expect(nextAfterHold(null, true, NOW)).toBe('none')
  })

  it('says sent only on success and states a rate limit as not recorded, with no retry', () => {
    expect(interpretResponse({ status: 200, fingerprint: 'fp1' }, 0, NOW)).toEqual({
      state: 'sent',
      reference: 'fp1',
      at: NOW,
    })
    expect(interpretResponse({ status: 200 }, 0, NOW).state).toBe('refused')
    expect(interpretResponse({ status: 429 }, 0, NOW)).toEqual({
      state: 'not-recorded',
      retry: false,
    })
    expect(interpretResponse({ status: 400 }, 0, NOW)).toEqual({ state: 'refused', retry: false })
    expect(interpretResponse(null, 0, NOW)).toEqual({ state: 'network-failure', retry: true })
    expect(interpretResponse(null, 1, NOW)).toEqual({ state: 'network-failure', retry: false })
  })
})

describe('what the person is told (REL-2506 to REL-2508)', () => {
  it('states there is no ticket and no withdrawal, in English and Arabic', () => {
    for (const locale of ['en', 'ar'] as const) {
      expect(CRASH_COPY[locale].noTicket.length).toBeGreaterThan(10)
      expect(CRASH_COPY[locale].cannotWithdraw.length).toBeGreaterThan(10)
      expect(CRASH_COPY[locale].errorTextNote.length).toBeGreaterThan(10)
    }
    expect(copyKeysMatch()).toBe(true)
  })

  it('writes the screen in the person language and falls back to English', () => {
    expect(crashCopy('ar').title).toBe(CRASH_COPY.ar.title)
    expect(crashCopy('fr').title).toBe(CRASH_COPY.en.title)
  })

  it('sends an Arabic error message as it is', () => {
    const payload = buildReport({ ...crash, errorMessage: 'فشل تحميل البطاقة' })
    expect(payload.errorMessage).toBe('فشل تحميل البطاقة')
  })

  it('offers the offline hold with the stated period', () => {
    expect(crashCopy('en').heldOffline).toContain(String(HOLD_HOURS))
  })
})
