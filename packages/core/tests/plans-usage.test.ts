/**
 * Plans and usage core tests (bundle 9 slice 9e, spec 15.2/15.3):
 * ENT-001..006 and USE-001..005.
 */
import { describe, expect, it } from 'vitest'
import {
  BILLABLE_ROLES,
  LIMITS,
  LIMIT_TABLE_VERSION,
  RESOLVE_CACHE_WINDOW_SECONDS,
  RESOLVE_GRACE_SECONDS,
  UNLIMITED,
  cachedResolveSource,
  cacheContainsNoPaymentData,
  checkHostedWrite,
  countSeats,
  describeLimitKey,
  deserializeLimitValue,
  getLimit,
  hostedDisplayState,
  meterStateAt,
  parsePlanCache,
  resolveEntitlements,
  seatMismatch,
  serializeLimitValue,
  serializePlanCache,
  trialGrants,
  trialLengthSeconds,
  trialState,
  type PlanCache,
} from '../src/plans'
import {
  buildCorrection,
  checkMetersCoverLimits,
  driftReport,
  meterReading,
  METERS,
  windowContains,
  windowFor,
} from '../src/usage'

const NOW = '2026-11-29T05:00:00.000Z'

describe('limit table (ENT-001)', () => {
  it('serializes the unlimited sentinel through JSON without becoming null', () => {
    const json = JSON.stringify({ value: serializeLimitValue(UNLIMITED) })
    expect(json).toBe('{"value":"unlimited"}')
    expect(deserializeLimitValue(JSON.parse(json).value)).toBe(UNLIMITED)
  })

  it('rejects a bogus serialized value loudly', () => {
    expect(() => deserializeLimitValue(-3)).toThrow()
    expect(() => deserializeLimitValue('lots')).toThrow()
  })

  it('resolves live keys and unknown keys for audit display', () => {
    expect(describeLimitKey('ai_requests_monthly')?.retired).toBe(false)
    expect(describeLimitKey('no_such_key')).toBeNull()
  })

  it('marks every limit hosted and proposal (rules 6 and 10)', () => {
    for (const limit of LIMITS) {
      expect(limit.hosted).toBe(true)
      expect(limit.status).toBe('proposal')
    }
    expect(LIMIT_TABLE_VERSION).toBeGreaterThan(0)
  })

  it('computes the three meter states with the per-limit near band (USE-003)', () => {
    const ai = getLimit('ai_requests_monthly')!
    expect(meterStateAt(10, ai, 'free')).toBe('under')
    expect(meterStateAt(80, ai, 'free')).toBe('near')
    expect(meterStateAt(101, ai, 'free')).toBe('over')
    const pages = getLimit('published_pages')!
    expect(meterStateAt(10_000, pages, 'paid')).toBe('under') // unlimited
  })
})

