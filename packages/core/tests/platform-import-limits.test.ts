import { describe, expect, it } from 'vitest'
import { HtmlTooLargeError } from '../src/html-scan'
import {
  HTML_LIMIT_MESSAGES,
  HTML_LIMIT_STATUS,
  htmlLimitRefusal,
  messageEchoesContent,
  offersPartialImport,
  refusalFields,
} from '../src/platform-import-limits'

describe('HTML import size refusal (PLAT-965)', () => {
  it('maps an oversized chapter to the chapter message with 422 (rules 2, 5)', () => {
    const refusal = htmlLimitRefusal(new HtmlTooLargeError('chapter', 4_000_000, 1_000_000))
    expect(refusal).toEqual({ status: 422, message: HTML_LIMIT_MESSAGES.chapter })
    expect(HTML_LIMIT_STATUS).toBe(422)
  })

  it('maps an oversized pasted page to the page message (rule 2)', () => {
    const refusal = htmlLimitRefusal(new HtmlTooLargeError('article', 2_000_000, 1_000_000))
    expect(refusal?.message).toBe(HTML_LIMIT_MESSAGES.page)
    expect(refusal?.status).toBe(422)
  })

  it('never echoes the content, the size or the limit (rule 3)', () => {
    const refusal = htmlLimitRefusal(new HtmlTooLargeError('chapter', 4_000_000, 1_000_000))
    const text = JSON.stringify(refusal)
    expect(text).not.toContain('4000000')
    expect(text).not.toContain('1000000')
    expect(text).not.toContain('<p>secret article body</p>')
    expect(messageEchoesContent()).toBe(false)
    expect(refusalFields()).toEqual(['message'])
  })

  it('leaves any other error to the caller and imports nothing (rules 1, 4)', () => {
    expect(htmlLimitRefusal(new Error('parser exploded'))).toBeNull()
    expect(htmlLimitRefusal('nope')).toBeNull()
    expect(offersPartialImport()).toBe(false)
  })
})
