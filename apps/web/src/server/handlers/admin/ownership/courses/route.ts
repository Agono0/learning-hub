/**
 * GET /api/admin/ownership/courses — how many courses record an owner, and how many do not (#3991).
 *
 * The count an admin needs in order to act: an unowned course with learners is content nobody is
 * answerable for, and nothing pauses a deletion over it. Read-only, scoped to the caller's
 * workspace. The claim itself is `POST /api/curriculum/courses/:id/claim`, by someone who can edit
 * that course.
 */
import { courseOwnershipCounts } from '@learning-hub/db/repos/curriculum'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

/**
 * Owner-only. The handler calls `requirePrincipal(req)` with no `allowMember`, so a member session is
 * refused before the counts are read; `scope: 'actor'` is what that gate proves. The declaration used
 * to name `members.role`, which nothing in this file asks for, and reading it as a member route was a
 * promise the code never made.
 */
export const access = {
  public: false,
  scope: 'actor',
} as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const counts = courseOwnershipCounts(writeScope(principal).workspaceId)
  return Response.json({ ok: true, ...counts })
})
