import { describe, it, expect } from 'vitest'
import { CATALOGS } from '../src/i18n/index'
import { createAnchor } from '../src/anchors'
import {
  autoFinish,
  bulkFinish,
  clampPercent,
  clearHistory,
  continueCard,
  dismissForToday,
  dueSave,
  exportHistory,
  finishDoc,
  finishLabel,
  isDismissed,
  mergeOfflinePosition,
  noteScroll,
  pinRecent,
  progressLabel,
  recentFromPosition,
  recordOpen,
  removeRecent,
  reopenDoc,
  resolvePositions,
  restoreInkResume,
  resumePoint,
  saveInkResume,
  searchHistory,
  touchRecent,
  type HistoryEntry,
  type ReadingPosition,
  type RecentEntry,
} from '../src/resume-reading'

const doc = (words: number): string => Array.from({ length: words }, (_, i) => `w${i}`).join(' ')

const position = (over: Partial<ReadingPosition> = {}): ReadingPosition => ({
  docId: 'doc-1',
  deviceId: 'phone',
  percent: 50,
  updatedAt: '2026-12-02T09:00:00.000Z',
  ...over,
})

describe('RSM-001 resume where you left off', () => {
  it('position 50 of 1000 starts at word 500, and the ends clamp', () => {
    expect(resumePoint(doc(1000), 1000, { percent: 50 }).fromWord).toBe(500)
    expect(resumePoint(doc(1000), 1000, { percent: -10 }).fromWord).toBe(0)
    expect(resumePoint(doc(1000), 1000, { percent: 150 }).fromWord).toBe(1000)
    expect(clampPercent(-5)).toBe(0)
    expect(clampPercent(130)).toBe(100)
    // A position that is not a number reads as the start, not NaN.
    expect(clampPercent(Number.NaN)).toBe(0)
  })

  it('an anchor beats the percentage, and a lost anchor falls back and says it is estimated', () => {
    const text = 'A B C target phrase D E F'
    const anchor = createAnchor(text, 6, 19)!
    const found = resumePoint(text, 7, { percent: 90, anchor })
    expect(found.found).toBe('anchor')
    expect(found.estimated).toBe(false)
    expect(found.fromWord).toBe(3)

    const lost = resumePoint('a different document entirely', 4, { percent: 50, anchor })
    expect(lost.found).toBe('percent')
    expect(lost.estimated).toBe(true)
    expect(lost.fromWord).toBe(2)
  })

  it('saving waits for two seconds of quiet, not for every scroll', () => {
    const pending = noteScroll({ percent: 10 }, 1000)
    expect(dueSave(pending, 1500)).toBeNull()
    expect(dueSave(noteScroll({ percent: 20 }, 1600), 3600)?.percent).toBe(20)
    expect(dueSave(null, 9999)).toBeNull()
  })

  it('an offline position merges by newest timestamp', () => {
    const older = position({ updatedAt: '2026-12-01T00:00:00.000Z', percent: 10 })
    const newer = position({ updatedAt: '2026-12-02T00:00:00.000Z', percent: 60 })
    expect(mergeOfflinePosition(older, newer)?.percent).toBe(60)
    expect(mergeOfflinePosition(newer, older)?.percent).toBe(60)
    expect(mergeOfflinePosition(null, newer)?.percent).toBe(60)
    expect(mergeOfflinePosition(older, null)?.percent).toBe(10)
  })
})

describe('RSM-002 recent list, RSM-004 continue card', () => {
  const entry = (id: string, over: Partial<RecentEntry> = {}): RecentEntry => ({
    docId: id,
    title: `Doc ${id}`,
    percent: 20,
    openedAt: '2026-12-02T09:00:00.000Z',
    ...over,
  })

  it('caps at twenty, keeps pins and moves a reopened document to the front', () => {
    let list: RecentEntry[] = []
    for (let i = 0; i < 25; i += 1) list = touchRecent(list, entry(`d${i}`))
    expect(list).toHaveLength(20)
    expect(list[0]!.docId).toBe('d24')
    list = pinRecent(list, 'd5', true)
    expect(list[0]!.docId).toBe('d5')
    list = touchRecent(list, entry('d3'))
    expect(list[0]!.docId).toBe('d5')
    expect(list[1]!.docId).toBe('d3')
    expect(removeRecent(list, 'd3').some((e) => e.docId === 'd3')).toBe(false)
    expect(progressLabel(37.4)).toEqual({ key: 'resume.progress', params: { percent: 37 } })
    expect(recentFromPosition(position(), 'Spacing').title).toBe('Spacing')
  })

  it('the continue card shows the newest unfinished document, and dismissal lasts the day', () => {
    const list = [entry('d1', { percent: 40 }), entry('d2')]
    const card = continueCard(list, new Set(), {}, '2026-12-02')
    expect(card?.docId).toBe('d1')
    expect(card?.label.params.percent).toBe(40)
    expect(continueCard(list, new Set(['d1']), {}, '2026-12-02')?.docId).toBe('d2')
    expect(continueCard(list, new Set(), dismissForToday('2026-12-02'), '2026-12-02')).toBeNull()
    expect(continueCard(list, new Set(), dismissForToday('2026-12-02'), '2026-12-03')?.docId).toBe(
      'd1',
    )
    expect(isDismissed(dismissForToday('2026-12-02'), '2026-12-02')).toBe(true)
    expect(continueCard(list, new Set(), {}, '2026-12-02', { focusMode: true })).toBeNull()
    expect(continueCard([], new Set(), {}, '2026-12-02')).toBeNull()
  })
})

