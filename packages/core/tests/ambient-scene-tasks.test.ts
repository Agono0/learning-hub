/**
 * AMB-040 — the scene task strip.
 *
 * The strip is the scene's window on the task system, so the tests pin the
 * three rules the acceptance criteria name: task-system order is kept, one
 * current task is marked without moving it, and ticking a task off hands
 * "current" to the next open row.
 */
import { describe, expect, it } from 'vitest'
import {
  SCENE_TASK_LIMITS,
  buildSceneTaskStrip,
  nextCurrentTask,
  orderSceneTasks,
  truncateTitle,
} from '../src/ambient/scene-tasks'

const tasks = [
  { id: 3, title: 'Write the release note', order: 3 },
  { id: 1, title: 'Triage the inbox', order: 1 },
  { id: 2, title: 'Review the migration', order: 2 },
]

describe('orderSceneTasks', () => {
  it('keeps the task system order and breaks ties by id', () => {
    const tied = [
      { id: 9, title: 'b', order: 5 },
      { id: 4, title: 'a', order: 5 },
      { id: 7, title: 'c', order: 1 },
    ]
    expect(orderSceneTasks(tied).map((task) => task.id)).toEqual([7, 4, 9])
  })

  it('does not mutate the caller list', () => {
    const input = tasks.slice()
    orderSceneTasks(input)
    expect(input.map((task) => task.id)).toEqual([3, 1, 2])
  })
})

describe('buildSceneTaskStrip', () => {
  it('shows open tasks in order and marks the current one in place', () => {
    const strip = buildSceneTaskStrip(tasks, { currentId: 2 })
    expect(strip.rows.map((row) => row.id)).toEqual([1, 2, 3])
    expect(strip.rows.find((row) => row.current)?.id).toBe(2)
    expect(strip.currentId).toBe(2)
    expect(strip.open).toBe(3)
    expect(strip.done).toBe(0)
    expect(strip.hidden).toBe(0)
  })

  it('drops a current id that no longer names an open task', () => {
    const strip = buildSceneTaskStrip(
      [...tasks, { id: 4, title: 'Done thing', order: 4, done: true }],
      {
        currentId: 4,
      },
    )
    expect(strip.currentId).toBeNull()
    expect(strip.rows.every((row) => !row.current)).toBe(true)
    expect(strip.done).toBe(1)
  })

  it('caps the strip and reports what it hid', () => {
    const many = Array.from({ length: 9 }, (_, index) => ({
      id: index + 1,
      title: `Task ${index + 1}`,
      order: index + 1,
    }))
    const strip = buildSceneTaskStrip(many)
    expect(strip.rows).toHaveLength(SCENE_TASK_LIMITS.maxRows)
    expect(strip.hidden).toBe(9 - SCENE_TASK_LIMITS.maxRows)
    expect(strip.open).toBe(9)
  })

  it('never shows more rows than the limit allows even if a caller asks', () => {
    const many = Array.from({ length: 12 }, (_, index) => ({ id: index + 1, title: 'x' }))
    expect(buildSceneTaskStrip(many, { limit: 99 }).rows).toHaveLength(SCENE_TASK_LIMITS.maxRows)
  })
})

describe('nextCurrentTask', () => {
  it('hands current to the next open task after the one ticked off', () => {
    expect(nextCurrentTask(tasks, 1, 1)).toBe(2)
  })

  it('keeps current when a different task was completed', () => {
    expect(nextCurrentTask(tasks, 3, 1)).toBe(1)
  })

  it('picks the first open task when nothing was current', () => {
    expect(nextCurrentTask(tasks, 2, null)).toBe(1)
  })

  it('clears current when the list is finished', () => {
    expect(nextCurrentTask([{ id: 1, title: 'only' }], 1, 1)).toBeNull()
  })
})

describe('truncateTitle', () => {
  it('collapses whitespace and leaves short titles alone', () => {
    expect(truncateTitle('  Ship   the  build ')).toBe('Ship the build')
  })

  it('cuts on a word boundary with an ellipsis', () => {
    const long = 'Refactor the ambient scene engine to stream soundscapes without gaps'
    const cut = truncateTitle(long, 30)
    expect(cut.length).toBeLessThanOrEqual(30)
    expect(cut.endsWith('…')).toBe(true)
    expect(long.startsWith(cut.slice(0, -1).trimEnd())).toBe(true)
  })
})
