/**
 * Task templates repo (spec 19.6, PLN-151): the rows, and the one transactional apply.
 *
 * A template is a task skeleton, so this file has two jobs and keeps them apart:
 *
 * - **Rows.** Save, list, edit and delete a template. Editing touches the template row and nothing
 *   else, which is what makes rule 5 true: a task copied out of a template is a task of its own.
 * - **Apply.** One transaction reads the template, fills its placeholders, creates the task, the
 *   project and tags it names, and the checklist as subtasks. Either every row lands or none does,
 *   so a failure at the third subtask does not leave a half-filled task in the list.
 *
 * The project is stored as a title and the tags as names (not ids) so the row can be exported and
 * imported into another account (rule 6). Applying resolves them the same way a pasted list does
 * (`createPastedTasks`): an existing name is reused, a missing one is created once.
 *
 * Nothing here schedules, repeats or runs on its own. Rule 3 — a template never creates a task by
 * itself — is held by there being no path in this file that creates a task except `applyTaskTemplate`,
 * which a person's request calls.
 */
import { asc, eq } from 'drizzle-orm'
import {
  fillTaskTemplate,
  sortTemplatesForPicker,
  validateTaskTemplate,
  type TaskTemplateIssue,
  type TaskTemplateRecord,
  type TaskTemplateShape,
} from '@learning-hub/core/planner/templates'
import { normalizeTagName } from '@learning-hub/core/tasks/tags'
import { getDb, type LearningHubDB } from '../client'
import { taskTemplates, type TaskTemplateRow } from '../schema'
import { withTransaction } from '../transaction'
import {
  createTaskItem,
  createTaskProjectRow,
  createTaskTag,
  getTaskItem,
  listTaskProjects,
  listTaskTags,
} from './tasks'
import type { TaskItem } from '@learning-hub/core/tasks/shared'

type Opts = { db?: LearningHubDB; now?: string }
type Conn = LearningHubDB

/** A template the caller tried to save broke a rule; `issues` names the field and the limit. */
export class TaskTemplateValidationError extends Error {
  readonly issues: TaskTemplateIssue[]

  constructor(issues: TaskTemplateIssue[]) {
    super(issues[0]?.message ?? 'The template is not valid.')
    this.name = 'TaskTemplateValidationError'
    this.issues = issues
  }
}

/** Applying a template found placeholders with no value; `missing` names them (rule 2). */
export class TaskTemplateFillError extends Error {
  readonly missing: string[]

  constructor(missing: string[], message: string) {
    super(message)
    this.name = 'TaskTemplateFillError'
    this.missing = missing
  }
}

