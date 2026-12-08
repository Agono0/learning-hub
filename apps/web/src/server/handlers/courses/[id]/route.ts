/**
 * `DELETE /api/courses/:id` (LMS-183). The guarded delete is shared with
 * `/api/curriculum/courses/:id`, so both paths refuse in the same words.
 */
export { DELETE } from '../../curriculum/courses/[id]/route'

/**
 * Access declaration (PRM-080): a workspace route, denied by default.
 *
 * #7863: `courses.staff` is not declared because the handler this re-exports no longer asks it. The
 * delete asks the course - `requireCourseStanding` then `isCourseStaff` in
 * `curriculum/courses/[id]/route.ts` - and that route's own declaration says `content.read` alone
 * (#7784). A declaration that lists a capability no handler asks tells every reader, and any gate
 * that reads declarations, that this path still turns on the install-wide capability.
 */
export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read'],
} as const
