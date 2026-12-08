import { calendarDay } from '@/lib/query-params'
import { z } from 'zod'
import {
  getJournalEntry,
  listJournalEntriesSince,
  setJournalAiInsight,
} from '@learning-hub/db/repos/journal'
import { getJournalAiConsent, setJournalAiConsent } from '@learning-hub/db/repos/journal-ai-consent'
import { dayKey } from '@learning-hub/core/streaks'
import { journalAiMayLeaveDevice, journalAiPayload } from '@learning-hub/core/journal/ai-consent'
import { getAISettingsFromDb, getActiveAIClientFromDb, type AIClient } from '@/lib/ai'
import { aiErrorResponse, readJson, tzOffsetFromQuery, tzOffsetSchema, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['ai:invoke', 'content.edit', 'content.read'],
} as const

/**
 * GET /api/journal/ai?date=YYYY-MM-DD&tzOffset=N — returns the stored AI insight
 * for a day (never calls the provider; instant, offline-friendly).
 */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const tz = tzOffsetFromQuery(req)
  const date = url.searchParams.get('date') ?? dayKey(new Date(), tz)
  const entry = getJournalEntry(date, { userId: worldUserId(principal) })
  return Response.json({
    date,
    aiInsight: entry?.aiInsight ?? null,
    configuredHint: null,
    // JRA-502: the switch that decides whether any journal text may leave the device.
    consent: getJournalAiConsent(),
  })
})

const postInsightSchema = z.object({
  date: calendarDay.optional(),
  tzOffset: tzOffsetSchema,
})

const consentSchema = z.object({ journalText: z.boolean() }).strict()

/**
 * PUT /api/journal/ai { journalText } — the explicit opt-in (JRA-502). Default off; a
 * learner turns it on per install, and it is stored without any journal text.
 */
export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, consentSchema)
  return Response.json({
    ok: true,
    consent: setJournalAiConsent({ journalText: body.journalText }),
  })
})

/**
 * Deterministic weekly reflection built from the stored entries — the manual
 * (provider 'none') replacement for the AI insight. Reflection prompts, not
 * generic advice: the user fills them in, which IS the intervention.
 */
function manualReflection(
  date: string,
  week: {
    date: string
    mood: number | null
    smallWins: string | null
    gratitude: string | null
    worryDump: string | null
  }[],
): string {
  const moods = week.map((e) => e.mood).filter((m): m is number => m != null)
  const moodAvg = moods.length
    ? Math.round((moods.reduce((a, b) => a + b, 0) / moods.length) * 10) / 10
    : null
  const wins = week.map((e) => e.smallWins?.trim()).filter((w): w is string => Boolean(w))
  const lines = [
    `Reflection prompts for ${date} (manual mode — no AI involved, the prompts are stored as this entry's insight):`,
    `- Entries this week: ${week.length}${moodAvg != null ? `, average mood ${moodAvg}/5` : ''}.`,
    wins.length
      ? `- One concrete small win to name: "${wins[0]}" — what made it possible?`
      : '- Name one concrete small win from the week — even a tiny one. What made it possible?',
    '- Which pattern do you see across the week (time of day, energy, what you avoided)?',
    '- Suggest ONE tiny next action for tomorrow, small enough that it survives a bad day.',
  ]
  return lines.join('\n')
}

/**
 * POST /api/journal/ai { date?, tzOffset? } — generate a gentle, evidence-based
 * reflection from the last week of journal entries and UPSERT it onto the
 * journal_entries row for `date` (a previously unjournaled date gets a row, so
 * a paid-for insight is never generated and discarded).
 * NEVER dead-ends: provider 'none' (the default) stores deterministic
 * reflection prompts as the entry's insight instead ({ ok: true, mode:
 * 'manual' }); configured providers get the AI-coach text ({ mode: 'ai' }).
 */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  requirePrincipal(req, { capability: 'ai:invoke' })
  const body = await readJson(req, postInsightSchema)
  const date = body.date ?? dayKey(new Date(), body.tzOffset)

  const settings = await getAISettingsFromDb()
  let client: AIClient | null = null
  if (settings.provider !== 'none') {
    client = await getActiveAIClientFromDb()
  }

  const since = dayKey(new Date(Date.now() - 7 * 86_400_000), body.tzOffset)
  // The caller's own week (#7736): the reflection is written from their entries, not the install's.
  const week = listJournalEntriesSince(since, { userId: worldUserId(principal) })

  if (week.length === 0) {
    return Response.json({
      ok: false,
      error: 'Nothing to reflect on yet — write a few entries first.',
    })
  }

  if (!client) {
    // manual mode: reflection prompts replace the AI insight (never dead-ends)
    const insight = manualReflection(date, week)
    setJournalAiInsight(date, insight, { userId: worldUserId(principal) })
    return Response.json({ ok: true, mode: 'manual', insight, date })
  }

  // JRA-502: nothing of a journal entry leaves the device without the learner's
  // explicit opt-in. Off means no call at all — not a summary, not a snippet.
  const consent = getJournalAiConsent()
  if (!journalAiMayLeaveDevice(consent, settings.provider)) {
    return Response.json({
      ok: false,
      mode: 'consent_required',
      error:
        'Journal text stays on this device until you allow it to be sent for an AI reflection.',
      consent,
      date,
    })
  }

  // Only the entry the learner chose to analyse, and only its words: no mood, no
  // dates, no tags, no identifiers, and never another day's entry.
  const chosen = getJournalEntry(date, { userId: worldUserId(principal) })
  const payload = journalAiPayload(chosen ?? {})
  if (!payload) {
    return Response.json({
      ok: false,
      mode: 'nothing_to_analyse',
      error: 'Nothing written for that day to reflect on yet.',
      consent,
      date,
    })
  }

  let insight: string
  try {
    insight = await client.generateText({
      system:
        "You are a warm, evidence-based learning coach. Reflect the learner's entry back to them in 3-5 sentences: name one concrete small win, one pattern, and suggest ONE tiny next action. No platitudes, no diagnoses, no emoji. Base every claim only on what this entry says.",
      prompt: payload,
    })
  } catch (e) {
    // provider errors leak base URLs / model ids / upstream statuses — keep them server-side
    return aiErrorResponse(e)
  }

  // upsert: persist the insight even for a day without an entry yet
  setJournalAiInsight(date, insight, { userId: worldUserId(principal) })

  return Response.json({ ok: true, mode: 'ai', insight, date })
})
