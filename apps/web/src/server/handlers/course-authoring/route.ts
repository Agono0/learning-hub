/**
 * Course authoring over HTTP: the changelog, the release note, the feedback inbox and the report on
 * a wrong marked answer (spec 20.22 LMS-216..220, 20.26 LMS-241..245).
 *
 * GET  /api/course-authoring?workspaceId=&courseId=&edition=&view=author
 *      the changelog as a document and as its changes, the release note, the author's inbox grouped
 *      by unit, the issues they merged, their counts and their replies.
 * GET  /api/course-authoring?workspaceId=&view=learner
 *      the learner's own notes, and the outcomes of their reports that they have not been told yet.
 * POST /api/course-authoring?workspaceId= { action }
 *      changelog.add      one change, stored so the changelog reads it back
 *      releaseNote.save   the first note on an edition
 *      releaseNote.edit   an edit inside the ten minute window, history kept
 *      feedback.send      a learner's note on a unit
 *      feedback.withdraw  the learner takes it back until the author reads it
 *      feedback.read      the author marks one read
 *      feedback.reply     the author's one reply to that learner
 *      issue.merge        several notes on one unit, kind and edition become one issue
 *      issue.close        close it with a reason, keeping every note
 *      itemReport.send    a learner says an item's marked answer is wrong
 *      itemReport.accept  the owner accepts it, recording a correction for new attempts
 *      itemReport.decline the owner declines it
 *      itemReport.seen    the learner has been told the outcome, so they hear it once
 *      publish.check      the publish checklist on a lesson draft the caller sends (spec 20.06)
 *      link.check         every external link in a lesson, fetched and reported (spec 20.07)
 *
 * The two checks store nothing: they run over what the request carries and over the network, so
 * they need a signed-in principal and no workspace. Everything else here reads and writes the
 * workspace the query names.
 *
 * Every rule is `@learning-hub/core/courses`; this file reads the workspace, checks who may act and
 * stores what the rules returned. A learner's note moves no mark and a report moves no mark by
 * itself, which is why no branch here writes a grade.
 *
 * A learner is a member of the workspace, not its owner, so the learner actions above are the only
 * ones that pass `allowMember` to the gate; every author action keeps the owner-only default, which
 * refuses a member before the switch runs. `allowMember` widens the identity gate alone: the seat
 * check in `requestScope` still runs, so a member of another workspace reaches nothing here.
 */
import { z } from 'zod'
import {
  acceptItemReport,
  addCourseChangelogEntry,
  addCourseFeedbackNote,
  addItemReport,
  authoredCourses,
  bankOfItem,
  closeCourseFeedbackIssue,
  declineItemReport,
  editCourseReleaseNote,
  getCourseFeedbackNote,
  getCourseFeedbackReply,
  getCourseReleaseNote,
  getItemReport,
  listCourseChangelog,
  listCourseFeedback,
  listCourseFeedbackIssues,
  markCourseFeedbackRead,
  markItemReportOutcomeSeen,
  mergeCourseFeedbackIssue,
  pendingOutcomeReports,
  replyToCourseFeedback,
  saveCourseReleaseNote,
  withdrawCourseFeedbackNote,
} from '@learning-hub/db/repos/course-authoring'
import { courseAttemptResults } from '@learning-hub/db/repos/exam-attempts'
import { examItemsForCourse } from '@learning-hub/db/repos/question-banks'
import {
  changelogDocument,
  countsLine,
  describeChange,
  updateSummary,
  type Change,
  type Locale,
} from '@learning-hub/core/courses/changelog'
import {
  KINDS,
  checkFeedbackNote,
  inbox,
  noteCounts,
  type Issue,
} from '@learning-hub/core/courses/feedback'
import { buildFeedbackInsight } from '@learning-hub/core/courses/feedback-insight'
import { itemAnalysis } from '@learning-hub/core/courses/item-analysis'
import { examEligible } from '@learning-hub/core/courses/placement'
import { isClientId, storeFeedbackOnce } from '@learning-hub/core/courses/feedback-queue'
import {
  createNote as createReleaseNote,
  checkReleaseNote,
} from '@learning-hub/core/courses/release-note'
import { outcomeMessage } from '@learning-hub/core/courses/item-report'
import {
  canPublish,
  runChecklist,
  type LessonDraft,
} from '@learning-hub/core/authoring/publish-check'
import {
  EXTERNAL_CHECK_CAP,
  MAX_REDIRECT_HOPS,
  checkLesson,
  type ExternalResult,
} from '@learning-hub/core/authoring/link-check'
import type { Principal } from '@learning-hub/core/auth/index'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import { BoundedFetchError, boundedFetchText } from '@/server/bounded-fetch'

