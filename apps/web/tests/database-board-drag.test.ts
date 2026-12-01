import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * DBS-315 wiring: the board moves cards through the same edit path as a cell,
 * and every card can move from the keyboard without a drag.
 */

const here = dirname(fileURLToPath(import.meta.url))
const board = readFileSync(
  join(resolve(here, '..'), 'src/components/databases/DatabaseBoard.tsx'),
  'utf8',
)

describe('database board drag', () => {
  it('decides the new value through the core helper', () => {
    expect(board).toContain('boardDropValue')
    expect(board).toContain('boardRowKey')
    expect(board).toContain('isBoardDropTarget')
  })

  it('writes through the edit path, not a new endpoint', () => {
    expect(board).toContain('await edit(id, group.id, drop.value)')
    expect(board).not.toContain('apiSend')
    expect(board).not.toContain('databaseRequest')
  })

  it('drags cards between columns', () => {
    expect(board).toContain('draggable={movable}')
    expect(board).toContain('onDragStart')
    expect(board).toContain('onDragOver')
    expect(board).toContain('onDrop')
    expect(board).toContain("e.dataTransfer.setData('text/plain', id)")
  })

  it('moves the whole selection when a checked card is dragged', () => {
    expect(board).toContain('const ids = selected.includes(id) ? selected : [id]')
    expect(board).toContain('const ids = selected.includes(rowId) ? selected : [rowId]')
  })

  it('offers a column picker so the move works without a pointer', () => {
    expect(board).toContain('<select')
    expect(board).toContain("t('database.board.move', { name: group!.name })")
    expect(board).toContain('onChange={(e) => void move(row.id, e.target.value || null)}')
  })

  it('reports a refused drop instead of losing the card', () => {
    expect(board).toContain('role="alert"')
    expect(board).toContain("t('database.board.moveFailed')")
  })
})
