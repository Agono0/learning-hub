/**
 * Hands-free review speaks the card out loud, so a formula has to leave the page as its source and not
 * as delimiters: `$x^2$` read aloud is "dollar x caret two dollar", which is noise in a commute.
 *
 * Source contract, like review-bidi: the page is a client component that needs the app and a database
 * to mount, and the behaviour being pinned is which string reaches `speakText`, which a source check
 * states exactly.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = readFileSync(join(__dirname, '../app/review/page.tsx'), 'utf8')
const flat = src.replace(/\s+/g, ' ')

describe('voice review speaks formulas without their delimiters', () => {
  it('speaks the prompt through plainMathText', () => {
    expect(flat).toContain('const promptText = plainMathText(getCardVoicePrompt(card))')
    expect(flat).toContain('await speakText(promptText)')
  })

  it('speaks the expected answer through plainMathText', () => {
    expect(flat).toContain('`Answer is: ${plainMathText(expectedText)}`')
  })

  it('does not speak the raw prompt or the raw answer', () => {
    expect(flat).not.toContain('await speakText(getCardVoicePrompt(card))')
    expect(flat).not.toContain('`Answer is: ${expectedText}`')
  })

  it('grades against the stored answer, not the spoken one', () => {
    // The grader compares meaning, so the answer it receives keeps its notation; only the ear gets
    // the delimiter-free version.
    expect(flat).toContain('const expectedText = getCardVoiceAnswer(card) ||')
  })
})
