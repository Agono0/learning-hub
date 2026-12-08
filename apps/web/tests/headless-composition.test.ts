/**
 * Headless-server composition guard (TD-11 regression test).
 *
 * `apps/server/src/index.ts` does `import { dispatch, routes } from './routes'`,
 * which binds to `routes.ts` — NOT `routes/index.ts` — under bundler module
 * resolution. The TD-11 split therefore only works while `routes.ts` stays a
 * pure re-export of the area modules. A merge that resurrects a monolithic
 * `routes.ts` (or an area module that stops being concatenated) would compile
 * fine and pass every functional test that exercises a still-registered path,
 * while silently dropping the rest of the table. This test pins the whole
 * composition: every area table contributes, nothing is duplicated, and the
 * parity domains shipped in TD-11 are actually reachable.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  analyseCompositionRoot,
  describeCompositionFailure,
} from '@learning-hub/core/platform-server/composition'
import { crossAreaShadows, type AreaTable } from '@learning-hub/core/platform-server/route-areas'
import { dispatch, prototypeExemplarRouteJson, routes } from '../../../apps/server/src/routes'
import { advancedRoutes } from '../../../apps/server/src/routes/advanced'
import { cognitiveRoutes } from '../../../apps/server/src/routes/cognitive'
import { curriculumRoutes } from '../../../apps/server/src/routes/curriculum'
import { focusRoutes } from '../../../apps/server/src/routes/focus'
import { habitsRoutes } from '../../../apps/server/src/routes/habits'
import { ideasRoutes } from '../../../apps/server/src/routes/ideas'
import { leaguesRoutes } from '../../../apps/server/src/routes/leagues'
import { interleavingRoutes } from '../../../apps/server/src/routes/interleaving'
import { notesRoutes } from '../../../apps/server/src/routes/notes'
import { embodiedLearningRoutes } from '../../../apps/server/src/routes/embodied-learning'
import { implementationIntentionRoutes } from '../../../apps/server/src/routes/implementation-intentions'
import { feedbackRoutes } from '../../../apps/server/src/routes/feedback'
import { shareChannelRoutes } from '../../../apps/server/src/routes/share-channels'
import { reviewRoutes } from '../../../apps/server/src/routes/review'
import { studiosRoutes } from '../../../apps/server/src/routes/studios'
import { systemRoutes } from '../../../apps/server/src/routes/system'
import { tasksRoutes } from '../../../apps/server/src/routes/tasks'
import { planningRoutes } from '../../../apps/server/src/routes/planning'
import { goalsRoutes } from '../../../apps/server/src/routes/goals'
import { pairingRoutes } from '../../../apps/server/src/routes/pairing'
import { platformRoutes } from '../../../apps/server/src/routes/platform'

const AREA_TABLES = [
  ['system', systemRoutes],
  ['review', reviewRoutes],
  ['interleaving', interleavingRoutes],
  ['cognitive', cognitiveRoutes],
  ['advanced', advancedRoutes],
  ['studios', studiosRoutes],
  ['curriculum', curriculumRoutes],
  ['ideas', ideasRoutes],
  ['leagues', leaguesRoutes],
  ['focus', focusRoutes],
  ['habits', habitsRoutes],
  ['notes', notesRoutes],
  ['embodied-learning', embodiedLearningRoutes],
  ['implementation-intentions', implementationIntentionRoutes],
  ['feedback', feedbackRoutes],
  ['share-channels', shareChannelRoutes],
  ['tasks', tasksRoutes],
  ['planning', planningRoutes],
  ['goals', goalsRoutes],
  ['pairing', pairingRoutes],
  ['platform', platformRoutes],
] as const

/** The same tables, in the shape the route-area analysis reads. */
const TABLES: AreaTable[] = AREA_TABLES.map(([area, table]) => ({ area, routes: table }))

/** The composition root as source, which is what the purity law is about. */
const compositionSource = readFileSync(
  new URL('../../../apps/server/src/routes.ts', import.meta.url),
  'utf8',
)

describe('headless server route composition (TD-11 guard)', () => {
  it('routes.ts is still a pure re-export, read as source', () => {
    // The law, from the module that states it: the split only works while this file re-exports and
    // does nothing else. Read as text because that is the property - a handler added here would
    // compile and pass every functional test while shadowing the split.
    const report = analyseCompositionRoot(compositionSource)
    expect(report.pure, describeCompositionFailure(report)).toBe(true)
  })

  it('has no method+path claimed by two areas', () => {
    expect(crossAreaShadows(TABLES)).toEqual([])
  })

  it('routes.ts re-exports the real dispatcher surface', async () => {
    // Identity, not existence: a re-export that forwards the area modules passes this, and a stub
    // that merely looks callable does not.
    const index = await import('../../../apps/server/src/routes/index')
    expect(dispatch).toBe(index.dispatch)
    expect(prototypeExemplarRouteJson).toBe(index.prototypeExemplarRouteJson)
  })

  it('every area table is concatenated into the aggregate route list', () => {
    const total = AREA_TABLES.reduce((n, [, table]) => n + table.length, 0)
    expect(routes.length).toBe(total)
    for (const [name, table] of AREA_TABLES) {
      expect(table.length, `${name}Routes must not be empty`).toBeGreaterThan(0)
      for (const entry of table) {
        expect(
          routes.some((r) => r.method === entry.method && r.path === entry.path),
          `${entry.method} ${entry.path} from ${name}Routes missing from the aggregate`,
        ).toBe(true)
      }
    }
  })

  it('has no duplicate method+path registrations', () => {
    const seen = new Set<string>()
    for (const r of routes) {
      const key = `${r.method} ${r.path}`
      expect(seen.has(key), `duplicate registration: ${key}`).toBe(false)
      seen.add(key)
    }
  })

  it('every route exposes a summary and a handler', () => {
    for (const r of routes) {
      expect(r.summary.length, `summary missing for ${r.method} ${r.path}`).toBeGreaterThan(0)
      expect(typeof r.handler).toBe('function')
    }
  })

  it('the parity domains are reachable (curriculum/ideas/focus/habits/notes/tasks/planning/goals)', () => {
    const paths = new Set(routes.map((r) => r.path))
    for (const p of [
      '/curriculum/courses',
      '/curriculum/import',
      '/curriculum/export',
      '/ideas',
      '/ideas/search',
      '/focus/today',
      '/focus/session/start',
      '/habits',
      '/habits/check-in',
      '/notes',
      '/notes/detail',
      '/tasks',
      '/tasks/time',
      '/readiness',
      '/exam-prep',
      '/study-session/preview',
      '/goals',
    ]) {
      expect(paths.has(p), `parity route missing: ${p}`).toBe(true)
    }
  })
})
