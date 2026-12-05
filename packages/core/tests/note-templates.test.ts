import { describe, expect, it } from 'vitest'
import { createPage, type Page, type PageMap } from '../src/pages/index'
import {
  NOTE_TEMPLATE_VARIABLES,
  formatNoteDate,
  insertTemplateText,
  mergeTemplateProperties,
  noteTemplateNames,
  noteTemplateValues,
  renderNoteTemplate,
  templateChoices,
  contextWeekday,
  type NoteTemplateContext,
} from '../src/note-system/templates'

const now = new Date(2026, 10, 30, 9, 5)
const ctx: NoteTemplateContext = { date: '2026-11-30', now, locale: 'en', title: 'My note' }
const periodCtx: NoteTemplateContext = { ...ctx, period: { kind: 'weekly', key: '2026-W49' } }

describe('values', () => {
  it('fills the plain variables', () => {
    expect(noteTemplateValues(ctx)).toMatchObject({
      date: '2026-11-30',
      weekday: 'Monday',
      time: '09:05',
      title: 'My note',
      year: '2026',
      month: '11',
      monthName: 'November',
      day: '30',
      quarter: 'Q4',
      week: '49',
    })
    expect(noteTemplateValues(ctx).periodKey).toBeUndefined()
  })
  it('adds period variables inside a periodic note', () => {
    expect(noteTemplateValues(periodCtx)).toMatchObject({
      periodKey: '2026-W49',
      periodStart: '2026-11-30',
      periodEnd: '2026-12-06',
      previous: '2026-W48',
      next: '2026-W50',
    })
  })
  it('names weekdays and months in the locale', () => {
    expect(noteTemplateValues({ ...ctx, locale: 'ar' }).weekday).toBe('الاثنين')
    expect(noteTemplateValues({ ...ctx, locale: 'xx-invalid-@@' }).weekday).toBe('Monday')
  })
  it('refuses a bad date or period', () => {
    expect(() => noteTemplateValues({ ...ctx, date: '2026-02-30' })).toThrow()
    expect(() => noteTemplateValues({ ...ctx, period: { kind: 'weekly', key: 'x' } })).toThrow()
  })
  it('follows the week start for the week number', () => {
    expect(noteTemplateValues({ ...ctx, date: '2026-11-29', weekStart: 'sunday' }).week).toBe('48')
    expect(contextWeekday(ctx)).toBe(1)
  })
})

describe('formatting', () => {
  it('formats with tokens and literals', () => {
    const f = (s: string) => formatNoteDate(s, ctx)
    expect(f('YYYY-MM-DD')).toBe('2026-11-30')
    expect(f('YY/M/D')).toBe('26/11/30')
    expect(f('dddd, MMMM D')).toBe('Monday, November 30')
    expect(f('ddd MMM')).toBe('Mon Nov')
    expect(f('HH:mm')).toBe('09:05')
    expect(f('H:mm')).toBe('9:05')
    expect(f('[Week of] YYYY')).toBe('Week of 2026')
    expect(f('plain')).toBe('plain')
  })
})

describe('render', () => {
  it('replaces variables and formats', () => {
    const r = renderNoteTemplate(
      '# {{title}}\n{{date}} {{weekday}} {{date:DD/MM}} {{time:HH:mm}}',
      ctx,
    )
    expect(r.text).toBe('# My note\n2026-11-30 Monday 30/11 09:05')
    expect(r.unknown).toEqual([])
    expect(r.cursor).toBeNull()
  })
  it('keeps unknown names visible and reports them', () => {
    const r = renderNoteTemplate('{{nope}} {{previous}} {{date:YYYY}}', ctx)
    expect(r.text).toBe('[nope] [previous] 2026')
    expect(r.unknown).toEqual(['nope', 'previous'])
  })
  it('resolves previous and next inside a period', () => {
    expect(renderNoteTemplate('[[{{previous}}]] [[{{next}}]]', periodCtx).text).toBe(
      '[[2026-W48]] [[2026-W50]]',
    )
  })
  it('finds the cursor marker and removes it', () => {
    const r = renderNoteTemplate('Top\n{{cursor}}\nBottom {{cursor}}', ctx)
    expect(r.text).toBe('Top\n\nBottom ')
    expect(r.cursor).toBe(4)
  })
  it('does not expand a value that looks like a variable', () => {
    const r = renderNoteTemplate('{{title}}', { ...ctx, title: '{{date}}' })
    expect(r.text).toBe('{{date}}')
  })
  it('ignores NUL characters in the source', () => {
    expect(renderNoteTemplate('a\u0000b {{cursor}}', ctx)).toMatchObject({ text: 'ab ', cursor: 3 })
  })
  it('rejects oversize or non text templates', () => {
    expect(() => renderNoteTemplate('x'.repeat(500_001), ctx)).toThrow()
    expect(() => renderNoteTemplate(5 as unknown as string, ctx)).toThrow()
  })
  it('lists names by kind', () => {
    expect(noteTemplateNames('{{date}} {{date:YYYY}} {{x}} {{cursor}} {{title:bad}}')).toEqual({
      known: ['date', 'cursor'],
      unknown: ['x', 'title'],
    })
    expect(NOTE_TEMPLATE_VARIABLES).toContain('cursor')
  })
})

