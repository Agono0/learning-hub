import { describe, expect, it } from 'vitest'
import {
  CHECKLIST_ORDER,
  DURATION_MAX_MINUTES,
  PLACEHOLDER_MARKER,
  canPublish,
  languageSupported,
  runChecklist,
} from '../src/authoring/publish-check'
import { EXTERNAL_CHECK_CAP, checkLesson } from '../src/authoring/link-check'

const goodLesson = {
  title: 'Fractions',
  objectives: ['compare two fractions'],
  exercises: [{ id: 'e1', kind: 'choice' as const, correctAnswers: ['b'] }],
  durationMinutes: 20,
  language: 'ar',
  texts: ['Intro', 'Body'],
}

describe('publishing checklist (LMS-062)', () => {
  it('passes a complete lesson in the fixed item order', () => {
    const results = runChecklist(goodLesson)
    expect(results.map((r) => r.item)).toEqual([...CHECKLIST_ORDER])
    expect(results.every((r) => r.pass)).toBe(true)
    // Every row names the code a reader's catalog words (#7903), so a row that reaches a screen in
    // another language is a key and not this sentence.
    expect(results.every((r) => typeof r.outcome === 'string' && r.outcome !== '')).toBe(true)
    expect(canPublish(goodLesson)).toEqual({ allowed: true, failures: [] })
  })

  it('fails a missing title, objective or item with a reason', () => {
    const failures = canPublish({
      ...goodLesson,
      title: ' ',
      objectives: [],
      exercises: [],
    }).failures
    expect(failures.map((f) => f.item)).toEqual(['title', 'objective', 'item'])
    expect(failures[0]!.reason).toBe('no title')
  })

  it('refuses a duration outside one to 240 minutes', () => {
    expect(
      runChecklist({ ...goodLesson, durationMinutes: 0 }).find((r) => r.item === 'duration'),
    ).toMatchObject({ pass: false })
    expect(
      runChecklist({ ...goodLesson, durationMinutes: DURATION_MAX_MINUTES + 1 }).find(
        (r) => r.item === 'duration',
      ),
    ).toMatchObject({
      pass: false,
    })
    expect(
      runChecklist({ ...goodLesson, durationMinutes: DURATION_MAX_MINUTES }).find(
        (r) => r.item === 'duration',
      ),
    ).toMatchObject({
      pass: true,
    })
    expect(
      runChecklist({ ...goodLesson, durationMinutes: null }).find((r) => r.item === 'duration'),
    ).toMatchObject({ pass: false })
  })

  it('accepts a supported tag, a regional tag and the explicit mixed tag', () => {
    expect(languageSupported('ar-EG')).toBe(true)
    expect(languageSupported('en')).toBe(true)
    expect(languageSupported('mixed')).toBe(true)
    expect(languageSupported('xx')).toBe(false)
    expect(languageSupported(null)).toBe(false)
  })

  it('fails the placeholder scan and names the count', () => {
    const result = runChecklist({
      ...goodLesson,
      texts: [`a ${PLACEHOLDER_MARKER} b`, `c ${PLACEHOLDER_MARKER}`],
    })
    expect(result.find((r) => r.item === 'placeholder')).toEqual({
      item: 'placeholder',
      pass: false,
      outcome: 'placeholders',
      count: 2,
      reason: '2 unresolved placeholder(s)',
    })
  })

  it('needs a correct answer except for a free text exercise, which says so', () => {
    const choice = canPublish({
      ...goodLesson,
      exercises: [{ id: 'e1', kind: 'choice', correctAnswers: [] }],
    }).failures
    expect(choice.map((f) => f.item)).toEqual(['answers'])
    const freeText = runChecklist({
      ...goodLesson,
      exercises: [{ id: 'e1', kind: 'free-text', correctAnswers: [] }],
    })
    expect(freeText.find((r) => r.item === 'answers')).toEqual({
      item: 'answers',
      pass: true,
      outcome: 'answersNotNeeded',
      reason: 'free text only, no answer key needed',
    })
  })
})

describe('broken links and missing media (LMS-077)', () => {
  const base = {
    lessonId: 'l1',
    lessonTitle: 'Fractions',
    courseNodeIds: ['l1', 'l2'],
    courseMediaIds: ['m1'],
  }

  it('blocks on an internal link outside the course and on missing media', () => {
    const report = checkLesson({
      ...base,
      references: [
        { kind: 'internal', target: 'l2' },
        { kind: 'internal', target: 'l9' },
        { kind: 'media', target: 'm9' },
      ],
      external: [],
    })
    expect(report.findings.map((f) => f.state)).toEqual(['ok', 'outside-course', 'missing-media'])
    expect(report.blocking).toBe(true)
    expect(report.lesson).toBe('Fractions')
  })

  it('reports a timeout as unverified and never blocks on an external link', () => {
    const report = checkLesson({
      ...base,
      references: [{ kind: 'external', target: 'https://slow.test' }],
      external: [{ target: 'https://slow.test', outcome: 'timeout' }],
    })
    expect(report.findings[0]).toMatchObject({ state: 'unverified', blocking: false })
    expect(report.blocking).toBe(false)
  })

  it('reports a loop as a loop', () => {
    const report = checkLesson({
      ...base,
      references: [{ kind: 'external', target: 'https://loop.test' }],
      external: [{ target: 'https://loop.test', outcome: 'loop' }],
    })
    expect(report.findings[0]!.state).toBe('loop')
  })

  it('counts the external links it did not check past the cap', () => {
    const refs = Array.from({ length: EXTERNAL_CHECK_CAP + 3 }, (_, i) => ({
      kind: 'external' as const,
      target: `https://a.test/${i}`,
    }))
    const external = refs
      .slice(0, EXTERNAL_CHECK_CAP)
      .map((r) => ({ target: r.target, outcome: 'ok' as const }))
    const report = checkLesson({ ...base, references: refs, external })
    expect(report.notChecked).toBe(3)
    expect(report.blocking).toBe(false)
  })

  it('marks a reference with no result as not checked rather than broken', () => {
    const report = checkLesson({
      ...base,
      references: [{ kind: 'external', target: 'https://x.test' }],
      external: [],
    })
    expect(report.findings[0]).toMatchObject({ state: 'not-checked', blocking: false })
    expect(report.notChecked).toBe(1)
  })
})
