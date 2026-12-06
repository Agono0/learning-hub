/**
 * Route prefetch on list screens (spec 16.40, SPD-003 rule 5: a route is fetched when someone asks
 * for it).
 *
 * A `<Link>` rendered once per row asks Next to prefetch one route per row as the rows come into
 * view. On a catalog, a lesson list, a search result page or a tag list that is a request per item
 * for a visitor who opens one. The fix is scoped: the row links say `prefetch={false}`, and the
 * links a visitor is likely to take next (navigation, a single call to action) keep the default.
 *
 * These tests read the files, because the behaviour they guard is invisible on screen: the links
 * look and work the same either way.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

const ROW_LISTS: Array<[string, number]> = [
  ['../app/courses/course-index-parts.tsx', 1], // the catalog card, one per course (moved out of page.tsx)
  ['../app/courses/course/page.tsx', 1], // one lesson row per lesson
  ['../app/search/page.tsx', 1], // one result per hit
  ['../app/tasks/tags/page.tsx', 1], // one tag row per tag
  ['../src/components/CourseStaffPage.tsx', 1], // one course row per desk
  ['../src/components/QuestionBankListPanel.tsx', 2], // two links per bank row
  ['../src/components/MyCertificatesPanel.tsx', 1], // one certificate row per course
]

describe('list screens', () => {
  for (const [path, expected] of ROW_LISTS) {
    it(`${path.replace('../', '')} does not prefetch a route per row`, () => {
      const source = read(path)
      const marked = source.match(/prefetch=\{false\}/g)?.length ?? 0
      expect(marked).toBeGreaterThanOrEqual(expected)
    })
  }
})

describe('the links a visitor is likely to take next', () => {
  for (const path of ['../src/components/AppShell.tsx', '../src/components/nav/BranchedNav.tsx']) {
    it(`${path.replace('../', '')} keeps the default prefetch`, () => {
      // Navigation is the one place where a prefetch is the point: those routes are where a visit
      // goes next, and there are a handful of them rather than a row per item.
      expect(read(path)).not.toContain('prefetch={false}')
    })
  }
})
