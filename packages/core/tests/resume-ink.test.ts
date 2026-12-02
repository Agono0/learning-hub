import { describe, expect, it } from 'vitest'
import { restoreInk, saveInk } from '../src/resume/ink'

describe('ink resume (RSM-007)', () => {
  it('brings back the page, the zoom and the tool in hand', () => {
    const saved = saveInk({ page: 4, zoom: 1.5, tool: 'pen' }, 10)
    expect(restoreInk(saved, 10)).toEqual({ page: 4, zoom: 1.5, tool: 'pen', pageClamped: false })
  })

  it('stores no selection, so nothing is restored selected', () => {
    const saved = saveInk({ page: 2, zoom: 1, tool: 'pen' }, 10)
    expect(Object.keys(saved).sort()).toEqual(['page', 'savedAt', 'tool', 'zoom'])
  })

  it('lands on the last page when the document got shorter', () => {
    const saved = saveInk({ page: 9, zoom: 1, tool: 'pen' }, 10)
    expect(restoreInk(saved, 4)).toMatchObject({ page: 4, pageClamped: true })
  })

  it('restores the same view after a crash', () => {
    const saved = saveInk({ page: 3, zoom: 2, tool: 'highlighter' }, 10)
    expect(restoreInk(saved, 5).tool).toBe('highlighter')
  })
})
