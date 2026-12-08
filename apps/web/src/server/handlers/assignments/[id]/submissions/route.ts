/**
 * Turn in a shared page for an assignment (spec 09 COL-1080 to COL-1085).
 *
 * GET  /api/assignments/[id]/submissions?workspaceId=        what the caller may read
 * POST /api/assignments/[id]/submissions?workspaceId= { action: ... }
 *   create-assignment { title?, teacherIds, dueAt?, closesAt?, zone? }  a workspace admin sets the
 *                                                                    teachers and the deadline
 *   turn-in      { pageId }                                        freeze the page and hand it in
 *   open         { submissionId }                                  a teacher opened it
 *   reopen       { submissionId }                                  a teacher allows a fresh turn in
 *   split        { submissionId, weights }                         a teacher splits the credit
 *   share-example { submissionId, memberConsent }                  share it, only with the member's yes
 *
 * Members may call these routes (`allowMember`): the workspace seat, the page-level access check in
 * turn-in, the teacher list on the row and the member list on the row decide what each one may do.
 *
 * The teachers and the deadline belong to the assignment row a workspace admin creates, and a turn in
 * reads them from it. The request that hands work in cannot name its own teachers or move its own
 * deadline: the body schema does not accept those fields. The server sets the time; a client-sent
 * time is never read.
 */
import { z } from 'zod'
import { getPageTree } from '@learning-hub/db/repos/blocks'
import { createPageAssignment, getPageAssignment } from '@learning-hub/db/repos/page-assignments'
import { pageWorkspaceRole } from '@learning-hub/db/repos/page-access'
import { listPageGrants } from '@learning-hub/db/repos/page-permissions'
import {
  createTurnIn,
  getScopedTurnIn,
  latestTurnIn,
  listTurnIns,
  markTurnInOpened,
  reopenTurnIn,
  setTurnInCredit,
} from '@learning-hub/db/repos/page-turn-ins'
import {
  CLOSED_CODE,
  canReadSubmission,
  deadlineState,
  freezeCopy,
  groupMembersAtTurnIn,
  measureContent,
  shareAsExample,
  splitCredit,
  submissionSizeProblem,
  turnInProblem,
  visibleToTeacher,
} from '@learning-hub/core/assignments/index'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  pageAction,
  pageScope,
  requirePageAccess,
  routeId,
  scopedPage,
  type IdContext,
} from '../../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const querySchema = z
  .object({ workspaceId: z.string().optional(), asTeacher: z.string().optional() })
  .strict()

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('create-assignment'),
      title: z.string().max(200).default(''),
      teacherIds: z.array(z.string().min(1).max(128)).min(1).max(50),
      dueAt: z.number().int().positive().nullable().default(null),
      closesAt: z.number().int().positive().nullable().default(null),
      zone: z.string().min(2).max(64).nullable().default(null),
    })
    .strict(),
  z
    .object({
      action: z.literal('turn-in'),
      pageId: z.string().min(1).max(128),
    })
    .strict(),
  z.object({ action: z.literal('open'), submissionId: z.string().min(1).max(128) }).strict(),
  z.object({ action: z.literal('reopen'), submissionId: z.string().min(1).max(128) }).strict(),
  z
    .object({
      action: z.literal('split'),
      submissionId: z.string().min(1).max(128),
      weights: z.record(z.string().min(1).max(128), z.number().min(0)),
    })
    .strict(),
  z
    .object({
      action: z.literal('share-example'),
      submissionId: z.string().min(1).max(128),
      memberConsent: z.boolean(),
    })
    .strict(),
])

/**
 * Refusal codes. The handler sends the code and nothing else for the person to read: it has no
 * locale, so the client maps each code to its catalog key (the keys carry the same names, in
 * English and Arabic). `error` carries the code as well, never a sentence.
 */
