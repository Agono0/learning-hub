/**
 * Release metadata (spec 22/03 REL-405, REL-407, REL-408; 22/07 REL-801,
 * REL-802, REL-803, REL-804, REL-806, REL-808).
 */
import { describe, expect, it } from 'vitest'
import {
  androidVersionCode,
  artefactName,
  assertBuildNumber,
  buildIdentity,
  compareVersions,
  formatVersion,
  isNewer,
  nextBuildNumber,
  parseVersion,
} from '../src/release/version'
import {
  CHANNEL_MATRIX,
  betaGuard,
  channelAllows,
  channelDenials,
  maySelfUpdate,
} from '../src/release/channel'
import {
  isInRollout,
  rolloutBucket,
  shouldHalt,
  stageAt,
  validateRolloutPlan,
  type RolloutPlan,
} from '../src/release/rollout'
import { checkVersionSupport, MIN_SUPPORTED } from '../src/release/min-version'
import { buildReleaseNotes, checkReleaseNotes } from '../src/release/notes'
import { evaluateStoreSubmission, STORE_CHECKLIST } from '../src/release/store-checklist'

describe('versions (REL-405, REL-803)', () => {
  it('parses and formats a plain semantic version', () => {
    expect(parseVersion('1.4.2')).toEqual({ major: 1, minor: 4, patch: 2 })
    expect(formatVersion({ major: 0, minor: 10, patch: 3 })).toBe('0.10.3')
  })

  it('refuses a pre-release suffix, because the build number carries it', () => {
    expect(() => parseVersion('1.4.2-beta.1')).toThrow()
    expect(() => parseVersion('v1.4.2')).toThrow()
  })

  it('orders numerically, not lexically', () => {
    expect(compareVersions('1.10.0', '1.9.9')).toBe(1)
    expect(compareVersions('1.4.2', '1.4.2')).toBe(0)
    expect(compareVersions('0.9.0', '1.0.0')).toBe(-1)
    expect(isNewer('2.0.0', '1.99.99')).toBe(true)
  })

  it('moves the build number forward only', () => {
    expect(nextBuildNumber(41)).toBe(42)
    expect(nextBuildNumber(41, 10)).toBe(51)
    expect(() => nextBuildNumber(-1)).toThrow()
    expect(() => nextBuildNumber(41, 0)).toThrow()
    expect(() => assertBuildNumber(42, 42)).toThrow()
    expect(() => assertBuildNumber(42, 41)).toThrow()
    expect(() => assertBuildNumber(42, 43)).not.toThrow()
  })

  it('derives an Android version code that sorts with the version and build', () => {
    const older = androidVersionCode('1.4.2', 41)
    const newer = androidVersionCode('1.4.2', 42)
    const nextMinor = androidVersionCode('1.5.0', 1)
    expect(older).toBeLessThan(newer)
    expect(newer).toBeLessThan(nextMinor)
    expect(Number.isInteger(older)).toBe(true)
    expect(() => androidVersionCode('100.0.0', 1)).toThrow()
    expect(() => androidVersionCode('1.0.0', 1000)).toThrow()
  })

  it('names a build so a report cannot be mistaken for another channel', () => {
    expect(buildIdentity({ version: '1.4.2', build: 412, channel: 'beta' })).toBe(
      '1.4.2 (412) beta',
    )
    expect(artefactName({ version: '1.4.2', build: 412, channel: 'beta' }, 'apk')).toBe(
      'learning-hub-1.4.2-412-beta.apk',
    )
  })
})

describe('channels (REL-801, REL-808)', () => {
  it('turns the in-app updater off for a store build', () => {
    expect(maySelfUpdate('store')).toBe(false)
    expect(maySelfUpdate('prod')).toBe(true)
    expect(maySelfUpdate('beta')).toBe(true)
    expect(maySelfUpdate('dev')).toBe(false)
  })

  it('gives every channel a declared capability list', () => {
    for (const channel of ['dev', 'beta', 'store', 'prod'] as const) {
      expect(Array.isArray(CHANNEL_MATRIX[channel])).toBe(true)
    }
    expect(channelAllows('store', 'store-submission')).toBe(true)
    expect(channelAllows('prod', 'store-submission')).toBe(false)
    expect(channelDenials('store')).toContain('self-update')
  })

  it('refuses a beta build the irreversible actions, with a reason', () => {
    for (const action of [
      'destructive-migration-without-backup',
      'charge-a-user',
      'publish-a-material',
      'delete-an-account',
    ] as const) {
      const verdict = betaGuard(action)
      expect(verdict.allowed).toBe(false)
      expect(verdict.reason).toContain('beta build may not')
    }
  })
})

