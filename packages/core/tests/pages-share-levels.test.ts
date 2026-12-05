import { describe, expect, it } from 'vitest'
import {
  LEVEL_CHANGE_UNDO_MS,
  SHARE_LEVELS,
  SHARE_ROWS_PAGE_SIZE,
  changeLevel,
  dialogFocusPlan,
  headingCount,
  levelDescriptionKey,
  levelForRole,
  levelRank,
  orderShareRows,
  roleForLevel,
  rowEmail,
  shareRowsPage,
  sourceLabel,
  undoLevelChange,
  widerLevel,
  type ShareRow,
} from '../src/pages/share-levels'

function row(overrides: Partial<ShareRow> = {}): ShareRow {
  return {
    id: 'u1',
    kind: 'person',
    displayName: 'Sara',
    email: 'sara@example.com',
    level: 'edit',
    source: { kind: 'direct' },
    isOwner: false,
    isGuest: false,
    ...overrides,
  }
}

const owner = row({ id: 'owner', displayName: 'Omar', level: 'full', isOwner: true })
const inherited = row({
  id: 'u2',
  displayName: 'Nadia',
  level: 'view',
  source: { kind: 'inherited', from: { kind: 'page', id: 'p0', title: 'Parent page' } },
})

describe('levels', () => {
  it('lists the four levels widest first with a description each', () => {
    expect(SHARE_LEVELS.map((entry) => entry.level)).toEqual(['full', 'edit', 'comment', 'view'])
    for (const entry of SHARE_LEVELS) {
      expect(levelDescriptionKey(entry.level)).toBe(entry.descriptionKey)
      expect(entry.descriptionKey).toContain(entry.level)
    }
  })

  it('maps a level to its workspace role and back', () => {
    expect(levelForRole('commenter')).toBe('comment')
    expect(roleForLevel('comment')).toBe('commenter')
    expect(levelForRole('owner')).toBe('full')
    expect(roleForLevel('view')).toBe('viewer')
  })

  it('compares levels by width, not by list position', () => {
    expect(levelRank('full')).toBeGreaterThan(levelRank('edit'))
    expect(levelRank('view')).toBeGreaterThan(-1)
    expect(widerLevel('view', 'comment')).toBe('comment')
    expect(widerLevel('edit', 'full')).toBe('full')
  })
})

describe('rows', () => {
  it('lists the owner first, then people by level, then groups', () => {
    const rows = [
      row({ id: 'g1', kind: 'group', displayName: 'Team', level: 'edit' }),
      row({ id: 'v1', displayName: 'Zed', level: 'view' }),
      row({ id: 'e1', displayName: 'Ada', level: 'edit' }),
      owner,
    ]
    expect(orderShareRows(rows).map((entry) => entry.id)).toEqual(['owner', 'e1', 'v1', 'g1'])
  })

  it('pages rows 50 at a time', () => {
    const many = Array.from({ length: 52 }, (_, index) =>
      row({ id: `u${index}`, displayName: `Person ${index}` }),
    )
    const first = shareRowsPage(many)
    expect(first.items).toHaveLength(SHARE_ROWS_PAGE_SIZE)
    expect(first.hasMore).toBe(true)
    const second = shareRowsPage(many, 50)
    expect(second.items).toHaveLength(2)
    expect(second.hasMore).toBe(false)
  })

  it('counts the heading and hides an email the viewer may not see', () => {
    expect(headingCount([owner, inherited])).toEqual({
      count: 2,
      key: 'share.rows.count',
      params: { count: 2 },
    })
    expect(rowEmail(owner, true)).toBe('sara@example.com')
    expect(rowEmail(owner, false)).toBeNull()
  })

  it('labels a direct row and an inherited row that names its parent', () => {
    expect(sourceLabel(owner)).toEqual({ key: 'share.source.direct', from: null })
    const label = sourceLabel(inherited)
    expect(label.key).toBe('share.source.inherited')
    expect(label.from).toEqual({ kind: 'page', id: 'p0', title: 'Parent page' })
  })

  it('applies a level change at once with a 5 second undo', () => {
    const result = changeLevel({ rows: [owner, row()], rowId: 'u1', level: 'view', at: 1000 })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.rows.find((entry) => entry.id === 'u1')?.level).toBe('view')
    expect(result.undo).toEqual({
      rowId: 'u1',
      previous: 'edit',
      expiresAt: 1000 + LEVEL_CHANGE_UNDO_MS,
    })
    const undone = undoLevelChange({ rows: result.rows, undo: result.undo, at: 3000 })
    expect(undone.ok).toBe(true)
    if (!undone.ok) return
    expect(undone.rows.find((entry) => entry.id === 'u1')?.level).toBe('edit')
  })

  it('refuses an undo after 5 seconds and a change to the owner level', () => {
    expect(
      undoLevelChange({
        rows: [row()],
        undo: { rowId: 'u1', previous: 'edit', expiresAt: 5000 },
        at: 5001,
      }),
    ).toEqual({ ok: false, key: 'share.undo.expired' })
    expect(changeLevel({ rows: [owner], rowId: 'owner', level: 'view', at: 1 })).toEqual({
      ok: false,
      key: 'share.owner.level-fixed',
    })
    expect(changeLevel({ rows: [owner], rowId: 'gone', level: 'view', at: 1 })).toEqual({
      ok: false,
      key: 'share.row.unknown',
    })
  })

  it('plans a modal with trapped focus on the add field and Escape to close', () => {
    expect(dialogFocusPlan()).toEqual({
      modal: true,
      trapFocus: true,
      initialFocus: 'add-field',
      escape: 'close',
    })
  })
})
