import type { Migration } from './runner'

/**
 * 362, index for the promoted-projects read (lane A16, spec 32 file 06, IDE-121).
 *
 * The projects reader joins `projects.idea_id` to `ideas.id` and the idea board looks an idea up
 * by `project_id`. Neither column had an index, so both reads scanned. Two plain indexes, created
 * only when the table exists, safe to run twice.
 */
export const ideasProjectIndexMigration: Migration = {
  id: 362,
  name: 'ideas-project-index',
  up(ctx) {
    ctx.createIndex('ideas_project_idx', 'ideas', ['project_id'])
    ctx.createIndex('projects_idea_idx', 'projects', ['idea_id'])
  },
}
