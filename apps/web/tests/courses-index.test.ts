/**
 * The courses index (`/courses`, issue #2235 piece 1). Its lane keeps both locales in step, and
 * its parts say each thing once: the resume hero names the course once, the progress is stated
 * once per surface, and the cards and rows render in English and Arabic.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/courses-index'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/courses-index.ar'
import {
  CourseCard,
  ContinueHero,
  CourseStatStrip,
  StarterRow,
} from '../app/courses/course-index-parts'
import type { CatalogCourse } from '../src/lib/curriculum-api'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en', { en, ar })
const arT = createTranslator('ar', { en, ar })

/** The ICU arguments a message takes, with plural and select branch bodies removed. */
const placeholders = (message: string) => {
  let text = ''
  let i = 0
  while (i < message.length) {
    const open = message.indexOf('{', i)
    if (open === -1) {
      text += message.slice(i)
      break
    }
    text += message.slice(i, open)
    let depth = 0
    let j = open
    for (; j < message.length; j++) {
      if (message[j] === '{') depth++
      else if (message[j] === '}') {
        depth--
        if (depth === 0) break
      }
    }
    text += `{${message.slice(open + 1, j).split(/[,\s}]/)[0]}}`
    i = j + 1
  }
  return [...text.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join(',')
}

const course = {
  id: 7,
  emoji: '📘',
  title: 'Statistics for Nurses',
  subtitle: 'Reading the numbers at the bedside',
  level: 'Intro',
  estHours: 4,
  certified: false,
  unstaffed: false,
  progress: { completed: 2, total: 5, fraction: 0.4 },
  nextLesson: { id: 31, title: 'Means and medians' },
  updatedAt: '2026-12-01',
} as unknown as CatalogCourse

describe('courses.index lane', () => {
  it('has the same keys in English and Arabic', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
  })

  it('keeps every key under the courses.index prefix', () => {
    for (const key of Object.keys(en)) expect(key.startsWith('courses.index.')).toBe(true)
  })

  it('uses the same placeholders in both locales for every key', () => {
    for (const key of Object.keys(en)) {
      expect(placeholders(ar[key]), key).toBe(placeholders(en[key]))
    }
  })

  it('gives every Arabic plural an other branch', () => {
    for (const [key, message] of Object.entries(ar)) {
      if (message.includes(', plural,')) expect(message, key).toContain('other {')
    }
  })
})

describe('CourseCard', () => {
  it('states the lesson count once, names the course once, and keeps the link without a prefetch', () => {
    const out = html(React.createElement(CourseCard, { course, t }))
    expect(out).toContain('2/5 lessons')
    // Once as the card's text. The title attribute repeats it for a truncated card, which is not
    // the name being stated twice.
    expect(out.split('>Statistics for Nurses<').length - 1).toBe(1)
    expect(out).toContain('href="/courses/course?id=7"')
  })

  it('renders its Arabic plural and label through the Arabic translator', () => {
    expect(ar['courses.index.lessonsPlural']).toContain('درسان')
    const out = html(React.createElement(CourseCard, { course, t: arT }))
    expect(out).toContain('dir="auto"')
  })

  it('keeps the Arabic lesson fraction in one run, so it cannot print as 5/2', () => {
    // The characters are stored in logical order, so a string comparison cannot see the defect: the
    // browser reverses the run's direction, not its characters. What it reverses is two isolated
    // numbers either side of a slash, so the guard is that both numbers and the slash sit inside
    // one isolate (#4785). Before the fix this was FSI 2 PDI / FSI 5 PDI.
    const out = html(React.createElement(CourseCard, { course, t: arT }))
    expect(out).toContain('\u20682/5\u2069')
    expect(out).not.toContain('\u20682\u2069/')
  })
})

describe('ContinueHero', () => {
  it('names the course once, under the lesson, and states progress as one line', () => {
    const out = html(React.createElement(ContinueHero, { course, t }))
    expect(out).toContain(en['courses.index.continueKicker'])
    // Once as the card's text. The title attribute repeats it for a truncated card, which is not
    // the name being stated twice.
    expect(out.split('>Statistics for Nurses<').length - 1).toBe(1)
    expect(out).toContain('2/5 lessons done')
    expect(out).toContain('href="/courses/lesson?id=31"')
  })

  it('keeps the Arabic continue-learning fraction in one run', () => {
    const out = html(React.createElement(ContinueHero, { course, t: arT }))
    expect(out).toContain('\u20682/5\u2069')
    expect(out).not.toContain('\u20682\u2069/')
  })
})

describe('CourseStatStrip', () => {
  it('renders the three numbers in one strip', () => {
    const out = html(
      React.createElement(CourseStatStrip, {
        stats: { lessonsDone: 2, inProgress: 1, certified: 0 },
        t,
      }),
    )
    expect(out).toContain(en['courses.index.statLessonsDone'])
    expect(out).toContain(en['courses.index.statInProgress'])
    expect(out).toContain(en['courses.index.statCertified'])
    expect(out.split('<section').length - 1).toBe(1)
  })
})

describe('StarterRow', () => {
  const sc = {
    slug: 'nursing-basics',
    title: 'Nursing Basics',
    subtitle: 'Gentle first steps',
    emoji: '🩺',
    track: 'Health',
    level: 'Intro',
    estHours: 3,
    lessonsCount: 1,
    exercisesCount: 2,
    installed: false,
    courseId: null,
  }
  const installMutation = { isPending: false, mutate: () => {} }

  it('offers install with the lesson and exercise counts pluralised', () => {
    const out = html(React.createElement(StarterRow, { sc, installMutation, t }))
    expect(out).toContain(en['courses.index.install'])
    expect(out).toContain('1 lesson')
    expect(out).toContain('2 exercises')
  })
})
