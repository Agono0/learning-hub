import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { acknowledgeProgress, emptyHandOverrides } from '@learning-hub/core/curriculum/authoring'
import { courseToText } from '../src/components/course-authoring/analysis'
import { EXAMPLE_COURSE } from '../src/components/course-authoring/example-course'
import {
  AUTHORING_STORAGE_KEY,
  serializeState,
  defaultState,
} from '../src/components/course-authoring/state'
import {
  HandMarksStudio,
  MergeAck,
  studyDayKeys,
  viewFromStorage,
} from '../src/components/course-authoring/HandMarksStudio'
import {
  HAND_MARKS_MAX_CHARS,
  clearMark,
  markCounts,
  marksFor,
  readHandMarks,
  serializeHandMarks,
  setLevel,
  setMatch,
  setOutcomeLessons,
  withMarks,
  writeHandMarks,
} from '../src/components/course-authoring/hand-marks-state'
import { copy } from './support/copy'
const en = createTranslator('en').t

const stored = (source: string) => serializeState({ ...defaultState(), source })

describe('hand marks state', () => {
  it('reads nothing as no marks and garbage as unreadable', () => {
    expect(readHandMarks(null)).toEqual({ stored: { courses: {} }, unreadable: false })
    expect(readHandMarks('{').unreadable).toBe(true)
    expect(readHandMarks('{"version":2}').unreadable).toBe(true)
    expect(readHandMarks('x'.repeat(HAND_MARKS_MAX_CHARS + 1)).unreadable).toBe(true)
  })

  it('round-trips marks by course slug', () => {
    let m = emptyHandOverrides()
    m = setLevel(m, 'l1', 'analyze', '  because  ')
    m = setMatch(m, 'modules[0].lessons[0].exercises[0]', false)
    m = setOutcomeLessons(m, 'An outcome', ['l1', 'l1', 'l2'])
    const s = withMarks({ courses: {} }, 'c', m)
    const back = readHandMarks(serializeHandMarks(s)).stored
    expect(marksFor(back, 'c').levels.l1).toEqual({ level: 'analyze', note: 'because' })
    expect(marksFor(back, 'c').outcomes['An outcome']!.lessons).toEqual(['l1', 'l2'])
    expect(marksFor(back, 'other')).toEqual(emptyHandOverrides())
    expect(markCounts(m)).toEqual({ matches: 1, levels: 1, outcomes: 1 })
  })

  it('clearing the last mark removes the course from storage', () => {
    const m = setLevel(emptyHandOverrides(), 'l1', 'apply')
    const s = withMarks({ courses: {} }, 'c', m)
    expect(Object.keys(s.courses)).toEqual(['c'])
    expect(withMarks(s, 'c', clearMark(m, 'levels', 'l1')).courses).toEqual({})
  })

  it('reports a blocked or full storage as a failed write', () => {
    const throwing = {
      setItem() {
        throw new Error('blocked')
      },
    }
    expect(writeHandMarks(throwing, { courses: {} })).toBe(false)
    const ok: Record<string, string> = {}
    expect(writeHandMarks({ setItem: (k, v) => void (ok[k] = v) }, { courses: {} })).toBe(true)
  })

  it('studyDayKeys counts forward over a month end and refuses a bad date', () => {
    expect(studyDayKeys('2026-12-30', 4)).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ])
    expect(studyDayKeys('not-a-date', 3)).toEqual([])
    expect(studyDayKeys('2026-12-01', 9999)).toHaveLength(366)
  })
})

describe('viewFromStorage', () => {
  it('maps nothing, a bad course and a good course to the three views', () => {
    expect(viewFromStorage(null).kind).toBe('empty')
    expect(viewFromStorage(stored('')).kind).toBe('empty')
    expect(viewFromStorage('{"nope"').kind).toBe('error')
    expect(viewFromStorage(stored('{ "lhcf": 1 }')).kind).toBe('error')
    const ok = viewFromStorage(stored(courseToText(EXAMPLE_COURSE)))
    expect(ok.kind).toBe('ok')
    expect(AUTHORING_STORAGE_KEY).toContain('course-authoring')
  })
})

