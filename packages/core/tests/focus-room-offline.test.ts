/** Offline rooms (spec 08 file 23, AMB-2303). */
import { describe, expect, it } from 'vitest'
import {
  DISCONNECTED_MESSAGE,
  ROOM_HEARTBEAT_TIMEOUT_SECONDS,
  audioFallback,
  elapsedAfterRejoin,
  ownSessionContinues,
  participantsAfterDisconnect,
  rejoinOffer,
  roomEndedOffline,
  roomState,
} from '../src/focus/offline/room-offline'

describe('the disconnect', () => {
  it('shows after ten seconds without a heartbeat, in plain words', () => {
    expect(ROOM_HEARTBEAT_TIMEOUT_SECONDS).toBe(10)
    expect(roomState(9)).toBe('connected')
    expect(roomState(11)).toBe('disconnected')
    expect(DISCONNECTED_MESSAGE).toMatch(/session is still running/)
    expect(DISCONNECTED_MESSAGE).not.toMatch(/error|lost/i)
  })

  it('clears other participants rather than showing stale names', () => {
    expect(participantsAfterDisconnect()).toEqual([])
  })
})

describe('the session carries on', () => {
  it('keeps the own session and falls back to the last own soundscape', () => {
    expect(ownSessionContinues()).toBe(true)
    expect(audioFallback(0.4)).toEqual({ source: 'own-last', gain: 0.4, fadeMs: 400 })
  })
})

describe('coming back', () => {
  it('asks once and defaults to rejoin while the room exists', () => {
    expect(rejoinOffer(true)).toEqual({ asked: true, default: 'rejoin' })
    expect(rejoinOffer(false)).toBeNull()
  })

  it('keeps the elapsed time through a rejoin', () => {
    expect(elapsedAfterRejoin(900)).toBe(900)
  })

  it('says when the room ended offline and keeps the session alone', () => {
    const ended = roomEndedOffline()
    expect(ended.note).toMatch(/room ended/)
    expect(ended.sessionContinues).toBe(true)
  })
})
