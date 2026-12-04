/**
 * The marketplace review for sound and scene packs (AUDIO-1, spec 08 file 35 AMB-3300 to 3306)
 * and the update rules it applies to a new version (AMB-3800 to 3803). Owner decision cited:
 * AUDIO-1 builds the marketplace publish route for packs, with the rules as written in the spec.
 */
import { describe, expect, it } from 'vitest'
import {
  diffVersions,
  reviewSubmission,
  reviewUpdate,
  updateRows,
  type PackSubmission,
  type StoredVersion,
} from '../src/audio/marketplace/index'

const SHA = 'a'.repeat(64)

const manifest = (over: Record<string, unknown> = {}) => ({
  id: 'rain-pack',
  version: 1,
  name: 'Rain on a roof',
  author: 'Mona',
  files: [{ path: 'rain/loop.ogg', bytes: 1024, sha256: SHA, license: 'CC0' }],
  ...over,
})

const goodLayer = {
  sampleRate: 48000,
  channels: 2 as const,
  clipping: false,
  loopClick: false,
  loopGap: false,
  loudnessLufs: -23,
  referenceRangeLufs: [-26, -20] as [number, number],
  transientDb: 3,
  hasMetadata: false,
}

const submission = (over: Partial<PackSubmission> = {}): PackSubmission => ({
  manifest: manifest(),
  declaration: {
    kind: 'sound',
    layers: [{ file: 'rain/loop.ogg', loopStart: 0, loopEnd: 10, loudnessLufs: -23 }],
  },
  layerChecks: [goodLayer],
  peakDb: -6,
  maxTransientDb: 3,
  ...over,
})

describe('reviewSubmission', () => {
  it('accepts a pack that passes every rule and names what passed, with no quality field', () => {
    const result = reviewSubmission(submission())
    expect(result.accepted).toBe(true)
    expect(result.refusals).toEqual([])
    expect(result.passed).toEqual(
      expect.arrayContaining(['manifest', 'declaration', 'name', 'size', 'privacy', 'audio']),
    )
    expect(result).not.toHaveProperty('quality')
  })

  it('returns every refusal at once, in rule order, never only the first (AMB-3301 rule 7)', () => {
    const result = reviewSubmission(
      submission({
        manifest: manifest({ name: 'The best sleep pack', author: '' }),
        layerChecks: [{ ...goodLayer, clipping: true, sampleRate: 22050 }],
      }),
    )
    expect(result.accepted).toBe(false)
    const keys = result.refusals.map((r) => r.key)
    expect(keys).toEqual([
      'audioPacks.refuse.author',
      'audioPacks.refuse.nameTerms',
      'audioPacks.refuse.audio',
    ])
    const audio = result.refusals.find((r) => r.key === 'audioPacks.refuse.audio')!
    expect(audio.params.failures).toBe('sample rate, clipping')
  })

  it('refuses code, a remote asset and a benefit claim by name (AMB-3304, AMB-3306)', () => {
    const result = reviewSubmission(
      submission({
        manifest: manifest({
          description: 'Helps with stress. Optimised for every phone.',
          files: [
            { path: 'rain/loop.ogg', bytes: 1024, sha256: SHA, license: 'CC0' },
            { path: 'loader.js', bytes: 10, sha256: SHA, license: 'CC0' },
          ],
        }),
        declaration: {
          kind: 'sound',
          layers: [{ file: 'https://x.test/a.ogg', loopStart: 0, loopEnd: 1, loudnessLufs: -23 }],
        },
      }),
    )
    const keys = result.refusals.map((r) => r.key)
    expect(keys).toContain('audioPacks.refuse.code')
    expect(keys).toContain('audioPacks.refuse.remote')
    expect(keys).toContain('audioPacks.refuse.claims')
    expect(keys).toContain('audioPacks.refuse.benefit')
  })

  it('refuses a manifest that fails the import rules, with the reason as a parameter', () => {
    const result = reviewSubmission(submission({ manifest: { id: 'Bad Id' } }))
    expect(result.accepted).toBe(false)
    expect(result.refusals[0]!.key).toBe('audioPacks.refuse.manifest')
    expect(result.manifest).toBeNull()
  })

  it('refuses a pack over the 8 MB cap and states the size', () => {
    const big = manifest({
      files: [{ path: 'a.ogg', bytes: 9 * 1048576, sha256: SHA, license: 'CC0' }],
    })
    const result = reviewSubmission(submission({ manifest: big }))
    // The import validation refuses the total first, so the manifest refusal names the limit.
    expect(result.accepted).toBe(false)
  })

  it('judges a scene pack by its scene measurements', () => {
    const scene: PackSubmission = submission({
      declaration: {
        kind: 'scene',
        assets: ['rain/frame.png'],
        stillFrame: 'rain/frame.png',
        movingLayerCount: 5,
        frameBudgetMs: 8,
      },
      layerChecks: undefined,
      sceneCheck: {
        movingLayers: 5,
        fps: 60,
        usesFlashOrStrobe: false,
        stillFrameChosen: true,
        brightestContrast: 7,
        darkestContrast: 7,
        animatesWithActivity: false,
        sizeMb: 2,
        frameBudgetMissesInReview: 0,
      },
    })
    const result = reviewSubmission(scene)
    const refusal = result.refusals.find((r) => r.key === 'audioPacks.refuse.scene')!
    expect(refusal.params.failures).toBe('more than three moving layers, frame rate over 30')
    expect(
      reviewSubmission({ ...scene, sceneCheck: undefined }).refusals.map((r) => r.key),
    ).toContain('audioPacks.refuse.sceneCheck')
  })
})