export const access = { public: false, scope: 'workspace-member' } as const

const WORKSPACE_ID = /^[0-9A-HJKMNP-TV-Z]{26}$/

const ENTITIES = [
  'course',
  'skill',
  'module',
  'lesson',
  'exercise',
  'project',
  'stage',
  'exam',
] as const
const KINDS_OF_CHANGE = ['added', 'removed', 'changed', 'moved', 'reordered'] as const

/**
 * The actions a workspace member may take: the learner's side of this route, and nothing else.
 * Everything else here is the author's and keeps the owner-only default of `requirePrincipal`.
 */
const MEMBER_ACTIONS: ReadonlySet<string> = new Set([
  'feedback.send',
  'feedback.withdraw',
  'itemReport.send',
  'itemReport.seen',
])

const changeSchema = z
  .object({
    kind: z.enum(KINDS_OF_CHANGE),
    entity: z.enum(ENTITIES),
    key: z.string().min(1).max(120),
    label: z.string().min(1).max(400),
    field: z.string().max(80).optional(),
    before: z.unknown().optional(),
    after: z.unknown().optional(),
    detail: z.object({ from: z.string().max(200), to: z.string().max(200) }).optional(),
  })
  .strict()

const querySchema = z
  .object({
    workspaceId: z.string().regex(WORKSPACE_ID),
    view: z.enum(['author', 'learner']).optional(),
    courseId: z.string().max(64).optional(),
    edition: z.string().max(64).optional(),
  })
  .strict()

const exerciseDraftSchema = z
  .object({
    id: z.string().min(1).max(120),
    kind: z.enum(['choice', 'free-text', 'ordering', 'match']),
    correctAnswers: z.array(z.string().max(2000)).max(60),
  })
  .strict()

