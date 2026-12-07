/**
 * /tasks in Arabic (issue #4775): the header controls and the priority badge were the only English
 * on an otherwise Arabic page, because those strings never went through `t()`.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { en as enS4 } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'
import { ar as arS4 } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50.ar'
import { en as enTasks } from '@learning-hub/core/i18n/catalogs/lanes/tasks-panels'
import { ar as arTasks } from '@learning-hub/core/i18n/catalogs/lanes/tasks-panels.ar'

const page = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '..', 'app', 'tasks', 'page.tsx'),
  'utf8',
)

const PAGE_KEYS = [
  's4.page.tasks.finishDayAria',
  's4.page.tasks.groupByLabel',
  's4.page.tasks.group.none',
  's4.page.tasks.group.project',
  's4.page.tasks.group.tag',
  's4.page.tasks.group.priority',
  's4.page.tasks.group.due',
  's4.page.tasks.viewOptions',
  's4.page.tasks.recentlyDeleted',
  's4.page.tasks.archive',
  's4.page.tasks.newSection',
  's4.page.tasks.empty.title',
  's4.page.tasks.empty.body',
  's4.page.tasks.empty.import',
  's4.page.tasks.group.ungrouped',
  's4.page.tasks.group.untagged',
  's4.page.tasks.group.noDue',
  's4.page.tasks.group.noPriority',
]

describe('the tasks page header', () => {
  it('asks the catalog for every control it paints', () => {
    for (const key of PAGE_KEYS) expect(page, `${key} is not painted`).toContain(key)
    // The eight strings the issue listed, as they were before this change.
    for (const literal of [
      'aria-label="Open the finish-day flow"',
      '>Group the list<',
      '>No grouping<',
      '>By project<',
      '>By tag<',
      '>By priority<',
      '>By due day<',
      'title="View options"',
      'title="Recently deleted"',
      '>Recently deleted<',
      '>View options<',
      '>Archive<',
      'label="New section"',
    ]) {
      expect(page, `${literal} is still a literal`).not.toContain(literal)
    }
  })

  it('has the wording in both locales', () => {
    for (const [locale, lane] of [
      ['en', enS4],
      ['ar', arS4],
    ] as const) {
      for (const key of PAGE_KEYS) {
        const text = lane[key] ?? ''
        expect(text, `${locale} ${key}`).not.toBe('')
        expect(text.trim().length, `${locale} ${key} is empty`).toBeGreaterThan(0)
      }
    }
  })
})

describe('the priority badge', () => {
  it('names each priority in both locales', () => {
    for (const [locale, lane] of [
      ['en', enTasks],
      ['ar', arTasks],
    ] as const) {
      for (const level of ['low', 'medium', 'high']) {
        const key = `taskspanels.priority-badge-${level}`
        expect(lane[key], `${locale} ${key}`).toBeTruthy()
      }
    }
  })
})