describe('picker', () => {
  const WS = '01HZZZZZZZZZZZZZZZZZZZZZZZ'
  let n = 0
  const add = (
    map: PageMap,
    title: string,
    kind: 'doc' | 'template',
    properties: Record<string, unknown> = {},
  ) => {
    n += 1
    return createPage(map, {
      workspaceId: WS,
      id: '01HZZZZZZZZZZZZZZZZZZZZZ' + String(n).padStart(2, '0'),
      title,
      kind,
      properties,
    }).pages
  }
  let map: PageMap = new Map()
  map = add(map, 'Meeting', 'template')
  map = add(map, 'Book review', 'template')
  map = add(map, 'Weekly', 'template', { role: 'weekly-template' })
  map = add(map, 'Daily template', 'template', { role: 'daily-template' })
  map = add(map, 'Not a template', 'doc')
  const pages = [...map.values()] as Page[]

  it('lists general templates first, then periodic, alphabetically', () => {
    expect(templateChoices(pages, WS).map((c) => c.title)).toEqual([
      'Book review',
      'Meeting',
      'Daily template',
      'Weekly',
    ])
  })
  it('marks the role', () => {
    const roles = Object.fromEntries(templateChoices(pages, WS).map((c) => [c.title, c.role]))
    expect(roles).toEqual({
      'Book review': null,
      Meeting: null,
      'Daily template': 'daily',
      Weekly: 'weekly',
    })
  })
  it('filters and ranks by prefix then substring', () => {
    expect(templateChoices(pages, WS, 'me').map((c) => c.title)).toEqual(['Meeting'])
    expect(templateChoices(pages, WS, 'EW').map((c) => c.title)).toEqual(['Book review'])
    expect(templateChoices(pages, WS, 'zzz')).toEqual([])
  })
  it('hides other workspaces and trashed templates', () => {
    expect(templateChoices(pages, 'other')).toEqual([])
    const trashed = pages.map((p) => (p.title === 'Meeting' ? { ...p, deletedAt: 5 } : p))
    expect(templateChoices(trashed, WS).map((c) => c.title)).not.toContain('Meeting')
  })
  it('reports variables from the bodies it is given', () => {
    const id = pages.find((p) => p.title === 'Meeting')!.id
    const c = templateChoices(pages, WS, 'meeting', new Map([[id, '{{date}} {{x}} {{cursor}}']]))
    expect(c[0].variables).toEqual(['date', 'cursor'])
  })
})

describe('insert', () => {
  it('inserts on its own lines at the cursor', () => {
    const r = insertTemplateText('Hello world', { text: 'T', cursor: null }, 5)
    expect(r.markdown).toBe('Hello\nT\n world')
    expect(r.cursor).toBe(7)
    expect(r.added).toBe(3)
  })
  it('adds no extra breaks at a line start or the end', () => {
    expect(insertTemplateText('A\nB', { text: 'T', cursor: null }, 2).markdown).toBe('A\nT\nB')
    expect(insertTemplateText('A\n', { text: 'T', cursor: null }, null).markdown).toBe('A\nT')
    expect(insertTemplateText('', { text: 'T', cursor: null }, null).markdown).toBe('T')
  })
  it('lands the cursor on the marker', () => {
    const r = insertTemplateText('Top', { text: 'X\nY\n', cursor: 2 }, null)
    expect(r.markdown).toBe('Top\nX\nY\n')
    expect(r.cursor).toBe(6)
  })
  it('replaces a selection and clamps offsets', () => {
    expect(
      insertTemplateText('abcdef', { text: 'T', cursor: null }, 0, { start: 4, end: 2 }).markdown,
    ).toBe('ab\nT\nef')
    expect(insertTemplateText('abc', { text: 'T', cursor: null }, 99).markdown).toBe('abc\nT')
    expect(insertTemplateText('abc', { text: 'T', cursor: null }, -4).markdown).toBe('T\nabc')
  })
})

describe('merge properties', () => {
  it('adds missing values, keeps existing ones and joins lists', () => {
    const merged = mergeTemplateProperties(
      { Status: 'open', tags: ['a'], note: '' },
      {
        status: 'new',
        tags: ['a', 'b'],
        note: 'filled',
        rating: 3,
        role: 'weekly-template',
        daily: '2026-11-30',
      },
    )
    expect(merged).toEqual({ Status: 'open', tags: ['a', 'b'], note: 'filled', rating: 3 })
  })
  it('does not change the inputs', () => {
    const note = { tags: ['a'] }
    mergeTemplateProperties(note, { tags: ['b'] })
    expect(note).toEqual({ tags: ['a'] })
  })
})
