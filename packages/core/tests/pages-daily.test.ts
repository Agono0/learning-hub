import { describe, expect, it } from 'vitest'
import {
  createPage,
  findDailyPage,
  findDailyTemplate,
  dailyPagesInMonth,
  isDailyDate,
  localDateKey,
  renderTemplate,
  templateNames,
  templateVariables,
  trashPage,
  type PageMap,
} from '../src/pages/index'

const WS = '01HZZZZZZZZZZZZZZZZZZZZZZZ'
const id = (n: number) => '01HZZZZZZZZZZZZZZZZZZZZZ' + String(n).padStart(2, '0')
const base = new Map() as PageMap

describe('daily dates', () => {
  it('accepts real calendar days only', () => {
    expect(isDailyDate('2026-11-29')).toBe(true)
    expect(isDailyDate('2024-02-29')).toBe(true)
    expect(isDailyDate('2026-02-29')).toBe(false)
    expect(isDailyDate('2026-13-01')).toBe(false)
    expect(isDailyDate('2026-1-1')).toBe(false)
    expect(isDailyDate('2026-04-31')).toBe(false)
    expect(isDailyDate(20261129)).toBe(false)
  })
  it('reads the local calendar day, not UTC', () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(localDateKey(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31')
  })
})

describe('template variables', () => {
  const now = new Date(2026, 10, 29, 7, 5)
  it('expands the four variables and nothing else', () => {
    const vars = templateVariables({ date: '2026-11-29', now })
    expect(vars).toEqual({
      date: '2026-11-29',
      weekday: 'Sunday',
      time: '07:05',
      title: '2026-11-29',
    })
    expect(renderTemplate('# {{title}}\n{{ weekday }} {{date}} at {{time}}', vars)).toBe(
      '# 2026-11-29\nSunday 2026-11-29 at 07:05',
    )
  })
  it('shows an unknown name as [name] and never expands a value twice', () => {
    const vars = templateVariables({ date: '2026-11-29', now, title: '{{date}}' })
    expect(renderTemplate('{{mood}} {{title}}', vars)).toBe('[mood] {{date}}')
    expect(templateNames('{{date}} {{date}} {{mood}}')).toEqual({
      known: ['date'],
      unknown: ['mood'],
    })
  })
  it('gives an Arabic weekday for the date itself, whatever the zone', () => {
    const vars = templateVariables({ date: '2026-11-29', now, locale: 'ar' })
    expect(vars.weekday).toBe('الأحد')
  })
  it('falls back to English for a bad locale and rejects bad dates and huge templates', () => {
    expect(templateVariables({ date: '2026-11-29', now, locale: 'not a locale' }).weekday).toBe(
      'Sunday',
    )
    expect(() => templateVariables({ date: '2026-02-30', now })).toThrow('real date')
    expect(() =>
      renderTemplate('x'.repeat(500_001), templateVariables({ date: '2026-11-29', now })),
    ).toThrow('size')
  })
})

describe('finding daily pages', () => {
  it('prefers a live page, then the latest trashed one, and ignores other workspaces', () => {
    let pages = base
    for (const [n, date] of [
      [1, '2026-11-29'],
      [2, '2026-11-29'],
      [3, '2026-11-30'],
    ] as const)
      pages = createPage(
        pages,
        { id: id(n), workspaceId: WS, title: date, properties: { daily: date } },
        1000 + n,
      ).pages
    expect(findDailyPage(pages.values(), WS, '2026-11-29')?.id).toBe(id(1))
    expect(findDailyPage(pages.values(), '01HZZZZZZZZZZZZZZZZZZZZZZY', '2026-11-29')).toBeNull()
    pages = trashPage(pages, id(1), WS, 2000).pages
    expect(findDailyPage(pages.values(), WS, '2026-11-29')?.id).toBe(id(2))
    pages = trashPage(pages, id(2), WS, 3000).pages
    const found = findDailyPage(pages.values(), WS, '2026-11-29')!
    expect(found.id).toBe(id(2))
    expect(found.deletedAt).not.toBeNull()
    expect(dailyPagesInMonth(pages.values(), WS, '2026-11').map((p) => p.id)).toEqual([id(3)])
  })
  it('does not treat a non-doc page or a bad property as a daily note', () => {
    let pages = createPage(
      base,
      { id: id(1), workspaceId: WS, kind: 'template', properties: { daily: '2026-11-29' } },
      1000,
    ).pages
    pages = createPage(
      pages,
      { id: id(2), workspaceId: WS, properties: { daily: '2026-02-30' } },
      1001,
    ).pages
    expect(findDailyPage(pages.values(), WS, '2026-11-29')).toBeNull()
  })
  it('finds one live template by role', () => {
    const pages = createPage(
      base,
      { id: id(1), workspaceId: WS, kind: 'template', properties: { role: 'daily-template' } },
      1000,
    ).pages
    expect(findDailyTemplate(pages.values(), WS)?.id).toBe(id(1))
    expect(findDailyTemplate(pages.values(), '01HZZZZZZZZZZZZZZZZZZZZZZY')).toBeNull()
  })
})
