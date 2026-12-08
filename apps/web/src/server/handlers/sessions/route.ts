/**
 * Focus session records (bundle 5, AMB-900 + AMB-001.4).
 *
 * GET  /api/sessions?from=&to=&taskId=&task=&limit= — the study log,
 *      newest first, filterable by stored local-date range or task
 *      link/label. Dates compare on `local_date`, the frozen calendar
 *      date (AMB-902 rule 6), never on the viewer's current zone.
 * POST /api/sessions — record one finished session from its running
 *      timer segments. The core builder sums unpaused time (rule 2) and
 *      applies the 60-second discard (rule 3); a discarded session
 *      answers 204 instead of creating a record.
 *
 * The payload carries the fixed field set only (rule 5): window titles,
 * app names and keystrokes were never collected, so there is nothing
 * private to leak.
 *
 * Whose records these are (#5493). Every method here scopes its read and its write to the caller's
 * workspace: a session record belongs to the workspace that recorded it, and `null` is the install's
 * own records (a single-device install holds no workspace row). Before this, `GET` answered with
 * every workspace's log and the range delete removed rows from every workspace, because the routes
 * had no way to say whose a record was. Who may call these routes is unchanged: the owner and an
 * API key, with a member session still refused at `requirePrincipal` before any scoping runs, so
 * this narrows reach and does not widen it. Whether a member should reach the session
 * routes at all is a product question and not part of this fix. The scope comes from `writeScope`,
 * the same rule the column's writer uses, so a request reads back exactly what it wrote.
 */
import { calendarDay } from '@/lib/query-params'
import { z } from 'zod'
import { attachNotesToSession } from '@learning-hub/db/repos/session-notes'
import {
  deleteSessionRecordsInRange,
  insertSessionRecord,
  listSessionRecordsBetween,
  listSessionRecordsInRange,
  SessionRangeError,
} from '@learning-hub/db/repos/sessions'
import { dayKey } from '@learning-hub/core/streaks'
import { readJson, tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'session.manage' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'session.manage' })
  const url = new URL(req.url)
  const tz = tzOffsetFromQuery(req)
  const today = dayKey(new Date(), tz)
  const from = url.searchParams.get('from')
  const to = url.searchParams.get('to')
  const taskId = url.searchParams.get('taskId')
  const task = url.searchParams.get('task')
  const limitParam = Number(url.searchParams.get('limit') ?? 100)
  const limit = Number.isFinite(limitParam) ? Math.min(500, Math.max(1, limitParam)) : 100

  // The date bounds go to the query. Reading every session ever recorded and then
  // filtering in memory made this request slower every week the app was used.
  const fromDay = from && calendarDay.safeParse(from).success ? from : null
  const toDay = to && calendarDay.safeParse(to).success ? to : null
  let rows = listSessionRecordsBetween(fromDay, toDay, writeScope(principal).workspaceId)
  if (taskId) rows = rows.filter((r) => r.taskId === taskId)
  if (task) rows = rows.filter((r) => r.taskLabel?.toLowerCase() === task.toLowerCase())
  rows.sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1))
  return Response.json({ sessions: rows.slice(0, limit), today })
})

const segmentSchema = z.object({
  startedAt: z.string().min(10).max(40),
  endedAt: z.string().min(10).max(40),
})

