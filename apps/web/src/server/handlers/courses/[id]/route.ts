/**
 * `DELETE /api/courses/:id` (LMS-183). The guarded delete is shared with
 * `/api/curriculum/courses/:id`, so both paths refuse in the same words.
 *
 * The access declaration lives with the body, in the module this re-exports from: a declaration
 * here would be one the enforcement cannot reach, because the handler that runs is the other
 * module's (#2817).
 */
export { DELETE } from '../../curriculum/courses/[id]/route'
