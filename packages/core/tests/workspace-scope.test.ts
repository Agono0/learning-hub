import { expect, it } from 'vitest'
import { createPage } from '../src/pages'
import { requireWorkspace, workspacePages } from '../src/workspaces'
const w = '00000000000000000000000001',
  other = '00000000000000000000000002'
it('fails closed for missing or deleted workspace and never falls back', () => {
  const workspaces = new Map([
    [w, { id: w, name: 'عربي', icon: null, createdAt: 1, deletedAt: null }],
  ])
  expect(requireWorkspace(workspaces, w).name).toBe('عربي')
  expect(() => requireWorkspace(workspaces, other)).toThrow('unavailable')
  expect(() => requireWorkspace(workspaces, 'invalid')).toThrow('ULID')
  workspaces.set(w, { ...workspaces.get(w)!, deletedAt: 2 } as never)
  expect(() => requireWorkspace(workspaces, w)).toThrow('unavailable')
})
it('filters page lists by workspace and deletion state', () => {
  let pages = createPage(new Map(), { id: '00000000000000000000000003', workspaceId: w }, 1).pages
  pages = createPage(pages, { id: '00000000000000000000000004', workspaceId: other }, 1).pages
  expect(workspacePages(pages, w)).toHaveLength(1)
  pages.set('00000000000000000000000003', {
    ...pages.get('00000000000000000000000003')!,
    deletedAt: 2,
    deletedRootId: other,
  })
  expect(workspacePages(pages, w)).toEqual([])
  expect(workspacePages(pages, w, true)).toHaveLength(1)
})
