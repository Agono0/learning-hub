import type { Migration } from './runner'

/**
 * 784, tracked time says whose it is (#7771). Number allocated in `docs/migrations/reserved.md`.
 *
 * `task_time_logs` had no owner column at all: id, task, day, session, start, source, created. So
 * `listTimeLogs` could filter by task, day and range only, and the three planner routes show what that
 * costs - `planner/month` scopes its blocks with `listPlannedBlocks({...}, { scope })` and then reads
 * `listTimeLogs({ from, to })` with no scope, so a member sees their own planned minutes beside the
 * install's tracked ones. `planner/workload` does it three times and `planner/week-suggestions` once.
 *
 * One nullable column and one index. Nullable because the column has to exist before a writer can
 * name a workspace, which is the rule 754 and 766 follow.
 *
 * The backfill, and why it is guarded: the allocation said to derive the workspace from the task the
 * session belongs to. That derivation is right and it has no source - `task_items` carries no
 * workspace column, and nothing else in the task family does either, which is why the leak exists.
 * So this step copies `task_items.workspace_id` **when that column exists** and does nothing when it
 * does not, which is the state of every install today. The guard is a `PRAGMA table_info` check, the
 * same shape 785 uses for idempotency: the day the task family gains a workspace, this statement
 * becomes the real backfill rather than a statement someone has to remember to write. A row whose
 * task is gone, or whose task carries no workspace, keeps NULL - nothing on it says whose it is.
 *
 * What NULL means on the read side, which is the decision the owner asked for in writing: an install
 * holding one workspace has no ambiguity, so its NULL rows are that workspace's and the reads include
 * them; an install holding several has rows nothing on them attributes, so the reads exclude them and
 * `countUnattributedTimeLogs` reports how many - the size of the attribution pass that comes later.
 * That way nothing vanishes where there is no ambiguity and nothing leaks where there is.
 *
 * Additive and idempotent: `addColumn` and `createIndex` check before they act, and the backfill only
 * touches rows whose workspace is still NULL.
 */
const MIGRATION = 'task-time-logs-workspace'

export const taskTimeLogsWorkspaceMigration: Migration = {
  id: 784,
  name: MIGRATION,
  up(ctx) {
    ctx.addColumn('task_time_logs', 'workspace_id', 'TEXT')
    ctx.createIndex('task_time_logs_workspace_day_idx', 'task_time_logs', ['workspace_id', 'day'])
    if (!ctx.hasTable('task_items')) return
    const columns = ctx.raw.prepare('PRAGMA table_info("task_items")').all() as { name: string }[]
    // The task family has no workspace column today. When it gains one, this is the backfill.
    if (!columns.some((column) => column.name === 'workspace_id')) return
    ctx.raw.exec(`
      UPDATE "task_time_logs"
         SET "workspace_id" = (
           SELECT "workspace_id" FROM "task_items" WHERE "task_items"."id" = "task_time_logs"."task_id"
         )
       WHERE "workspace_id" IS NULL
         AND EXISTS (
           SELECT 1 FROM "task_items"
            WHERE "task_items"."id" = "task_time_logs"."task_id"
              AND "task_items"."workspace_id" IS NOT NULL
         );
    `)
  },
}
