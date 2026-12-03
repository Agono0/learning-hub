import { expect, it } from 'vitest'
import { createPage } from '../src/pages/operations'
import {
  activePageList,
  archivedPageList,
  pageArchive,
  setPageArchived,
} from '../src/pages/archive'
import type { PageMap } from '../src/pages/types'
import { compareSiblings } from '../src/blocks/order'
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

it('restores a page whose old key was taken to the end of the list, where a01 sorts last', () => {
  // 'a01' is the last key in page order (base-62, compared as plain strings) but a collator puts
  // it first, so a restore that read the last sibling through a collator picked 'I' and handed
  // back a key ('J') that landed before a page the member had already placed.
  const workspaceId = '00000000000000000000000001'
  const made = (id: string, position: string) => {
    const created = createPage(new Map(), { workspaceId, title: id, id }).changed[0]!
    return { ...created, position }
  }
  const first = made('00000000000000000000000010', 'a01')
  const second = made('00000000000000000000000011', 'I')
  const restoredPage = {
    ...made('00000000000000000000000012', 'I'),
    properties: {
      _designerArchive: { archived: true, archivedAt: 1000, position: 'I' },
    },
  }
  const pages: PageMap = new Map([
    [first.id, first],
    [second.id, second],
    [restoredPage.id, restoredPage],
  ])
  const restored = setPageArchived(pages, restoredPage.id, workspaceId, false, 2000)
  expect(pageArchive(restored)?.archived).toBe(false)
  expect([first, second, restored].sort(compareSiblings).at(-1)!.id).toBe(restored.id)
})