/** The lesson the checklist reads, as the editor has it: no ids, no storage, no course tree. */
const lessonDraftSchema = z
  .object({
    title: z.string().max(200),
    objectives: z.array(z.string().max(500)).max(20),
    exercises: z.array(exerciseDraftSchema).max(60),
    durationMinutes: z.number().int().nullable(),
    language: z.string().max(20).nullable(),
    texts: z.array(z.string().max(20_000)).max(200),
  })
  .strict()

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('changelog.add'),
      courseId: z.string().min(1).max(64),
      edition: z.string().min(1).max(64),
      change: changeSchema,
    })
    .strict(),
  z
    .object({
      action: z.literal('releaseNote.save'),
      courseId: z.string().min(1).max(64),
      edition: z.string().min(1).max(64),
      body: z.string().min(1).max(500),
      locale: z.enum(['en', 'ar']),
    })
    .strict(),
  z
    .object({
      action: z.literal('releaseNote.edit'),
      courseId: z.string().min(1).max(64),
      edition: z.string().min(1).max(64),
      body: z.string().min(1).max(500),
    })
    .strict(),
  z
    .object({
      action: z.literal('feedback.send'),
      courseId: z.string().min(1).max(64),
      unitId: z.string().min(1).max(120),
      edition: z.string().min(1).max(64),
      kind: z.enum(KINDS),
      body: z.string().min(1).max(1000),
      shareName: z.boolean().optional(),
      /** The id the learner's device made when it queued the note, so a retry stores one note. */
      clientId: z.string().max(60).optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('feedback.withdraw'),
      courseId: z.string().min(1).max(64),
      id: z.string().min(1).max(80),
    })
    .strict(),
  z
    .object({
      action: z.literal('feedback.read'),
      courseId: z.string().min(1).max(64),
      id: z.string().min(1).max(80),
    })
    .strict(),
  z
    .object({
      action: z.literal('feedback.reply'),
      courseId: z.string().min(1).max(64),
      noteId: z.string().min(1).max(80),
      body: z.string().min(1).max(1000),
    })
    .strict(),
  z
    .object({
      action: z.literal('issue.merge'),
      courseId: z.string().min(1).max(64),
      unitId: z.string().min(1).max(120),
      kind: z.enum(KINDS),
      edition: z.string().min(1).max(64),
      noteIds: z.array(z.string().min(1).max(80)).min(1).max(200),
    })
    .strict(),
  z
    .object({
      action: z.literal('issue.close'),
      courseId: z.string().min(1).max(64),
      unitId: z.string().min(1).max(120),
      kind: z.enum(KINDS),
      edition: z.string().min(1).max(64),
      reason: z.string().min(1).max(400),
      noteIds: z.array(z.string().min(1).max(80)).max(200),
    })
    .strict(),
  z
    .object({
      action: z.literal('itemReport.send'),
      itemId: z.string().min(1).max(120),
      answer: z.string().max(2000),
    })
    .strict(),
  z
    .object({
      action: z.literal('itemReport.accept'),
      id: z.string().min(1).max(80),
      correct: z.string().min(1).max(2000),
      /** How many released marks the caller may re-mark; the rule clamps it. */
      releasedRemarks: z.number().int().min(0).max(10_000).optional(),
    })
    .strict(),
  z.object({ action: z.literal('itemReport.decline'), id: z.string().min(1).max(80) }).strict(),
  z.object({ action: z.literal('itemReport.seen'), id: z.string().min(1).max(80) }).strict(),
  z.object({ action: z.literal('publish.check'), lesson: lessonDraftSchema }).strict(),
  z
    .object({
      action: z.literal('link.check'),
      lessonTitle: z.string().min(1).max(200),
      urls: z.array(z.string().url().max(2048)).max(EXTERNAL_CHECK_CAP),
    })
    .strict(),
])

function requestScope(
  req: Request,
  opts: { allowMember?: boolean } = {},
): { principal: Principal; workspaceId: string; actorId: string; isOwner: boolean } {
  const principal = requirePrincipal(req, opts)
  const workspaceId = new URL(req.url).searchParams.get('workspaceId') ?? ''
  if (!WORKSPACE_ID.test(workspaceId)) throw new ApiError(400, 'A valid workspaceId is required')
  requireWorkspaceMember(principal, workspaceId)
  return { principal, workspaceId, actorId: principal.actorId, isOwner: principal.isOwner }
}

/** The language the caller reads, from the header the browser already sends. */
function localeOf(req: Request): Locale {
  return req.headers.get('accept-language')?.toLowerCase().startsWith('ar') ? 'ar' : 'en'
}

/**
 * The courses whose inbox this actor may read. The install owner also reads the course they named,
 * because the owner is not necessarily on a teaching roster; anyone else reads only the courses
 * they own, so naming another author's course id reads nothing.
 */
function inboxCourseIds(actorId: string, isOwner: boolean, courseId?: string): string[] {
  const authored = authoredCourses(actorId).map((course) => course.id)
  if (isOwner && courseId && !authored.includes(courseId)) return [...authored, courseId]
  return authored
}

