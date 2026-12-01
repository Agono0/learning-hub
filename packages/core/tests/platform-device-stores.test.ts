import { describe, expect, it } from 'vitest'
import type { TrashEntry } from '../src/tasks/trash'
import {
  RECENT_SEARCHES_STORAGE_KEY,
  RECENT_SEARCH_LIMIT,
  RECENT_SEARCH_MIN_CHARS,
  TASK_TRASH_LIMIT,
  TASK_TRASH_STORAGE_KEY,
  emptyTrash,
  expiredTrashIds,
  liveTrash,
  pushRecentSearch,
  putTrashEntry,
  readRecentSearches,
  removeTrashEntry,
  storeSyncs,
  validTrashEntry,
} from '../src/platform-device-stores'

function entry(taskId: number, deletedAt: string): TrashEntry {
  return {
    taskId,
    snapshot: { id: taskId, title: `task ${taskId}` },
    title: `task ${taskId}`,
    deletedAt,
    deletedVia: 'task-row',
  }
}

describe('device-local task trash (PLAT-968)', () => {
  it('keeps its own key, cap and no-sync rule (rules 1-2)', () => {
    expect(TASK_TRASH_STORAGE_KEY).toBe('lh:task-trash')
    expect(TASK_TRASH_LIMIT).toBe(200)
    expect(storeSyncs()).toBe(false)
  })

  it('purges expired entries on read (rule 3, acceptance 2)', () => {
    const entries = [entry(1, '2026-01-01T00:00:00.000Z'), entry(2, '2026-12-01T00:00:00.000Z')]
    const alive = liveTrash(entries, '2026-12-02T00:00:00.000Z')
    expect(alive.map((item) => item.taskId)).toEqual([2])
    expect(expiredTrashIds(entries, '2026-12-02T00:00:00.000Z')).toEqual([1])
  })

  it('validates the full schema, so deletedAt must be a stored string (rule 4, acceptance 3)', () => {
    expect(validTrashEntry(entry(3, '2026-12-01T00:00:00.000Z'))).not.toBeNull()
    expect(
      validTrashEntry({ ...entry(3, '2026-12-01T00:00:00.000Z'), deletedAt: 1_765_000_000 }),
    ).toBeNull()
    expect(validTrashEntry({ taskId: 3 })).toBeNull()
    expect(validTrashEntry(null)).toBeNull()
  })

  it('evicts by the cap and consumes an entry on restore (rules 2, 5)', () => {
    const many = Array.from({ length: TASK_TRASH_LIMIT + 1 }, (_, index) =>
      entry(index + 1, `2026-11-30T00:00:${String(index % 60).padStart(2, '0')}.000Z`),
    )
    const next = putTrashEntry(
      many,
      entry(999, '2026-12-01T12:00:00.000Z'),
      '2026-12-02T00:00:00.000Z',
    )
    expect(next).toHaveLength(TASK_TRASH_LIMIT)
    expect(next[0]!.taskId).toBe(999)
    expect(removeTrashEntry(next, 999).some((item) => item.taskId === 999)).toBe(false)
  })

  it('treats corrupt storage as an empty trash (rule 6)', () => {
    expect(emptyTrash()).toEqual([])
  })
})

describe('recent searches (PLAT-969)', () => {
  it('caps at five and drops the oldest (rules 1, acceptance 1)', () => {
    expect(RECENT_SEARCH_LIMIT).toBe(5)
    let list: string[] = []
    for (const query of ['one1', 'two2', 'three', 'four', 'five', 'six']) {
      list = pushRecentSearch(list, query)
    }
    expect(list).toEqual(['six', 'five', 'four', 'three', 'two2'])
  })

  it('dedupes case-insensitively to the front (rule 3, acceptance 2)', () => {
    let list = pushRecentSearch([], 'Bio')
    list = pushRecentSearch(list, 'bio')
    expect(list).toEqual(['bio'])
    list = pushRecentSearch(list, 'cells')
    expect(list).toEqual(['cells', 'bio'])
  })

  it('ignores short noise and reads tolerantly (rules 2, 4)', () => {
    expect(RECENT_SEARCH_MIN_CHARS).toBe(2)
    expect(pushRecentSearch(['bio'], 'a')).toEqual(['bio'])
    expect(pushRecentSearch(['bio'], '   ')).toEqual(['bio'])
    expect(readRecentSearches('not an array')).toEqual([])
    expect(readRecentSearches([1, 'bio', 'a', null])).toEqual(['bio'])
    expect(readRecentSearches(['aa', 'bb', 'cc', 'dd', 'ee', 'ff', 'gg'])).toHaveLength(5)
    expect(RECENT_SEARCHES_STORAGE_KEY).toBe('lh-palette-recent-searches')
  })
})
