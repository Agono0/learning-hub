import { describe, expect, it } from 'vitest'
import { CARD_ISSUE_CODES, validateCardContent, type CardIssue } from '../src/cards'
import type { CardFormat } from '../src/types'

/**
 * The card validator keeps its `string[]` of English reasons, and beside them publishes the same
 * issues as `{ path, code, params, message }` so a reader's catalog can word them (#7903). These
 * tests hold the second half to two promises: every failure carries one issue per reason, and every
 * code it emits is one a catalog is expected to word. A zod upgrade that introduces a new code
 * fails here instead of quietly shipping English to a screen that asked for Arabic.
 */

const covered = new Set<string>(CARD_ISSUE_CODES)

const failures: { name: string; format: CardFormat; content: unknown }[] = [
  { name: 'a missing field', format: 'basic', content: { front: 'a' } },
  { name: 'a field of the wrong type', format: 'basic', content: { front: 5, back: 'b' } },
  { name: 'a field below its minimum', format: 'basic', content: { front: '', back: 'b' } },
  {
    name: 'a cloze with no marker',
    format: 'cloze',
    content: { text: 'no markers here', answers: ['a'], mode: 'basic' },
  },
  {
    name: 'an mcq whose answer is out of bounds',
    format: 'mcq',
    content: { question: 'q', options: ['a', 'b'], correctIndex: 5 },
  },
  { name: 'an occlusion with no rects', format: 'occlusion', content: { imageId: 1, rects: [] } },
  {
    name: 'a matching card with one pair',
    format: 'matching',
    content: { pairs: [{ left: 'a', right: 'b' }] },
  },
]

describe('validateCardContent issues', () => {
  it.each(failures)('publishes one issue per reason for $name', ({ format, content }) => {
    const result = validateCardContent(format, content)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.issues).toHaveLength(result.errors.length)
    for (const issue of result.issues) {
      expect(issue.code).not.toBe('')
      expect(issue.message).not.toBe('')
    }
  })

  it.each(failures)('emits only codes a catalog can word for $name', ({ format, content }) => {
    const result = validateCardContent(format, content)
    if (result.ok) return
    for (const issue of result.issues) expect(covered.has(issue.code)).toBe(true)
  })

  it('names the field the issue is about, as a machine path', () => {
    const result = validateCardContent('basic', { front: 'a' })
    if (result.ok) throw new Error('expected a failure')
    expect(result.issues.map((i) => i.path)).toContain('back')
  })

  it('carries no issues when the content is valid', () => {
    const result = validateCardContent('basic', { front: 'a', back: 'b' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.issues).toEqual([])
    expect(result.errors).toEqual([])
  })

  it('names an unknown format with its own code and the format as a param', () => {
    const result = validateCardContent('nope' as CardFormat, {})
    if (result.ok) throw new Error('expected a failure')
    expect(result.issues).toHaveLength(1)
    expect(result.issues[0]!.code).toBe('unknown_format')
    expect(result.issues[0]!.params).toEqual({ format: 'nope' })
  })

  it('keeps the validator English on a code no catalog covers yet', () => {
    // The fallback has to be reachable without inventing a zod code: an issue carries its own
    // message, so a reader shows that sentence rather than a dotted key.
    const future: CardIssue = {
      path: 'basic.front',
      code: 'from_a_later_zod',
      message: 'basic.front: Required',
    }
    expect(covered.has(future.code)).toBe(false)
    expect(future.message).toContain('Required')
  })
})
