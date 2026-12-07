/**
 * Plans and usage (bundle 9 slice 9e, spec 15.2/15.3).
 *
 * The automations cap is read from the entitlement set this repo resolves, so the tests here read it
 * the way the route does rather than through a mocked module: the free plan's cap, the paid plan
 * saying in so many words that nothing is capped, a plan id this build does not know falling back to
 * free instead of to unlimited, and a limit key that is not in the set at all being unreadable - with
 * enabling refused while switching a rule off stays allowed.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  AUTOMATIONS_ENABLED_LIMIT_KEY,
  decideEnableForPlan,
  enableCapFromLimit,
} from '../../core/src/plans/automation-limit'
import {
  correctMeter,
  getEntitlementInputs,
  incrementMeter,
  initDb,
  listCorrections,
  readMeter,
  resolveWorkspaceEntitlements,
  saveEntitlementInputs,
  setDb,
  setLevelMeter,
  startTrial,
  type LearningHubDB,
} from '../src/index'
import { workspaces } from '../src/schema'

let db: LearningHubDB
const now = '2026-12-07T09:00:00.000Z'
const DAY = 86_400_000

const at = (offsetMs: number) => new Date(Date.parse(now) + offsetMs).toISOString()
const rule = (id: string, enabled: boolean) => ({ id, enabled, name: id, trigger: {} }) as never
const fiveOn = [1, 2, 3, 4, 5].map((n) => rule(`r${n}`, true))

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-plans-')), 'a.db') })
  setDb(db)
  db.insert(workspaces)
    .values(
      ['local', 'ws-1'].map((id) => ({
        id,
        name: id,
        slug: id,
        createdBy: 'actor-1',
        createdWith: {},
      })),
    )
    .run()
})

describe('the automations cap, read from the resolved set', () => {
  it('is the free plan cap for a workspace that never stored inputs', () => {
    const resolved = resolveWorkspaceEntitlements(now, { db, workspaceId: 'ws-cap-free' })
    expect(resolved.inputs.planId).toBe('free')
    expect(resolved.set.limits[AUTOMATIONS_ENABLED_LIMIT_KEY]).toBe(5)
    expect(enableCapFromLimit(resolved.set.limits[AUTOMATIONS_ENABLED_LIMIT_KEY])).toEqual({
      unreadable: false,
      cap: 5,
    })
  })

  it('refuses a sixth rule while switching one off is still allowed', () => {
    const resolved = resolveWorkspaceEntitlements(now, { db, workspaceId: 'ws-cap-free' })
    const read = enableCapFromLimit(resolved.set.limits[AUTOMATIONS_ENABLED_LIMIT_KEY])
    const refused = decideEnableForPlan(fiveOn, 'r6', read)
    expect(refused.allowed).toBe(false)
    expect(refused.allowed === false && refused.code).toBe('automation_limit')
    const off = decideEnableForPlan(fiveOn, 'r1', read)
    expect(off.allowed).toBe(true)
  })

  it('is no cap at all on the paid plan, which is the plan saying so', () => {
    saveEntitlementInputs(
      {
        workspaceId: 'ws-cap-paid',
        planId: 'paid',
        grants: [],
        restrictions: [],
        resolvedAt: now,
        source: 'billing',
      },
      { db },
    )
    const resolved = resolveWorkspaceEntitlements(now, { db, workspaceId: 'ws-cap-paid' })
    expect(resolved.set.limits[AUTOMATIONS_ENABLED_LIMIT_KEY]).toBe(Number.POSITIVE_INFINITY)
    const read = enableCapFromLimit(resolved.set.limits[AUTOMATIONS_ENABLED_LIMIT_KEY])
    expect(read).toEqual({ unreadable: false, cap: null })
    expect(decideEnableForPlan(fiveOn, 'r6', read).allowed).toBe(true)
  })

  it('falls back to the free cap, never to unlimited, for a plan id this build does not know', () => {
    saveEntitlementInputs(
      {
        workspaceId: 'ws-cap-unknown',
        planId: 'enterprise',
        grants: [],
        restrictions: [],
        resolvedAt: now,
        source: 'billing',
      },
      { db },
    )
    const resolved = resolveWorkspaceEntitlements(now, { db, workspaceId: 'ws-cap-unknown' })
    expect(resolved.set.plan).toBe('free')
    expect(resolved.set.limits[AUTOMATIONS_ENABLED_LIMIT_KEY]).toBe(5)
    expect(resolved.set.warnings.join(' ')).toContain('unknown plan id')
  })

  it('is unreadable for a key the set does not carry, so turning one on is refused and off is not', () => {
    const resolved = resolveWorkspaceEntitlements(now, { db, workspaceId: 'ws-cap-free' })
    const read = enableCapFromLimit(resolved.set.limits['automations_enabled_not_a_key'])
    expect(read).toEqual({ unreadable: true })
    const refused = decideEnableForPlan(fiveOn, 'r6', read)
    expect(refused.allowed).toBe(false)
    expect(refused.allowed === false && refused.code).toBe('limit_unreadable')
    expect(decideEnableForPlan(fiveOn, 'r1', read).allowed).toBe(true)
  })

  it('a grant raises the cap and a restriction puts it back down', () => {
    saveEntitlementInputs(
      {
        workspaceId: 'ws-cap-grant',
        planId: 'free',
        grants: [
          {
            key: AUTOMATIONS_ENABLED_LIMIT_KEY,
            value: 50,
            reason: 'beta',
            author: 'ops',
            expiresAt: at(DAY),
          },
        ],
        restrictions: [],
        resolvedAt: now,
        source: 'billing',
      },
      { db },
    )
    expect(
      resolveWorkspaceEntitlements(now, { db, workspaceId: 'ws-cap-grant' }).set.limits[
        AUTOMATIONS_ENABLED_LIMIT_KEY
      ],
    ).toBe(50)

    saveEntitlementInputs(
      {
        workspaceId: 'ws-cap-both',
        planId: 'free',
        grants: [
          {
            key: AUTOMATIONS_ENABLED_LIMIT_KEY,
            value: 50,
            reason: 'beta',
            author: 'ops',
            expiresAt: at(DAY),
          },
        ],
        restrictions: [
          { key: AUTOMATIONS_ENABLED_LIMIT_KEY, value: 5, reason: 'abuse', author: 'ops' },
        ],
        resolvedAt: now,
        source: 'billing',
      },
      { db },
    )
    expect(
      resolveWorkspaceEntitlements(now, { db, workspaceId: 'ws-cap-both' }).set.limits[
        AUTOMATIONS_ENABLED_LIMIT_KEY
      ],
    ).toBe(5)
  })
})

describe('which stored inputs a resolve reads', () => {
  const stored = (workspaceId: string, resolvedAt: string) =>
    saveEntitlementInputs(
      { workspaceId, planId: 'paid', grants: [], restrictions: [], resolvedAt, source: 'billing' },
      { db },
    )

  it('reuses a fresh resolve', () => {
    stored('ws-cache', at(-60_000))
    const resolved = resolveWorkspaceEntitlements(now, { db, workspaceId: 'ws-cache' })
    expect(resolved.source).toBe('fresh')
    expect(resolved.set.plan).toBe('paid')
  })

  it('re-resolves a stale one when billing answers', () => {
    stored('ws-stale', at(-2 * 3_600_000))
    const resolved = resolveWorkspaceEntitlements(now, { db, workspaceId: 'ws-stale' })
    expect(resolved.source).toBe('cached')
    expect(resolved.set.plan).toBe('paid')
  })

  it('keeps the paid set inside the grace period when billing does not answer', () => {
    stored('ws-grace', at(-2 * DAY))
    const resolved = resolveWorkspaceEntitlements(now, {
      db,
      workspaceId: 'ws-grace',
      billingReachable: false,
    })
    expect(resolved.source).toBe('grace')
    expect(resolved.set.plan).toBe('paid')
  })

  it('falls back to free past the grace period, and says why', () => {
    stored('ws-fallback', at(-30 * DAY))
    const resolved = resolveWorkspaceEntitlements(now, {
      db,
      workspaceId: 'ws-fallback',
      billingReachable: false,
    })
    expect(resolved.source).toBe('fallback-free')
    expect(resolved.set.plan).toBe('free')
    expect(resolved.set.limits[AUTOMATIONS_ENABLED_LIMIT_KEY]).toBe(5)
    expect(resolved.set.warnings.join(' ')).toContain('billing unreachable')
  })

  it('never falls back to free while billing answers', () => {
    stored('ws-old-reachable', at(-30 * DAY))
    const resolved = resolveWorkspaceEntitlements(now, { db, workspaceId: 'ws-old-reachable' })
    expect(resolved.source).toBe('cached')
    expect(resolved.set.plan).toBe('paid')
  })

  it('answers the free-plan defaults for a workspace with no row', () => {
    const inputs = getEntitlementInputs('ws-no-row', { db })
    expect(inputs.planId).toBe('free')
    expect(inputs.source).toBe('local-default')
    expect(inputs.hadTrial).toBe(false)
    expect(inputs.resolvedAt).toBeNull()
  })
})

describe('the trial', () => {
  it('starts once, records that it happened and moves the source', () => {
    const started = startTrial({ now, requestedBy: 'learner-1' }, { db, workspaceId: 'ws-trial' })
    expect(started.ok).toBe(true)
    expect(started.grants?.length).toBe(3)
    expect(started.grants?.every((grant) => grant.reason === 'trial started')).toBe(true)
    expect(started.grants?.every((grant) => grant.author === 'learner-1')).toBe(true)
    const inputs = getEntitlementInputs('ws-trial', { db })
    expect(inputs.hadTrial).toBe(true)
    expect(inputs.source).toBe('trial')
    expect(inputs.resolvedAt).toBe(now)
  })

  it('refuses a second one and says which rule refused it', () => {
    const again = startTrial({ now, requestedBy: 'learner-1' }, { db, workspaceId: 'ws-trial' })
    expect(again.ok).toBe(false)
    expect(again.reason).toContain('already had a trial')
  })

  it('allows a second one only through a support override, and keeps the reason', () => {
    const override = startTrial(
      {
        now,
        requestedBy: 'learner-1',
        supportOverride: { author: 'support', reason: 'billing mistake' },
      },
      { db, workspaceId: 'ws-trial' },
    )
    expect(override.ok).toBe(true)
    expect(override.grants?.map((grant) => grant.key)).toEqual([
      'hosted_ai',
      'hosted_publish',
      'hosted_sync',
    ])
    expect(override.grants?.every((grant) => grant.reason.includes('billing mistake'))).toBe(true)
    expect(override.grants?.every((grant) => grant.author === 'support')).toBe(true)
  })
})

describe('meters', () => {
  const event = (by?: number, over: Record<string, unknown> = {}) => ({
    workspaceId: 'ws-meter',
    limitKey: 'automation_runs_monthly',
    windowStart: '2026-12-01T00:00:00.000Z',
    windowEnd: '2027-01-01T00:00:00.000Z',
    unit: 'requests',
    ...over,
    ...(by === undefined ? {} : { by }),
  })

  it('adds to an event meter and answers the new value', () => {
    expect(incrementMeter(event(), { db }).value).toBe(1)
    expect(incrementMeter(event(2), { db }).value).toBe(3)
    expect(readMeter(event(), { db })?.value).toBe(3)
  })

  it('refuses an increment that is not a positive amount', () => {
    expect(() => incrementMeter(event(0), { db })).toThrow()
    expect(() => incrementMeter(event(-1), { db })).toThrow()
    expect(readMeter(event(), { db })?.value).toBe(3)
  })

  it('keeps each window and each member apart', () => {
    incrementMeter(event(undefined, { windowStart: '2027-01-01T00:00:00.000Z' }), { db })
    expect(
      readMeter(event(undefined, { windowStart: '2027-01-01T00:00:00.000Z' }), { db })?.value,
    ).toBe(1)
    incrementMeter(event(undefined, { memberId: 'learner-2' }), { db })
    expect(readMeter(event(undefined, { memberId: 'learner-2' }), { db })?.value).toBe(1)
    expect(readMeter(event(), { db })?.value).toBe(3)
  })

  it('sets a level meter absolutely, including downwards', () => {
    const seats = {
      workspaceId: 'ws-meter',
      limitKey: 'seats',
      windowStart: '2026-12-01T00:00:00.000Z',
      windowEnd: null,
      unit: 'count',
    }
    expect(setLevelMeter({ ...seats, value: 100 }, { db }).value).toBe(100)
    expect(setLevelMeter({ ...seats, value: 40 }, { db }).value).toBe(40)
    expect(readMeter(seats, { db })?.value).toBe(40)
  })

  it('refuses a level meter below zero', () => {
    expect(() =>
      setLevelMeter(
        {
          workspaceId: 'ws-meter',
          limitKey: 'seats',
          windowStart: '2026-12-01T00:00:00.000Z',
          windowEnd: null,
          unit: 'count',
          value: -1,
        },
        { db },
      ),
    ).toThrow()
  })

  it('answers null for a meter that was never recorded', () => {
    expect(
      readMeter({ workspaceId: 'ws-meter', limitKey: 'never', windowStart: 'x' }, { db }),
    ).toBeNull()
  })
})

describe('correcting a meter', () => {
  const correction = (newValue: number, createdAt: string) => ({
    workspaceId: 'ws-meter',
    limitKey: 'automation_runs_monthly',
    windowStart: '2026-12-01T00:00:00.000Z',
    newValue,
    reason: 'double counted',
    author: 'ops',
    source: 'support' as const,
    createdAt,
  })

  it('records what the owner saw before the change and writes the new value', () => {
    const record = correctMeter(correction(1, at(1000)), { db })
    expect(record.oldValue).toBe(3)
    expect(record.newValue).toBe(1)
    expect(
      readMeter(
        {
          workspaceId: 'ws-meter',
          limitKey: 'automation_runs_monthly',
          windowStart: '2026-12-01T00:00:00.000Z',
        },
        { db },
      )?.value,
    ).toBe(1)
  })

  it('is the only way down, and every correction is kept, newest first', () => {
    correctMeter(correction(0, at(2000)), { db })
    const rows = listCorrections('ws-meter', 'automation_runs_monthly', { db })
    expect(rows.map((row) => row.newValue)).toEqual([0, 1])
    expect(rows[0].oldValue).toBe(1)
  })

  it('filters by limit key and leaves another key out', () => {
    expect(listCorrections('ws-meter', 'seats', { db })).toEqual([])
  })
})
