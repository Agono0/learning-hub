/**
 * Batch 4: static and compute routes take a principal (spec 04, PRM-080).
 *
 * Each handler refuses a caller with no principal (401, no cookie) and, with the paired owner,
 * gets past the guard (never 401). Validation answers (400) with a session stay covered by each
 * route's own suite, which now sends the owner session. These routes have no owner column, so
 * the guard is all that can land now; the scoping gap is stated in the PR.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'staticscope-')), 'db.sqlite')

type Handler = (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>
const LOAD: Record<string, () => Promise<Record<string, unknown>>> = {
  analytics: () => import('../src/server/handlers/analytics/route'),
  anchored: () => import('../src/server/handlers/anchored/route'),
  apprenticeship: () => import('../src/server/handlers/apprenticeship/route'),
  'arena/card/[id]': () => import('../src/server/handlers/arena/card/[id]/route'),
  'arena/history/[id]': () => import('../src/server/handlers/arena/history/[id]/route'),
  'arena/nemesis': () => import('../src/server/handlers/arena/nemesis/route'),
  'arena/progress': () => import('../src/server/handlers/arena/progress/route'),
  calendar: () => import('../src/server/handlers/calendar/route'),
  causal: () => import('../src/server/handlers/causal/route'),
  'cognitive-load': () => import('../src/server/handlers/cognitive-load/route'),
  'cognitive/difficulty-audit': () =>
    import('../src/server/handlers/cognitive/difficulty-audit/route'),
  'cognitive/dual-coding': () => import('../src/server/handlers/cognitive/dual-coding/route'),
  'cognitive/feynman-eval': () => import('../src/server/handlers/cognitive/feynman-eval/route'),
  'cognitive/flow-state': () => import('../src/server/handlers/cognitive/flow-state/route'),
  'cognitive/generation': () => import('../src/server/handlers/cognitive/generation/route'),
  'cognitive/gkt': () => import('../src/server/handlers/cognitive/gkt/route'),
  'cognitive/hypercorrection': () =>
    import('../src/server/handlers/cognitive/hypercorrection/route'),
  'cognitive/interleaving': () => import('../src/server/handlers/cognitive/interleaving/route'),
  'cognitive/load': () => import('../src/server/handlers/cognitive/load/route'),
  'cognitive/pretesting': () => import('../src/server/handlers/cognitive/pretesting/route'),
  'cognitive/structural-invariance': () =>
    import('../src/server/handlers/cognitive/structural-invariance/route'),
  'cognitive/tmr': () => import('../src/server/handlers/cognitive/tmr/route'),
  'complex-problem-solving': () => import('../src/server/handlers/complex-problem-solving/route'),
  'conceptual-change': () => import('../src/server/handlers/conceptual-change/route'),
  contrasting: () => import('../src/server/handlers/contrasting/route'),
  curiosity: () => import('../src/server/handlers/curiosity/route'),
  dashboard: () => import('../src/server/handlers/dashboard/route'),
  'dashboard/agenda-skip': () => import('../src/server/handlers/dashboard/agenda-skip/route'),
  deliberate: () => import('../src/server/handlers/deliberate/route'),
  'dual-process': () => import('../src/server/handlers/dual-process/route'),
  'embodied-learning': () => import('../src/server/handlers/embodied-learning/route'),
  epistemic: () => import('../src/server/handlers/epistemic/route'),
  'feedback-studio': () => import('../src/server/handlers/feedback-studio/route'),
  'implementation-intentions': () =>
    import('../src/server/handlers/implementation-intentions/route'),
  inquiry: () => import('../src/server/handlers/inquiry/route'),
  'knowledge-space': () => import('../src/server/handlers/knowledge-space/route'),
  'metrics/focus': () => import('../src/server/handlers/metrics/focus/route'),
  'metrics/streak': () => import('../src/server/handlers/metrics/streak/route'),
  'model-inquiry': () => import('../src/server/handlers/model-inquiry/route'),
  'notifications/prefs': () => import('../src/server/handlers/notifications/prefs/route'),
  'peer-instruction': () => import('../src/server/handlers/peer-instruction/route'),
  'productive-failure': () => import('../src/server/handlers/productive-failure/route'),
  'reciprocal-teaching': () => import('../src/server/handlers/reciprocal-teaching/route'),
  scaffolding: () => import('../src/server/handlers/scaffolding/route'),
  'system-dynamics': () => import('../src/server/handlers/system-dynamics/route'),
  'tasks-attachments/[id]': () => import('../src/server/handlers/tasks-attachments/[id]/route'),
  'tasks-finish-day': () => import('../src/server/handlers/tasks-finish-day/route'),
  'tasks-metrics': () => import('../src/server/handlers/tasks-metrics/route'),
  'tasks-planner': () => import('../src/server/handlers/tasks-planner/route'),
  'tasks-schedule': () => import('../src/server/handlers/tasks-schedule/route'),
  'tasks-time': () => import('../src/server/handlers/tasks-time/route'),
  'tasks-time/[id]': () => import('../src/server/handlers/tasks-time/[id]/route'),
  'tasks-time/stop': () => import('../src/server/handlers/tasks-time/stop/route'),
  'tasks-time/tick': () => import('../src/server/handlers/tasks-time/tick/route'),
  'tasks-worklog': () => import('../src/server/handlers/tasks-worklog/route'),
  'telemetry/policy': () => import('../src/server/handlers/telemetry/policy/route'),
  threshold: () => import('../src/server/handlers/threshold/route'),
  'update/notes': () => import('../src/server/handlers/update/notes/route'),
  usage: () => import('../src/server/handlers/usage/route'),
  'vault/log-policy': () => import('../src/server/handlers/vault/log-policy/route'),
  'vault/metadata-policy': () => import('../src/server/handlers/vault/metadata-policy/route'),
  weekly: () => import('../src/server/handlers/weekly/route'),
  zpd: () => import('../src/server/handlers/zpd/route'),
}

const CASES: [string, string][] = [
  ['system-dynamics', 'GET'],
  ['system-dynamics', 'POST'],
  ['deliberate', 'GET'],
  ['deliberate', 'POST'],
  ['zpd', 'GET'],
  ['zpd', 'POST'],
  ['arena/nemesis', 'GET'],
  ['arena/card/[id]', 'GET'],
  ['arena/history/[id]', 'GET'],
  ['arena/progress', 'GET'],
  ['tasks-attachments/[id]', 'DELETE'],
  ['knowledge-space', 'GET'],
  ['knowledge-space', 'POST'],
  ['calendar', 'GET'],
  ['peer-instruction', 'GET'],
  ['peer-instruction', 'POST'],
  ['epistemic', 'GET'],
  ['epistemic', 'POST'],
  ['tasks-planner', 'GET'],
  ['causal', 'GET'],
  ['causal', 'POST'],
  ['metrics/focus', 'GET'],
  ['metrics/streak', 'GET'],
  ['threshold', 'GET'],
  ['threshold', 'POST'],
  ['implementation-intentions', 'GET'],
  ['implementation-intentions', 'POST'],
  ['inquiry', 'GET'],
  ['inquiry', 'POST'],
  ['tasks-finish-day', 'POST'],
  ['tasks-metrics', 'GET'],
  ['tasks-metrics', 'POST'],
  ['cognitive-load', 'GET'],
  ['cognitive-load', 'POST'],
  ['vault/log-policy', 'GET'],
  ['vault/metadata-policy', 'GET'],
  ['complex-problem-solving', 'GET'],
  ['complex-problem-solving', 'POST'],
  ['productive-failure', 'GET'],
  ['productive-failure', 'POST'],
  ['tasks-schedule', 'GET'],
  ['dual-process', 'GET'],
  ['dual-process', 'POST'],
  ['update/notes', 'GET'],
  ['scaffolding', 'GET'],
  ['scaffolding', 'POST'],
  ['apprenticeship', 'GET'],
  ['apprenticeship', 'POST'],
  ['feedback-studio', 'GET'],
  ['feedback-studio', 'POST'],
  ['notifications/prefs', 'GET'],
  ['notifications/prefs', 'PUT'],
  ['dashboard', 'GET'],
  ['dashboard/agenda-skip', 'POST'],
  ['dashboard/agenda-skip', 'DELETE'],
  ['anchored', 'GET'],
  ['anchored', 'POST'],
  ['model-inquiry', 'GET'],
  ['model-inquiry', 'POST'],
  ['weekly', 'GET'],
  ['contrasting', 'GET'],
  ['contrasting', 'POST'],
  ['telemetry/policy', 'GET'],
  ['conceptual-change', 'GET'],
  ['conceptual-change', 'POST'],
  ['analytics', 'GET'],
  ['cognitive/load', 'GET'],
  ['cognitive/load', 'POST'],
  ['cognitive/difficulty-audit', 'GET'],
  ['cognitive/difficulty-audit', 'POST'],
  ['cognitive/tmr', 'GET'],
  ['cognitive/tmr', 'POST'],
  ['cognitive/structural-invariance', 'GET'],
  ['cognitive/structural-invariance', 'POST'],
  ['cognitive/feynman-eval', 'GET'],
  ['cognitive/feynman-eval', 'POST'],
  ['cognitive/gkt', 'GET'],
  ['cognitive/gkt', 'POST'],
  ['cognitive/generation', 'GET'],
  ['cognitive/generation', 'POST'],
  ['cognitive/pretesting', 'GET'],
  ['cognitive/pretesting', 'POST'],
  ['cognitive/dual-coding', 'GET'],
  ['cognitive/dual-coding', 'POST'],
  ['cognitive/flow-state', 'GET'],
  ['cognitive/flow-state', 'POST'],
  ['cognitive/interleaving', 'GET'],
  ['cognitive/interleaving', 'POST'],
  ['cognitive/hypercorrection', 'GET'],
  ['cognitive/hypercorrection', 'POST'],
  ['tasks-worklog', 'GET'],
  ['usage', 'GET'],
  ['curiosity', 'GET'],
  ['curiosity', 'POST'],
  ['reciprocal-teaching', 'GET'],
  ['reciprocal-teaching', 'POST'],
  ['tasks-time/[id]', 'DELETE'],
  ['tasks-time', 'GET'],
  ['tasks-time/tick', 'POST'],
  ['tasks-time/stop', 'POST'],
  ['embodied-learning', 'GET'],
  ['embodied-learning', 'POST'],
]

async function call(mod: string, method: string, headers: Record<string, string>) {
  const h = (await LOAD[mod]!())[method] as Handler
  const init: RequestInit = { method, headers: { host: 'localhost:3000', ...headers } }
  if (method !== 'GET') {
    init.body = '{}'
    ;(init.headers as Record<string, string>)['content-type'] = 'application/json'
  }
  const params = Promise.resolve({ id: '1', key: 'x', slug: 'x' })
  return h(new Request('http://localhost:3000/api/x', init), { params })
}

describe('batch 4 routes need a principal', () => {
  let cookie = ''
  beforeAll(async () => {
    const { makeTestOwner } = await import('./helpers/principal')
    cookie = (await makeTestOwner()).cookie
  })
  for (const [mod, method] of CASES) {
    it(`${method} ${mod}: 401 with no session, past the guard with one`, async () => {
      expect((await call(mod, method, {})).status).toBe(401)
      const res = await call(mod, method, { cookie, origin: 'http://localhost:3000' })
      expect(res.status).not.toBe(401)
    })
  }
})