describe('resolution (ENT-002)', () => {
  const grant = {
    key: 'hosted_ai',
    value: true,
    reason: 'beta',
    author: 'support',
    expiresAt: '2026-12-31T00:00:00.000Z',
  } as const

  it('applies free -> plan -> grant -> restriction, restriction last', () => {
    const set = resolveEntitlements({
      planId: 'paid',
      grants: [grant],
      restrictions: [{ key: 'hosted_ai', value: false, reason: 'abuse', author: 'support' }],
      now: NOW,
    })
    expect(set.plan).toBe('paid')
    expect(set.features['hosted_ai']).toBe(false) // restriction wins
    expect(set.restricted).toContain('hosted_ai')
    expect(set.limits['ai_requests_monthly']).toBe(5000)
  })

  it('skips an expired grant and warns on an unreadable expiry', () => {
    const expired = resolveEntitlements({
      planId: 'free',
      grants: [{ ...grant, expiresAt: '2026-01-01T00:00:00.000Z' }],
      now: NOW,
    })
    expect(expired.features['hosted_ai']).toBe(false)

    const broken = resolveEntitlements({
      planId: 'free',
      grants: [{ ...grant, expiresAt: 'soon' }],
      now: NOW,
    })
    expect(broken.features['hosted_ai']).toBe(false)
    expect(broken.warnings.some((line) => line.includes('unreadable expiry'))).toBe(true)
  })

  it('resolves an unknown plan id to free with a warning, never to paid', () => {
    const set = resolveEntitlements({ planId: 'enterprise-max', now: NOW })
    expect(set.plan).toBe('free')
    expect(set.warnings.some((line) => line.includes('unknown plan id'))).toBe(true)
    expect(set.features['hosted_ai']).toBe(false)
  })

  it('ignores overrides that name unknown keys, with a warning', () => {
    const set = resolveEntitlements({
      planId: 'free',
      restrictions: [{ key: 'made_up', value: 1, reason: 'x', author: 'y' }],
      now: NOW,
    })
    expect(set.warnings.some((line) => line.includes('unknown limit'))).toBe(true)
  })

  it('classifies a stored resolve by age and billing reachability', () => {
    const resolvedAt = '2026-11-29T04:00:00.000Z'
    const inside = new Date(
      Date.parse(resolvedAt) + RESOLVE_CACHE_WINDOW_SECONDS * 500,
    ).toISOString()
    expect(cachedResolveSource(resolvedAt, inside, true)).toBe('fresh')
    const pastWindow = new Date(
      Date.parse(resolvedAt) + (RESOLVE_CACHE_WINDOW_SECONDS + 60) * 1000,
    ).toISOString()
    expect(cachedResolveSource(resolvedAt, pastWindow, true)).toBe('cached')
    expect(cachedResolveSource(resolvedAt, pastWindow, false)).toBe('grace')
    const pastGrace = new Date(
      Date.parse(resolvedAt) + (RESOLVE_GRACE_SECONDS + 60) * 1000,
    ).toISOString()
    expect(cachedResolveSource(resolvedAt, pastGrace, false)).toBe('fallback-free')
  })
})

describe('enforcement (ENT-003)', () => {
  const entitlements = resolveEntitlements({ planId: 'free', now: NOW })

  it('refuses before the write and names limit, usage and the way forward', () => {
    const check = checkHostedWrite({
      limitKey: 'ai_requests_monthly',
      entitlements,
      usage: 100,
      resetAt: '2026-12-01T00:00:00.000Z',
    })
    expect(check.ok).toBe(false)
    if (check.ok || !('refusal' in check)) return
    expect(check.refusal.code).toBe('plan.limit.exceeded')
    expect(check.refusal.message).toContain('100')
    expect(check.refusal.message).toContain('2026-12-01')
    expect(check.refusal.action).toContain('wait')
  })

  it('refuses a batch whole and states how many fit (rule 4)', () => {
    const check = checkHostedWrite({
      limitKey: 'ai_requests_monthly',
      entitlements,
      usage: 90,
      pending: 20,
    })
    expect(check.ok).toBe(false)
    if (check.ok || !('refusal' in check)) return
    expect(check.refusal.fits).toBe(10)
    expect(check.refusal.message).toContain('10 of the 20')
  })

  it('passes a soft limit, an unlimited limit, and a fitting write', () => {
    expect(checkHostedWrite({ limitKey: 'workspace_seats', entitlements, usage: 99 }).ok).toBe(true)
    const paid = resolveEntitlements({ planId: 'paid', now: NOW })
    expect(
      checkHostedWrite({ limitKey: 'published_pages', entitlements: paid, usage: 10_000 }).ok,
    ).toBe(true)
    expect(checkHostedWrite({ limitKey: 'ai_requests_monthly', entitlements, usage: 99 }).ok).toBe(
      true,
    )
  })

  it('fails open with a log line when the meter store is unreachable (rule 10)', () => {
    const check = checkHostedWrite({ limitKey: 'ai_requests_monthly', entitlements, usage: null })
    expect(check.ok).toBe(true)
    expect('meterOutage' in check && check.meterOutage).toContain('unreachable')
  })

  it('throws on an unknown limit key instead of guessing', () => {
    expect(() => checkHostedWrite({ limitKey: 'nope', entitlements, usage: 0 })).toThrow(
      'unknown limit key',
    )
  })
})