function assertAuthor(courseId: string, actorId: string, isOwner: boolean): void {
  if (isOwner) return
  if (!inboxCourseIds(actorId, isOwner).includes(courseId)) {
    throw new ApiError(403, 'Only the course author may do that', undefined, 'not_course_author')
  }
}

const toChange = (change: z.infer<typeof changeSchema>): Change => ({
  kind: change.kind,
  entity: change.entity,
  key: change.key,
  label: change.label,
  ...(change.field === undefined ? {} : { field: change.field }),
  ...(change.before === undefined ? {} : { before: change.before }),
  ...(change.after === undefined ? {} : { after: change.after }),
  ...(change.detail === undefined ? {} : { detail: change.detail }),
})

/**
 * How many links are in flight at once, and how long the whole check may take. A lesson can name
 * 200 links and each one can take the fetch timeout, so the run is bounded: whatever it did not
 * reach comes back as not-checked, which the report counts instead of calling it broken.
 */
const LINK_CHECK_CONCURRENCY = 6
const LINK_CHECK_BUDGET_MS = 20_000
const LINK_CHECK_TIMEOUT_MS = 5_000
const LINK_CHECK_MAX_BYTES = 64 * 1024

/**
 * One link, fetched with the server's bounded fetch (https only, private addresses refused, a byte
 * cap and a deadline). A host that is slow, blocked or unreachable is not a verdict on the link, so
 * it returns null and the report counts it as not checked.
 */
async function checkOneLink(target: string): Promise<ExternalResult | null> {
  try {
    const res = await boundedFetchText(target, {
      maxBytes: LINK_CHECK_MAX_BYTES,
      timeoutMs: LINK_CHECK_TIMEOUT_MS,
      maxRedirects: MAX_REDIRECT_HOPS,
      headers: { 'user-agent': 'learning-hub-link-check' },
      requirePinned: true,
    })
    return { target, outcome: res.ok ? 'ok' : 'broken' }
  } catch (err) {
    if (err instanceof BoundedFetchError) {
      if (err.code === 'too-many-redirects') return { target, outcome: 'too-many-hops' }
      if (err.code === 'timeout') return { target, outcome: 'timeout' }
      return null
    }
    // AbortSignal.timeout aborts with a DOMException named TimeoutError.
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      return { target, outcome: 'timeout' }
    }
    return null
  }
}

async function checkExternalLinks(urls: readonly string[]): Promise<ExternalResult[]> {
  const results: ExternalResult[] = []
  const deadline = Date.now() + LINK_CHECK_BUDGET_MS
  for (let i = 0; i < urls.length; i += LINK_CHECK_CONCURRENCY) {
    if (Date.now() >= deadline) break
    const batch = urls.slice(i, i + LINK_CHECK_CONCURRENCY)
    for (const result of await Promise.all(batch.map(checkOneLink))) {
      if (result) results.push(result)
    }
  }
  return results
}

/** The issue a merge or a close names, rebuilt from the request so an id is never guessed. */
function issueFrom(input: {
  unitId: string
  kind: Issue['kind']
  edition: string
  noteIds: string[]
}): Issue {
  return {
    id: `${input.unitId}:${input.kind}:${input.edition}`,
    unitId: input.unitId,
    kind: input.kind,
    edition: input.edition,
    noteIds: input.noteIds,
    state: 'open',
  }
}

/** The window the author's unit view counts notes over, stated on the screen in days. */
const INSIGHT_WINDOW_DAYS = 90