const postSessionSchema = z.object({
  /** Running (unpaused) timer segments, oldest first (AMB-900 rule 2). */
  segments: z.array(segmentSchema).min(1).max(500),
  plannedMinutes: z
    .number()
    .int()
    .min(1)
    .max(24 * 60),
  breaks: z.number().int().min(0).max(1000).optional(),
  /** Total break seconds; the part past 40 percent of session time is kept as away time (AMB-2504). */
  breakSeconds: z
    .number()
    .min(0)
    .max(7 * 24 * 3600)
    .optional(),
  /** Local calendar date at the start; defaults from the first segment. */
  localDate: calendarDay.optional(),
  taskId: z.string().max(80).optional(),
  taskLabel: z.string().max(200).optional(),
  courseId: z.string().max(80).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  roomId: z.string().max(80).optional(),
  noteId: z.string().max(80).optional(),
  /** Scene by name (AMB-4000 rule 5). */
  sceneName: z.string().max(200).optional(),
  /** Habit the session was started from, by id (AMB-401 rule 5). */
  habitId: z.number().int().positive().optional(),
  /** Interruption facts from the tracker: time only, no types (AMB-2905). */
  interruptions: z
    .object({
      count: z.number().int().min(0).max(10000),
      totalAwaySeconds: z
        .number()
        .int()
        .min(0)
        .max(7 * 24 * 3600),
      longestAwaySeconds: z
        .number()
        .int()
        .min(0)
        .max(7 * 24 * 3600),
    })
    .optional(),
  restored: z.boolean().optional(),
  /** The session ended before its planned length (AMB-2300 rule 1). */
  endedEarly: z.boolean().optional(),
  /** Automatic pause was off, so interruptions were not tracked (AMB-2906). */
  interruptionsUntracked: z.boolean().optional(),
  /** The plan block the session was started from (F13). */
  blockId: z.string().min(1).max(80).optional(),
  /** Session notes written during the session; attached once the record exists. */
  sessionNoteIds: z.array(z.string().max(80)).max(200).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'session.manage' })
  const body = await readJson(req, postSessionSchema)
  const tz = tzOffsetFromQuery(req)
  const localDate = body.localDate ?? dayKey(new Date(body.segments[0].startedAt), tz)
  const record = insertSessionRecord({
    workspaceId: writeScope(principal).workspaceId,
    segments: body.segments,
    plannedMinutes: body.plannedMinutes,
    breaks: body.breaks ?? 0,
    breakSeconds: body.breakSeconds,
    localDate,
    taskId: body.taskId,
    taskLabel: body.taskLabel,
    courseId: body.courseId,
    rating: body.rating,
    roomId: body.roomId,
    noteId: body.noteId,
    interruptions: body.interruptions,
    restored: body.restored,
    endedEarly: body.endedEarly,
    interruptionsUntracked: body.interruptionsUntracked,
    blockId: body.blockId,
    sceneName: body.sceneName,
    habitId: body.habitId,
  })
  if (record && body.sessionNoteIds?.length) {
    // The notes have to be the caller's too: a note written before the column existed carries the
    // install's own scope and stays out of a workspace's reach (#5493).
    attachNotesToSession(body.sessionNoteIds, record.id, record.workspaceId)
  }
  if (!record) {
    // Under 60 focused seconds: discarded by rule 3, nothing to store.
    return new Response(null, { status: 204 })
  }
  return Response.json({ session: record }, { status: 201 })
})

/**
 * DELETE /api/sessions?from=YYYY-MM-DD&to=YYYY-MM-DD[&count=N] — range
 * delete (AMB-4002). Without `count` it only reports how many records
 * the range holds (the number the confirmation names). With `count` it
 * deletes, but only when that number still matches and is at most 500.
 * Permanent from the user's side; scenes, packs and habits are not
 * touched. The range is the caller's: a count and a delete never reach
 * another workspace's records, so the number a person confirms is the
 * number their own range holds.
 */
export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'session.manage' })
  const workspaceId = writeScope(principal).workspaceId
  const url = new URL(req.url)
  const from = url.searchParams.get('from') ?? ''
  const to = url.searchParams.get('to') ?? ''
  if (!calendarDay.safeParse(from).success || !calendarDay.safeParse(to).success || from > to) {
    return Response.json({ error: 'A valid date range is required.' }, { status: 400 })
  }
  const countParam = url.searchParams.get('count')
  if (countParam === null) {
    return Response.json({ count: listSessionRecordsInRange(from, to, workspaceId).length })
  }
  try {
    const deleted = deleteSessionRecordsInRange(from, to, Number(countParam), workspaceId)
    return Response.json({ deleted })
  } catch (err) {
    // The stated count not matching the range is the caller's error; anything else is a fault.
    if (err instanceof SessionRangeError)
      return Response.json({ error: err.message }, { status: 400 })
    throw err
  }
})
