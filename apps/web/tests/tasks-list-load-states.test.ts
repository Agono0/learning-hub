/**
 * The tasks list load states (#2592).
 *
 * Two defects in one slot. The skeleton was gated on four queries, so a slow tags lookup blanked a
 * list whose rows were already read. And one banner served all four queries, offering a
 * pull-to-refresh gesture and a data folder to check on a web route that has neither.
 *
 * The list slot now answers only to the list's own read, and a failure names what failed and offers
 * the retry. The pure decision is tested directly; the two wiring facts a render cannot show cheaply
 * (which queries gate the skeleton, and that the old sentence is gone) are read from the page.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { taskListState } from '../app/tasks/page'

describe('taskListState', () => {
  it('shows the skeleton only while the list itself is loading', () => {
    expect(taskListState({ listLoading: true, listFailed: false, count: 0 })).toBe('loading')
    // Rows already read are shown; tags, projects and sections are not inputs here.
    expect(taskListState({ listLoading: false, listFailed: false, count: 3 })).toBe('ready')
  })

  it('never reports a failed read as an empty list', () => {
    expect(taskListState({ listLoading: false, listFailed: true, count: 0 })).toBe('failed')
    expect(taskListState({ listLoading: false, listFailed: false, count: 0 })).toBe('empty')
    // A refetch that fails with rows still on screen keeps them.
    expect(taskListState({ listLoading: false, listFailed: true, count: 2 })).toBe('ready')
  })
})

describe('the list slot on /tasks', () => {
  const page = readFileSync(new URL('../app/tasks/page.tsx', import.meta.url), 'utf8')

  it('gates the skeleton on the list query alone', () => {
    expect(page).not.toContain('tagsQ.isLoading')
    expect(page).not.toContain('projectsQ.isLoading')
    expect(page).not.toContain('sectionsQ.isLoading')
  })

  it('names the failure instead of a gesture the web route does not have', () => {
    expect(page).not.toContain('Pull to refresh')
    expect(page).not.toContain('data folder')
    expect(page).toContain('what="failure.what.tasks"')
    expect(page).toContain('what="failure.what.taskDetails"')
  })
})
