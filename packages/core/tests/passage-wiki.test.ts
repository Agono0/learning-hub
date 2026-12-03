import { describe, expect, it } from 'vitest'
import { parsePassageWiki, passageFromSelection, passageWikiForm } from '../src/knowledge/passage'

describe('passage wiki form', () => {
  it('reads back what the wiki form writes', () => {
    const { passage } = passageFromSelection({
      noteId: 'note-1',
      blockId: 'blk-1',
      start: 0,
      end: 5,
      text: 'quoted text',
      spansBlocks: false,
    })
    const form = passageWikiForm(passage!, 'Project plan')
    const parsed = parsePassageWiki(form, 'note-1')
    expect(parsed).toEqual({
      noteId: 'note-1',
      blockId: 'blk-1',
      start: 0,
      end: 0,
      text: 'quoted text',
    })
  })

  it('accepts a form with no link text', () => {
    expect(parsePassageWiki('[[Plan#^blk-9]]', 'note-2')).toEqual({
      noteId: 'note-2',
      blockId: 'blk-9',
      start: 0,
      end: 0,
      text: '',
    })
  })

  it('returns null for a form that is not a passage link', () => {
    expect(parsePassageWiki('[[Plan]]', 'note-1')).toBe(null)
    expect(parsePassageWiki('[[Plan#heading]]', 'note-1')).toBe(null)
    expect(parsePassageWiki('not a link', 'note-1')).toBe(null)
    expect(parsePassageWiki('[[Plan#^blk-1|text]]', '')).toBe(null)
  })
})
