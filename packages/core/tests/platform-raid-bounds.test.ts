import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  acceptsRaidAlias,
  acceptsRaidId,
  codeUnitLength,
  frameByteLength,
  RAID_BOUNDS,
  rosterFull,
  trustsUpstreamValidation,
} from '../src/platform-raid-bounds'

const raidSource = readFileSync(
  new URL('../../../apps/worker/src/raid-validation.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1005 raid validation bounds', () => {
  it('acceptance 1: all three shipped id shapes pass, a control character fails', () => {
    expect(acceptsRaidId(`usr_${'a'.repeat(32)}`)).toBe(true)
    expect(acceptsRaidId('usr_z9k2m4q7')).toBe(true)
    expect(acceptsRaidId('usr_self')).toBe(true)
    expect(acceptsRaidId('usr_bad\u0000id')).toBe(false)
    expect(acceptsRaidId('')).toBe(false)
    expect(acceptsRaidId('a'.repeat(65))).toBe(false)
    expect(acceptsRaidId(42)).toBe(false)
  })

  it('rule 1: aliases are 1-40 characters', () => {
    expect(acceptsRaidAlias('Ag')).toBe(true)
    expect(acceptsRaidAlias('a'.repeat(40))).toBe(true)
    expect(acceptsRaidAlias('a'.repeat(41))).toBe(false)
    expect(acceptsRaidAlias('   ')).toBe(false)
  })

  it('acceptance 2: a 51st participant is refused', () => {
    expect(rosterFull(49)).toBe(false)
    expect(rosterFull(50)).toBe(true)
    expect(rosterFull(51)).toBe(true)
  })

  it('acceptance 3: a frame over the byte limit is refused regardless of code-unit length', () => {
    const frame = '😀'.repeat(300)
    expect(codeUnitLength(frame)).toBe(600)
    expect(frameByteLength(frame)).toBe(1200)
    expect(codeUnitLength(frame)).toBeLessThan(4096)
    expect(frameByteLength(frame)).toBeGreaterThan(RAID_BOUNDS.maxFrameBytes)
  })

  it('rule 4: binary frames are measured by their own byte length', () => {
    expect(frameByteLength(new ArrayBuffer(1024))).toBe(1024)
  })

  it('rule 5: the worker revalidates even when the web route did', () => {
    expect(trustsUpstreamValidation()).toBe(false)
  })

  it('rule 1/3: the bounds match the shipped raid source', () => {
    const block = /RAID_LIMITS = \{([\s\S]*?)\}/.exec(raidSource)?.[1] ?? ''
    const shipped = Object.fromEntries(
      [...block.matchAll(/(\w+): ([\d_]+|ROOM_MAX_PARTICIPANTS)/g)].map(([, key, value]) => [
        key,
        value === 'ROOM_MAX_PARTICIPANTS' ? value : Number(value.replaceAll('_', '')),
      ]),
    )
    // The worker's limits read these bounds; only the member cap still names the room constant.
    expect(raidSource).toContain('idMax: RAID_BOUNDS.idMax')
    expect(raidSource).toContain('aliasMax: RAID_BOUNDS.aliasMax')
    expect(raidSource).toContain('bossKeyMax: RAID_BOUNDS.bossKeyMax')
    expect(raidSource).toContain('maxFrameBytes: RAID_BOUNDS.maxFrameBytes')
    expect(shipped.maxMembers).toBe('ROOM_MAX_PARTICIPANTS')
    const roomCap = /ROOM_MAX_PARTICIPANTS = (\d+)/.exec(
      readFileSync(new URL('../../../apps/worker/src/validation.ts', import.meta.url), 'utf8'),
    )?.[1]
    expect(Number(roomCap)).toBe(RAID_BOUNDS.maxMembers)
  })
})
