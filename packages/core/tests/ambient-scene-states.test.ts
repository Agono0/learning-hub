import { describe, expect, it } from 'vitest'
import { SCENE_RETRY_LIMIT, restoreScene, retryOffer } from '../src/ambient/scene-states'

const rows = [{ id: 'a' }, { id: 'b' }]

describe('a failed load offers one retry at a time (AMB-7203, AMB-8101)', () => {
  it('offers a retry until the third failure in a row, then none', () => {
    expect(SCENE_RETRY_LIMIT).toBe(3)
    expect(retryOffer(1)).toBe('retry')
    expect(retryOffer(2)).toBe('retry')
    expect(retryOffer(3)).toBe('none')
    expect(retryOffer(7)).toBe('none')
  })
})

describe('which scene opens (AMB-7201 rule 3, AMB-5802 rule 5)', () => {
  it('opens the saved scene when it is installed', () => {
    expect(restoreScene('b', rows)).toEqual({ kind: 'saved', row: rows[1] })
  })
  it('opens the first scene only when nothing was saved', () => {
    expect(restoreScene(null, rows)).toEqual({ kind: 'first', row: rows[0] })
  })
  it('never substitutes another scene for a saved one that is gone', () => {
    expect(restoreScene('gone', rows)).toEqual({ kind: 'saved-missing' })
  })
  it('reports an empty list as empty', () => {
    expect(restoreScene('a', [])).toEqual({ kind: 'empty' })
  })
})
