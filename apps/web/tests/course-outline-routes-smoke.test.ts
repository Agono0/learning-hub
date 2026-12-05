/**
 * Every route this batch adds, imported and checked for its verbs. A wrong relative path in a nested
 * handler is a 500 at request time and invisible in a typecheck of the files it changed; this turns
 * it into a failure at import time, for every route at once.
 *
 * Run from apps/web.
 */
import { describe, expect, it } from 'vitest'

const routes: { name: string; load: () => Promise<Record<string, unknown>>; verbs: string[] }[] = [
  {
    name: 'GET course outline',
    load: () => import('../src/server/handlers/curriculum/courses/[id]/outline/route'),
    verbs: ['GET'],
  },
  {
    name: 'POST course outline preview',
    load: () => import('../src/server/handlers/curriculum/courses/[id]/outline/preview/route'),
    verbs: ['POST'],
  },
  {
    name: 'GET course outline plan',
    load: () => import('../src/server/handlers/curriculum/courses/[id]/outline/plan/route'),
    verbs: ['GET'],
  },
  {
    name: 'GET outlines health',
    load: () => import('../src/server/handlers/curriculum/outlines/health/route'),
    verbs: ['GET'],
  },
]

const shims: { name: string; load: () => Promise<Record<string, unknown>>; verbs: string[] }[] = [
  {
    name: 'app/api outline shim',
    load: () => import('../app/api/curriculum/courses/[id]/outline/route'),
    verbs: ['GET'],
  },
  {
    name: 'app/api outline preview shim',
    load: () => import('../app/api/curriculum/courses/[id]/outline/preview/route'),
    verbs: ['POST'],
  },
  {
    name: 'app/api outline plan shim',
    load: () => import('../app/api/curriculum/courses/[id]/outline/plan/route'),
    verbs: ['GET'],
  },
  {
    name: 'app/api outlines health shim',
    load: () => import('../app/api/curriculum/outlines/health/route'),
    verbs: ['GET'],
  },
]

describe('course outline routes resolve and export their verbs', () => {
  for (const route of [...routes, ...shims]) {
    it(route.name, async () => {
      const mod = await route.load()
      for (const verb of route.verbs) {
        expect(typeof mod[verb], `${route.name} should export ${verb}`).toBe('function')
      }
    })
  }
})

describe('pages this batch adds', () => {
  it('the printable syllabus page module resolves and exports a page', async () => {
    const page = await import('../app/courses/course/syllabus/page')
    expect(typeof page.default).toBe('function')
  })

  it('the authoring outlines page module resolves and exports a page', async () => {
    const page = await import('../app/courses/authoring/outlines/page')
    expect(typeof page.default).toBe('function')
  })

  it('the syllabus import page module resolves and exports a page', async () => {
    const page = await import('../app/courses/authoring/import/page')
    expect(typeof page.default).toBe('function')
  })

  it('the course progress page module resolves and exports a page', async () => {
    const page = await import('../app/courses/course/progress/page')
    expect(typeof page.default).toBe('function')
  })
})