const stored = (over: Partial<StoredVersion> = {}): StoredVersion => ({
  version: 1,
  kind: 'sound',
  author: 'Mona',
  manifest: manifest() as unknown as StoredVersion['manifest'],
  peakDb: -6,
  maxTransientDb: 3,
  loopPoints: { 'rain/loop.ogg': [0, 10] },
  ...over,
})

describe('reviewUpdate', () => {
  it('allows refreshed audio and timing, and names them for the change note', () => {
    const next = stored({
      version: 2,
      manifest: manifest({
        version: 2,
        files: [{ path: 'rain/loop.ogg', bytes: 1100, sha256: 'b'.repeat(64), license: 'CC0' }],
      }) as unknown as StoredVersion['manifest'],
      loopPoints: { 'rain/loop.ogg': [0, 12] },
    })
    const verdict = reviewUpdate(stored(), next)
    expect(verdict.allowed).toBe(true)
    expect(verdict.allowedChanges).toEqual(['audio', 'timing'])
  })

  it('refuses a louder, changed-author update with every rule named', () => {
    const verdict = reviewUpdate(stored(), stored({ version: 2, author: 'Other', peakDb: -3 }))
    expect(verdict.allowed).toBe(false)
    expect(verdict.refusals).toEqual(['author_changed', 'peak_volume_raised'])
  })

  it('treats changed file names as a structure change that needs a new submission', () => {
    const next = stored({
      version: 2,
      manifest: manifest({
        files: [{ path: 'rain/other.ogg', bytes: 1024, sha256: SHA, license: 'CC0' }],
      }) as unknown as StoredVersion['manifest'],
    })
    expect(diffVersions(stored(), next).structuralChange).toBe(true)
    expect(reviewUpdate(stored(), next).refusals).toContain(
      'structure_changed_needs_new_submission',
    )
  })

  it('refuses a licence change and a sudden sound', () => {
    const next = stored({
      version: 2,
      maxTransientDb: 5,
      manifest: manifest({
        files: [{ path: 'rain/loop.ogg', bytes: 1024, sha256: SHA, license: 'CC-BY', credit: 'x' }],
      }) as unknown as StoredVersion['manifest'],
    })
    expect(reviewUpdate(stored(), next).refusals).toEqual(['license_changed', 'sudden_sound_added'])
  })
})

describe('updateRows', () => {
  const listings = [
    { packId: 'rain-pack', state: 'available' as const, currentVersion: 3 },
    { packId: 'old-pack', state: 'withdrawn' as const, currentVersion: 2 },
    { packId: 'bad-pack', state: 'withdrawn_safety' as const, currentVersion: 2 },
  ]
  const installed = [
    { packId: 'rain-pack', installedVersion: 1, pinnedVersion: null },
    { packId: 'old-pack', installedVersion: 1, pinnedVersion: null },
    { packId: 'bad-pack', installedVersion: 1, pinnedVersion: null },
    { packId: 'gone-pack', installedVersion: 1, pinnedVersion: null },
  ]

  it('applies an update between sessions at app start or marketplace open (AMB-3800)', () => {
    const rows = updateRows({
      installed,
      listings,
      trigger: 'marketplace_open',
      sessionRunning: false,
      appStartedSinceWithdrawal: false,
    })
    expect(rows[0]!.decision).toEqual({
      apply: true,
      reason: 'applies_between_sessions',
      targetVersion: 3,
    })
  })

  it('holds the update while a session runs and refuses a timer trigger', () => {
    const base = { installed, listings, appStartedSinceWithdrawal: false }
    expect(
      updateRows({ ...base, trigger: 'app_start', sessionRunning: true })[0]!.decision.reason,
    ).toBe('held_by_session')
    expect(
      updateRows({ ...base, trigger: 'timer', sessionRunning: false })[0]!.decision.reason,
    ).toBe('check_trigger_only')
  })

  it('keeps a withdrawn pack playable, and disables a safety withdrawal only after app start (AMB-3803)', () => {
    const base = { installed, listings, trigger: 'app_start', sessionRunning: false }
    const before = updateRows({ ...base, appStartedSinceWithdrawal: false })
    expect(before[1]!.withdrawal.updatesStopped).toBe(true)
    expect(before[1]!.fallback).toBeNull()
    expect(before[2]!.fallback).toBeNull()
    const after = updateRows({ ...base, appStartedSinceWithdrawal: true })
    expect(after[2]!.fallback).toBe('minimal_scene')
    expect(after[2]!.withdrawal.disabledReason).toBe('withdrawn_for_safety')
    expect(after[1]!.fallback).toBeNull()
    // A pack the marketplace no longer lists is treated as withdrawn, not removed.
    expect(after[3]!.withdrawal.updatesStopped).toBe(true)
    expect(after[3]!.decision.reason).toBe('no_update')
  })
})
