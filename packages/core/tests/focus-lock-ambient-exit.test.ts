import { describe, expect, it } from 'vitest'
import {
  EXIT_CHOICES,
  EXIT_CONFIRMATION_REMEMBERED,
  EXIT_SHORTCUT,
  exitOutcome,
  exitPrompt,
} from '../src/focus-lock/ambient-exit'

describe('leaving a locked session (AMB-1302)', () => {
  it('always shows one exit control with a keyboard shortcut and two choices', () => {
    const prompt = exitPrompt()
    expect(prompt.visible).toBe(true)
    expect(prompt.shortcut).toBe(EXIT_SHORTCUT)
    expect(EXIT_CHOICES).toEqual(['end', 'end-and-keep'])
    expect(prompt.choices.map((c) => c.choice)).toEqual(['end', 'end-and-keep'])
  })

  it('never gates the exit behind a countdown, a hold or a phrase', () => {
    const prompt = exitPrompt()
    expect(prompt.countdown).toBeNull()
    expect(prompt.holdToConfirm).toBe(false)
    expect(prompt.phraseToType).toBeNull()
  })

  it('records the session as ended early with no failure language', () => {
    const outcome = exitOutcome('end', 900_000)
    expect(outcome.endedEarly).toBe(true)
    expect(outcome.label).toBe('ended-early')
    expect(outcome.elapsedMs).toBe(0)
    expect(outcome.event).toEqual({ name: 'focus.lock.exited', endedEarly: true })
  })

  it('keeps the elapsed time when the user chooses to', () => {
    expect(exitOutcome('end-and-keep', 900_000).elapsedMs).toBe(900_000)
    expect(exitOutcome('end-and-keep', -5).elapsedMs).toBe(0)
  })

  it('never resets the streak and never subtracts points', () => {
    for (const choice of EXIT_CHOICES) {
      const outcome = exitOutcome(choice, 600_000)
      expect(outcome.streakReset).toBe(false)
      expect(outcome.pointsDelta).toBe(0)
    }
  })

  it('remembers nothing, so the question always appears', () => {
    expect(EXIT_CONFIRMATION_REMEMBERED).toBe(false)
  })
})
