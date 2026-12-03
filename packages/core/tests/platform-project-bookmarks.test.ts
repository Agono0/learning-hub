import { describe, expect, it } from 'vitest'
import {
  PROJECT_BOOKMARKS_STORAGE_KEY,
  addBookmark,
  bookmarkTitle,
  bookmarksForProject,
  bookmarksSync,
  parseProjectBookmarks,
  type ProjectBookmark,
} from '../src/platform-project-bookmarks'

function row(overrides: Partial<ProjectBookmark> = {}): ProjectBookmark {
  return {
    id: 'bm-1',
    projectId: 7,
    type: 'command',
    value: 'npm test',
    title: null,
    createdAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  }
}

describe('project bookmarks (PLAT-972)', () => {
  it('round-trips a row and falls back to the value for its title (rule 1)', () => {
    expect(PROJECT_BOOKMARKS_STORAGE_KEY).toBe('lh-project-bookmarks')
    const store = parseProjectBookmarks(JSON.stringify({ '7': [row()] }))
    expect(store['7']).toEqual([row()])
    expect(bookmarkTitle(row())).toBe('npm test')
    expect(bookmarkTitle(row({ title: 'Run the suite' }))).toBe('Run the suite')
  })

  it('reads corrupt storage as empty (rule 2, acceptance 2)', () => {
    expect(parseProjectBookmarks(null)).toEqual({})
    expect(parseProjectBookmarks('{oops')).toEqual({})
    expect(parseProjectBookmarks('[]')).toEqual({})
    expect(parseProjectBookmarks(JSON.stringify({ '7': 'not rows' }))).toEqual({})
    expect(
      parseProjectBookmarks(JSON.stringify({ '7': [row(), { id: 'x', type: 'nope' }] })),
    ).toEqual({ '7': [row()] })
  })

  it('keeps two identical commands as two rows (rule 4, acceptance 3)', () => {
    let store = addBookmark({}, row())
    store = addBookmark(store, row({ id: 'bm-2' }))
    expect(bookmarksForProject(store, 7)).toHaveLength(2)
  })

  it('keys one store for every project and filters per project (rule 5)', () => {
    const store = { '7': [row()], '8': [row({ id: 'bm-9', projectId: 8 })] }
    expect(bookmarksForProject(store, 7).map((item) => item.id)).toEqual(['bm-1'])
    expect(bookmarksForProject(store, 99)).toEqual([])
    expect(bookmarksSync()).toBe(false)
  })
})
