/**
 * Turn in a shared page for an assignment (spec 09 COL-1080 to COL-1085).
 *
 * GET  /api/assignments/[id]/submissions?workspaceId=        what the caller may read
 * POST /api/assignments/[id]/submissions?workspaceId= { action: ... }
 *   turn-in      { pageId, dueAt?, closesAt?, zone?, teacherIds? }  freeze the page and hand it in
 *   open         { submissionId }                                  a teacher opened it
 *   reopen       { submissionId }                                  a teacher allows a fresh turn in
 *   split        { submissionId, weights }                         a teacher splits the credit
 *   share-example { submissionId, memberConsent }                  share it, only with the member's yes
 *
 * The deadline the assignment carries arrives with the turn in, because an assignment in this build
 * has no row of its own: the columns on the turn in are the record of the deadline it landed
 * against. The server sets the time; a client-sent time is never read.
 */
import { z } from 'zod'
import { getPageTree } from '@learning-hub/db/repos/blocks'
import { listPageGrants } from '@learning-hub/db/repos/page-permissions'
import {
  createTurnIn,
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
import { pageAction, pageScope, routeId, scopedPage, type IdContext } from '../../../pages/_collab'

const querySchema = z
  .object({ workspaceId: z.string().optional(), asTeacher: z.string().optional() })
  .strict()

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('turn-in'),
      pageId: z.string().min(1).max(128),
      dueAt: z.number().int().positive().nullable().default(null),
      closesAt: z.number().int().positive().nullable().default(null),
      zone: z.string().min(2).max(64).nullable().default(null),
      teacherIds: z.array(z.string().min(1).max(128)).max(50).default([]),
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

const turnInId = (assignmentId: string, pageId: string, nowMs: number) =>
  `turn-in-${assignmentId}-${pageId}-${nowMs}`

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req)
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
  const principal = requirePrincipal(req)
  const assignmentId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.read')
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    switch (input.action) {
      case 'turn-in': {
        const detail = scopedPage(input.pageId, workspaceId)
        const page = detail.page
        const now = Date.now()
        const blocks = getPageTree(page.id)
        const size = submissionSizeProblem(measureContent(blocks))
        if (size) throw new ApiError(422, 'Submission too large', undefined, size.code)
        const dueAt = input.dueAt
        const closesAt = input.closesAt
        const state = deadlineState({ dueAtMs: dueAt, closesAtMs: closesAt, nowMs: now })
        if (state === 'closed')
          throw new ApiError(409, 'The assignment is closed', undefined, CLOSED_CODE)
        const members = groupMembersAtTurnIn(
          [principal.actorId, ...listPageGrants(page.id).map((grant) => grant.principalId)],
          now,
        )
        const previous = listTurnIns(assignmentId).find(
          (row) => row.pageId === page.id && row.workspaceId === workspaceId,
        )
        const problem = turnInProblem({
          alreadyTurnedIn: previous !== undefined && previous.reopenedAt === null,
          reopened: previous !== undefined && previous.reopenedAt !== null,
          closed: false,
        })
        if (problem) throw new ApiError(409, 'Turn in refused', undefined, problem)
        const record = createTurnIn({
          id: turnInId(assignmentId, page.id, now),
          assignmentId,
          pageId: page.id,
          workspaceId,
          submittedBy: principal.actorId,
          memberIds: members.memberIds,
          teacherIds: input.teacherIds,
          frozen: freezeCopy({
            pageId: page.id,
            versionId: `v-${page.updatedAt}`,
            title: page.title,
            markdown: detail.markdown,
            nowMs: now,
          }),
          dueAt,
          closesAt,
          zone: input.zone,
          late: state === 'late',
          attemptNo: previous === undefined ? 1 : previous.attemptNo + 1,
        })
        return Response.json({ submission: record, size: measureContent(blocks) }, { status: 201 })
      }
      case 'open': {
        const opened = markTurnInOpened({ id: input.submissionId, nowMs: Date.now() })
        if (!opened) throw new ApiError(404, 'Submission not found')
        return Response.json({ submission: opened })
      }
      case 'reopen': {
        const reopened = reopenTurnIn({ id: input.submissionId, nowMs: Date.now() })
        if (!reopened) throw new ApiError(404, 'Submission not found')
        return Response.json({ submission: reopened, keepsCopy: true })
      }
      case 'split': {
        const rows = listTurnIns(assignmentId)
        const row = rows.find((candidate) => candidate.id === input.submissionId)
        if (!row) throw new ApiError(404, 'Submission not found')
        const split = splitCredit({ memberIds: row.memberIds, weights: input.weights })
        if (!split.ok) throw new ApiError(422, 'Split refused', undefined, split.problem)
        const saved = setTurnInCredit({ id: row.id, credit: split.shares })
        return Response.json({ submission: saved })
      }
      case 'share-example': {
        const shared = shareAsExample({ memberConsent: input.memberConsent })
        if (!shared.ok)
          throw new ApiError(403, 'The member has not agreed', undefined, shared.problem)
        const row = listTurnIns(assignmentId).find(
          (candidate) => candidate.id === input.submissionId,
        )
        if (!row) throw new ApiError(404, 'Submission not found')
        return Response.json({ shared: true, frozen: row.frozen })
      }
    }
  })
})
