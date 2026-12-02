import { describe, expect, it } from 'vitest'
import { buildView, columnsFor, moveFocus } from '../src/shelf/views'

const rows = [
  { id: '1', title: 'One', percent: 40 },
  { id: '2', title: 'اثنان', percent: 0 },
  { id: '3', title: 'Three', percent: 100 },
  { id: '4', title: 'Four', percent: 12 },
]

describe('shelf views (SHL-001)', () => {
  it('gives every card its progress as text', () => {
    const view = buildView(rows, 'grid', 'comfortable')
    expect(view.cards[0]!.progressText.params.percent).toBe('40')
    expect(view.cards.map((c) => c.id)).toEqual(['1', '2', '3', '4'])
  })

  it('changes the column count with the mode and the density', () => {
    expect(columnsFor('list', 'comfortable')).toBe(1)
    expect(columnsFor('grid', 'comfortable')).toBe(2)
    expect(columnsFor('grid', 'compact')).toBe(3)
  })

  it('moves focus by the grid the eye sees, without wrapping onto another row', () => {
    expect(moveFocus(0, 'right', 2, 4)).toBe(1)
    expect(moveFocus(1, 'right', 2, 4)).toBe(1)
    expect(moveFocus(0, 'down', 2, 4)).toBe(2)
    expect(moveFocus(0, 'up', 2, 4)).toBe(0)
    expect(moveFocus(3, 'down', 2, 4)).toBe(3)
  })

  it('leaves direction to the row so a mixed shelf reads correctly', () => {
    const view = buildView(rows, 'list', 'comfortable')
    expect(view.cards.every((c) => c.dir === 'auto')).toBe(true)
    expect(
      buildView([{ id: '1', title: 'x', percent: 0, dir: 'rtl' }], 'list', 'compact').cards[0]!.dir,
    ).toBe('rtl')
  })
})