const NOT_FOUND = 'submission.not_found'
const TEACHER_ONLY = 'submission.teacher_only'
const SHARE_FORBIDDEN = 'submission.share_forbidden'
const ADMIN_ONLY = 'assignment.admin_only'
const ASSIGNMENT_EXISTS = 'assignment.exists'
const ASSIGNMENT_NOT_FOUND = 'assignment.not_found'

/**
 * The submission an action names, read inside this assignment and workspace. The scoped read is the
 * lookup, so another workspace's or assignment's submission answers 404 exactly as one that does
 * not exist, and nothing about it is read first. Call it inside {@link pageAction}.
 */
function scopedSubmission(assignmentId: string, workspaceId: string, submissionId: string) {
  const row = getScopedTurnIn({ id: submissionId, assignmentId, workspaceId })
  if (!row) throw new ApiError(404, NOT_FOUND, undefined, NOT_FOUND)
  return row
}

/** A teacher of this submission: the actor is named in the teachers the turn in recorded. */
function teacherSubmission(
  assignmentId: string,
  workspaceId: string,
  submissionId: string,
  actorId: string,
) {
  const row = scopedSubmission(assignmentId, workspaceId, submissionId)
  if (!row.teacherIds.includes(actorId))
    throw new ApiError(403, TEACHER_ONLY, undefined, TEACHER_ONLY)
  return row
}