describe('staged rollout (REL-804)', () => {
  const plan: RolloutPlan = {
    key: 'release.1-5-0',
    stages: [
      { percent: 5, hours: 24 },
      { percent: 25, hours: 24 },
      { percent: 100, hours: 1 },
    ],
    haltBelowCrashFreeRatio: 0.99,
  }

  it('validates increasing stages that end at 100', () => {
    expect(validateRolloutPlan(plan)).toEqual([])
    expect(
      validateRolloutPlan({
        ...plan,
        stages: [
          { percent: 50, hours: 2 },
          { percent: 25, hours: 2 },
        ],
      }),
    ).not.toEqual([])
    expect(validateRolloutPlan({ ...plan, stages: [{ percent: 50, hours: 2 }] })).not.toEqual([])
  })

  it('buckets an install deterministically and widens monotonically', () => {
    const ids = Array.from({ length: 200 }, (_, i) => `install-${i}`)
    for (const id of ids.slice(0, 20)) {
      expect(rolloutBucket(id, plan.key)).toBe(rolloutBucket(id, plan.key))
      expect(rolloutBucket(id, plan.key)).toBeGreaterThanOrEqual(0)
      expect(rolloutBucket(id, plan.key)).toBeLessThan(100)
    }
    for (const id of ids) {
      if (isInRollout(id, plan.key, 5)) expect(isInRollout(id, plan.key, 25)).toBe(true)
    }
    expect(isInRollout('anything', plan.key, 0)).toBe(false)
    expect(isInRollout('anything', plan.key, 100)).toBe(true)
  })

  it('puts roughly the asked-for share of installs in the first stage', () => {
    const ids = Array.from({ length: 2000 }, (_, i) => `install-${i}`)
    const inside = ids.filter((id) => isInRollout(id, plan.key, 25)).length
    expect(inside / ids.length).toBeGreaterThan(0.18)
    expect(inside / ids.length).toBeLessThan(0.32)
  })

  it('halts only on enough evidence and a low crash-free ratio', () => {
    expect(shouldHalt(plan, { sessions: 10, crashedSessions: 5 }).halt).toBe(false)
    expect(shouldHalt(plan, { sessions: 1000, crashedSessions: 5 }).halt).toBe(false)
    const halt = shouldHalt(plan, { sessions: 1000, crashedSessions: 50 })
    expect(halt.halt).toBe(true)
    expect(halt.reason).toBe('crash-free-ratio-below-floor')
  })

  it('moves to the next stage as hours pass', () => {
    expect(stageAt(plan, 1).stage.percent).toBe(5)
    expect(stageAt(plan, 25).stage.percent).toBe(25)
    expect(stageAt(plan, 49).nextStageAtHours).toBeNull()
  })
})

describe('minimum supported version (REL-806)', () => {
  it('states a floor and an update channel for every platform it supports', () => {
    for (const rule of MIN_SUPPORTED) {
      expect(rule.minimum).toMatch(/^\d+\.\d+\.\d+$/)
      expect(rule.reason.length).toBeGreaterThan(10)
    }
  })

  it('tells an old build it is unsupported and where to update', () => {
    const verdict = checkVersionSupport('android', '0.0.1', '1.0.0')
    expect(verdict.state).toBe('unsupported')
    expect(verdict.targetVersion).toBe('1.0.0')
    expect(verdict.messageKey).toBe('version.unsupported')
  })

  it('offers an update without blocking a supported build', () => {
    expect(checkVersionSupport('windows', '0.1.0', '0.2.0').state).toBe('update-available')
    expect(checkVersionSupport('windows', '0.2.0', '0.2.0').state).toBe('supported')
  })

  it('reports an unknown platform as unknown instead of guessing support', () => {
    expect(checkVersionSupport('toaster', '1.0.0').state).toBe('unknown-platform')
  })
})

describe('release notes (REL-408)', () => {
  it('refuses a note with no "Not done" section unless the gap list was reviewed', () => {
    expect(() =>
      buildReleaseNotes({
        version: '1.0.0',
        channel: 'prod',
        added: [],
        fixed: [],
        notDone: [],
        notDoneReviewed: false,
      }),
    ).toThrow(/Not done/)
    const note = buildReleaseNotes({
      version: '1.0.0',
      channel: 'prod',
      added: ['Leagues'],
      fixed: ['A crash on resume'],
      notDone: [],
      notDoneReviewed: true,
    })
    expect(note).toContain('## Not done')
    expect(note).toContain('Nothing known')
  })

  it('lists the gaps it was given', () => {
    const note = buildReleaseNotes({
      version: '1.5.0',
      channel: 'beta',
      added: ['Staged rollout'],
      fixed: [],
      notDone: ['iOS build'],
      notDoneReviewed: true,
    })
    expect(note).toContain('- iOS build')
    expect(checkReleaseNotes(note)).toEqual({ ok: true, missingSections: [] })
  })

  it('checks an existing note and names what it lacks', () => {
    expect(checkReleaseNotes('# 1.0.0\n\n## Added\n\n- x\n').missingSections).toEqual([
      '## Fixed',
      '## Not done',
      '## Not done body',
    ])
  })
})

describe('store checklist (REL-802)', () => {
  it('lists blocking and non-blocking items, each with evidence to record', () => {
    expect(STORE_CHECKLIST.some((i) => i.blocking)).toBe(true)
    expect(STORE_CHECKLIST.some((i) => !i.blocking)).toBe(true)
    for (const item of STORE_CHECKLIST) expect(item.evidence.length).toBeGreaterThan(3)
  })

  it('is not ready while a blocking item has no evidence', () => {
    const verdict = evaluateStoreSubmission({})
    expect(verdict.ready).toBe(false)
    expect(verdict.missing.length).toBe(STORE_CHECKLIST.filter((i) => i.blocking).length)
    expect(verdict.warnings.length).toBe(STORE_CHECKLIST.filter((i) => !i.blocking).length)
  })

  it('treats an empty string as no evidence', () => {
    const evidence = Object.fromEntries(STORE_CHECKLIST.map((i) => [i.id, '  ']))
    expect(evaluateStoreSubmission(evidence).ready).toBe(false)
  })

  it('is ready when every blocking item has evidence', () => {
    const evidence = Object.fromEntries(
      STORE_CHECKLIST.filter((i) => i.blocking).map((i) => [i.id, 'recorded']),
    )
    const verdict = evaluateStoreSubmission(evidence)
    expect(verdict.ready).toBe(true)
    expect(verdict.warnings.length).toBeGreaterThan(0)
  })
})