export const GET = withRoute(async (req: Request) => {
  // `view=learner` is the member's side of this route; every other view here is the author's. The
  // raw parameter is read before the schema so an anonymous caller is still refused for its
  // identity (401) before its parameters are judged (400).
  const learnerView = new URL(req.url).searchParams.get('view') === 'learner'
  // Both sides admit a member (#6115): the learner reads their own rows, and the author's side
  // lists and reads only courses this account authored, which `assertAuthor` decides below.
  const { workspaceId, actorId, isOwner } = requestScope(req, { allowMember: true })
  const query = readQuery(req, querySchema)
  const locale = localeOf(req)

  if (query.view === 'learner') {
    const notes = listCourseFeedback(workspaceId, { learnerId: actorId })
    const outcomes = pendingOutcomeReports(workspaceId, actorId).map((report) => ({
      report,
      message: outcomeMessage(report),
    }))
    return Response.json({ notes, outcomes })
  }

  // The author's side. `assertAuthor` below is the whole question: the list is the caller's own
  // authored courses, and a named course is checked against them before anything is read.
  // #7803: the install-wide `courses.staff` gate that stood here refused a course's own author
  // before `assertAuthor` ran, whenever their seat did not carry the capability somewhere in the
  // install, and it refused nothing `assertAuthor` did not refuse first.
  if (!query.courseId || !query.edition) {
    return Response.json({ courses: authoredCourses(actorId) })
  }
  assertAuthor(query.courseId, actorId, isOwner)
  const courseId = query.courseId
  const edition = query.edition
  const changes = listCourseChangelog(workspaceId, courseId, edition)
  const notes = listCourseFeedback(workspaceId, { courseId })
  const authorCourseIds = inboxCourseIds(actorId, isOwner, courseId)
  const groups = inbox({
    notes,
    authorCourseIds,
    courseIdOfUnit: () => courseId,
  })
  const replies = groups.flatMap((group) =>
    group.notes.flatMap((note) => {
      const reply = getCourseFeedbackReply(workspaceId, note.id)
      return reply ? [{ noteId: note.id, reply }] : []
    }),
  )
  // Item analysis (LMS-052) for the same view (LMS-222). Only the attempts graded against the bank
  // version this course pins now are attributable to an item key, and an item belongs to the course
  // rather than to a unit, so its figure sits beside the unit notes instead of under one unit. The
  // items are filtered exactly as the exam draws them: a placement item is left out of the graded
  // exam, and counting it here would shift every later item onto the wrong key.
  const courseRowId = Number(courseId)
  const pinned =
    Number.isSafeInteger(courseRowId) && courseRowId > 0
      ? examItemsForCourse({ workspaceId }, courseRowId)
      : null
  const analysis = pinned
    ? itemAnalysis({
        items: examEligible(pinned.items),
        attempts: courseAttemptResults(courseRowId),
        bankId: pinned.bankId,
        bankVersion: pinned.bankVersion,
      })
    : null
  return Response.json({
    courseId,
    edition,
    changes,
    lines: changes.map((change) => describeChange(change, locale)),
    counts: countsLine(changes, locale),
    document: changelogDocument({ changes, locale }),
    summary: updateSummary({ changes, locale }),
    releaseNote: getCourseReleaseNote(workspaceId, courseId, edition),
    inbox: groups,
    issues: listCourseFeedbackIssues(workspaceId, courseId),
    replies,
    noteCounts: noteCounts(notes),
    insight: {
      ...buildFeedbackInsight({
        unitIds: [...new Set(notes.map((n) => n.unitId))],
        notes,
        items: {},
        examItems: analysis?.items ?? [],
        attemptsCounted: analysis?.counted ?? 0,
        attemptsOtherVersion: analysis?.otherVersion ?? 0,
        windowDays: INSIGHT_WINDOW_DAYS,
        now: Date.now(),
      }),
      // True only when this course pins a bank, so the view never claims figures it cannot attribute.
      itemsConnected: analysis !== null,
    },
    locale,
  })
})