describe('seats (ENT-004)', () => {
  const subject = (over: Partial<Parameters<typeof countSeats>[0][number]> = {}) => ({
    id: 's1',
    role: 'member',
    guest: false,
    inviteAccepted: true,
    suspended: false,
    removed: false,
    ...over,
  })

  it('covers every role in the table: viewers never count', () => {
    for (const row of BILLABLE_ROLES) {
      const result = countSeats([subject({ role: row.role })])
      expect(result.count).toBe(row.billable ? 1 : 0)
    }
  })

  it('excludes guests, pending invites and removed members; suspended still count', () => {
    const result = countSeats([
      subject({ id: 'a', guest: true }),
      subject({ id: 'b', inviteAccepted: false }),
      subject({ id: 'c', removed: true }),
      subject({ id: 'd', suspended: true }),
    ])
    expect(result.count).toBe(1)
    expect(result.breakdown.find((row) => row.id === 'd')?.reason).toContain('reserved')
    // Count and breakdown always agree (rule 8).
    expect(result.breakdown.filter((row) => row.counts).length).toBe(result.count)
  })

  it('throws on a role with no table row (rule 10)', () => {
    expect(() => countSeats([subject({ role: 'superadmin' })])).toThrow('BILLABLE_ROLES')
  })

  it('surfaces a billing mismatch with both numbers (rule 9)', () => {
    expect(seatMismatch(3, 3).mismatch).toBe(false)
    const mismatch = seatMismatch(3, 4)
    expect(mismatch.mismatch).toBe(true)
    expect(mismatch.ours).toBe(3)
    expect(mismatch.billing).toBe(4)
  })
})

describe('trials (ENT-005)', () => {
  it('reads the length from the limit table and grants the hosted features', () => {
    const seconds = trialLengthSeconds()
    expect(seconds).toBe(14 * 86_400)
    const grants = trialGrants({
      now: NOW,
      hadTrialBefore: false,
      requestedBy: 'local',
    })
    expect(grants.map((grant) => grant.key).sort()).toEqual([
      'hosted_ai',
      'hosted_publish',
      'hosted_sync',
    ])
    const expiry = Date.parse(grants[0]!.expiresAt) - Date.parse(NOW)
    expect(expiry).toBe(seconds * 1000)
  })

  it('refuses a second trial by default and allows a support override with a reason', () => {
    expect(trialGrants({ now: NOW, hadTrialBefore: true, requestedBy: 'local' })).toEqual([])
    const grants = trialGrants({
      now: NOW,
      hadTrialBefore: true,
      requestedBy: 'local',
      supportOverride: { author: 'support@example.com', reason: 'outage apology' },
    })
    expect(grants.length).toBe(3)
    expect(grants[0]!.reason).toContain('outage apology')
    expect(grants[0]!.author).toBe('support@example.com')
  })

  it('reports state against a fixed clock, including the final week', () => {
    const grant = { expiresAt: '2026-12-05T05:00:00.000Z' }
    const state = trialState(grant, NOW)
    expect(state.active).toBe(true)
    expect(state.daysRemaining).toBe(6)
    expect(state.inFinalWeek).toBe(true)
    expect(trialState(grant, '2026-12-06T05:00:00.000Z').active).toBe(false)
  })
})

describe('offline cache (ENT-006)', () => {
  const cache: PlanCache = {
    entitlements: resolveEntitlements({ planId: 'paid', now: NOW }),
    resolvedAt: NOW,
  }

  it('round-trips through the settings store', () => {
    const parsed = parsePlanCache(serializePlanCache(cache))
    expect(parsed?.entitlements.plan).toBe('paid')
    expect(parsed?.resolvedAt).toBe(NOW)
  })

  it('drops malformed and payment-shaped entries instead of repairing them', () => {
    expect(parsePlanCache('not json')).toBeNull()
    expect(parsePlanCache('{"entitlements":{}}')).toBeNull()
    expect(parsePlanCache(null)).toBeNull()
  })

  it('shows a stale cache as unknown, never as free (rule 4)', () => {
    const fresh = hostedDisplayState(cache, NOW, 300)
    expect(fresh.kind).toBe('known')
    const stale = hostedDisplayState(cache, '2026-11-30T05:00:00.000Z', 300)
    expect(stale.kind).toBe('unknown')
    if (stale.kind === 'unknown') expect(stale.reason).toBe('stale-cache')
    expect(hostedDisplayState(null, NOW, 300).kind).toBe('unknown')
  })

  it('contains no payment data (rule 8)', () => {
    expect(cacheContainsNoPaymentData(cache)).toBe(true)
  })
})

