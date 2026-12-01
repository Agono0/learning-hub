import { expect, it } from 'vitest'
import { createPage } from '../src/pages/operations'
import {
  activePageList,
  archivedPageList,
  pageArchive,
  setPageArchived,
} from '../src/pages/archive'
import type { PageMap } from '../src/pages/types'
it('archives only the selected metadata, keeps its position, and restores it', () => {
  const original = createPage(new Map(), {
    workspaceId: '00000000000000000000000001',
    title: 'Reading',
    id: '00000000000000000000000002',
  }).changed[0]
  const pages: PageMap = new Map([[original.id, original]])
  const archived = setPageArchived(pages, original.id, '00000000000000000000000001', true, 1000)
  expect(archived.position).toBe(original.position)
  expect(archived.parentId).toBe(original.parentId)
  expect(pageArchive(archived)?.archivedAt).toBe(1000)
  expect(activePageList([archived])).toEqual([])
  expect(archivedPageList([archived], 'reading')).toEqual([archived])
  expect(archivedPageList([archived], 'missing')).toEqual([])
  const restored = setPageArchived(
    new Map([[archived.id, archived]]),
    archived.id,
    '00000000000000000000000001',
    false,
    2000,
  )
  expect(restored.position).toBe(original.position)
  expect(pageArchive(restored)?.archived).toBe(false)
  expect(pageArchive(restored)?.archivedAt).toBe(1000)
  expect(() =>
    setPageArchived(
      new Map([[original.id, { ...original, deletedAt: 1 }]]),
      original.id,
      '00000000000000000000000001',
      false,
    ),
  ).toThrow()
})
