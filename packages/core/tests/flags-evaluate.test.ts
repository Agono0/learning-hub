import { describe, expect, it } from 'vitest'
import {
  FLAG_SNAPSHOT_INTERVAL_SECONDS,
  defineFlag,
  evaluateFlag,
  gatedSurface,
  rolloutBucket,
  rolloutPreview,
  type FlagDefinition,
} from '../src/flags/evaluate'

const flag = (over: Partial<FlagDefinition> = {}): FlagDefinition => ({
  name: 'new-export',
  gates: 'the new export screen',
  ownerId: 'u1',
  createdAt: '2026-05-01',
  surfaces: ['/settings/export'],
  rolloutPercent: 0,
  ...over,
})

describe('feature flags and rollouts (FFL-001 and FFL-002)', () => {
  it('refuses a flag without a name, an owner or a surface', () => {
    expect(
      defineFlag({
        name: ' ',
        gates: 'x',
        ownerId: 'u1',
        createdAt: '2026-05-01',
        surfaces: ['a'],
        rolloutPercent: 0,
      }).ok,
    ).toBe(false)
    expect(
      defineFlag({
        name: 'f',
        gates: 'x',
        ownerId: '',
        createdAt: '2026-05-01',
        surfaces: ['a'],
        rolloutPercent: 0,
      }).ok,
    ).toBe(false)
    expect(
      defineFlag({
        name: 'f',
        gates: 'x',
        ownerId: 'u1',
        createdAt: '2026-05-01',
        surfaces: [],
        rolloutPercent: 0,
      }).ok,
    ).toBe(false)
    expect(
      defineFlag({
        name: 'f',
        gates: 'x',
        ownerId: 'u1',
        createdAt: '2026-05-01',
        surfaces: ['a'],
        rolloutPercent: 101,
      }).ok,
    ).toBe(false)
  })

  it('hides the route, the affordance and the event when the flag is off', () => {
    const off = evaluateFlag({
      flagName: 'new-export',
      workspaceId: 'w1',
      store: { reachable: true, snapshot: { 'new-export': flag() } },
      lastGoodSnapshot: null,
    })
    expect(off.enabled).toBe(false)
    expect(gatedSurface({ enabled: off.enabled })).toEqual({
      route: false,
      affordance: false,
      event: false,
    })
    expect(FLAG_SNAPSHOT_INTERVAL_SECONDS).toBe(30)
  })

  it('falls back to the last snapshot when the store is unreachable, and treats a missing flag as off', () => {
    const outage = evaluateFlag({
      flagName: 'new-export',
      workspaceId: 'w1',
      store: { reachable: false, snapshot: {} },
      lastGoodSnapshot: { 'new-export': flag({ rolloutPercent: 100 }) },
    })
    expect(outage.enabled).toBe(true)
    expect(outage.source).toBe('last_good')
    const missing = evaluateFlag({
      flagName: 'gone',
      workspaceId: 'w1',
      store: { reachable: true, snapshot: {} },
      lastGoodSnapshot: null,
    })
    expect(missing.enabled).toBe(false)
    expect(missing.source).toBe('missing')
  })

  it('keeps a workspace in the rollout as the share rises', () => {
    const id = 'w_42'
    const bucket = rolloutBucket(id)
    expect(rolloutBucket(id)).toBe(bucket)
    const at10 = evaluateFlag({
      flagName: 'f',
      workspaceId: id,
      store: { reachable: true, snapshot: { f: flag({ rolloutPercent: 10 }) } },
      lastGoodSnapshot: null,
    })
    const at100 = evaluateFlag({
      flagName: 'f',
      workspaceId: id,
      store: { reachable: true, snapshot: { f: flag({ rolloutPercent: 100 }) } },
      lastGoodSnapshot: null,
    })
    expect(at100.enabled).toBe(true)
    if (at10.enabled) expect(at100.enabled).toBe(true)
  })

  it('shows the count that would gain the flag before the step', () => {
    const ids = Array.from({ length: 50 }, (_, i) => `w_${i}`)
    const preview = rolloutPreview({ workspaceIds: ids, fromPercent: 10, toPercent: 25 })
    expect(preview.total).toBe(50)
    expect(preview.gaining).toBeGreaterThanOrEqual(0)
    expect(preview.alreadyOn + preview.gaining).toBeLessThanOrEqual(50)
  })

  it('names the reason as a code and its facts, never a sentence', () => {
    const reasonOf = (input: Parameters<typeof evaluateFlag>[0]) => evaluateFlag(input).reason
    expect(
      reasonOf({
        flagName: 'f',
        workspaceId: 'w1',
        store: { reachable: false, snapshot: {} },
        lastGoodSnapshot: null,
      }),
    ).toEqual({ code: 'noSnapshot' })
    expect(
      reasonOf({
        flagName: 'gone',
        workspaceId: 'w1',
        store: { reachable: true, snapshot: {} },
        lastGoodSnapshot: null,
      }),
    ).toEqual({ code: 'notInSnapshot' })
    expect(
      reasonOf({
        flagName: 'f',
        workspaceId: 'w1',
        store: { reachable: true, snapshot: { f: flag({ rolloutPercent: 0 }) } },
        lastGoodSnapshot: null,
      }),
    ).toEqual({ code: 'offForEveryone' })
    expect(
      reasonOf({
        flagName: 'f',
        workspaceId: 'w1',
        store: { reachable: true, snapshot: { f: flag({ rolloutPercent: 100 }) } },
        lastGoodSnapshot: null,
      }),
    ).toEqual({ code: 'onForEveryone' })
    // The one answer that is about two numbers carries them, so the panel words it without parsing.
    expect(
      reasonOf({
        flagName: 'f',
        workspaceId: 'w_42',
        store: { reachable: true, snapshot: { f: flag({ rolloutPercent: 40 }) } },
        lastGoodSnapshot: null,
      }),
    ).toEqual({ code: 'rollout', bucket: rolloutBucket('w_42'), percent: 40 })
  })
})
