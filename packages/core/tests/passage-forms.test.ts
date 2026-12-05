import { describe, expect, it } from 'vitest'
import {
  parsePassageUrl,
  passageFromSelection,
  passageUrl,
  passageWikiForm,
  type Selection,
} from '../src/knowledge/passage'

const selection = (over: Partial<Selection> = {}): Selection => ({
  noteId: 'note-1',
  blockId: 'blk-1',
  start: 10,
  end: 40,
  text: 'the passage we want to quote',
  spansBlocks: false,
  ...over,
})

describe('passage link forms', () => {
  it('writes the wiki form with the quoted text as the link text', () => {
    const { passage } = passageFromSelection(selection())
    expect(passageWikiForm(passage!, 'Project plan')).toBe(
      '[[Project plan#^blk-1|the passage we want to quote]]',
    )
  })

  it('strips characters that would break the wiki form out of its text', () => {
    const { passage } = passageFromSelection(selection({ text: 'a [[b]] | c' }))
    expect(passageWikiForm(passage!, 'T')).toBe('[[T#^blk-1|a b  c]]')
  })

  it('writes a URL that carries the block and the range', () => {
    const { passage } = passageFromSelection(selection())
    expect(passageUrl(passage!, 'https://app.example/')).toBe(
      'https://app.example/notes/note-1?block=blk-1&range=10-40',
    )
  })

  it('reads its own URL back', () => {
    const { passage } = passageFromSelection(selection())
    const parsed = parsePassageUrl(passageUrl(passage!, 'https://app.example'))
    expect(parsed).toEqual({ noteId: 'note-1', blockId: 'blk-1', start: 10, end: 40, text: '' })
  })

  it('returns null for a URL that is not a passage', () => {
    expect(parsePassageUrl('https://app.example/notes/note-1')).toBe(null)
    expect(parsePassageUrl('https://app.example/notes/note-1?block=b&range=40-10')).toBe(null)
    expect(parsePassageUrl('not a url at all')).toBe(null)
  })
})
