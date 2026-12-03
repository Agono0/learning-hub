import { describe, expect, it } from 'vitest'
import {
  PASSAGE_TEXT_MAX,
  blockIdFor,
  passageAccess,
  passageFromSelection,
  passageLabelKeys,
  passageRefusalKey,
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

describe('passage links', () => {
  it('builds a passage with the note, the block and the range', () => {
    const { ok, passage } = passageFromSelection(selection())
    expect(ok).toBe(true)
    expect(passage).toEqual({
      noteId: 'note-1',
      blockId: 'blk-1',
      start: 10,
      end: 40,
      text: 'the passage we want to quote',
    })
  })

  it('makes a block id on demand when the selection has none', () => {
    const { passage } = passageFromSelection(selection({ blockId: null }))
    expect(passage!.blockId).toBe(blockIdFor('note-1', 10, 40))
    expect(passage!.blockId).toMatch(/^p-[0-9a-f]{8}$/)
  })

  it('refuses a selection that spans blocks', () => {
    expect(passageFromSelection(selection({ spansBlocks: true })).reason).toBe('cross-block')
  })

  it('refuses an empty selection', () => {
    expect(passageFromSelection(selection({ text: '   ' })).reason).toBe('empty')
    expect(passageFromSelection(selection({ start: 40, end: 40 })).reason).toBe('empty')
  })

  it('refuses text over 500 characters instead of cutting it', () => {
    expect(passageFromSelection(selection({ text: 'x'.repeat(PASSAGE_TEXT_MAX) })).ok).toBe(true)
    expect(passageFromSelection(selection({ text: 'x'.repeat(PASSAGE_TEXT_MAX + 1) })).reason).toBe(
      'too-long',
    )
  })

  it('counts characters, not code units', () => {
    expect(passageFromSelection(selection({ text: '😀'.repeat(PASSAGE_TEXT_MAX) })).ok).toBe(true)
  })

  it('refuses a selection with no note', () => {
    expect(passageFromSelection(selection({ noteId: '' })).reason).toBe('no-note')
  })

  it('needs read access only', () => {
    expect(passageAccess()).toEqual({ write: false, read: true })
  })

  it('names a label key for the copy action and every refusal', () => {
    expect(passageRefusalKey('too-long')).toBe('passage.refused.too-long')
    expect(passageLabelKeys()).toEqual([
      'passage.copyLink',
      'passage.refused.empty',
      'passage.refused.cross-block',
      'passage.refused.too-long',
      'passage.refused.no-note',
    ])
  })
})
