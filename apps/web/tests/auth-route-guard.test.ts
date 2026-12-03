/**
 * L5 route guard enumeration. Every handler under the protected families must call
 * requirePrincipal; the only exceptions are named here with the reason, so a new route cannot
 * be added open by accident. This is a static check on source, and the behavioural 401 is proven
 * on real handlers in auth-route-conversion and the suites that send ownerHeaders().
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '../src/server/handlers')
const FAMILIES = [
  'admin',
  'api-keys',
  'auth/sessions',
  'forms',
  'security',
  'automations',
  'workspaces',
  'workspace/tokens',
  'journal',
  'graph',
  'canvas',
  'pages/[id]/workflow',
  'pages/[id]/status',
  'pages/[id]/reviews',
  'pages/[id]/renew',
  'pages/[id]/freshness',
  'pages/[id]/verify',
  'pages/statuses',
  'pages/reviews',
  'pages/outdated',
  'pages/[id]/duplicate',
  'commitments',
  'saved-searches',
  'tags',
  'bookmarks',
  'collections',
  'search',
  'goals',
  'argumentation',
  'dialectic',
  'prototype-exemplar',
  'decks',
  'curriculum',
  'review/stats',
  'insights/untested',
  'study-plan',
  'retention-planner',
  'reminders/plan',
  'exam-profiles',
  'academic-calendars',
  'calendar/import',
  'tasks-projects',
  'tasks-sections',
  'tasks-tags',
  'tasks-views',
  'tasks-repeat-cfgs',
  'mindmaps',
  'palace',
  'scenes',
  'designs',
  'templates/installs',
  'tutor/voice-session',
  'focus',
  'distractions',
  'friction',
  'streaks',
  'streak-pauses',
  'notifications/snooze',
  'onboarding/detox',
  'achievements',
  'world',
  'games/boss',
  'plans',
  'usage/warnings',
  'starter',
  'habits/practice-off',
]

/** Intentionally open: the caller holds a respondent token, or the body is static. */
const OPEN: Record<string, string> = {
  'forms/draft/[token]/route.ts': 'respondent draft, authorised by its random token',
  'forms/submission/[token]/route.ts': 'respondent submission, authorised by its token',
  'forms/submission/[token]/deletion-request/route.ts': 'respondent deletion request, token',
  'forms/uploads/[hash]/route.ts': 'content-addressed respondent upload',
}

function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (n === 'route.ts') out.push(p)
  }
  return out
}

describe('route guard enumeration', () => {
  const files = FAMILIES.flatMap((f) => walk(join(ROOT, f))).map((p) => relative(ROOT, p))
  it('finds the protected families', () => {
    expect(files.length).toBeGreaterThan(50)
  })
  it.each(files.filter((f) => !(f in OPEN)))('%s requires a principal', (f) => {
    const src = readFileSync(join(ROOT, f), 'utf8')
    // courseActor (curriculum-identity) and callerRefusal (authority) wrap requirePrincipal
    // with the course-staff capability check; the same gate, one import away.
    expect(src).toMatch(/requirePrincipal\(|courseActor\(|callerRefusal\(/)
  })
  it('every open exception still exists and says why', () => {
    for (const [f, why] of Object.entries(OPEN)) {
      expect(files).toContain(f)
      expect(why.length).toBeGreaterThan(5)
    }
  })
})
