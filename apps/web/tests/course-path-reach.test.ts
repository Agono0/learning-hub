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

const APP_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'app')
const en = createTranslator('en')
const ar = createTranslator('ar')

/**
 * /course-path had a page and no way in: nothing in `apps/web` linked to it, so the course path -
 * what to study next in a course, and a plan that fits a deadline - was a route a person could only
 * reach by typing it. These pin the way in and pin the page to the screen it serves.
 */
describe('the course path is reachable from the navigation', () => {
  it('is a page that exists', () => {
    expect(existsSync(join(APP_DIR, 'course-path', 'page.tsx'))).toBe(true)
  })

  it('is exactly one entry, in the Learn group beside Courses', () => {
    const entries = ALL_NAV_ITEMS.filter((i) => i.href === '/course-path')
    expect(entries).toHaveLength(1)

    const learn = NAV.find((g) => g.group === 'Learn')!
    expect(learn.items.some((i) => i.href === '/course-path')).toBe(true)

    const hrefs = learn.items.map((i) => i.href)
    expect(hrefs.indexOf('/course-path')).toBe(hrefs.indexOf('/courses') + 1)
  })

  it('names the page in the reader language, not as a path', () => {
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

  it('serves the course path screen, not a placeholder', () => {
    const out = renderToString(React.createElement(CoursePathPage)).replace(/<!-- -->/g, '')
    expect(out).toContain('See what to study next in a course')
    expect(out).toContain('Course file (JSON, YAML or Markdown)')
  })
})
