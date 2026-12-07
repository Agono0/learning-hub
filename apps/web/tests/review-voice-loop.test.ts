import { describe, expect, it } from 'vitest'
import { type VoiceLoopTicket, voiceLoopMayWrite } from '../src/lib/review-voice-loop'

/**
 * #5677: the hands-free loop in /review commute mode speaks for seconds before it posts a grade.
 * These are the ways the world can move under it in that window - the card changes, the queue runs
 * out, the session ends, a manual grade is already in flight - plus the token that a newer loop
 * takes over.
 */
const live: VoiceLoopTicket = {
  token: 3,
  liveToken: 3,
  cardId: 41,
  currentCardId: 41,
  sessionActive: true,
  gradePending: false,
}

describe('voiceLoopMayWrite', () => {
  it('lets the loop write while it still owns the card, the session and the turn', () => {
    expect(voiceLoopMayWrite(live)).toBe(true)
  })

  it('stops a loop whose token a newer loop replaced', () => {
    expect(voiceLoopMayWrite({ ...live, liveToken: 4 })).toBe(false)
  })

  it('stops a loop whose card is no longer the one on screen', () => {
    expect(voiceLoopMayWrite({ ...live, currentCardId: 42 })).toBe(false)
  })

  it('stops a loop whose queue has run out', () => {
    expect(voiceLoopMayWrite({ ...live, currentCardId: null })).toBe(false)
  })

  it('stops a loop after the session ended', () => {
    expect(voiceLoopMayWrite({ ...live, sessionActive: false })).toBe(false)
  })

  it('stops a loop while a grade is already in flight', () => {
    expect(voiceLoopMayWrite({ ...live, gradePending: true })).toBe(false)
  })
})