export const POST = withRoute(async (req: Request) => {
  // Before the body is parsed: an anonymous caller gets 401, not a 400 describing the body. A
  // member is let through here because the learner's actions below are theirs to take; the action
  // then decides, in `requestScope`, whether a member may take it.
  requirePrincipal(req, { allowMember: true })
  const input = await readJson(req, bodySchema)

  // The two publish checks read nothing in a workspace and write nothing, so they are answered
  // before the scope is resolved: a signed-in person may check a lesson file they have not
  // published yet, and there is no workspace id to name.
  if (input.action === 'publish.check') {
    requirePrincipal(req)
    const lesson: LessonDraft = input.lesson
    const results = runChecklist(lesson)
    const gate = canPublish(lesson)
    return Response.json({ allowed: gate.allowed, results, failures: gate.failures })
  }
  if (input.action === 'link.check') {
    requirePrincipal(req)
    const external = await checkExternalLinks(input.urls)
    const report = checkLesson({
      lessonId: input.lessonTitle,
      lessonTitle: input.lessonTitle,
      references: input.urls.map((target) => ({ kind: 'external' as const, target })),
      courseNodeIds: [],
      courseMediaIds: [],
      external,
    })
    return Response.json({ report, external })
  }

  const { workspaceId, actorId, isOwner } = requestScope(req, {
    allowMember: MEMBER_ACTIONS.has(input.action),
  })
  const now = Date.now()

  switch (input.action) {
    case 'changelog.add': {
      assertAuthor(input.courseId, actorId, isOwner)
      const change = addCourseChangelogEntry({
        workspaceId,
        courseId: input.courseId,
        edition: input.edition,
        id: crypto.randomUUID(),
        at: new Date(now).toISOString(),
        change: toChange(input.change),
      })
      return Response.json({ change }, { status: 201 })
    }
    case 'releaseNote.save': {
      assertAuthor(input.courseId, actorId, isOwner)
      const refusal = checkReleaseNote(input.body)
      if (refusal)
        throw new ApiError(400, 'The note was refused', undefined, `releaseNote.${refusal}`)
      const note = createReleaseNote({
        courseId: input.courseId,
        edition: input.edition,
        body: input.body,
        locale: input.locale,
        at: now,
      })
      const saved = saveCourseReleaseNote({
        workspaceId,
        id: `note:${input.courseId}:${input.edition}`,
        note,
      })
      return Response.json({ note: saved }, { status: 201 })
    }
    case 'releaseNote.edit': {
      assertAuthor(input.courseId, actorId, isOwner)
      const edited = editCourseReleaseNote({
        workspaceId,
        courseId: input.courseId,
        edition: input.edition,
        body: input.body,
        at: now,
      })
      if (!edited.ok) {
        throw new ApiError(
          edited.refused === 'missing' ? 404 : 422,
          'The edit was refused',
          undefined,
          `releaseNote.${edited.refused}`,
        )
      }
      return Response.json({ note: edited.note })
    }
    case 'feedback.send': {
      const refusal = checkFeedbackNote({ kind: input.kind, body: input.body })
      if (refusal) throw new ApiError(400, 'The note was refused', undefined, `feedback.${refusal}`)
      if (input.clientId !== undefined && !isClientId(input.clientId)) {
        throw new ApiError(400, 'The note id is not valid', undefined, 'feedback.bad-id')
      }
      // A note queued offline carries the id its device made. The same id from the same learner is
      // the same note, so a retry after a timeout returns what is stored and changes nothing; the
      // same id from another learner is refused, because the write below is an upsert by id.
      if (input.clientId !== undefined) {
        const decision = storeFeedbackOnce(getCourseFeedbackNote(workspaceId, input.clientId), {
          clientId: input.clientId,
          unitId: input.unitId,
          edition: input.edition,
          learnerId: actorId,
          kind: input.kind,
          body: input.body,
          at: now,
          shareName: input.shareName,
        })
        if (decision.action === 'conflict') {
          throw new ApiError(
            409,
            'That note id belongs to another note',
            undefined,
            'feedback.id-taken',
          )
        }
        if (decision.action === 'duplicate') {
          return Response.json({ note: decision.note, duplicate: true }, { status: 200 })
        }
      }
      const note = addCourseFeedbackNote({
        workspaceId,
        courseId: input.courseId,
        id: input.clientId ?? crypto.randomUUID(),
        unitId: input.unitId,
        edition: input.edition,
        learnerId: actorId,
        kind: input.kind,
        body: input.body,
        at: now,
        shareName: input.shareName,
      })
      return Response.json({ note }, { status: 201 })
    }
    case 'feedback.withdraw': {
      const note = getCourseFeedbackNote(workspaceId, input.id)
      if (!note) throw new ApiError(404, 'Note not found')
      if (note.learnerId !== actorId) throw new ApiError(403, 'That note is not yours')
      const result = withdrawCourseFeedbackNote({
        workspaceId,
        courseId: input.courseId,
        id: input.id,
      })
      if (!result.ok) {
        throw new ApiError(422, 'The note was refused', undefined, `feedback.${result.refused}`)
      }
      return Response.json({ note: result.note })
    }
    case 'feedback.read': {
      assertAuthor(input.courseId, actorId, isOwner)
      const note = markCourseFeedbackRead({
        workspaceId,
        courseId: input.courseId,
        id: input.id,
        at: now,
      })
      if (!note) throw new ApiError(404, 'Note not found')
      return Response.json({ note })
    }
    case 'feedback.reply': {
      assertAuthor(input.courseId, actorId, isOwner)
      const reply = replyToCourseFeedback({
        workspaceId,
        id: crypto.randomUUID(),
        noteId: input.noteId,
        authorId: actorId,
        body: input.body,
        at: now,
      })
      if (!reply) throw new ApiError(422, 'The reply was refused')
      return Response.json({ reply }, { status: 201 })
    }
    case 'issue.merge': {
      assertAuthor(input.courseId, actorId, isOwner)
      const issue = mergeCourseFeedbackIssue({
        workspaceId,
        courseId: input.courseId,
        issue: issueFrom(input),
        noteIds: input.noteIds,
        at: now,
      })
      return Response.json({ issue })
    }
    case 'issue.close': {
      assertAuthor(input.courseId, actorId, isOwner)
      const closed = closeCourseFeedbackIssue({
        workspaceId,
        courseId: input.courseId,
        issue: issueFrom(input),
        reason: input.reason,
        at: now,
      })
      return Response.json(closed)
    }
    case 'itemReport.send': {
      const bank = bankOfItem(input.itemId)
      const report = addItemReport({
        workspaceId,
        id: crypto.randomUUID(),
        itemId: input.itemId,
        bankVersion: bank?.version ?? 0,
        learnerId: actorId,
        answer: input.answer,
        at: now,
        bankOwnerId: bank?.ownerId ?? null,
      })
      return Response.json({ report }, { status: 201 })
    }
    case 'itemReport.accept': {
      const accepted = acceptItemReport({
        workspaceId,
        id: input.id,
        correct: input.correct,
        at: now,
        releasedRemarks: input.releasedRemarks ?? 0,
        correctionId: crypto.randomUUID(),
      })
      if (!accepted) throw new ApiError(404, 'Report not found')
      return Response.json(accepted)
    }
    case 'itemReport.decline': {
      const report = declineItemReport({ workspaceId, id: input.id })
      if (!report) throw new ApiError(404, 'Report not found')
      return Response.json({ report })
    }
    case 'itemReport.seen': {
      // The one member action that names a row the caller did not create. The learner hears an
      // outcome once, so without this check any seated member could mark another learner's report
      // seen and silence what they were owed. `accept` and `decline` need no such check: they never
      // pass `allowMember`, so the gate keeps them to the owner.
      const report = getItemReport(workspaceId, input.id)
      if (!report) throw new ApiError(404, 'Report not found')
      if (!isOwner && report.learnerId !== actorId) {
        throw new ApiError(403, 'That report is not yours', undefined, 'not_report_learner')
      }
      markItemReportOutcomeSeen({ workspaceId, id: input.id, at: now })
      return Response.json({ seen: true })
    }
  }
})
