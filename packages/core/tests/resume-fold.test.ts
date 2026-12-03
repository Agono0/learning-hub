/**
 * The three resume pieces that only the RSM-001..007 contract cases asked for (spec 18.46): the
 * history search folds Arabic, the history exports as CSV, a notebook page is clamped to the
 * document that exists, and three devices are compared as a pair rather than as a pile.
 */
import { describe, expect, it } from 'vitest'
import { choosePosition, type DevicePosition } from '../src/resume/conflict'
import { historyCsv, searchHistory, type HistoryEntry } from '../src/resume/history'
import { inkResumeInDocument } from '../src/resume/ink'

const entry = (id: string, title: string, openedAt: string): HistoryEntry => ({
  id,
  title,
  openedAt,
})

describe('history search and export (RSM-003)', () => {
  it('matches a title written with tashkeel from a query typed without it', () => {
    const list = [
      entry('a', 'مُقَدِّمة في النحو', '2026-12-01T09:00:00Z'),
      entry('b', 'Algebra', '2026-12-02T09:00:00Z'),
    ]
    expect(searchHistory(list, 'مقدمة').map((row) => row.id)).toEqual(['a'])
  })

  it('still ignores case and surrounding space', () => {
    const list = [entry('b', 'Algebra', '2026-12-02T09:00:00Z')]
    expect(searchHistory(list, '  ALGEB ').map((row) => row.id)).toEqual(['b'])
  })

  it('exports the log own columns as CSV, quoting a comma and a quote', () => {
    const csv = historyCsv([entry('a', 'Notes, part "one"', '2026-12-01T09:00:00Z')])
    expect(csv.split('\n')[0]).toBe('id,title,opened_at')
    expect(csv.split('\n')[1]).toBe('a,"Notes, part ""one""",2026-12-01T09:00:00Z')
  })
})

describe('ink resume in a document (RSM-007)', () => {
  it('clamps a page past the end to the last page and says so', () => {
    const view = inkResumeInDocument({ page: 40, zoom: 1, toolId: 'pen' }, 12)
    expect(view).toEqual({ page: 12, zoom: 1, toolId: 'pen', pageClamped: true })
  })

  it('leaves a page that exists alone', () => {
    expect(inkResumeInDocument({ page: 3, zoom: 2, toolId: null }, 12).pageClamped).toBe(false)
  })
})

describe('three devices, one document (RSM-006)', () => {
  const device = (deviceId: string, percent: number, updatedAt: string): DevicePosition => ({
    deviceId,
    percent,
    updatedAt,
  })

  it('compares the newest with the one it would replace, not with every device', () => {
    const choice = choosePosition([
      device('phone', 60, '2026-12-02T10:00:00Z'),
      device('tablet', 10, '2026-12-01T10:00:00Z'),
      device('desktop', 55, '2026-12-02T09:00:00Z'),
    ])
    // The tablet is 50 points behind, but the pair that matters (60 and 55) is 5 apart.
    expect(choice).toMatchObject({ kind: 'newest', deviceId: 'phone', percent: 60 })
  })

  it('prompts at exactly twenty points apart and names both devices', () => {
    const choice = choosePosition([
      device('phone', 60, '2026-12-02T10:00:00Z'),
      device('tablet', 40, '2026-12-01T10:00:00Z'),
    ])
    expect(choice.kind).toBe('prompt')
    if (choice.kind === 'prompt')
      expect(choice.options.map((o) => o.deviceId)).toEqual(['phone', 'tablet'])
  })

  it('a remembered choice wins without a prompt', () => {
    const choice = choosePosition(
      [device('phone', 60, '2026-12-02T10:00:00Z'), device('tablet', 10, '2026-12-01T10:00:00Z')],
      'tablet',
    )
    expect(choice).toMatchObject({ kind: 'newest', deviceId: 'tablet', percent: 10 })
  })

  it('a single position needs no comparison', () => {
    expect(choosePosition([device('phone', 30, '2026-12-02T10:00:00Z')]).kind).toBe('single')
  })
})
