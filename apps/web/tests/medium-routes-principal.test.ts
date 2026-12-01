/**
 * The medium-tier persisted routes are default-deny (PRM-080): every exported
 * method refuses a request with no principal. The gate is the real
 * requirePrincipal, never a stubbed authorizer. The anonymous request is
 * refused before the body or the params are read, so a bare id stands in for
 * the dynamic segments.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'mediumauth-')), 'db.sqlite')

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const

/** Every medium-tier handler module wired in this pass. */
const MODULES = [
  'decks/route',
  'decks/[id]/route',
  'decks/doctor/route',
  'curriculum/route',
  'curriculum/accommodations/route',
  'curriculum/announcements/route',
  'curriculum/assignments/route',
  'curriculum/course-lifecycle/route',
  'curriculum/courses/route',
  'curriculum/courses/[id]/route',
  'curriculum/courses/[id]/certificate/route',
  'curriculum/courses/[id]/exam/route',
  'curriculum/courses/[id]/export/route',
  'curriculum/enrolments/route',
  'curriculum/exam/route',
  'curriculum/exam/simulator/route',
  'curriculum/extensions/route',
  'curriculum/glossary/route',
  'curriculum/gradebook/route',
  'curriculum/grading/route',
  'curriculum/graph/dependencies/route',
  'curriculum/graph/remedial/route',
  'curriculum/import/route',
  'curriculum/lessons/[id]/route',
  'curriculum/marks/route',
  'curriculum/moderation/route',
  'curriculum/pace/route',
  'curriculum/practice/route',
  'curriculum/prompt/route',
  'curriculum/result/route',
  'curriculum/skills/route',
  'curriculum/skills/weakness-v2/route',
  'curriculum/stages/[id]/route',
  'curriculum/submissions/route',
  'calendar/import/route',
  'achievements/route',
  'review/stats/route',
  'insights/untested/route',
  'study-plan/route',
  'retention-planner/route',
  'reminders/plan/route',
  'tasks-projects/route',
  'tasks-projects/[id]/route',
  'tasks-projects/[id]/archive/route',
  'tasks-projects/[id]/duplicate/route',
  'tasks-projects/[id]/restore/route',
  'tasks-sections/route',
  'tasks-sections/[id]/route',
  'tasks-sections/assignments/route',
  'tasks-tags/route',
  'tasks-tags/[id]/route',
  'tasks-views/route',
  'tasks-views/[id]/route',
  'tasks-repeat-cfgs/route',
  'tasks-repeat-cfgs/[id]/route',
  'mindmaps/route',
  'mindmaps/[id]/route',
  'mindmaps/[id]/cards/route',
  'palace/route',
  'palace/[id]/route',
  'scenes/route',
  'designs/route',
  'templates/installs/route',
  'templates/installs/apply/route',
  'templates/installs/updates/route',
  'tutor/voice-session/route',
  'focus/route',
  'focus/[id]/route',
  'focus/allowlists/route',
  'focus/allowlists/[id]/route',
  'focus/bridge/route',
  'focus/max/route',
  'focus/max/exit/route',
  'focus/max/extend/route',
  'focus/max/history/route',
  'distractions/route',
  'friction/route',
  'streaks/route',
  'streak-pauses/route',
  'notifications/snooze/route',
  'onboarding/detox/route',
  'world/avatar/route',
  'world/daily-goal/route',
  'world/ledger/route',
  'world/market/route',
  'world/market/refund/route',
  'world/plots/route',
  'world/settings/route',
  'world/state/route',
  'world/verify/focus/route',
  'world/verify/review/route',
  'games/boss/route',
  'plans/current/route',
  'plans/downgrade-preview/route',
  'plans/limits/route',
  'plans/limits/history/route',
  'plans/over-limit/route',
  'plans/seats/route',
  'plans/trial/route',
  'usage/warnings/route',
  'usage/warnings/dismiss/route',
  'starter/route',
  'habits/practice-off/route',
]

const ctx = { params: Promise.resolve({ id: '1' }) }

/**
 * Intentional partial guards (main's design, not this pass): course-lifecycle GET answers
 * learner-safe reads anonymously and refuses only the management reads (callerRefusal inside
 * the privileged branch); its writes are still default-deny.
 */
const SKIP_METHODS: Record<string, readonly string[]> = {
  'curriculum/course-lifecycle/route': ['GET'],
}

it('every medium-tier route refuses an anonymous request', async () => {
  const failures: string[] = []
  for (const mod of MODULES) {
    const h = (await import(`@/server/handlers/${mod}`)) as Record<
      string,
      ((req: Request, c?: typeof ctx) => Promise<Response>) | undefined
    >
    const path = mod.replace(/\/route$/, '')
    let wired = 0
    for (const m of METHODS) {
      const fn = h[m]
      if (!fn) continue
      if ((SKIP_METHODS[mod] ?? []).includes(m)) continue
      wired += 1
      const res = await fn(new Request(`http://localhost/api/${path}`, { method: m }), ctx)
      if (res.status !== 401 && res.status !== 403) {
        failures.push(`${path} ${m} -> ${res.status}`)
      }
    }
    if (wired === 0) failures.push(`${path} exports no HTTP methods`)
  }
  expect(failures).toEqual([])
})
