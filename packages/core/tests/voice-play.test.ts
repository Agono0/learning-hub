/** Voice note playback rules (COL-691). */
import { describe, expect, it } from 'vitest'
import {
  canPlay,
  initialPlayerState,
  playbackFailed,
  requestPlay,
  setSpeed,
} from '../src/voice/play'

describe('COL 691 playing a voice note', () => {
  it('an automatic trigger never starts playback', () => {
    const state = initialPlayerState()
    expect(requestPlay(state, 'n1', 'auto').playingId).toBeNull()
  })

  it('starting one note stops another (one at a time)', () => {
    let state = requestPlay(initialPlayerState(), 'n1', 'user')
    expect(state.playingId).toBe('n1')
    state = requestPlay(state, 'n2', 'user')
    expect(state.playingId).toBe('n2')
  })

  it('only the speeds 0.75, 1 and 1.25 are accepted', () => {
    expect(setSpeed(initialPlayerState(), 1.25).speed).toBe(1.25)
    expect(setSpeed(initialPlayerState(), 0.75).speed).toBe(0.75)
    expect(setSpeed(initialPlayerState(), 2).speed).toBe(1)
  })

  it('a failed audio stops that note and leaves the card state usable', () => {
    const playing = requestPlay(initialPlayerState(), 'n1', 'user')
    const failed = playbackFailed(playing, 'n1')
    expect(failed.playingId).toBeNull()
    expect(failed.failedId).toBe('n1')
    expect(requestPlay(failed, 'n2', 'user').playingId).toBe('n2')
  })

  it('offline playback works only for cached notes', () => {
    expect(canPlay({ cachedOffline: true, online: false })).toBe(true)
    expect(canPlay({ cachedOffline: false, online: false })).toBe(false)
  })
})