/** A template row as the API returns it. JSON columns are read back as arrays, never as text. */
function templateFromRow(row: TaskTemplateRow): TaskTemplateRecord {
  return {
    id: row.id,
    titlePattern: row.titlePattern,
    estimateMs: row.estimateMs ?? null,
    checklist: Array.isArray(row.checklist) ? row.checklist : [],
    projectTitle: row.projectTitle ?? null,
    tags: Array.isArray(row.tags) ? row.tags : [],
    lastUsedAt: row.lastUsedAt ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

/** Check a shape at the repo boundary too: a caller that skipped the handler still cannot save junk. */
function checked(input: unknown): TaskTemplateShape {
  const result = validateTaskTemplate(input)
  if (!result.ok) throw new TaskTemplateValidationError(result.issues)
  return result.template
}

/**
 * Every template, in the order the picker shows them: last used first, never used last, each group
 * by title (rule 8). The sort is the core function's so the order is testable without a database.
 */
export function listTaskTemplates(opts: Opts = {}): TaskTemplateRecord[] {
  const conn = opts.db ?? getDb()
  const rows = conn.select().from(taskTemplates).orderBy(asc(taskTemplates.id)).all()
  return sortTemplatesForPicker(rows.map(templateFromRow))
}

/** One template by id, or null. */
export function getTaskTemplate(id: number, opts: Opts = {}): TaskTemplateRecord | null {
  const conn = opts.db ?? getDb()
  const row = conn.select().from(taskTemplates).where(eq(taskTemplates.id, id)).get()
  return row ? templateFromRow(row) : null
}

/** Save a new template. Returns the stored row, with `lastUsedAt` null until it is applied. */
export function createTaskTemplate(input: unknown, opts: Opts = {}): TaskTemplateRecord {
  const template = checked(input)
  const conn = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const row = conn
    .insert(taskTemplates)
    .values({
      titlePattern: template.titlePattern,
      estimateMs: template.estimateMs,
      checklist: template.checklist,
      projectTitle: template.projectTitle,
      tags: template.tags,
      lastUsedAt: null,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .all()[0]!
  return templateFromRow(row)
}

/**
 * Replace a template's fields (rule 5: the row only — no task is rewritten). `null` when the id is
 * not a template, so the handler can answer 404 instead of creating one by accident.
 */
export function updateTaskTemplate(
  id: number,
  input: unknown,
  opts: Opts = {},
): TaskTemplateRecord | null {
  const template = checked(input)
  const conn = opts.db ?? getDb()
  const existing = conn.select().from(taskTemplates).where(eq(taskTemplates.id, id)).get()
  if (!existing) return null
  const now = opts.now ?? new Date().toISOString()
  conn
    .update(taskTemplates)
    .set({
      titlePattern: template.titlePattern,
      estimateMs: template.estimateMs,
      checklist: template.checklist,
      projectTitle: template.projectTitle,
      tags: template.tags,
      updatedAt: now,
    })
    .where(eq(taskTemplates.id, id))
    .run()
  return getTaskTemplate(id, { db: conn })
}

/** Delete a template. Tasks it made stay exactly as they are. */
export function deleteTaskTemplate(id: number, opts: Opts = {}): boolean {
  const conn = opts.db ?? getDb()
  const existing = conn.select().from(taskTemplates).where(eq(taskTemplates.id, id)).get()
  if (!existing) return false
  conn.delete(taskTemplates).where(eq(taskTemplates.id, id)).run()
  return true
}

/** What an apply produced: the task and the subtask ids, in checklist order. */
export interface AppliedTemplate {
  /** The created top-level task. */
  task: TaskItem
  /** Subtask ids, one per checklist line, in the template's order. */
  subtaskIds: number[]
  /** The template row after the apply, with its new last-used stamp. */
  template: TaskTemplateRecord
}

/**
 * Apply a template: fill it, create the task, its project, its tags and its subtasks, and stamp
 * `lastUsedAt` — all in one transaction. Throws {@link TaskTemplateFillError} when a placeholder has
 * no value (nothing is created) and returns null when the id is not a template.
 */
export function applyTaskTemplate(
  id: number,
  values: Readonly<Record<string, string>>,
  opts: Opts = {},
): AppliedTemplate | null {
  const run = (conn: Conn): AppliedTemplate | null => {
    const row = conn.select().from(taskTemplates).where(eq(taskTemplates.id, id)).get()
    if (!row) return null
    const template = templateFromRow(row)
    const filled = fillTaskTemplate(template, values)
    if (!filled.ok) throw new TaskTemplateFillError(filled.missing, filled.message)

    // Resolve the project by title, creating it once when the template names one that is missing.
    let projectId: number | null = null
    if (template.projectTitle !== null) {
      const wanted = template.projectTitle.trim()
      const existing = listTaskProjects(conn).find((p) => p.title === wanted)
      projectId = existing?.id ?? createTaskProjectRow({ title: wanted }, conn).id
    }

    // Resolve tags by normalized name; a miss creates the tag, the same rule a pasted list follows.
    const byName = new Map(listTaskTags(conn).map((t) => [normalizeTagName(t.name), t.id]))
    const tagIds = template.tags.map((name) => {
      const key = normalizeTagName(name)
      const found = byName.get(key)
      if (found !== undefined) return found
      const created = createTaskTag({ name }, conn).id
      byName.set(key, created)
      return created
    })

    const task = createTaskItem(
      {
        title: filled.title,
        estimateMs: template.estimateMs,
        projectId,
        tagIds,
      },
      conn,
    )
    const subtaskIds = filled.subtasks.map(
      (title) => createTaskItem({ title, parentId: task.id }, conn).id,
    )

    const now = opts.now ?? new Date().toISOString()
    conn
      .update(taskTemplates)
      .set({ lastUsedAt: now, updatedAt: now })
      .where(eq(taskTemplates.id, id))
      .run()
    return {
      task: getTaskItem(task.id, conn) ?? task,
      subtaskIds,
      template: templateFromRow(
        conn.select().from(taskTemplates).where(eq(taskTemplates.id, id)).get()!,
      ),
    }
  }
  if (opts.db) return run(opts.db)
  // The repo callbacks are synchronous by contract, so the cast only satisfies the NonPromise guard.
  return withTransaction(run as never) as AppliedTemplate | null
}
