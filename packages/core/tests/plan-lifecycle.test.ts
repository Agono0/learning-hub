/**
 * Plan lifecycle core tests (bundle 9 slice 9f): LIM-001..003 (15.10),
 * DGL-001..003 (15.15), LMT-001/002 (15.24).
 */
import { describe, expect, it } from 'vitest'
import {
  UNLIMITED,
  affectedWorkspaces,
  buildNotice,
  changeKeyOf,
  closeOpenVersion,
  computeGrandfatherGrants,
  decideNoticeSend,
  grandfatherState,
  isLowering,
  noticeVisibleFor,
  parseVersionRow,
  scheduledWithin,
  shouldNotify,
  validateVersionInput,
  valueInForceAt,
  versionInForceAt,
  type LimitVersion,
} from '../src/plans'
import {
  OVER_LIMIT_CLEAR_WINDOW_SECONDS,
  buildClearEvent,
  buildDowngradePreview,
  computeOverLimitAreas,
  decideOverLimitWrite,
  overLimitClears,
  usageChangedSincePreview,
  waysOut,
} from '../src/entitlements'
import { resolveEntitlements } from '../src/plans'
import { decideWarnings, warningSentence, warningVisibleFor } from '../src/usage'

const NOW = '2026-11-29T05:00:00.000Z'

const row = (over: Partial<LimitVersion> = {}): LimitVersion => ({
  limitKey: 'ai_requests_monthly',
  value: 100,
  unit: 'requests',
  effectiveFrom: '2026-01-01T00:00:00.000Z',
  effectiveTo: null,
  note: 'seed',
  ...over,
})

describe('limit versions (LIM-001)', () => {
  it('answers "what was the limit on this date" for three dates around a change', () => {
    const rows = closeOpenVersion([
      row(),
      row({ value: 50, effectiveFrom: '2026-06-01T00:00:00.000Z', note: 'lowered' }),
    ])
    expect(valueInForceAt(rows, '2026-03-01T00:00:00.000Z')).toBe(100)
    expect(valueInForceAt(rows, '2026-06-01T00:00:00.000Z')).toBe(50) // boundary: new value
    expect(valueInForceAt(rows, '2026-09-01T00:00:00.000Z')).toBe(50)
    // Before the first version there is no answer; the caller falls back to the seed.
    expect(valueInForceAt(rows, '2025-01-01T00:00:00.000Z')).toBeNull()
    // The version row carries its note for the refusal explanation (rule 2).
    expect(versionInForceAt(rows, '2026-09-01T00:00:00.000Z')?.note).toBe('lowered')
  })

  it('refuses a change with no effective date at write time (rule 10)', () => {
    expect(() => validateVersionInput(row({ effectiveFrom: '' }), 'requests')).toThrow(
      'effective date',
    )
    expect(() => validateVersionInput(row({ effectiveFrom: 'soon' }), 'requests')).toThrow()
  })

  it('refuses a unit change: that is a new limit key (rule 5)', () => {
    expect(() => validateVersionInput(row({ unit: 'bytes' }), 'requests')).toThrow('new limit key')
  })

  it('does not let a scheduled change apply early inside a clock offset (rule 6)', () => {
    const rows = [row(), row({ value: 50, effectiveFrom: '2026-11-29T05:02:00.000Z' })]
    expect(valueInForceAt(rows, NOW)).toBe(100)
    const upcoming = scheduledWithin(rows, NOW, 300)
    expect(upcoming).toHaveLength(1)
    expect(upcoming[0]?.value).toBe(50)
  })

  it('serializes and parses the unlimited sentinel safely', () => {
    const parsed = parseVersionRow({ ...row(), value: 'unlimited' })
    expect(parsed.value).toBe(UNLIMITED)
    expect(() => parseVersionRow({ ...row(), value: -1 })).toThrow()
  })
})

