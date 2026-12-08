/**
 * The step-up password policy (#8506, #3127). Length is the only rule, counted in code points so a
 * passphrase written in Arabic or with an emoji is not refused for being half as long as it reads,
 * and the sentence a person reads is written once so the CLI and the route cannot disagree.
 */
import { describe, expect, it } from 'vitest'
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  passwordProblem,
  passwordProblemMessage,
} from '../src/auth/password'

describe('what a password has to be', () => {
  it('accepts a passphrase of the minimum length and says nothing', () => {
    expect(passwordProblem({ password: 'x'.repeat(PASSWORD_MIN_LENGTH) })).toBeNull()
  })

  it('refuses one character short, and accepts one over', () => {
    expect(passwordProblem({ password: 'x'.repeat(PASSWORD_MIN_LENGTH - 1) })).toBe('too_short')
    expect(passwordProblem({ password: 'x'.repeat(PASSWORD_MIN_LENGTH + 1) })).toBeNull()
  })

  it('refuses an empty password before it counts characters', () => {
    expect(passwordProblem({ password: '' })).toBe('empty')
  })

  it('counts code points, not UTF-16 units', () => {
    // Twelve Arabic letters are twelve characters and twenty-four UTF-16 units, so a length check on
    // `string.length` would have called six of them enough.
    const arabic = 'ا'.repeat(PASSWORD_MIN_LENGTH)
    expect([...arabic].length).toBe(PASSWORD_MIN_LENGTH)
    expect(arabic.length).toBe(PASSWORD_MIN_LENGTH * 2)
    expect(passwordProblem({ password: arabic })).toBeNull()
    // Half of it is six characters however many units they take, and six is short.
    const half = [...arabic].slice(0, 6).join('')
    expect(half.length).toBe(12)
    expect(passwordProblem({ password: half })).toBe('too_short')
  })

  it('refuses a paste longer than the ceiling', () => {
    expect(passwordProblem({ password: 'x'.repeat(PASSWORD_MAX_LENGTH + 1) })).toBe('too_long')
  })

  it('refuses the account id itself, and only when the id is known', () => {
    const actorId = 'actor_0123456789abcdef'
    expect(passwordProblem({ password: actorId, actorId })).toBe('same_as_actor_id')
    expect(passwordProblem({ password: actorId })).toBeNull()
  })

  it('has a sentence for every problem it can return', () => {
    for (const problem of ['empty', 'too_short', 'too_long', 'same_as_actor_id'] as const) {
      const sentence = passwordProblemMessage(problem)
      expect(sentence.length).toBeGreaterThan(0)
      expect(sentence.endsWith('.')).toBe(true)
    }
  })
})
