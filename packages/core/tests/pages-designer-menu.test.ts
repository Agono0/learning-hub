import { expect, it } from 'vitest'
import { availablePageActions } from '../src/pages/designer-menu'
it('offers only the five page actions with working paths, in a stable order', () => {
  expect(
    availablePageActions({
      rename: true,
      duplicate: true,
      share: true,
      export: true,
      delete: true,
    }),
  ).toEqual(['rename', 'duplicate', 'share', 'export', 'delete'])
  expect(availablePageActions({ rename: false, export: true })).toEqual(['export'])
  expect(availablePageActions({})).toEqual([])
})
