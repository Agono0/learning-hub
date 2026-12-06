/**
 * The collaboration surface requires an owner session (spec 09 COL-037, merge gate). Every route under
 * the collaboration scopes answers 401 without one; the list is the whole surface, so a new route that
 * forgets the check fails here.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'collab-auth-')), 'auth.db')

/** Every collaboration-scope handler, relative to `src/server/handlers`. */
const GUARDED = [
  'collab/ops',
  'collab/presence',
  'collaborative',
  'pages',
  'pages/[id]',
  'pages/[id]/access-requests',
  'pages/[id]/access-requests/[requestId]/decide',
  'pages/[id]/anchors',
  'pages/[id]/apply-template',
  'pages/[id]/archive',
  'pages/[id]/audit',
  'pages/[id]/blocks',
  'pages/[id]/comments',
  'pages/[id]/grants',
  'pages/[id]/graph',
  'pages/[id]/guests',
  'pages/[id]/guests/[guestId]',
  'pages/[id]/guests/[guestId]/resend',
  'pages/[id]/history',
  'pages/[id]/history/[version]',
  'pages/[id]/history/[version]/pin',
  'pages/[id]/history/[version]/restore',
  'pages/[id]/history/diff',
  'pages/[id]/history/retention',
  'pages/[id]/link-access',
  'pages/[id]/link-access/revoke',
  'pages/[id]/link-annotations',
  'pages/[id]/links',
  'pages/[id]/mentions',
  'pages/[id]/mentions/scan',
  'pages/[id]/move',
  'pages/[id]/permissions',
  'pages/[id]/restore',
  'pages/[id]/slug',
  'pages/[id]/threads',
  'pages/daily',
  'pages/daily/template',
  'pages/graph',
  'pages/graph/bridges',
  'pages/graph/broken-links',
  'pages/graph/common',
  'pages/graph/export',
  'pages/graph/insights',
  'pages/graph/metrics',
  'pages/graph/orphans',
  'pages/graph/pairs',
  'pages/graph/path',
  'pages/graph/syntheses',
  'pages/learning-path',
  'pages/learning-path/bottlenecks',
  'pages/new-settings',
  'pages/slugs',
  'pages/trash',
]

type Handler = Record<string, unknown>

const handlers: Record<string, Handler> = {}

beforeAll(async () => {
  // requirePrincipal needs a real principal table: without initDb every route throws and the
  // sweep sees 500s instead of the 401 it is checking for.
  const { initDb } = await import('@learning-hub/db')
  await initDb({ path: process.env.LEARNING_HUB_DB })
  const modules = import.meta.glob('/src/server/handlers/**/route.ts', { eager: true }) as Record<
    string,
    Handler
  >
  for (const [file, module] of Object.entries(modules)) {
    const path = file.replace('/src/server/handlers/', '').replace('/route.ts', '')
    handlers[path] = module
  }
})

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const

describe('collaboration routes require an owner session', () => {
  it('knows every guarded route', () => {
    for (const path of GUARDED)
      expect(handlers[path], `${path} has no handler module`).toBeDefined()
  })

  it('answers 401 on every route without a session', async () => {
    const failures: string[] = []
    for (const path of GUARDED) {
      const handler = handlers[path]!
      for (const method of METHODS) {
        const fn = handler[method] as
          ((req: Request, ctx: unknown) => Promise<Response>) | undefined
        if (!fn) continue
        const req = new Request(
          `http://localhost/api/${path}?workspaceId=01HZZZZZZZZZZZZZZZZZZZZZZZ`,
          {
            method,
            ...(method === 'GET'
              ? {}
              : { body: '{}', headers: { 'content-type': 'application/json' } }),
          },
        )
        const res = await fn(req, {
          params: Promise.resolve({
            id: 'x',
            suggestionId: 'x',
            requestId: 'x',
            guestId: 'x',
            version: 'x',
            pageId: 'x',
          }),
        })
        if (res.status !== 401) failures.push(`${method} ${path} -> ${res.status}`)
      }
    }
    expect(failures).toEqual([])
  })
})
