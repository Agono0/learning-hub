import { describe, expect, it } from 'vitest'
import { readRecentBlockKinds, recordAddedBlockKind } from '../src/blocks/recent-kinds'
const allowed = ['text', 'heading', 'checklist', 'image', 'quote', 'divider']
describe('recent block kinds (DSG-8900)', () => {
  it('holds five at most, once each, most recent first', () => {
    let recent: string[] = []
    for (const kind of allowed) recent = recordAddedBlockKind(recent, kind, allowed)
    expect(recent).toEqual(['divider', 'quote', 'image', 'checklist', 'heading'])
    expect(recordAddedBlockKind(recent, 'image', allowed)).toEqual([
      'image',
      'divider',
      'quote',
      'checklist',
      'heading',
    ])
  })
  it('does not record anything on read or accept unknown kinds', () => {
    expect(readRecentBlockKinds(null, allowed)).toEqual([])
    expect(recordAddedBlockKind([], 'missing', allowed)).toEqual([])
    expect(readRecentBlockKinds('["text","text","removed","heading"]', allowed)).toEqual([
      'text',
      'heading',
    ])
    expect(readRecentBlockKinds('broken', allowed)).toEqual([])
  })
})