describe('grandfathering (LIM-002)', () => {
  const computation = {
    limitKey: 'published_pages',
    oldValue: 500 as const,
    newValue: 100 as const,
    effectiveDate: '2026-06-01T00:00:00.000Z',
    endDate: '2026-09-01T00:00:00.000Z',
    author: 'ops',
  }

  it('grandfathers only workspaces over the new limit on the effective date', () => {
    const grants = computeGrandfatherGrants(computation, [
      { workspaceId: 'under', usageAtEffectiveDate: 80 },
      { workspaceId: 'over', usageAtEffectiveDate: 300 },
      { workspaceId: 'at', usageAtEffectiveDate: 100 },
    ])
    expect(grants.map((grant) => grant.workspaceId)).toEqual(['over'])
    // Held at the OLD ceiling, not unlimited (rule 3), until the stated date.
    expect(grants[0]?.value).toBe(500)
    expect(grants[0]?.expiresAt).toBe(computation.endDate)
    // The computation travels with the grant (rule 8).
    expect(grants[0]?.reason).toContain('300')
  })

  it('grandfathers nobody on a raise (rule 10), and never deletes at the end date', () => {
    expect(
      computeGrandfatherGrants({ ...computation, oldValue: 100, newValue: 500 }, [
        { workspaceId: 'a', usageAtEffectiveDate: 400 },
      ]),
    ).toEqual([])
    const grant = computeGrandfatherGrants(computation, [
      { workspaceId: 'over', usageAtEffectiveDate: 300 },
    ])[0]!
    // During the period: held. After it, still over: read-only for the kind (rule 4).
    expect(grandfatherState(grant, 300, 100, '2026-07-01T00:00:00.000Z').kind).toBe('held')
    const ended = grandfatherState(grant, 300, 100, '2026-10-01T00:00:00.000Z')
    expect(ended.kind).toBe('ended-over')
    // Deleting content unblocks it (rule 5).
    expect(grandfatherState(grant, 90, 100, '2026-10-01T00:00:00.000Z').kind).toBe('ended-under')
  })

  it('requires a stated end date after the effective date', () => {
    expect(() => computeGrandfatherGrants({ ...computation, endDate: '' }, [])).toThrow('end date')
    expect(() =>
      computeGrandfatherGrants({ ...computation, endDate: '2026-05-01T00:00:00.000Z' }, []),
    ).toThrow('after the effective date')
  })

  it('detects lowerings across the sentinel', () => {
    expect(isLowering(UNLIMITED, 100)).toBe(true)
    expect(isLowering(100, UNLIMITED)).toBe(false)
    expect(isLowering(100, 100)).toBe(false)
  })
})

