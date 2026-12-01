import { calendarDay } from '@/lib/query-params'
import { z } from 'zod'
import { deleteJournalEntry, listJournalEntries, upsertJournalEntry } from '@learning-hub/db'
import { dayKey, validateJournalEntry } from '@learning-hub/core'
import { jsonError, readJson, tzOffsetFromQuery, tzOffsetSchema, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

/** GET /api/journal?from=YYYY-MM-DD&to=YYYY-MM-DD&tzOffset=N — entries in range (default: today). */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const tz = tzOffsetFromQuery(req)
  const from = url.searchParams.get('from') ?? dayKey(new Date(), tz)
  const to = url.searchParams.get('to') ?? from
  const rows = listJournalEntries({ from, to })
  return Response.json({ entries: rows, from, to })
}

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
  requirePrincipal(req)
  const body = await readJson(req, postJournalSchema)
  const date = body.date ?? dayKey(new Date(), body.tzOffset)
  const trimOrNull = (v?: string | null): string | null =>
    v !== undefined && v !== null && v.trim() !== '' ? v.trim() : null
  const mood = body.mood ?? null
  const smallWins = trimOrNull(body.smallWins)
  const gratitude = trimOrNull(body.gratitude)
  const worryDump = trimOrNull(body.worryDump)

  const validation = validateJournalEntry({ mood, smallWins, gratitude, worryDump })
  if (!validation.ok)
    return Response.json(
      { error: validation.errors.join(' '), errors: validation.errors },
      { status: 400 },
    )

  const res = upsertJournalEntry({
    date,
    mood,
    smallWins,
    gratitude,
    worryDump,
  })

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
  requirePrincipal(req)
  const date = calendarDay.safeParse(new URL(req.url).searchParams.get('date'))
  if (!date.success) return jsonError(400, 'date must be a valid YYYY-MM-DD day.')
  if (!deleteJournalEntry(date.data).deleted) return jsonError(404, 'No entry for that date.')
  return Response.json({ deleted: true, date: date.data })
})
