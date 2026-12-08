import { isCalendarDay } from '@/lib/query-params'
import { z } from 'zod'
import {
  listJournalReflections,
  saveJournalReflection,
} from '@learning-hub/db/repos/journal-reflections'
import { dayKey } from '@learning-hub/core/streaks'
import {
  REFLECTION_PROMPTS_PER_WEEK,
  validateReflectionAnswer,
  weeklyPrompts,
} from '@learning-hub/core/journal'
import { readJson, tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

/**
 * GET /api/journal/reflections?weekStart=YYYY-MM-DD — the three prompts of a week and the
 * answers stored under them (JRA-602). A prompt with no answer is simply absent from
 * `reflections`, which is how "skipped" is told apart from "answered".
 *
 * PUT /api/journal/reflections { weekStart, promptIndex, promptText?, answer } — write one
 * answer. A blank answer deletes the row (the prompt is skipped again) instead of storing an
 * empty answer, so a skipped prompt never looks answered.
 */

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

function mondayOf(date: Date, tzOffsetMinutes = 0): string {
  const key = dayKey(date, tzOffsetMinutes)
  const d = new Date(key + 'T00:00:00Z')
  const shift = (d.getUTCDay() + 6) % 7 // Mon=0
  return dayKey(new Date(d.getTime() - shift * 86_400_000), tzOffsetMinutes)
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const tz = tzOffsetFromQuery(req)
  const raw = url.searchParams.get('weekStart')
  const weekStart = raw && isCalendarDay(raw) ? raw : mondayOf(new Date(), tz)
  return Response.json({
    weekStart,
    prompts: weeklyPrompts(weekStart),
    reflections: listJournalReflections(weekStart),
  })
})

const putSchema = z.object({
  weekStart: z.string().refine(isCalendarDay, 'weekStart must be a real calendar day'),
  promptIndex: z
    .number()
    .int()
    .min(0)
    .max(REFLECTION_PROMPTS_PER_WEEK - 1),
  promptText: z.string().nullable().optional(),
  answer: z.string().nullable().optional(),
})

export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, putSchema)
  const answer = body.answer ?? ''
  const promptText = body.promptText ?? weeklyPrompts(body.weekStart)[body.promptIndex] ?? ''

  const validation = validateReflectionAnswer({
    promptIndex: body.promptIndex,
    promptText,
    answer,
  })
  if (!validation.ok) {
    return Response.json(
      { error: validation.errors.join(' '), errors: validation.errors },
      { status: 400 },
    )
  }

  const res = saveJournalReflection({
    weekStart: body.weekStart,
    promptIndex: body.promptIndex,
    promptText,
    answer,
  })
  return Response.json({ reflection: res.row, removed: res.removed })
})
