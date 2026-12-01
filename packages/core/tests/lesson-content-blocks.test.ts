/** Lesson content blocks (LMS-120, LMS-121): the type list, the body rules and the renderer. */
import { describe, expect, it } from 'vitest'
import {
  BLOCK_RENDERERS,
  BLOCK_TYPES,
  checkBody,
  directionOf,
  publishCheck,
  type Block,
} from '../src/content/blocks'
import {
  MARKS,
  NESTED_LIST_LINE,
  PASTE_LINE,
  TEXT_MAX,
  checkListItem,
  checkText,
  headingLevel,
  lengthMessage,
  listMarker,
  normaliseOutline,
  pasteSpans,
} from '../src/content/text-blocks'
import { renderBlock, renderBody, wordsOnly } from '../src/content/render'

const block = (over: Partial<Block> = {}): Block => ({
  id: 'b1',
  type: 'paragraph',
  text: 'Hello',
  ...over,
})

describe('the block types', () => {
  it('is a small stated list and every type has a renderer', () => {
    expect(BLOCK_TYPES).toEqual([
      'paragraph',
      'heading',
      'list',
      'image',
      'audio',
      'callout',
      'code',
      'question-reference',
    ])
    for (const type of BLOCK_TYPES) expect(BLOCK_RENDERERS[type]).toBeTruthy()
  })

  it('refuses an unlisted type and names it', () => {
    const body = [block(), { id: 'b2', type: 'html' as never, text: '<b>x</b>' }]
    expect(checkBody(body)).toEqual({ kind: 'unknown-type', type: 'html' })
  })

  it('refuses a duplicate block id', () => {
    expect(checkBody([block(), block()])).toEqual({ kind: 'duplicate-id', id: 'b1' })
  })

  it('refuses an empty lesson and an empty block', () => {
    expect(checkBody([])).toEqual({ kind: 'empty-lesson' })
    expect(checkBody([block({ text: '   ' })])).toEqual({ kind: 'empty-block', id: 'b1' })
  })

  it('accepts a block whose content is an asset or a question instead of text', () => {
    expect(checkBody([block({ type: 'image', assetId: 'a1', text: undefined })])).toBeNull()
    expect(
      checkBody([block({ type: 'question-reference', questionId: 'q1', text: undefined })]),
    ).toBeNull()
  })

  it('gives every block a direction, its own or the lesson’s', () => {
    expect(directionOf(block(), 'rtl')).toBe('rtl')
    expect(directionOf(block({ direction: 'ltr' }), 'rtl')).toBe('ltr')
  })

  it('will not publish a lesson with no blocks and names the checklist item', () => {
    const out = publishCheck([])
    expect(out.ok).toBe(false)
    expect(out.ok === false && out.item).toBe('lesson-body')
  })
})

describe('text blocks', () => {
  it('refuses a block over five thousand characters and names the limit', () => {
    expect(checkText('x'.repeat(TEXT_MAX))).toBeNull()
    expect(checkText('x'.repeat(TEXT_MAX + 1))).toBe('too-long')
    expect(lengthMessage('x'.repeat(5001))).toBe('5001 of 5000 characters')
  })

  it('supports bold, italic and inline code only', () => {
    expect(MARKS).toEqual(['bold', 'italic', 'code'])
  })

  it('keeps a lesson from starting at heading level three and fixes a skipped level', () => {
    expect(headingLevel(3, true)).toBe(1)
    expect(headingLevel(3, false)).toBe(3)
    expect(normaliseOutline([1, 3, 2, 3])).toEqual([1, 2, 2, 3])
  })

  it('refuses a list inside a list and says so instead of flattening it', () => {
    expect(checkListItem('- nested')).toBe('nested-list')
    expect(checkListItem('1. nested')).toBe('nested-list')
    expect(checkListItem('a plain item')).toBeNull()
    expect(NESTED_LIST_LINE.en).toContain('not supported yet')
  })

  it('generates list numbering at render', () => {
    expect(listMarker(true, 0)).toBe('1.')
    expect(listMarker(true, 4)).toBe('5.')
    expect(listMarker(false, 4)).toBe('•')
  })

  it('drops unsupported formatting on paste and keeps the words', () => {
    const spans = pasteSpans([
      { text: 'a', marks: ['bold', 'underline' as never] },
      { text: 'b', marks: [] },
    ])
    expect(spans).toEqual([{ text: 'a', marks: ['bold'] }, { text: 'b' }])
    expect(PASTE_LINE.ar).toContain('اللصق')
  })
})

describe('rendering', () => {
  it('escapes markup so an author cannot inject any', () => {
    const out = renderBlock(block({ text: '<script>alert(1)</script>' }))
    expect(out.text).not.toContain('<script')
    expect(out.text).toContain('&lt;script&gt;')
  })

  it('keeps the words when styles are off', () => {
    const body = [
      block({ id: 'h', type: 'heading', level: 2, text: 'Intro' }),
      block({ id: 'l', type: 'list', ordered: true, items: ['one', 'two'], text: undefined }),
    ]
    const styled = renderBody(body)
    const plain = renderBody(body, { styles: false })
    expect(styled[0]!.text).toBe('## Intro')
    expect(plain[0]!.text).toBe('Intro')
    expect(plain[1]!.text).toBe('one\ntwo')
    expect(wordsOnly(body)).toContain('one')
  })

  it('generates the list markers and keeps the block id and direction', () => {
    const out = renderBlock(
      block({ type: 'list', ordered: true, items: ['a', 'b'], direction: 'rtl' }),
    )
    expect(out.text).toBe('1. a\n2. b')
    expect(out.id).toBe('b1')
    expect(out.direction).toBe('rtl')
  })

  it('leaves a missing image out of the words rather than failing', () => {
    expect(renderBlock(block({ type: 'image', assetId: 'a1', text: undefined })).text).toBe('')
  })
})