describe('RSM-003 history, RSM-005 finish', () => {
  const log: HistoryEntry[] = [{ docId: 'd1', title: 'أحمد في القاهرة', openedAt: '2026-12-01' }]

  it('records only when on, searches with the Arabic fold, clears, and exports locally', () => {
    expect(
      recordOpen(log, { docId: 'd2', title: 'B', openedAt: '2026-12-02' }, { enabled: false }),
    ).toHaveLength(1)
    const next = recordOpen(
      log,
      { docId: 'd2', title: 'B', openedAt: '2026-12-02' },
      { enabled: true },
    )
    expect(next[0]!.docId).toBe('d2')
    expect(searchHistory(log, 'احمد')).toHaveLength(1)
    expect(exportHistory(log)).toBe('2026-12-01\tأحمد في القاهرة')
    expect(clearHistory()).toEqual([])
  })

  it('finishes by hand or at the optional line, and reopening resets nothing else', () => {
    expect(finishDoc()).toEqual({ finished: true })
    expect(reopenDoc()).toEqual({ finished: false })
    expect(autoFinish(99, { enabled: true })).toEqual({ finished: true, automatic: true })
    expect(autoFinish(50, { enabled: true }).finished).toBe(false)
    // Off by default: the line does nothing unless the reader turned it on.
    expect(autoFinish(99, {}).finished).toBe(false)
    // A manual reopen is not undone by the automatic line on the next open.
    expect(autoFinish(99, { enabled: true, state: { finished: false } }).finished).toBe(true)
    expect([...bulkFinish(['a', 'b'], new Set(['c']), true)].sort()).toEqual(['a', 'b', 'c'])
    expect(finishLabel(true).key).toBe('resume.finished')
  })
})

describe('RSM-006 device conflict, RSM-007 ink resume', () => {
  it('prompts only when the devices are far apart, and remembers a choice', () => {
    const close = resolvePositions([
      position({ percent: 50 }),
      position({ deviceId: 'tablet', percent: 55 }),
    ])
    expect(close.prompt).toBe(false)
    expect(close.position?.deviceId).toBe('phone')
    const far = resolvePositions([
      position({ percent: 30 }),
      position({ deviceId: 'tablet', percent: 65 }),
    ])
    expect(far.prompt).toBe(true)
    expect(far.options).toHaveLength(2)
    const remembered = resolvePositions(
      [position({ percent: 30 }), position({ deviceId: 'tablet', percent: 65 })],
      { docId: 'doc-1', deviceId: 'tablet' },
    )
    expect(remembered.prompt).toBe(false)
    expect(remembered.position?.deviceId).toBe('tablet')
    expect(resolvePositions([]).position).toBeNull()
  })

  it('restores page, zoom and tool, and never a selection', () => {
    const saved = saveInkResume({
      docId: 'nb-1',
      page: 12,
      zoom: 12,
      tool: 'pen',
      updatedAt: '2026-12-02T09:00:00.000Z',
    })
    expect(saved.zoom).toBe(4)
    expect(saved.page).toBe(12)
    expect(restoreInkResume(saved)).toEqual({ page: 12, zoom: 4, tool: 'pen' })
    expect(restoreInkResume(null, 3)).toEqual({ page: 3, zoom: 1 })
    expect(saveInkResume({ docId: 'nb', page: 0, zoom: 0.01, updatedAt: 'x' }).page).toBe(1)
  })
})

describe('resume message keys resolve in both locales', () => {
  it('every key the module can return has English and Arabic text', () => {
    const keys = [
      'resume.progress',
      'resume.resumed',
      'resume.estimated',
      'resume.startOver',
      'resume.finished',
      'resume.unfinished',
      'resume.conflict.title',
      'resume.conflict.keep',
      'resume.recent.empty',
      'resume.recent.pin',
      'resume.recent.remove',
      'resume.history.off',
      'resume.card.dismiss',
    ]
    for (const key of keys) {
      expect(CATALOGS.en[key], `en:${key}`).toBeTruthy()
      expect(CATALOGS.ar[key], `ar:${key}`).toBeTruthy()
    }
    expect(keys).toContain(progressLabel(50).key)
    expect(keys).toContain(finishLabel(false).key)
  })
})