describe('HandMarksStudio states', () => {
  const html = (initial: Parameters<typeof HandMarksStudio>[0]['initial'], locale = 'en') =>
    renderToString(React.createElement(HandMarksStudio, { locale, initial }))

  it('loading', () => {
    const h = html({ kind: 'loading' })
    expect(h).toContain('data-testid="hand-loading"')
    expect(h).toContain('Reading your course')
  })

  it('says the marks stay in this browser, in both locales', () => {
    // The marks are browser-local by design, and the page never said so: an author who marked a
    // syllabus on one machine had no way to know the work does not follow them to another.
    for (const initial of [
      { kind: 'loading' as const },
      viewFromStorage(stored(courseToText(EXAMPLE_COURSE))),
    ])
      expect(html(initial)).toContain('data-testid="hand-local"')
    expect(html({ kind: 'loading' })).toContain('saved in this browser only')
    expect(html({ kind: 'loading' }, 'ar')).toContain('محفوظة في المتصفح ده بس')
  })

  it('empty, with the way out', () => {
    const h = html({ kind: 'empty' })
    expect(h).toContain('No course to mark yet')
    expect(h).toContain('href="/course-authoring"')
  })

  it('error lists the problems and cuts at eight', () => {
    const errors = Array.from({ length: 11 }, (_, i) => ({ path: `p${i}`, message: `bad ${i}` }))
    const h = html({ kind: 'error', errors })
    expect(h).toContain('This course could not be read')
    expect(h).toContain('bad 7')
    expect(h).not.toContain('bad 8')
    expect(h).toContain(copy('a14.hand.error.more', { count: 3 }))
  })

  it('ok renders every section with the course', () => {
    const v = viewFromStorage(stored(courseToText(EXAMPLE_COURSE)))
    const h = html(v)
    for (const id of [
      'hand-levels',
      'hand-matches',
      'hand-outcomes',
      'hand-slugs',
      'hand-plan',
      'hand-merge',
    ])
      expect(h).toContain(`data-testid="${id}"`)
    expect(h).toContain(EXAMPLE_COURSE.title)
    expect(h).toContain('dir="ltr"')
    expect(h).toContain('lang="en"')
    expect(h).toContain('data-testid="hand-merge-none-inputs"')
  })

  it('Arabic renders right to left with Arabic copy and no English fallback keys', () => {
    const v = viewFromStorage(stored(courseToText(EXAMPLE_COURSE)))
    const h = html(v, 'ar')
    expect(h).toContain('dir="rtl"')
    expect(h).toContain('lang="ar"')
    expect(h).toContain('علامات يدوية')
    expect(h).not.toMatch(/a14\.hand\./)
    expect(html({ kind: 'empty' }, 'ar')).toContain('مفيش مقرر نعلّم عليه لسه')
  })
})

describe('MergeAck panel', () => {
  const t = createTranslator('en')
  const render = (impact: string[], ack = null as ReturnType<typeof acknowledgeProgress> | null) =>
    renderToString(React.createElement(MergeAck, { t, impact, ack, setAck: () => {} }))

  it('says nothing blocks when no lesson is touched', () => {
    expect(render([])).toContain(en('a14.hand.merge.none'))
  })

  it('lists the impact and asks for the acknowledgement', () => {
    const impact = ['Lesson "a" is removed.']
    const h = render(impact)
    expect(h).toContain('Lesson &quot;a&quot; is removed.')
    expect(h).toContain('Read the list above, then acknowledge it.')
  })

  it('shows the acknowledged state, and the stale state after the impact changes', () => {
    const impact = ['Lesson "a" is removed.']
    const ack = acknowledgeProgress(impact, new Date(0))
    expect(render(impact, ack)).toContain('Acknowledged. You can apply the merge.')
    expect(render([...impact, 'Lesson "b" is removed.'], ack)).toContain(
      'The merge changed after you acknowledged it',
    )
  })
})
