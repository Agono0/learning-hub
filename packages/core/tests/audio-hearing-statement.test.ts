/** What the app does not claim about hearing (AMB-2406). */
import { describe, expect, it } from 'vitest'
import {
  HEARING_STATEMENT,
  PROHIBITED_TERMS,
  claimsProtection,
  givesDurationAdvice,
  whereShown,
  wordingCheck,
} from '../src/audio/volume-safety/hearing-statement'

describe('AMB-2406 hearing statement', () => {
  it('makes no protection claim', () => {
    expect(claimsProtection()).toBe(false)
    expect(PROHIBITED_TERMS).toContain('protects your hearing')
    expect(wordingCheck('The app protects your hearing.').clean).toBe(false)
  })

  it('names the system volume and headphones as the real factor', () => {
    expect(HEARING_STATEMENT).toMatch(/system volume/i)
    expect(HEARING_STATEMENT).toMatch(/headphones/i)
    expect(HEARING_STATEMENT).toMatch(/comfortable ceiling/i)
  })

  it('uses no medical or audiological term', () => {
    expect(wordingCheck(HEARING_STATEMENT)).toEqual({ clean: true, found: [] })
  })

  it('gives no listening duration advice', () => {
    expect(givesDurationAdvice()).toBe(false)
  })

  it('appears in audio settings, not as a modal', () => {
    expect(whereShown()).toBe('audio-settings')
  })
})
