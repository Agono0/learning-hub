/**
 * Bulk create for a pasted markdown list (spec 17.76, MDQ-002 rules 6 to 9).
 *
 * The old page path made one request per line and lost the parent id of every subtask (the helper
 * it called returned nothing), so a nested paste became a flat list; a failure half way left
 * the earlier tasks behind. This repo function fixes both: every draft and its subtasks are
 * created in ONE transaction, the new parent id is used for its subtasks, tags, projects and repeat
 * rules are looked up once per distinct name, and any failure rolls the whole paste back.
 *
 * The same short syntax pipeline as typed input runs on each line (`#tag +project @due p1 30m`).
 * A line made only of syntax words has no title and makes no task. Checked boxes make open tasks
 * unless `keepDone` is set, because a paste never silently checks work off (the page asks).
 */
import { normalizeTagName } from '@learning-hub/core/tasks/tags'
import { parseShortSyntax } from '@learning-hub/core/tasks/short-syntax'
import { type MarkdownTaskDraft } from '@learning-hub/core/tasks/markdown'
import { withTransaction } from '../transaction'
import {
  completeTaskItem,
  createRepeatCfgRow,
  createTaskItem,
  createTaskProjectRow,
  createTaskTag,
  listTaskProjects,
  listTaskTags,
} from './tasks'

type Conn = Parameters<typeof listTaskTags>[0]

export interface PastedTasksResult {
  /** One entry per created top level task, with the ids of its subtasks in order. */
  created: Array<{ id: number; subtaskIds: number[] }>
  /** Tasks created, top level and subtasks together. */
  total: number
  /** Top level tasks that got at least one subtask. */
  withSubtasks: number
  /** Drafts and subtasks that made no task because only syntax words were left (no title). */
  skippedNoTitle: number
}

/**
 * Create a pasted list. `today` is the learner's local day key (`YYYY-MM-DD`), used to resolve
 * words such as `@tomorrow` and as the start day of a repeat. Throws on any failure after the
 * transaction has rolled back, so the caller keeps the pasted text.
 */
export function createPastedTasks(
  drafts: readonly MarkdownTaskDraft[],
  opts: { today: string; keepDone?: boolean },
  database?: Conn,
): PastedTasksResult {
  const run = (conn: Conn): PastedTasksResult => {
    const tagIds = new Map<string, number>()
    const projectIds = new Map<string, number>()
    const now = `${opts.today}T12:00:00.000Z`

    // Each distinct name is read once; a miss creates the row and the map remembers it.
    for (const t of listTaskTags(conn)) tagIds.set(normalizeTagName(t.name), t.id)
    for (const p of listTaskProjects(conn)) projectIds.set(p.title, p.id)
    const tagId = (name: string): number => {
      const key = normalizeTagName(name)
      let id = tagIds.get(key)
      if (id === undefined) {
        id = createTaskTag({ name }, conn).id
        tagIds.set(key, id)
      }
      return id
    }
    const projectId = (title: string): number => {
      let id = projectIds.get(title)
      if (id === undefined) {
        id = createTaskProjectRow({ title }, conn).id
        projectIds.set(title, id)
      }
      return id
    }

    const out: PastedTasksResult = { created: [], total: 0, withSubtasks: 0, skippedNoTitle: 0 }

    /** Create one task from one line; returns its id, or null when the line has no title. */
    const makeOne = (line: string, parentId: number | null, done: boolean): number | null => {
      const p = parseShortSyntax(line, now)
      const title = p.title.trim()
      if (title.length === 0) {
        out.skippedNoTitle++
        return null
      }
      const repeatCfgId = p.repeat
        ? createRepeatCfgRow(
            {
              cycle: p.repeat.cycle,
              interval: p.repeat.interval,
              startDate: opts.today,
              endDate: null,
              skipDates: [],
              reAnchor: 'completion',
            },
            conn,
          ).id
        : null
      const task = createTaskItem(
        {
          title,
          tagIds: p.tags.map(tagId),
          projectId: p.project ? projectId(p.project) : null,
          estimateMs: p.estimateMs,
          due: p.due?.day ?? null,
          deadline: p.deadline?.day ?? null,
          priority: p.priority ?? 'none',
          repeatCfgId,
          parentId,
        },
        conn,
      )
      if (done && opts.keepDone === true) completeTaskItem(task.id, conn)
      out.total++
      return task.id
    }

    for (const draft of drafts) {
      const parent = makeOne(draft.title, null, draft.isDone)
      if (parent === null) {
        // A title-less parent makes no task, so its subtasks become top level rather than vanish.
        const orphans = draft.subtasks.map((s) => makeOne(s.title, null, s.isDone))
        for (const id of orphans) if (id !== null) out.created.push({ id, subtaskIds: [] })
        continue
      }
      const subtaskIds: number[] = []
      for (const sub of draft.subtasks) {
        const id = makeOne(sub.title, parent, sub.isDone)
        if (id !== null) subtaskIds.push(id)
      }
      if (subtaskIds.length > 0) out.withSubtasks++
      out.created.push({ id: parent, subtaskIds })
    }
    return out
  }
  // The repo callbacks are synchronous by contract, so the cast only satisfies the NonPromise guard.
  return database ? run(database) : (withTransaction(run as never) as PastedTasksResult)
}