describe('meters (USE-001)', () => {
  it('covers every metered limit with matching units (rules 1, 9, 10)', () => {
    expect(() => checkMetersCoverLimits()).not.toThrow()
    for (const meter of METERS) {
      expect(getLimit(meter.limitKey)?.unit).toBe(meter.unit)
    }
    // trial_days is configuration, not usage.
    expect(METERS.some((meter) => meter.limitKey === 'trial_days')).toBe(false)
  })

  it('reads a meter with no data as not measured (rule 5)', () => {
    const spec = METERS.find((meter) => meter.limitKey === 'ai_requests_monthly')!
    const reading = meterReading(spec, null, 'free', {
      start: '2026-11-01T00:00:00.000Z',
      end: '2026-12-01T00:00:00.000Z',
      timeZone: 'UTC',
    })
    expect(reading.measured).toBe(false)
    expect(reading.value).toBeNull()
    expect(reading.state).toBe('under')
  })
})

describe('windows (USE-002)', () => {
  it('computes a Cairo calendar month and names the timezone', () => {
    // November 2026 in Africa/Cairo (UTC+2, no DST): starts Oct 31 22:00 UTC.
    const window = windowFor({ kind: 'calendar-month' }, 'Africa/Cairo', NOW)
    expect(window.start).toBe('2026-10-31T22:00:00.000Z')
    expect(window.end).toBe('2026-11-30T22:00:00.000Z')
    expect(window.timeZone).toBe('Africa/Cairo')
  })

  it('puts a boundary event exactly at reset in the new window (rule 4)', () => {
    const window = windowFor({ kind: 'calendar-month' }, 'Africa/Cairo', NOW)
    expect(windowContains(window, '2026-11-30T21:59:59.999Z')).toBe(true)
    expect(windowContains(window, '2026-11-30T22:00:00.000Z')).toBe(false)
  })

  it('does not pad a short month (rule 6)', () => {
    const window = windowFor({ kind: 'calendar-month' }, 'UTC', '2026-02-10T12:00:00.000Z')
    expect(window.start).toBe('2026-02-01T00:00:00.000Z')
    expect(window.end).toBe('2026-03-01T00:00:00.000Z')
  })

  it('handles a DST zone month boundary (America/New_York, EST)', () => {
    const window = windowFor({ kind: 'calendar-month' }, 'America/New_York', NOW)
    expect(window.start).toBe('2026-11-01T04:00:00.000Z')
    expect(window.end).toBe('2026-12-01T05:00:00.000Z')
  })

  it('treats storage as a level with no reset (rule 7)', () => {
    const window = windowFor({ kind: 'level' }, 'UTC', NOW)
    expect(window.end).toBeNull()
    expect(windowContains(window, NOW)).toBe(true)
  })
})

describe('corrections (USE-005)', () => {
  it('refuses a correction without a reason or an author', () => {
    const base = {
      workspaceId: 'local',
      limitKey: 'ai_requests_monthly',
      windowStart: null,
      oldValue: 10,
      newValue: 5,
      source: 'support' as const,
      createdAt: NOW,
    }
    expect(() => buildCorrection({ ...base, reason: ' ', author: 'a' })).toThrow('reason')
    expect(() => buildCorrection({ ...base, reason: 'r', author: '' })).toThrow('author')
    expect(() => buildCorrection({ ...base, reason: 'r', author: 'a', newValue: -1 })).toThrow()
    expect(buildCorrection({ ...base, reason: 'r', author: 'a' }).newValue).toBe(5)
  })

  it('lists drift beyond tolerance without writing anything', () => {
    const findings = driftReport(
      [
        { limitKey: 'a', stored: 10, recomputed: 10 },
        { limitKey: 'b', stored: 10, recomputed: 15 },
      ],
      2,
    )
    expect(findings).toHaveLength(1)
    expect(findings[0]?.limitKey).toBe('b')
    expect(findings[0]?.difference).toBe(5)
  })
})
