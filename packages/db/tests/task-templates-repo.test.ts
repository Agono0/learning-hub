/**
 * Task templates, stored and applied (spec 19.6, PLN-151).
 *
 * These run against a real temp SQLite file because the rules that matter are about rows: an apply
 * writes the task, its project, its tags and one subtask per checklist line in ONE transaction; a
 * missing placeholder writes nothing at all; editing a template leaves every task it already made
 * alone; and the picker order comes from the stored last-used stamp.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  TaskTemplateFillError,
  TaskTemplateValidationError,
  applyTaskTemplate,
  createTaskTemplate,
  deleteTaskTemplate,
  getTaskTemplate,
  listTaskTemplates,
  updateTaskTemplate,
} from '../src/repos/task-templates'
import { getTaskItem, listTaskItems, listTaskProjects, listTaskTags } from '../src/repos/tasks'

type Db = Awaited<ReturnType<typeof import('../src/index').initDb>>
let db: Db

beforeAll(async () => {
  const { initDb } = await import('../src/index')
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'task-templates-')), 'db.sqlite') })
}, 180_000)

const shape = (patch: Record<string, unknown> = {}) => ({
  titlePattern: 'Review {{topic}} for {{course}}',
  estimateMs: 45 * 60_000,
  checklist: ['Re-read the summary', 'Answer the practice questions'],
  projectTitle: 'Term 1',
  tags: ['review'],
  ...patch,
})

describe('task template rows', () => {
  it('saves a template and reads every field back', () => {
    const created = createTaskTemplate(shape(), { db, now: '2026-12-05T10:00:00.000Z' })
    expect(created.id).toBeGreaterThan(0)
    expect(created.lastUsedAt).toBeNull()
    expect(getTaskTemplate(created.id, { db })).toEqual(created)
  })

  it('refuses a fourth placeholder at the repo boundary too', () => {
    expect(() =>
      createTaskTemplate(shape({ titlePattern: '{{a}} {{b}} {{c}}', checklist: ['{{d}}'] }), {
        db,
      }),
    ).toThrow(TaskTemplateValidationError)
  })

  it('replaces the fields on edit and keeps the id', () => {
    const created = createTaskTemplate(shape({ titlePattern: 'Old pattern' }), { db })
    const updated = updateTaskTemplate(created.id, shape({ titlePattern: 'New pattern' }), { db })
    expect(updated?.id).toBe(created.id)
    expect(updated?.titlePattern).toBe('New pattern')
    expect(updateTaskTemplate(999_999, shape(), { db })).toBeNull()
  })

  it('deletes a template and leaves its tasks alone', () => {
    const created = createTaskTemplate(shape(), { db })
    const applied = applyTaskTemplate(created.id, { topic: 'mitosis', course: 'Biology' }, { db })
    expect(applied).not.toBeNull()
    expect(deleteTaskTemplate(created.id, { db })).toBe(true)
    expect(getTaskTemplate(created.id, { db })).toBeNull()
    expect(getTaskItem(applied!.task.id, db)).not.toBeNull()
  })
})

describe('applying a template', () => {
  it('creates the task, its project, its tags and one subtask per checklist line, in order', () => {
    const created = createTaskTemplate(
      shape({ projectTitle: 'Biology revision', tags: ['revision', 'exam'] }),
      { db },
    )
    const applied = applyTaskTemplate(
      created.id,
      { topic: 'osmosis', course: 'Biology' },
      { db, now: '2026-12-05T11:00:00.000Z' },
    )
    expect(applied).not.toBeNull()
    const { task, subtaskIds, template } = applied!
    expect(task.title).toBe('Review osmosis for Biology')
    expect(task.estimateMs).toBe(45 * 60_000)
    const project = listTaskProjects(db).find((p) => p.id === task.projectId)
    expect(project?.title).toBe('Biology revision')
    expect(task.tagIds).toHaveLength(2)
    expect(subtaskIds).toHaveLength(2)
    expect(getTaskItem(subtaskIds[0]!, db)?.title).toBe('Re-read the summary')
    expect(getTaskItem(subtaskIds[1]!, db)?.title).toBe('Answer the practice questions')
    expect(getTaskItem(subtaskIds[0]!, db)?.parentId).toBe(task.id)
    expect(template.lastUsedAt).toBe('2026-12-05T11:00:00.000Z')
  })

  it('reuses a tag and a project that already exist instead of making a second row', () => {
    const before = {
      projects: listTaskProjects(db).length,
      tags: listTaskTags(db).length,
    }
    const created = createTaskTemplate(
      shape({ projectTitle: 'Biology revision', tags: ['revision'] }),
      { db },
    )
    applyTaskTemplate(created.id, { topic: 'a', course: 'b' }, { db })
    expect(listTaskProjects(db).length).toBe(before.projects)
    expect(listTaskTags(db).length).toBe(before.tags)
  })

  it('writes nothing when a placeholder has no value, and names it', () => {
    const created = createTaskTemplate(shape({ projectTitle: null, tags: [] }), { db })
    const tasksBefore = listTaskItems({
      includeDone: true,
      includeWontdo: true,
      database: db,
    }).length
    expect(() => applyTaskTemplate(created.id, { topic: 'mitosis' }, { db })).toThrow(
      TaskTemplateFillError,
    )
    try {
      applyTaskTemplate(created.id, { topic: 'mitosis' }, { db })
    } catch (err) {
      expect((err as TaskTemplateFillError).missing).toEqual(['course'])
      expect((err as TaskTemplateFillError).message).toContain('{{course}}')
    }
    expect(listTaskItems({ includeDone: true, includeWontdo: true, database: db }).length).toBe(
      tasksBefore,
    )
    expect(getTaskTemplate(created.id, { db })?.lastUsedAt).toBeNull()
  })

  it('returns null for an id that is not a template', () => {
    expect(applyTaskTemplate(999_999, {}, { db })).toBeNull()
  })

  it('leaves an already-made task unchanged when the template is edited afterwards (rule 5)', () => {
    const created = createTaskTemplate(shape({ projectTitle: null, tags: [] }), { db })
    const applied = applyTaskTemplate(created.id, { topic: 'first', course: 'x' }, { db })!
    updateTaskTemplate(
      created.id,
      shape({ titlePattern: 'Totally different {{topic}}', projectTitle: null, tags: [] }),
      { db },
    )
    expect(getTaskItem(applied.task.id, db)?.title).toBe('Review first for x')
  })
})

describe('picker order', () => {
  it('lists the last used template first and never-used ones after it (rule 8)', () => {
    const unused = createTaskTemplate(shape({ titlePattern: 'A never used' }), { db })
    const used = createTaskTemplate(shape({ titlePattern: 'Z used' }), {
      db,
      now: '2026-12-05T09:00:00.000Z',
    })
    applyTaskTemplate(used.id, { topic: 't', course: 'c' }, { db, now: '2026-12-05T12:00:00.000Z' })
    const list = listTaskTemplates({ db })
    const usedIndex = list.findIndex((t) => t.id === used.id)
    const unusedIndex = list.findIndex((t) => t.id === unused.id)
    expect(usedIndex).toBeGreaterThanOrEqual(0)
    expect(usedIndex).toBeLessThan(unusedIndex)
    expect(list[usedIndex]?.lastUsedAt).toBe('2026-12-05T12:00:00.000Z')
  })
})
