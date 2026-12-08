/**
 * `DELETE /api/courses/:id` (LMS-183). The guarded delete is shared with
 * `/api/curriculum/courses/:id`, so both paths refuse in the same words.
 */
export { DELETE } from '../../curriculum/courses/[id]/route'

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'courses.staff'],
} as const

