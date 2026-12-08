/**
 * Exam dates (spec 24/06 ARE-080, ARE-082).
 *
 * GET  /api/exam-dates - active dates ascending by day, plus the archived
 *      history when ?archived=1; each row carries its days-left in the
 *      caller's zone (or the date's own zone when it pins one).
 * POST /api/exam-dates - create one date. Zod rejects a malformed body, then
 *      `validateExamDate` rejects a well-typed but invalid date and returns
 *      every violation with the path that failed.
 */
import * as examDatesRepo from '@learning-hub/db/repos/exam-dates'
import { validateExamDate, withCountdown } from '@learning-hub/core/exam-dates'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { examDatesWorkspace } from './_workspace'
import { reconcileRemindersForDate } from './_shared'
import { upsertExamDateSchema } from './schema'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/** The zone a date counts down in: its own when pinned, else the caller's. */
function countdownZone(dateZone: string | null, callerZone: string | null): string {
  return dateZone ?? callerZone ?? 'UTC'
}

/** GET /api/exam-dates?archived=1&zone=Africa/Cairo. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const includeArchived = url.searchParams.get('archived') === '1'
  const callerZone = url.searchParams.get('zone')
  const workspaceId = examDatesWorkspace(principal)
  const dates = examDatesRepo.listExamDates({ includeArchived, workspaceId })
  return Response.json({
    dates: dates.map((date) => {
      const zone = countdownZone(date.zoneId, callerZone)
      const [row] = withCountdown([date], Date.now(), zone)
      return { ...date, daysLeft: row?.daysLeft ?? null, countdownZone: zone }
    }),
  })
})

/** POST /api/exam-dates { draft }. */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { draft } = await readJson(req, upsertExamDateSchema)
  const violations = validateExamDate(draft)
  if (violations.length > 0) {
    return Response.json({ error: 'Invalid exam date', violations }, { status: 400 })
  }
  const workspaceId = examDatesWorkspace(principal)
  const date = examDatesRepo.createExamDate(draft, { workspaceId })
  // A date with no cadence row plans the default cadence's reminders (ARE-426 rules 1, 5).
  const callerZone = new URL(req.url).searchParams.get('zone')
  reconcileRemindersForDate(
    date,
    Date.now(),
    callerZone ?? date.zoneId ?? 'UTC',
    workspaceId,
  )
  return Response.json({ date }, { status: 201 })
})
