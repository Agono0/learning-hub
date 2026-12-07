/**
 * Which halves of `/courses/assignments` a caller gets.
 *
 * The page asks the server for `?mine=1` and renders what it is told it may render. The role alone
 * is not the answer: a course's staff are usually learners in their own course, and the owner of a
 * single-user install is the person the composer was built for. So the learner branch follows the
 * work the server returned (a course the caller is enrolled in, and a published assignment in it),
 * and the staff desk is added on top of it rather than instead of it.
 */
export type AssignmentsView = 'staff' | 'staff-and-work' | 'work'

export function assignmentsView(
  role: 'publisher' | 'learner',
  work: { assignments: readonly unknown[] }[],
): AssignmentsView {
  const hasWork = work.some((course) => course.assignments.length > 0)
  if (role !== 'publisher') return 'work'
  return hasWork ? 'staff-and-work' : 'staff'
}
