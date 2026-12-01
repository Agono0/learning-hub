/**
 * Voice command parsing (MTC-405): a command is a whole word at the start of the
 * transcript, so an answer that happens to contain "good" or "show" grades nothing.
 */
import { describe, expect, it } from 'vitest'
import { parseSpeechCommand } from '@/lib/speech-command'

describe('parseSpeechCommand', () => {
  it('recognises a one-word command', () => {
    expect(parseSpeechCommand('good')).toBe('grade_good')
    expect(parseSpeechCommand('Reveal')).toBe('reveal')
    expect(parseSpeechCommand('again')).toBe('grade_again')
  })

  it('recognises a short command phrase', () => {
    expect(parseSpeechCommand('show answer')).toBe('reveal')
    expect(parseSpeechCommand('repeat please')).toBe('grade_again')
    expect(parseSpeechCommand('easy, I knew it')).toBe('grade_easy')
  })

  it('ignores a command word inside a spoken answer', () => {
    expect(parseSpeechCommand('the answer is a good approximation')).toBeNull()
    expect(parseSpeechCommand('this shows that the derivative is zero')).toBeNull()
    expect(parseSpeechCommand('it was hard to prove but here it is')).toBeNull()
  })

  it('does not match a command word inside a longer word', () => {
    expect(parseSpeechCommand('goodness')).toBeNull()
    expect(parseSpeechCommand('showing')).toBeNull()
    expect(parseSpeechCommand('harder')).toBeNull()
  })

  it('ignores an empty or punctuation-only transcript', () => {
    expect(parseSpeechCommand('')).toBeNull()
    expect(parseSpeechCommand('   ')).toBeNull()
    expect(parseSpeechCommand('...')).toBeNull()
  })

  it('returns nothing for an unrelated sentence', () => {
    expect(parseSpeechCommand('the mitochondria is the powerhouse')).toBeNull()
  })
})