describe('limit-change notices (LIM-003)', () => {
  it('names the change, both values, the date and the action (rule 1)', () => {
    const notice = buildNotice({
      limitKey: 'published_pages',
      oldValue: 500,
      newValue: 100,
      effectiveDate: '2026-06-01',
      cause: 'scheduled',
    })
    expect(notice.body).toContain('500')
    expect(notice.body).toContain('100')
    expect(notice.body).toContain('2026-06-01')
    expect(notice.meterHref).toContain('published_pages')
    // No scare language, no countdown (rule 6).
    expect(notice.body.toLowerCase()).not.toContain('act now')
    expect(notice.body.toLowerCase()).not.toContain('days left')
  })

  it('notifies only affected workspaces (rule 3), raises stay quiet by default (rule 10)', () => {
    const affected = affectedWorkspaces({
      newValue: 100,
      nearShare: 0.8,
      usageByWorkspace: { over: 300, near: 85, under: 10 },
    })
    expect(affected).toEqual(['near', 'over'])
    expect(shouldNotify({ oldValue: 500, newValue: 100 })).toBe(true)
    expect(shouldNotify({ oldValue: 100, newValue: 500 })).toBe(false)
    expect(shouldNotify({ oldValue: 100, newValue: 500, notifyOnRaise: true })).toBe(true)
    expect(shouldNotify({ oldValue: 100, newValue: UNLIMITED, notifyOnRaise: true })).toBe(false)
  })

  it('resends only when the date changed, and says so (rule 5)', () => {
    expect(decideNoticeSend({ sentDates: [], effectiveDate: '2026-06-01' })).toEqual({
      send: true,
      cause: 'scheduled',
    })
    expect(decideNoticeSend({ sentDates: ['2026-06-01'], effectiveDate: '2026-06-01' }).send).toBe(
      false,
    )
    expect(decideNoticeSend({ sentDates: ['2026-06-01'], effectiveDate: '2026-07-01' })).toEqual({
      send: true,
      cause: 'date-changed',
    })
  })

  it('remembers dismissal per admin (rule 2)', () => {
    const notice = buildNotice({
      limitKey: 'k',
      oldValue: 5,
      newValue: 1,
      effectiveDate: '2026-06-01',
      cause: 'scheduled',
    })
    const dismissal = {
      workspaceId: 'local',
      adminId: 'admin-1',
      changeKey: changeKeyOf('k', '2026-06-01'),
      dismissedAt: NOW,
    }
    expect(noticeVisibleFor(notice, [dismissal], 'admin-1')).toBe(false)
    expect(noticeVisibleFor(notice, [dismissal], 'admin-2')).toBe(true)
  })
})

describe('over-limit state (DGL-001)', () => {
  const free = resolveEntitlements({ planId: 'free', now: NOW })

  it('is computed per area from the same table the refusals use (rules 1, 8)', () => {
    const areas = computeOverLimitAreas(free, {
      ai_requests_monthly: 150,
      workspace_seats: 1,
    })
    expect(areas.map((area) => area.limitKey)).toEqual(['ai_requests_monthly'])
    expect(areas[0]?.difference).toBe(50)
  })

  it('keeps reads, deletes, published items and non-growing edits working (rules 2, 5, 6)', () => {
    const area = computeOverLimitAreas(free, { ai_requests_monthly: 150 })[0]!
    expect(decideOverLimitWrite(area, { grows: false }).allowed).toBe(true)
    expect(decideOverLimitWrite(area, { grows: true, isDelete: true }).allowed).toBe(true)
    expect(decideOverLimitWrite(area, { grows: true, isExistingPublished: true }).allowed).toBe(
      true,
    )
    const refused = decideOverLimitWrite(area, { grows: true })
    expect(refused.allowed).toBe(false)
    expect(refused.reason).toBe('limit_exceeded')
    expect(refused.wayOut).toContain('50')
  })

  it('clears on its own when usage is back under, at once on an upgrade (DGL-003 rules 4, 6)', () => {
    const areas = computeOverLimitAreas(free, { ai_requests_monthly: 150 })
    expect(overLimitClears(areas, { planChanged: false })).toBe(false)
    expect(overLimitClears([], { planChanged: false })).toBe(true)
    expect(overLimitClears(areas, { planChanged: true })).toBe(true)
    expect(OVER_LIMIT_CLEAR_WINDOW_SECONDS).toBeGreaterThan(0)
    const event = buildClearEvent('local', { ai_requests_monthly: 90 }, NOW)
    expect(event.usageByLimit['ai_requests_monthly']).toBe(90)
  })

  it('lists the ways out in the user-serving order (DGL-003 rule 1)', () => {
    const area = computeOverLimitAreas(free, { ai_requests_monthly: 150 })[0]!
    const ways = waysOut(area, { archiveCounts: false })
    expect(ways.map((way) => way.id)).toEqual(['remove', 'export-then-delete', 'upgrade'])
    expect(ways[0]?.sentence).toContain('archiving does not free')
  })
})

