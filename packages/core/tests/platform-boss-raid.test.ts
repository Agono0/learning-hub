import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  frameByteLength,
  frameDroppedBeforeParse,
  hasWorkerLocalBossTable,
  isRosterBoss,
  needsPublishChecks,
  RAID_FRAME_MAX_BYTES,
  trustsClientClaimedMembership,
} from '../src/platform-boss-raid'
import { BOSS_ROSTER } from '../src/boss'

const raidSource = readFileSync(
  new URL('../../../apps/worker/src/raid-validation.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1008 BossRaid Durable Object contract', () => {
  it('acceptance 1: a frame over the byte limit is dropped before parsing', () => {
    expect(frameDroppedBeforeParse('a'.repeat(RAID_FRAME_MAX_BYTES))).toBe(false)
    expect(frameDroppedBeforeParse('a'.repeat(RAID_FRAME_MAX_BYTES + 1))).toBe(true)
    expect(frameByteLength('😀'.repeat(300))).toBe(1200)
    expect(frameDroppedBeforeParse('😀'.repeat(300))).toBe(true)
  })

  it('rule 2: the frame limit matches the shipped raid bounds', () => {
    // The worker reads the limit from the raid-bounds module: one copy, not two.
    expect(raidSource).toContain('maxFrameBytes: RAID_BOUNDS.maxFrameBytes')
    expect(raidSource).not.toContain('new TextEncoder()')
  })

  it('acceptance 2: a boss outside the roster needs the publish checks', () => {
    const rosterKey = Object.keys(BOSS_ROSTER)[0]
    expect(rosterKey).toBeTruthy()
    expect(isRosterBoss(rosterKey)).toBe(true)
    expect(needsPublishChecks(rosterKey)).toBe(false)
    expect(isRosterBoss('custom-boss')).toBe(false)
    expect(needsPublishChecks('custom-boss')).toBe(true)
  })

  it('rule 3: prototype keys are not roster bosses', () => {
    expect(isRosterBoss('__proto__')).toBe(false)
    expect(isRosterBoss('toString')).toBe(false)
  })

  it('rule 1/rule 4: core owns the roster; membership comes from the attachment', () => {
    expect(hasWorkerLocalBossTable()).toBe(false)
    expect(trustsClientClaimedMembership()).toBe(false)
  })
})
