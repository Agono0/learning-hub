import type { Migration } from './runner'

/**
 * 788, which workspace a task belongs to (#7805). Number allocated in `docs/migrations/reserved.md`.
 *
 * `task_items` had no owner column and no workspace column: id, parent, project, title, notes,
 * priority, estimate, import batch, tracked time, due, deadline, done flags and timestamps. A task
 * therefore belonged to the install, `listTaskItems` filtered by project and parent only, and every
 * task surface read every seat's tasks - including `notes`, `time_spent_on_day` and a deadline.
 *
 * The column is `workspace_id` rather than a `user_id`, and that is a deliberate reading of the
 * instruction that asked for an owner column. The only relation that can say who a task belongs to
 * is `projects.workspace_id`: a task hangs off a project, and this tree already treats task data as
 * workspace data - 784 gave `task_time_logs` a workspace column for the same reason. Stamping a
 * `user_id` from a workspace id would be a type error dressed as a backfill, so the column that the
 * sound source can fill is the one that exists. A task with no project, or whose project is the
 * install's own, keeps NULL.
 *
 * ## The backfill
 *
 * `workspace_id` is copied from the task's project where that project names a workspace. This is a
 * real link, not a guess: `task_items.project_id` is the relation, and `projects.workspace_id` is the
 * attribution #7636 already made. How many rows it touches is not knowable from the repository - the
 * count is the tasks with a non-null project whose project has a non-null workspace, and no fixture
 * in the tree holds that distribution. Everything else stays NULL.
 *
 * A NULL workspace is the install's own rows: the read predicate matches null against null, so an
 * old task stays visible to the install owner who made it and is not shown to a member. That is the
 * same rule 779 wrote down for the capture tables, and it is why this migration does not delete or
 * hide anything.
 *
 * Additive and idempotent: `addColumn` and `createIndex` check before they act, and the backfill only
 * touches rows whose `workspace_id` is still NULL, so a second run copies nothing.
 */
export const taskItemsWorkspaceMigration: Migration = {
  id: 788,
  name: 'task-items-workspace',
  up(ctx) {
    ctx.addColumn('task_items', 'workspace_id', 'TEXT')
    ctx.raw.exec(`
      UPDATE task_items
         SET workspace_id = (SELECT p.workspace_id FROM projects p WHERE p.id = task_items.project_id)
       WHERE workspace_id IS NULL
         AND project_id IS NOT NULL
         AND EXISTS (
           SELECT 1 FROM projects p
            WHERE p.id = task_items.project_id AND p.workspace_id IS NOT NULL
         )
    `)
    ctx.createIndex('task_items_workspace_idx', 'task_items', ['workspace_id'])
  },
}