describe('downgrade preview (DGL-002)', () => {
  it('lists constrained areas in the stated order with units and differences', () => {
    const preview = buildDowngradePreview({
      fromPlan: 'paid',
      toPlan: 'free',
      usageByLimit: {
        workspace_seats: 3,
        hosted_storage_bytes: 200_000_000,
        published_pages: 100,
      },
      effective: { at: '2026-12-01T00:00:00.000Z', periodLabel: 'period end' },
      now: NOW,
    })
    expect(preview.constrained.map((area) => area.limitKey)).toEqual([
      'workspace_seats',
      'hosted_storage_bytes',
      'published_pages',
    ])
    expect(preview.stops.length).toBe(3)
    expect(preview.stays.join(' ')).toContain('Deletion keeps working')
    expect(preview.confirm.ownerOnly).toBe(true)
    expect(preview.effective.periodLabel).toBe('period end')
  })

  it('detects usage that moved between preview and confirm (rule 6)', () => {
    const preview = buildDowngradePreview({
      fromPlan: 'paid',
      toPlan: 'free',
      usageByLimit: { workspace_seats: 3 },
      effective: { at: '2026-12-01T00:00:00.000Z', periodLabel: 'period end' },
      now: NOW,
    })
    expect(usageChangedSincePreview(preview, { workspace_seats: 3 })).toBe(false)
    expect(usageChangedSincePreview(preview, { workspace_seats: 4 })).toBe(true)
  })
})

describe('approaching warnings (LMT-001/002)', () => {
  it('fires once at a threshold, only the higher on a double crossing (rules 1, 3)', () => {
    const decision = decideWarnings({
      limitKey: 'ai_requests_monthly',
      usage: 105,
      limitValue: 100,
      alreadyFired: [],
    })
    expect(decision.fire?.threshold.share).toBe(1)
    expect(decision.fire?.usage).toBe(105)
    const second = decideWarnings({
      limitKey: 'ai_requests_monthly',
      usage: 110,
      limitValue: 100,
      alreadyFired: [1],
    })
    expect(second.fire).toBeNull()
  })

  it('resets a threshold when usage drops back below it (rule 4)', () => {
    const decision = decideWarnings({
      limitKey: 'ai_requests_monthly',
      usage: 50,
      limitValue: 100,
      alreadyFired: [0.8],
    })
    expect(decision.resetShares).toEqual([0.8])
    const refire = decideWarnings({
      limitKey: 'ai_requests_monthly',
      usage: 85,
      limitValue: 100,
      alreadyFired: [],
    })
    expect(refire.fire?.threshold.share).toBe(0.8)
  })

  it('never warns on an unlimited limit (rule 3)', () => {
    const decision = decideWarnings({
      limitKey: 'published_pages',
      usage: 10_000,
      limitValue: UNLIMITED,
      alreadyFired: [],
    })
    expect(decision.fire).toBeNull()
  })

  it('builds the sentence once with limit, count, limit and share (rule 5)', () => {
    const sentence = warningSentence('ai_requests_monthly', 80, 100, 0.8)
    expect(sentence).toContain('80 of 100')
    expect(sentence).toContain('80%')
  })

  it('hides a dismissed threshold but shows a higher one; the wall is not a banner', () => {
    const fire = {
      limitKey: 'ai_requests_monthly',
      threshold: { share: 0.8 },
      usage: 80,
      limit: 100,
      sentence: 's',
    }
    const dismissal = {
      workspaceId: 'local',
      memberId: 'm1',
      limitKey: 'ai_requests_monthly',
      share: 0.8,
      cycle: 'c',
      dismissedAt: NOW,
    }
    expect(warningVisibleFor(fire, [dismissal], 'm1', 'c')).toBe(false)
    expect(warningVisibleFor({ ...fire, threshold: { share: 0.9 } }, [dismissal], 'm1', 'c')).toBe(
      true,
    )
    expect(warningVisibleFor({ ...fire, threshold: { share: 1 } }, [], 'm1', 'c')).toBe(false)
  })
})
