import { describe, expect, it } from 'vitest'
import {
  mergePositions,
  newestQueued,
  rememberedChoice,
  rememberChoice,
} from '../src/resume/conflict'

describe('position conflicts', () => {
  it('takes the newest position when the two are close', () => {
    const result = mergePositions(
      { deviceId: 'a', percent: 30, updatedAt: '2026-12-01T10:00:00Z' },
      { deviceId: 'b', percent: 25, updatedAt: '2026-12-01T11:00:00Z' },
    )
    expect(result).toMatchObject({ percent: 25, prompt: false, from: 'b', other: null })
  })

  it('asks when the newer position is far behind the older one', () => {
    const result = mergePositions(
      { deviceId: 'a', percent: 30, updatedAt: '2026-12-01T10:00:00Z' },
      { deviceId: 'b', percent: 10, updatedAt: '2026-12-01T11:00:00Z' },
    )
    expect(result.prompt).toBe(true)
    expect(result.other).toEqual({ deviceId: 'a', percent: 30 })
  })

  it('asks exactly at a twenty point gap and not below it', () => {
    const at20 = mergePositions(
      { deviceId: 'a', percent: 50, updatedAt: '2026-12-01T10:00:00Z' },
      { deviceId: 'b', percent: 30, updatedAt: '2026-12-01T11:00:00Z' },
    )
    expect(at20.prompt).toBe(true)
    const below = mergePositions(
      { deviceId: 'a', percent: 50, updatedAt: '2026-12-01T10:00:00Z' },
      { deviceId: 'b', percent: 31, updatedAt: '2026-12-01T11:00:00Z' },
    )
    expect(below.prompt).toBe(false)
  })

  it('keeps only the newest of several offline saves', () => {
    const newest = newestQueued([
      { updatedAt: '2026-12-01T10:00:00Z', percent: 10 },
      { updatedAt: '2026-12-01T12:00:00Z', percent: 40 },
      { updatedAt: '2026-12-01T11:00:00Z', percent: 20 },
    ])
    expect(newest?.percent).toBe(40)
    expect(newestQueued([])).toBeNull()
  })

  it('remembers a choice per document', () => {
    const choices = rememberChoice({}, 'doc-1', 'device-b')
    expect(rememberedChoice(choices, 'doc-1')).toBe('device-b')
    expect(rememberedChoice(choices, 'doc-2')).toBeNull()
  })
})
