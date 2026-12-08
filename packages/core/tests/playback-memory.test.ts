/**
 * Playback position memory (BLK-052.4).
 *
 * The interesting cases are the two ends: a position a few seconds in is not worth coming back
 * to, and one at the end is a video that was watched, so the memory is dropped rather than
 * resumed at the credits. Reading storage is total, because the value can be anything a previous
 * build or another tab left behind.
 */
import { describe, expect, it } from 'vitest'
import {
  PLAYBACK_MEMORY_MAX_AGE_MS,
  PLAYBACK_MEMORY_MAX_ENTRIES,
  parsePlaybackMemory,
  prunePlaybackMemory,
  rememberPosition,
  resumePoint,
  worthRemembering,
} from '../src/blocks/playback'

const NOW = Date.parse('2026-12-06T08:00:00.000Z')
const SRC = 'assets/talk.mp4'
const minutesAgo = (n: number) => new Date(NOW - n * 60_000).toISOString()

describe('what is worth remembering', () => {
  it('keeps a position past the floor and short of the end', () => {
    expect(worthRemembering(42, 100)).toBe(true)
    expect(worthRemembering(3, 100)).toBe(true)
  })

  it('drops a position in the first seconds, because there is nothing to come back to', () => {
    expect(worthRemembering(2.9, 100)).toBe(false)
    expect(worthRemembering(0, 100)).toBe(false)
  })

  it('drops a position at the end, because that video was watched', () => {
    expect(worthRemembering(95, 100)).toBe(false)
    expect(worthRemembering(100, 100)).toBe(false)
  })

  it('drops anything when the element never reported a length', () => {
    expect(worthRemembering(42, 0)).toBe(false)
    expect(worthRemembering(42, Number.NaN)).toBe(false)
    expect(worthRemembering(Number.NaN, 100)).toBe(false)
  })
})

describe('the stored map', () => {
  it('writes one entry per source and replaces it on the next write', () => {
    const once = rememberPosition({}, SRC, 42, 100, NOW)
    const twice = rememberPosition(once, SRC, 61, 100, NOW + 1000)
    expect(Object.keys(twice)).toEqual([SRC])
    expect(twice[SRC]).toEqual({
      at: 61,
      duration: 100,
      savedAt: new Date(NOW + 1000).toISOString(),
    })
  })

  it('removes the entry when the reader reaches the end', () => {
    const playing = rememberPosition({}, SRC, 42, 100, NOW)
    expect(rememberPosition(playing, SRC, 99, 100, NOW + 1000)).toEqual({})
  })

  it('hands the position back, and never before the floor the block asks for', () => {
    const map = rememberPosition({}, SRC, 12, 100, NOW)
    expect(resumePoint(map, SRC, NOW)).toBe(12)
    expect(resumePoint(map, SRC, NOW, 30)).toBe(30)
    expect(resumePoint(map, SRC, NOW, 5)).toBe(12)
  })

  it('has nothing to resume for a source it never saw', () => {
    expect(resumePoint({}, SRC, NOW)).toBeNull()
  })

  it('forgets an entry past the retention window', () => {
    const map = { [SRC]: { at: 42, duration: 100, savedAt: minutesAgo(60 * 24 * 40) } }
    expect(resumePoint(map, SRC, NOW)).toBeNull()
    expect(prunePlaybackMemory(map, NOW)).toEqual({})
    const fresh = { [SRC]: { at: 42, duration: 100, savedAt: minutesAgo(60 * 24 * 2) } }
    expect(resumePoint(fresh, SRC, NOW)).toBe(42)
    expect(PLAYBACK_MEMORY_MAX_AGE_MS).toBe(30 * 24 * 60 * 60 * 1000)
  })

  it('keeps the newest entries up to the cap', () => {
    const many: Record<string, { at: number; duration: number; savedAt: string }> = {}
    for (let i = 0; i < PLAYBACK_MEMORY_MAX_ENTRIES + 5; i += 1) {
      many[`assets/${i}.mp4`] = { at: 10, duration: 100, savedAt: minutesAgo(i) }
    }
    const kept = prunePlaybackMemory(many, NOW)
    expect(Object.keys(kept)).toHaveLength(PLAYBACK_MEMORY_MAX_ENTRIES)
    expect(kept['assets/0.mp4']).toBeTruthy()
    expect(kept[`assets/${PLAYBACK_MEMORY_MAX_ENTRIES + 4}.mp4`]).toBeUndefined()
  })
})

describe('reading what a device stored', () => {
  it('reads an empty map from nothing, junk, a truncated string and a shape it does not know', () => {
    expect(parsePlaybackMemory(null, NOW)).toEqual({})
    expect(parsePlaybackMemory('', NOW)).toEqual({})
    expect(parsePlaybackMemory('not json', NOW)).toEqual({})
    expect(parsePlaybackMemory('{"assets/talk.mp4":', NOW)).toEqual({})
    expect(parsePlaybackMemory('[1,2,3]', NOW)).toEqual({})
    expect(parsePlaybackMemory('"a string"', NOW)).toEqual({})
    expect(
      parsePlaybackMemory('{"assets/talk.mp4":{"at":"42","duration":100,"savedAt":"x"}}', NOW),
    ).toEqual({})
  })

  it('drops an entry that names a position past its own duration, and keeps the sound ones', () => {
    const raw = JSON.stringify({
      broken: { at: 500, duration: 100, savedAt: minutesAgo(1) },
      undated: { at: 42, duration: 100, savedAt: 'not a date' },
      [SRC]: { at: 42, duration: 100, savedAt: minutesAgo(1) },
    })
    expect(Object.keys(parsePlaybackMemory(raw, NOW))).toEqual([SRC])
  })
})
