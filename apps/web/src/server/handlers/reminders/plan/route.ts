/**
 * /api/reminders/plan — Computes actionable push/desktop reminders obeying quiet
 * hours, daily caps, and anti-nag deduplication.
 */
import { collectUserFacts, getReminderSettings } from '@learning-hub/db/repos/reminders'
import { planReminders } from '@learning-hub/core/reminders'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { seatLearner } from '@/server/seat-scope'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const settings = getReminderSettings()
  const facts = collectUserFacts(undefined, writeScope(principal), seatLearner(principal).learnerId)
  const candidates = planReminders(facts, settings)

  return Response.json({
    ok: true,
    settings,
    facts: {
      dueReviewsCount: facts.dueReviewsCount,
      reviewedTodayCount: facts.reviewedTodayCount,
      currentStreak: facts.currentStreak,
      todayXp: facts.todayXp,
      continuousFocusMinutes: facts.continuousFocusMinutes,
      untouchedCourseDays: facts.untouchedCourseDays,
      untouchedCourseTitle: facts.untouchedCourseTitle,
      sentTodayCount: facts.sentToday.length,
    },
    candidates,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const settings = getReminderSettings()
  const facts = collectUserFacts(undefined, writeScope(principal), seatLearner(principal).learnerId)
  const candidates = planReminders(facts, settings)

  return Response.json({
    ok: true,
    settings,
    facts: {
      dueReviewsCount: facts.dueReviewsCount,
      reviewedTodayCount: facts.reviewedTodayCount,
      currentStreak: facts.currentStreak,
      todayXp: facts.todayXp,
      continuousFocusMinutes: facts.continuousFocusMinutes,
      untouchedCourseDays: facts.untouchedCourseDays,
      untouchedCourseTitle: facts.untouchedCourseTitle,
      sentTodayCount: facts.sentToday.length,
    },
    candidates,
  })
})
