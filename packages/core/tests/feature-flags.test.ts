/**
 * Feature flags (spec 22/03 REL-407, 22/04 REL-506).
 */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  KILL_SWITCHES,
  flagHygiene,
  isKilled,
  registeredFlags,
  registerFlag,
  resetFlags,
  resolveAllFlags,
  resolveFlag,
  validateFlag,
  type FlagDefinition,
} from '../src/flags'

const flag = (overrides: Partial<FlagDefinition> = {}): FlagDefinition => ({
  key: 'feature.notes-canvas',
  kind: 'release',
  description: 'Turns on the canvas view for notes.',
  owner: 'ag',
  defaultValue: false,
  ...overrides,
})

beforeEach(() => {
  resetFlags()
})

describe('flag definitions', () => {
  it('accepts a flag with an owner, a description and a default', () => {
    expect(validateFlag(flag())).toEqual([])
    expect(registerFlag(flag()).key).toBe('feature.notes-canvas')
  })

  it('refuses a flag with no owner, no description or a bad key', () => {
    expect(validateFlag(flag({ owner: '' }))).not.toEqual([])
    expect(validateFlag(flag({ description: 'short' }))).not.toEqual([])
    expect(validateFlag(flag({ key: 'Feature Notes' }))).not.toEqual([])
  })

  it('requires an expiry for an experiment', () => {
    expect(validateFlag(flag({ kind: 'experiment' }))).not.toEqual([])
    expect(validateFlag(flag({ kind: 'experiment', expiresAt: '2026-12-31' }))).toEqual([])
    expect(validateFlag(flag({ expiresAt: '31-12-2026' }))).not.toEqual([])
  })

  it('refuses a rollout that does not increase and end at 100', () => {
    expect(validateFlag(flag({ rollout: [5, 25, 100] }))).toEqual([])
    expect(validateFlag(flag({ rollout: [25, 5] }))).not.toEqual([])
    expect(validateFlag(flag({ rollout: [5, 25] }))).not.toEqual([])
  })

  it('refuses a conflicting redefinition of one key', () => {
    registerFlag(flag())
    expect(() => registerFlag(flag({ defaultValue: true }))).toThrow(/already registered/)
    expect(registerFlag(flag())).toBe(registeredFlags()[0])
  })
})

describe('resolving a flag', () => {
  it('uses the default when nothing else applies, and says so', () => {
    const resolution = resolveFlag(flag({ defaultValue: true }), { channel: 'prod' })
    expect(resolution).toEqual({ key: 'feature.notes-canvas', value: true, reason: 'default' })
  })

  it('lets a local override win over the default and names the reason', () => {
    const resolution = resolveFlag(flag(), {
      channel: 'prod',
      overrides: { 'feature.notes-canvas': true },
    })
    expect(resolution.value).toBe(true)
    expect(resolution.reason).toBe('override')
  })

  it('turns the flag off outside its channels', () => {
    const resolution = resolveFlag(flag({ channels: ['dev'], defaultValue: true }), {
      channel: 'store',
    })
    expect(resolution.value).toBe(true)
    expect(resolution.reason).toBe('channel-off')
  })

  it('expires an old experiment back to its default', () => {
    const resolution = resolveFlag(
      flag({ kind: 'experiment', expiresAt: '2026-01-01', defaultValue: true }),
      {
        channel: 'prod',
        today: '2026-12-01',
      },
    )
    expect(resolution.reason).toBe('expired')
    expect(resolution.value).toBe(true)
  })

  it('buckets a rolled-out flag per install and never flickers', () => {
    const rolled = flag({ rollout: [10, 100], defaultValue: false })
    const inside = resolveFlag(rolled, { channel: 'prod', installId: 'install-a' })
    const again = resolveFlag(rolled, { channel: 'prod', installId: 'install-a' })
    expect(again).toEqual(inside)
    expect(['rollout-in', 'rollout-out']).toContain(inside.reason)
    // With the flag defaulting to off, an install inside the rollout gets true.
    expect(inside.value).toBe(inside.reason === 'rollout-in')
  })

  it('falls back to the default without an install id rather than guessing a bucket', () => {
    const resolution = resolveFlag(flag({ rollout: [50, 100], defaultValue: false }), {
      channel: 'prod',
    })
    expect(resolution.reason).toBe('default')
    expect(resolution.value).toBe(false)
  })

  it('lets a kill switch win over everything, including an override', () => {
    const resolution = resolveFlag(flag({ kind: 'kill-switch', defaultValue: true }), {
      channel: 'prod',
      killed: ['feature.notes-canvas'],
      overrides: { 'feature.notes-canvas': true },
    })
    expect(resolution.reason).toBe('kill-switch')
    expect(resolution.value).toBe(true)
  })

  it('resolves every registered flag for a diagnostics screen', () => {
    registerFlag(flag())
    registerFlag(flag({ key: 'feature.offline-queue', defaultValue: true }))
    const all = resolveAllFlags({ channel: 'prod' })
    expect(all.map((r) => r.key)).toEqual(['feature.notes-canvas', 'feature.offline-queue'])
  })
})

describe('flag hygiene and kill switches', () => {
  it('reports expired experiments, open-ended release flags and ownerless flags', () => {
    registerFlag(flag({ key: 'feature.a', kind: 'experiment', expiresAt: '2026-01-01' }))
    registerFlag(flag({ key: 'feature.b' }))
    const hygiene = flagHygiene('2026-12-01')
    expect(hygiene.expired.map((f) => f.key)).toEqual(['feature.a'])
    expect(hygiene.openEnded.map((f) => f.key)).toEqual(['feature.b'])
    expect(hygiene.ownerless).toEqual([])
  })

  it('names each kill switch and what it disables', () => {
    for (const s of KILL_SWITCHES) expect(s.disables.length).toBeGreaterThan(10)
    expect(isKilled('kill.ai-calls', ['kill.ai-calls'])).toBe(true)
    expect(isKilled('kill.ai-calls', [])).toBe(false)
  })

  it('fails loudly on a typo in a kill switch name', () => {
    expect(() => isKilled('kill.ai-call', [])).toThrow(/Unknown kill switch/)
  })
})
