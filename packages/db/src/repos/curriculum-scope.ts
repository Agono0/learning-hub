/**
 * The workspace a curriculum read belongs to (#7074).
 *
 * The scope itself is the content family's (MIG-002, #2421): `ContentScope` and
 * `requireContentScope` from `./content-scope`, because a scope is a scope whichever family is being
 * read and a second copy of the type would be a second thing to keep in step. What the family needs
 * of its own is the predicate, which names the column it is filtering.
 */
import { and, eq, isNotNull, isNull, or } from 'drizzle-orm'
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core'
import { courses } from '../schema/04-curriculum'
import { installScopeMatches } from './install-scope'

/**
 * The rows of one curriculum table that belong to a scope.
 *
 * A null workspace is the install's own curriculum: a single-device install holds no workspace row and
 * its rows carry null, so null matches null rather than matching nothing - `eq(column, null)` compiles
 * and never matches, which is the quiet way to lose every row.
 *
 * The install's own scope answers to two spellings while the backfill is pending: `null`, and the
 * `'local'` sentinel the reading and exam families wrote before 816. This asked `isNull` for a null
 * scope, so it matched the null rows and left out every `'local'`-written one - the miss #8494 and
 * #8524 each found in a count that came back short with no error, and the reason #8534 counted 136
 * call sites instead of one predicate. It asks `installScopeMatches` now, the predicate every other
 * scope filter uses and whose own doc says a filter asks it instead of `eq(column, scope)`: a tenant
 * scope compiles to the same comparison it did before, and the install's own scope matches both
 * spellings.
 */
export function inCurriculumWorkspace(column: SQLiteColumn, workspaceId: string | null) {
  return installScopeMatches(column, workspaceId)
}

/** Who is asking, for a course read: the workspace they read in and their actor id. */
export interface CourseReadScope {
  workspaceId: string | null
  actorId: string
}

/**
 * The catalogue rule (#7089): which courses a caller may read.
 *
 * - their own, published or draft. `ownerActorId` is the ownership the row already carries, so this
 *   is not a second answer to whose course it is;
 * - anyone's published course that is in the caller's workspace, which includes the install's own
 *   content because a null workspace matches null;
 * - never another named workspace's course, which is the refusal `requireCourseStanding` already
 *   makes for a course a caller names.
 *
 * A draft is therefore visible to its owner alone: `publishedAt` null is a draft, and the second
 * branch requires a published row.
 */
export function courseReadable(scope: CourseReadScope) {
  return or(
    eq(courses.ownerActorId, scope.actorId),
    and(
      // Install content carries a null workspace and belongs to every workspace on the install, the
      // rule #6433 settled for the course slug; the caller's own workspace is the other half. The
      // second half asks `installScopeMatches` rather than `eq` because a scope of `null` used to
      // compile to `eq(column, null)`, which matches nothing: an install caller saw the null rows
      // and none of the `'local'` ones, and a tenant caller saw neither (#8304).
      or(isNull(courses.workspaceId), installScopeMatches(courses.workspaceId, scope.workspaceId)),
      isNotNull(courses.publishedAt),
    ),
  )
}