const turnInId = (assignmentId: string, pageId: string, nowMs: number) =>
  `turn-in-${assignmentId}-${pageId}-${nowMs}`

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const assignmentId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.read')
  const query = readQuery(req, querySchema)
  const asTeacher = query.asTeacher === '1'
  return pageAction(() => {
    const rows = listTurnIns(assignmentId).filter((row) => row.workspaceId === workspaceId)
    const readable = rows.filter((row) => {
      if (canReadSubmission({ actorId: principal.actorId, audience: row })) return true
      return asTeacher && row.teacherIds.includes(principal.actorId)
    })
    const visible = readable.filter((row) =>
      asTeacher && !row.memberIds.includes(principal.actorId)
        ? visibleToTeacher({
            state: row.state,
            openedAtMs: row.openedAt,
            withdrawnAtMs: row.withdrawnAt,
          })
        : true,
    )
    return Response.json({
      submissions: visible.map((row) => ({
        ...row,
        late: row.late,
        canWithdraw: row.state === 'turned_in' && row.openedAt === null,
      })),
    })
  })
})

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const assignmentId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.read')
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    switch (input.action) {
      case 'create-assignment': {
        // Only a workspace admin (or the install owner) says who teaches and when it is due.
        const role = pageWorkspaceRole({ workspaceId, principalId: principal.actorId })
        if (role !== 'owner' && role !== 'admin')
          throw new ApiError(403, ADMIN_ONLY, undefined, ADMIN_ONLY)
        const created = createPageAssignment({
          workspaceId,
          id: assignmentId,
          title: input.title,
          teacherIds: input.teacherIds,
          dueAt: input.dueAt,
          closesAt: input.closesAt,
          zone: input.zone,
          createdBy: principal.actorId,
          nowMs: Date.now(),
        })
        if (!created) throw new ApiError(409, ASSIGNMENT_EXISTS, undefined, ASSIGNMENT_EXISTS)
        return Response.json({ assignment: created }, { status: 201 })
      }
      case 'turn-in': {
        // The assignment is read inside the caller's workspace before anything else: no row, no
        // turn in, and the teachers and deadline come from it.
        const assignment = getPageAssignment({ workspaceId, id: assignmentId })
        if (!assignment)
          throw new ApiError(404, ASSIGNMENT_NOT_FOUND, undefined, ASSIGNMENT_NOT_FOUND)
        // A seat in the workspace is not access to this page: the caller's effective role on it
        // (grants, tree grants, deny rows, then the seat) must let them read it before it is frozen
        // into a copy they can read back. A refusal is the same 404 a missing page answers with.
        requirePageAccess(principal, workspaceId, input.pageId, 'content.read', 'read')
        const detail = scopedPage(input.pageId, workspaceId)
        const page = detail.page
        const now = Date.now()
        const blocks = getPageTree(page.id)
        const size = submissionSizeProblem(measureContent(blocks))
        if (size) throw new ApiError(422, size.code, undefined, size.code)
        const dueAt = assignment.dueAt
        const closesAt = assignment.closesAt
        const state = deadlineState({ dueAtMs: dueAt, closesAtMs: closesAt, nowMs: now })
        if (state === 'closed') throw new ApiError(409, CLOSED_CODE, undefined, CLOSED_CODE)
        const members = groupMembersAtTurnIn(
          [principal.actorId, ...listPageGrants(page.id).map((grant) => grant.principalId)],
          now,
        )
        // The newest attempt decides: the oldest one is reopened by the time a third turn in comes.
        const previous = latestTurnIn({ assignmentId, workspaceId, pageId: page.id }) ?? undefined
        const problem = turnInProblem({
          alreadyTurnedIn: previous !== undefined && previous.reopenedAt === null,
          reopened: previous !== undefined && previous.reopenedAt !== null,
          closed: false,
        })
        if (problem) throw new ApiError(409, problem, undefined, problem)
        const record = createTurnIn({
          id: turnInId(assignmentId, page.id, now),
          assignmentId,
          pageId: page.id,
          workspaceId,
          submittedBy: principal.actorId,
          memberIds: members.memberIds,
          teacherIds: assignment.teacherIds,
          frozen: freezeCopy({
            pageId: page.id,
            versionId: `v-${page.updatedAt}`,
            title: page.title,
            markdown: detail.markdown,
            nowMs: now,
          }),
          dueAt,
          closesAt,
          zone: assignment.zone,
          late: state === 'late',
          attemptNo: previous === undefined ? 1 : previous.attemptNo + 1,
        })
        return Response.json({ submission: record, size: measureContent(blocks) }, { status: 201 })
      }
      case 'open': {
        const row = teacherSubmission(
          assignmentId,
          workspaceId,
          input.submissionId,
          principal.actorId,
        )
        const opened = markTurnInOpened({
          id: row.id,
          assignmentId,
          workspaceId,
          nowMs: Date.now(),
        })
        if (!opened) throw new ApiError(404, NOT_FOUND, undefined, NOT_FOUND)
        return Response.json({ submission: opened })
      }
      case 'reopen': {
        const row = teacherSubmission(
          assignmentId,
          workspaceId,
          input.submissionId,
          principal.actorId,
        )
        const reopened = reopenTurnIn({ id: row.id, assignmentId, workspaceId, nowMs: Date.now() })
        if (!reopened) throw new ApiError(404, NOT_FOUND, undefined, NOT_FOUND)
        return Response.json({ submission: reopened, keepsCopy: true })
      }
      case 'split': {
        const row = teacherSubmission(
          assignmentId,
          workspaceId,
          input.submissionId,
          principal.actorId,
        )
        const split = splitCredit({ memberIds: row.memberIds, weights: input.weights })
        if (!split.ok) throw new ApiError(422, split.problem, undefined, split.problem)
        const saved = setTurnInCredit({
          id: row.id,
          assignmentId,
          workspaceId,
          credit: split.shares,
        })
        if (!saved) throw new ApiError(404, NOT_FOUND, undefined, NOT_FOUND)
        return Response.json({ submission: saved })
      }
      case 'share-example': {
        const row = scopedSubmission(assignmentId, workspaceId, input.submissionId)
        // Only a member of the work or a teacher of it may share it.
        if (
          !row.memberIds.includes(principal.actorId) &&
          !row.teacherIds.includes(principal.actorId)
        )
          throw new ApiError(403, SHARE_FORBIDDEN, undefined, SHARE_FORBIDDEN)
        const shared = shareAsExample({ memberConsent: input.memberConsent })
        if (!shared.ok) throw new ApiError(403, shared.problem, undefined, shared.problem)
        return Response.json({ shared: true, frozen: row.frozen })
      }
    }
  })
})
