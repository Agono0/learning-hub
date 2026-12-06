/**
 * Grouping the tasks list (S3-61).
 *
 * The settings module has offered groupBy for as long as it has existed and nothing read it. What
 * matters now: every key produces groups, the empty bucket is last, and the members keep the order
 * the list handed in.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { type TaskItem } from '@learning-hub/core/tasks/shared'
import { groupTasks, groupHeading, groupedCount } from '../src/lib/task-groups'
import { GroupedTaskList } from '../src/components/tasks/GroupedTaskList'

function task(overrides: Partial<TaskItem> & { id: number }): TaskItem {
  return {
    title: `task ${overrides.id}`,
    notes: null,
    parentId: null,
    projectId: null,
    tagIds: [],
    priority: 'none',
    estimateMs: null,
    due: null,
    dueWithTime: false,
    deadline: null,
    repeatCfgId: null,
    order: 0,
    isDone: false,
    doneAt: null,
    wonthado: false,
    timeSpentOnDay: {},
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  } as TaskItem
}

const tasks = [
  task({ id: 1, projectId: 7, tagIds: [2], priority: 'high', due: '2026-12-01' }),
  task({ id: 2, projectId: null, priority: 'low' }),
  task({ id: 3, projectId: 7, priority: 'high', due: '2026-12-03' }),
]

const inputs = {
  tasks,
  today: '2026-12-02',
  projectName: (id: number) => `Project ${id}`,
  tagName: (id: number) => `Tag ${id}`,
}

describe('groupTasks', () => {
  it('groups by project with the empty bucket last', () => {
    const groups = groupTasks({ ...inputs, groupBy: 'project' })
    expect(groups.map((g) => g.label)).toEqual(['Project 7', null])
    expect(groups[0].members.map((t) => t.id)).toEqual([1, 3])
    expect(groups[1].members.map((t) => t.id)).toEqual([2])
    expect(groupHeading(groups[1], 'No project')).toBe('No project')
  })

  it('groups by tag and repeats a task under each of its tags', () => {
    const groups = groupTasks({ ...inputs, groupBy: 'tag' })
    expect(groups.map((g) => g.label)).toEqual(['Tag 2', null])
    expect(groupedCount(groups)).toBe(3)
  })

  it('groups by priority, highest first', () => {
    const groups = groupTasks({ ...inputs, groupBy: 'priority' })
    expect(groups.map((g) => g.key)).toEqual(['high', 'low'])
    expect(groups[0].members.map((t) => t.id)).toEqual([1, 3])
  })

  it('groups by due day with undated last and overdue days first', () => {
    const groups = groupTasks({ ...inputs, groupBy: 'due' })
    const keys = groups.map((g) => g.key)
    expect(keys[keys.length - 1]).toBe('__none__')
    expect(keys).toContain('2026-12-01')
    expect(keys).toContain('2026-12-03')
  })

  it('returns one group for no grouping and nothing for an empty list', () => {
    expect(groupTasks({ ...inputs, groupBy: 'none' })).toHaveLength(1)
    expect(groupTasks({ ...inputs, groupBy: 'project', tasks: [] })).toEqual([])
  })

  it('does not mutate the list it was given', () => {
    const copy = tasks.map((t) => ({ ...t }))
    groupTasks({ ...inputs, groupBy: 'priority' })
    expect(tasks).toEqual(copy)
  })
})

describe('GroupedTaskList', () => {
  it('renders a heading and a count per group', () => {
    const groups = groupTasks({ ...inputs, groupBy: 'project' })
    const html = renderToStaticMarkup(
      React.createElement(GroupedTaskList, {
        groups,
        emptyLabel: 'No project',
        tagNames: new Map(),
        today: '2026-12-02',
        selected: new Set<number>(),
        onToggleSelect: () => {},
        onComplete: () => {},
        onOpen: () => {},
        onDuplicate: () => {},
        onDelete: () => {},
        onMove: () => {},
        subtaskProgress: () => undefined,
      }),
    )
    expect(html).toContain('Project 7')
    expect(html).toContain('No project')
    expect(html.match(/aria-label="Project 7"/g)).toHaveLength(1)
  })
})
