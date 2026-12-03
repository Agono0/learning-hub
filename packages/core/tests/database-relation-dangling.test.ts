/** The distinction the relation cell badges: a dangling reference is not the whole cell. */
import { describe, expect, it } from 'vitest'
import { danglingRelations, relationLabels } from '../src/databases/index'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
const live = id(11)
const dangling = id(12)
const titles = new Map([[live, 'Live row']])
const known = new Set([live])

describe('dangling relation references', () => {
  it('names only the reference whose row is gone, in a cell that holds one of each', () => {
    const value = [live, dangling]
    expect(danglingRelations(value, known)).toEqual([dangling])
    expect(relationLabels(value, titles)).toEqual([
      { id: live, label: 'Live row', missing: false },
      { id: dangling, label: '', missing: true },
    ])
  })

  it('reports nothing when every reference still resolves', () => {
    expect(danglingRelations([live], known)).toEqual([])
    expect(relationLabels([live], titles).every((ref) => !ref.missing)).toBe(true)
  })
})
