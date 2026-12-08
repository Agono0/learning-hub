import { calendarDay } from '@/lib/query-params'
import { z } from 'zod'
import {
  deleteJournalEntry,
  listJournalEntries,
  upsertJournalEntry,
} from '@learning-hub/db/repos/journal'
import {
  JOURNAL_BACKDATE_WINDOW_DAYS,
  journalDateWindowError,
  validateJournalEntry,
} from '@learning-hub/core/journal'
import { dayKey } from '@learning-hub/core/streaks'
import { jsonError, readJson, tzOffsetFromQuery, tzOffsetSchema, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

/** GET /api/journal?from=YYYY-MM-DD&to=YYYY-MM-DD&tzOffset=N — entries in range (default: today). */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const tz = tzOffsetFromQuery(req)
  const from = url.searchParams.get('from') ?? dayKey(new Date(), tz)
  const to = url.searchParams.get('to') ?? from
  // Only the caller's own entries (#7736): the table carries an owner now, and a row written before
  // it existed has none, so it is shown to nobody rather than guessed at.
  const rows = listJournalEntries({ from, to, userId: worldUserId(principal) })
  return Response.json({ entries: rows, from, to })
})

const postJournalSchema = z.object({
  date: calendarDay.optional(),
  mood: z.number().int().min(1).max(5).nullable().optional(),
  smallWins: z.string().nullable().optional(),
  gratitude: z.string().nullable().optional(),
  worryDump: z.string().nullable().optional(),
  tzOffset: tzOffsetSchema,
})

/**
 * POST /api/journal { date?, mood?, smallWins?, gratitude?, worryDump?, tzOffset? }
 * — upsert the day's entry. XP (source 'journal') is paid once, on first write of the day.
 */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, postJournalSchema)
  const date = body.date ?? dayKey(new Date(), body.tzOffset)
  const trimOrNull = (v?: string | null): string | null =>
    v !== undefined && v !== null && v.trim() !== '' ? v.trim() : null
  const mood = body.mood ?? null
  const smallWins = trimOrNull(body.smallWins)
  const gratitude = trimOrNull(body.gratitude)
  const worryDump = trimOrNull(body.worryDump)

  // JRA-203: today or up to seven days back. A future date and anything older are
  // refused rather than stored, and a back-dated day earns no XP.
  const today = dayKey(new Date(), body.tzOffset)
  const windowError = journalDateWindowError(date, today)
  if (windowError) {
    // The refusal names the catalog key its sentence lives under, and the number that sentence
    // shows, so a localized screen renders the window instead of a sentence built here (#3946).
    // The key is also the `code` the client receives: `journal.date.too_old` is the spelling the
    // catalogs hold, and a key no renderer can ask for is not a plural defect but a dead entry.
    const messageId = windowError === 'future' ? 'journal.date.future' : 'journal.date.too_old'
    // The window lives in one constant; the English fallback reads it rather than repeating 7.
    const message =
      windowError === 'future'
        ? 'You cannot write a journal entry for a future day.'
        : `Journal entries can be written up to ${JOURNAL_BACKDATE_WINDOW_DAYS} days back.`
    return Response.json(
      {
        error: message,
        code: messageId,
        messageId,
        ...(windowError === 'future' ? {} : { params: { days: JOURNAL_BACKDATE_WINDOW_DAYS } }),
      },
      { status: 400 },
    )
  }

  const validation = validateJournalEntry({ mood, smallWins, gratitude, worryDump })
  if (!validation.ok)
    return Response.json(
      { error: validation.errors.join(' '), errors: validation.errors },
      { status: 400 },
    )

  const res = upsertJournalEntry(
    { date, mood, smallWins, gratitude, worryDump, userId: worldUserId(principal) },
    { suppressXp: date !== today },
  )

  return Response.json(
    { entry: res.entry, created: res.created, xpAwarded: res.xpAwarded },
    { status: res.created ? 201 : 200 },
  )
})

/**
 * DELETE /api/journal?date=YYYY-MM-DD — remove that day's entry (200 {deleted:true,date},
 * 404 when there is none, 400 for a missing or invalid date). The day keeps its XP and a
 * rewrite of the same day pays none.
 */
export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const date = calendarDay.safeParse(new URL(req.url).searchParams.get('date'))
  if (!date.success) return jsonError(400, 'date must be a valid YYYY-MM-DD day.')
  // Deleting is scoped the same way reading is (#7736): a day key is only unique per person.
  if (!deleteJournalEntry(date.data, { userId: worldUserId(principal) }).deleted)
    return jsonError(404, 'No entry for that date.')
  return Response.json({ deleted: true, date: date.data })
})
