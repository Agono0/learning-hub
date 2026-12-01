import { describe, expect, it } from 'vitest'
import {
  BOARD_VIEWS_LIMIT,
  BOARD_VIEWS_STORAGE_KEY,
  boardViewsSync,
  deviceLocalReason,
  parseBoardViews,
  saveBoardView,
  storedBoardViewSchema,
  type StoredBoardView,
} from '../src/platform-board-views'

function view(id: string): StoredBoardView {
  return {
    id,
    name: `View ${id}`,
    kind: 'custom',
    columns: [
      {
        id: `col-${id}`,
        label: 'Doing',
        chip: { id: 'builtin:doing', label: 'Doing', filter: {}, apply: {} },
      },
    ],
  }
}

describe('custom board views (PLAT-976)', () => {
  it('validates through core and reloads intact (rule 2, acceptance 1)', () => {
    expect(BOARD_VIEWS_STORAGE_KEY).toBe('lh-board-views')
    const parsed = parseBoardViews(JSON.stringify([view('a')]))
    expect(parsed).toHaveLength(1)
    expect(storedBoardViewSchema.safeParse(parsed[0]).success).toBe(true)
    expect(parsed[0]!.columns[0]!.chip.label).toBe('Doing')
  })

  it('degrades a corrupt record to no custom views (rule 3, acceptance 2)', () => {
    expect(parseBoardViews(null)).toEqual([])
    expect(parseBoardViews('{oops')).toEqual([])
    expect(parseBoardViews('{}')).toEqual([])
    expect(parseBoardViews(JSON.stringify([{ id: 'a' }, view('b')]))).toHaveLength(1)
    expect(parseBoardViews(JSON.stringify([{ ...view('a'), kind: 'kanban' }]))).toEqual([])
  })

  it('caps at twenty at save time (rule 4, acceptance 3)', () => {
    expect(BOARD_VIEWS_LIMIT).toBe(20)
    let views: StoredBoardView[] = []
    for (let index = 0; index < 21; index++) views = saveBoardView(views, view(`v${index}`))
    expect(views).toHaveLength(20)
    expect(views[0]!.id).toBe('v20')
  })

  it('replaces a view with the same id and states why it is device-local (rule 1)', () => {
    const saved = saveBoardView([view('a')], { ...view('a'), name: 'Renamed' })
    expect(saved).toHaveLength(1)
    expect(saved[0]!.name).toBe('Renamed')
    expect(boardViewsSync()).toBe(false)
    expect(deviceLocalReason()).toContain('single filter')
  })
})
