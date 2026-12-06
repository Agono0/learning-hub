import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { ALL_NAV_ITEMS, NAV, navItemLabel, navItemShortLabel } from '../src/components/nav'
import { routeTitleKey } from '../src/lib/route-titles'
import CoursePathPage from '../app/course-path/page'
import SyllabusImportPage from '../app/courses/authoring/import/page'

const APP_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'app')
const en = createTranslator('en')
const ar = createTranslator('ar')

/**
 * Two screens had a page and no way in: nothing in `apps/web` linked to `/course-path` (what to
 * study next in a course, and a plan that fits a deadline), and nothing linked to
 * `/courses/authoring/import` (check a pasted syllabus before anyone edits the course), which is
 * also the only way to `/courses/authoring/outlines`. These pin the way in, and pin each page to
 * the screen it serves rather than to its import.
 */
describe('the course screens are reachable from the navigation', () => {
  it('each one is a page that exists', () => {
    expect(existsSync(join(APP_DIR, 'course-path', 'page.tsx'))).toBe(true)
    expect(existsSync(join(APP_DIR, 'courses', 'authoring', 'import', 'page.tsx'))).toBe(true)
  })

  it('/course-path is exactly one entry, in the Learn group', () => {
    const entries = ALL_NAV_ITEMS.filter((i) => i.href === '/course-path')
    expect(entries).toHaveLength(1)

    // The group is the property; the index is not. This asserted `indexOf('/course-path')` was
    // `indexOf('/courses') + 1`, which broke the first time an entry was seated between them
    // (audit #3125 put /verify after /courses) even though nothing about reachability changed.
    const learn = NAV.find((g) => g.group === 'Learn')!
    expect(learn.items.some((i) => i.href === '/course-path')).toBe(true)

    // It still sits after Courses rather than before it, which is the order a learner reads.
    const hrefs = learn.items.map((i) => i.href)
    expect(hrefs.indexOf('/course-path')).toBeGreaterThan(hrefs.indexOf('/courses'))
  })

  it('/courses/authoring/import is exactly one entry, in the Create & Analyze group', () => {
    const entries = ALL_NAV_ITEMS.filter((i) => i.href === '/courses/authoring/import')
    expect(entries).toHaveLength(1)

    const create = NAV.find((g) => g.group === 'Create & Analyze')!
    expect(create.items.some((i) => i.href === '/courses/authoring/import')).toBe(true)
  })

  it('names the course path in the reader language, not as a path', () => {
    const entry = ALL_NAV_ITEMS.find((i) => i.href === '/course-path')!
    expect(navItemLabel(entry, en.t)).toBe('Course path')
    // Arabic has its own word, not the English fallback.
    expect(navItemLabel(entry, ar.t)).toBe('مسار المقرر')
    expect(navItemShortLabel(entry, en.t)).toBe('Path')
    expect(navItemShortLabel(entry, ar.t)).toBe('المسار')
    expect(routeTitleKey('/course-path')).toBe('route.title.course-path')
    expect(en.t('route.title.course-path')).toBe('Course path')
    expect(ar.t('route.title.course-path')).toBe('مسار المقرر')
  })

  it('names the syllabus check in the reader language, not as a path', () => {
    const entry = ALL_NAV_ITEMS.find((i) => i.href === '/courses/authoring/import')!
    expect(navItemLabel(entry, en.t)).toBe('Syllabus check')
    expect(navItemLabel(entry, ar.t)).toBe('فحص المنهج')
    expect(navItemShortLabel(entry, en.t)).toBe('Syllabus')
    expect(navItemShortLabel(entry, ar.t)).toBe('المنهج')
    // The route title is the syllabus-import key, and it reads in both languages.
    expect(routeTitleKey('/courses/authoring/import')).toBe('l9.outline.import.title')
    expect(en.t('l9.outline.import.title')).not.toBe('l9.outline.import.title')
    expect(ar.t('l9.outline.import.title')).not.toBe('l9.outline.import.title')
  })

  it('serves the course path screen, not a placeholder', () => {
    const out = renderToString(React.createElement(CoursePathPage)).replace(/<!-- -->/g, '')
    expect(out).toContain('See what to study next in a course')
    expect(out).toContain('Course file (JSON, YAML or Markdown)')
  })

  it('serves the syllabus check screen, not a placeholder', () => {
    const out = renderToString(React.createElement(SyllabusImportPage)).replace(/<!-- -->/g, '')
    expect(out.toLowerCase()).toContain('syllabus')
  })
})
