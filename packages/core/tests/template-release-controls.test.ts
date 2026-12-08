/**
 * Creator controls after publishing (spec 49, VTB-540): withdraw, yank, pause, insights and the
 * beta channel. The rule that matters most here is the one about reach: a creator corrects a
 * release through the host, never through a learner's device, and never sees one learner.
 */
import { describe, expect, it } from 'vitest'
import {
  appliedNotice,
  betaChannelId,
  channelBlocksUpdates,
  creatorInsights,
  isBetaVersion,
  liveRelease,
  mayApply,
  pauseChannel,
  resumeChannel,
  visibleToNewInstalls,
  withdraw,
  yank,
} from '../src/template-package/release-controls'

describe('withdraw (VTB-540 rule 1)', () => {
  it('hides the release from new installs and updates, without touching applied copies', () => {
    const live = liveRelease('1.2.0')
    const out = withdraw(live, 10)
    expect(out.status).toBe('withdrawn')
    expect(visibleToNewInstalls(out)).toBe(false)
    expect(mayApply(out)).toBe(false)
    // A copy that already applied it keeps it: nothing here edits an install.
    expect(appliedNotice(out)).toEqual({ code: 'withdrawn', reason: null })
  })

  it('leaves a yanked release yanked', () => {
    const y = yank(liveRelease('1.2.0'), 'bad data', 5)
    if (!y.ok) throw new Error('expected yank')
    expect(withdraw(y.state, 6).status).toBe('yanked')
  })
})

describe('yank (VTB-540 rule 2)', () => {
  it('needs a reason the learner can read', () => {
    expect(yank(liveRelease('1.2.0'), '   ', 1)).toMatchObject({
      ok: false,
      code: 'reason-required',
    })
    expect(yank(liveRelease('1.2.0'), 'x'.repeat(301), 1)).toMatchObject({
      ok: false,
      code: 'reason-too-long',
    })
  })

  it('stops new applies and carries the reason to devices that applied it', () => {
    const y = yank(liveRelease('1.2.0'), 'the answer box lost its hint', 5)
    if (!y.ok) throw new Error('expected yank')
    expect(mayApply(y.state)).toBe(false)
    expect(visibleToNewInstalls(y.state)).toBe(false)
    expect(appliedNotice(y.state)).toEqual({
      code: 'yanked',
      reason: 'the answer box lost its hint',
    })
  })
})

describe('pause (VTB-540 rule 4)', () => {
  it('says only that the creator paused updates', () => {
    const paused = pauseChannel({ paused: false }, 10)
    expect(channelBlocksUpdates(paused)).toBe(true)
    expect(channelBlocksUpdates(resumeChannel(paused))).toBe(false)
  })
})

describe('insights (VTB-540 rule 3)', () => {
  it('counts per version and refuses anything per learner', () => {
    const out = creatorInsights([
      { version: '1.0.0', manifestFetches: 3, downloads: 2 },
      { version: '1.0.0', manifestFetches: 1, downloads: 1 },
      { version: '1.1.0', manifestFetches: 4, downloads: 0 },
      { version: '1.1.0', manifestFetches: 9, downloads: 9, learnerId: 'learner-7' },
    ])
    expect(out.refusedPerLearner).toBe(true)
    expect(out.perVersion).toEqual([
      { version: '1.0.0', manifestFetches: 4, downloads: 3 },
      { version: '1.1.0', manifestFetches: 4, downloads: 0 },
    ])
    expect(out.totals).toEqual({ manifestFetches: 8, downloads: 3 })
  })

  it('never reads a negative or broken count as activity', () => {
    expect(
      creatorInsights([{ version: '1.0.0', manifestFetches: -4, downloads: NaN }]),
    ).toMatchObject({
      perVersion: [{ version: '1.0.0', manifestFetches: 0, downloads: 0 }],
    })
  })
})

describe('beta channel (VTB-540 rule 5)', () => {
  it('is a separate channel, and a pre-release stays out of the stable one', () => {
    expect(betaChannelId('tpl-abc')).toBe('tpl-abc-beta')
    expect(isBetaVersion('1.1.0-beta.1')).toBe(true)
    expect(isBetaVersion('1.1.0')).toBe(false)
  })
})
