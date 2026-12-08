/**
 * /api/curriculum/submissions: handing work in and looking a receipt up (spec LMS-091, LMS-092). A
 * submission after the due time is accepted and marked late, never refused, and the answer carries
 * the reference the learner can quote. A receipt is readable by the learner and the course's
 * teachers only, and says so when the work was removed under retention.
 *
 * Handing work in is a session and nothing else. The route asked for `study.state`, a capability no
 * scope in the map translates to, so a key was refused only because that mapping is absent: add one
 * and every key carrying that scope could hand work in as the owner, with nothing here to notice.
 * `requireSessionOnly` refuses a key outright instead, before the body is read.
 *
 * A member session is a person, so it is admitted (`allowMember`): the row it writes is the
 * verified actor's own, and the enrolment check inside `createSubmission` is what decides whether
 * that person may hand work in at all. Admitting members here does not touch `courseActor`, whose
 * callers treat an unrostered caller as the owner - see the note in `server/classroom.ts`.
 */
import { z } from 'zod'
import {
  checksumShort,
  deletedReceipt,
  gradedVersionId,
  receiptReadableBy,
  receiptLine,
  versionLabel,
} from '@learning-hub/core/courses'
import {
  createSubmission,
  latestSubmission,
  receiptFor,
  submissionByReference,
  versionsOf,
} from '@learning-hub/db/repos/submissions'
import { readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { courseActor } from '@/server/curriculum-identity'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

/** This app is single-user: the learner is the local account. */
const id = z.number().int().positive()

const bodySchema = z.object({
  action: z.literal('submit'),
  assignmentId: id,
  text: z.string().max(20_000).optional(),
  files: z
    .array(z.object({ name: z.string().trim().min(1).max(200), bytes: z.number().int().min(0) }))
    .max(5)
    .optional(),
})

const STATUS: Record<string, number> = {
  not_found: 404,
  // A published assignment of a course this learner is not enrolled in. The refusal is stated
  // rather than dressed as a missing page: the composer was open on work they may not hand in.
  not_enrolled: 403,
  unknown_reference: 404,
  empty: 400,
  too_long: 400,
  too_many_files: 400,
  too_large: 400,
  cutoff: 409,
  not_allowed: 409,
  limit_reached: 409,
  grade_closed: 409,
}

export const GET = withRoute(async (req: Request) => {
  // Reading this back is what the composer does on mount: it asks for the learner's own submission,
  // its receipt and its versions before it draws the form. Without `allowMember` a member's first
  // request was refused `not_owner`, the panel showed its load failure, and the form never appeared
  // - so the hand-in that POST accepts below could not be reached from the page at all (#4922).
  // The rows stay the caller's own: every read here is keyed by the verified actor, and a receipt
  // answers only for the work that actor handed in (`receiptReadableBy` below).
  // The gate is `courseActor`, not a copy of it written here: one composition, one name (#2848).
  const LEARNER = (await courseActor(req, 'content.read')).actorId
  const url = new URL(req.url)
  const reference = url.searchParams.get('reference')
  if (reference !== null) {
    const view = submissionByReference(reference)
    if (!view) return Response.json({ ok: false, error: 'unknown_reference' }, { status: 404 })
    if (!receiptReadableBy({ userId: LEARNER, teacherUserIds: [] }, view.userId)) {
      return Response.json({ ok: false, error: 'unknown_reference' }, { status: 404 })
    }
    return Response.json({
      ok: true,
      receipt: {
        reference: view.reference,
        assignmentTitle: view.assignmentTitle,
        submittedAt: view.submittedAt,
        fileNames: view.files.map((file) => file.name),
        checksumShort: checksumShort(view.checksum),
        late: view.late,
        deletedAt: view.deletedAt,
        line: view.deletedAt
          ? deletedReceipt({
              reference: view.reference,
              assignmentTitle: view.assignmentTitle,
              submittedAt: view.submittedAt,
              fileNames: view.files.map((file) => file.name),
              checksum: view.checksum,
              late: view.late,
              deletedAt: view.deletedAt,
            })
          : receiptLine({
              reference: view.reference,
              assignmentTitle: view.assignmentTitle,
              submittedAt: view.submittedAt,
              fileNames: view.files.map((file) => file.name),
              checksum: view.checksum,
              late: view.late,
            }),
      },
    })
  }
  const assignmentId = Number(url.searchParams.get('assignmentId'))
  if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
    return Response.json({ ok: false, error: 'pass assignmentId' }, { status: 400 })
  }
  const view = latestSubmission(assignmentId, LEARNER)
  const versions = versionsOf(assignmentId, LEARNER)
  const gradedId = gradedVersionId(versions)
  return Response.json({
    ok: true,
    submission: view,
    receipt: view ? { reference: view.reference, line: receiptFor(view) } : null,
    versions: versions.map((version) => ({
      ...version,
      graded: version.id === gradedId,
      label: versionLabel(version, gradedId),
    })),
  })
})

export const POST = withRoute(async (req: Request) => {
  // A member may hand work in. The row this writes is named by the verified actor and nothing else:
  // `createSubmission` files it against `userId` and refuses a course the learner is not enrolled
  // in, so the member is admitted to a route whose every write is already scoped to them. A key is
  // still refused - handing work in is a session and nothing else - and `allowMember` does not
  // change that.
  const LEARNER = requireSessionOnly(req, { allowMember: true }).actorId
  const body = await readJson(req, bodySchema)
  const res = createSubmission({
    assignmentId: body.assignmentId,
    userId: LEARNER,
    text: body.text,
    files: body.files,
  })
  if (!res.ok) {
    return Response.json(
      { ok: false, error: res.error.code, detail: res.error },
      { status: STATUS[res.error.code] ?? 400 },
    )
  }
  return Response.json({
    ok: true,
    late: res.late,
    submission: {
      ...res.submission,
      checksumShort: checksumShort(res.submission.checksum),
    },
  })
})
