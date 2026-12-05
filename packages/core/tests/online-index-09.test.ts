/**
 * Collab spec page 61 (peer answer review): the safety filter that online content already passes through.
 *
 * Asserts the existing filter in online/index.ts (filterContentSafety, which delegates to
 * online/content-safety.ts). Peer review, feedback, anonymous mode, notices and closing are marked
 * [ ] not built on page 61 and are not tested here.
 */
import { describe, expect, it } from 'vitest'
import { filterContentSafety } from '../src/online/index'
import { BLOCKED_TERMS, REDACTION } from '../src/online/content-safety'

describe('COL 61 safety filter for online content [~]', () => {
  it('a clean sentence passes through unchanged', () => {
    expect(filterContentSafety('Study the Krebs cycle today')).toEqual({
      clean: 'Study the Krebs cycle today',
      isClean: true,
    })
  })

  it('a blocked English term is replaced with the redaction marker', () => {
    const result = filterContentSafety('this is spam here')
    expect(result.isClean).toBe(false)
    expect(result.clean).toBe(`this is ${REDACTION} here`)
  })

  it('every blocked term hit is redacted, in order of appearance', () => {
    const result = filterContentSafety('spam and scam')
    expect(result.isClean).toBe(false)
    expect(result.clean).toBe(`${REDACTION} and ${REDACTION}`)
  })

  it('a letter repeated to dodge the filter is still caught', () => {
    const result = filterContentSafety('scaaaam')
    expect(result.isClean).toBe(false)
    expect(result.clean).toBe(REDACTION)
  })

  it('a blocked Arabic term is redacted in the same way', () => {
    const result = filterContentSafety('هذا نصاب')
    expect(result.isClean).toBe(false)
    expect(result.clean).toBe(`هذا ${REDACTION}`)
  })

  it('every term in the list is caught on its own', () => {
    for (const { terms } of BLOCKED_TERMS) {
      for (const term of terms) {
        expect(filterContentSafety(term).isClean).toBe(false)
      }
    }
  })
})
