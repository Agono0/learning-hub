/**
 * The L7 client acts on the workspace it is given, not on one hardcoded id.
 *
 * `src/lib/l7-api.ts` used to hold `WORKSPACE_ID = 'local'` and `ACTOR_ID = 'local'` and put those
 * on sixteen routes, so every automations panel read and wrote that one workspace whatever
 * workspace the reader was in, and the routes answered happily so nothing looked broken.
 *
 * There is no fetch stub here. `fetch` is bridged to the real route handlers over a real temp
 * SQLite file - the same in-process path the hub worker takes - so a request that names the wrong
 * workspace comes back with the wrong workspace's rows, which is what makes this test able to fail.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'l7-scope-')), 'db.sqlite')

type Fn = (r: Request) => Promise<Response>
type Handler = Partial<Record<'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', Fn>>
let handlers: Record<string, Handler>
/** The workspace each bridged request named, in the query or in the JSON body, by route path. */
const named: Record<string, string[]> = {}

/** The bridge: /api/<path> is dispatched to the handler that owns it, with the owner's headers. */
const realFetch = globalThis.fetch
beforeAll(async () => {
  handlers = {
    automations: await import('@/server/handlers/automations/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    webhooks: await import('@/server/handlers/webhooks/route'),
    'api-keys': await import('@/server/handlers/api-keys/route'),
    'api-keys/scopes': await import('@/server/handlers/api-keys/scopes/route'),
    'automation-messages': await import('@/server/handlers/automation-messages/route'),
    'automation-notices': await import('@/server/handlers/automation-notices/route'),
    'admin/export-bundles': await import('@/server/handlers/admin/export-bundles/route'),
    'admin/export-schedule': await import('@/server/handlers/admin/export-schedule/route'),
    'admin/audit-export': await import('@/server/handlers/admin/audit-export/route'),
  }
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost')
    const path = url.pathname.replace(/^\/api\//, '')
    const handler = handlers[path]
    if (!handler) throw new Error(`no handler bridged for /api/${path}`)
    const method = (init?.method ?? 'GET').toUpperCase()
    const request = new Request(url, {
      ...init,
      headers: {
        ...ownerHeaders(),
        ...((init?.headers as Record<string, string>) ?? {}),
      },
    })
    const fn = handler[method as keyof Handler]
    if (!fn) throw new Error(`no ${method} for /api/${path}`)
    let claimed = url.searchParams.get('workspaceId')
    if (!claimed && typeof init?.body === 'string') {
      try {
        claimed = (JSON.parse(init.body) as { workspaceId?: string }).workspaceId ?? null
      } catch {
        claimed = null
      }
    }
    if (claimed) (named[`${method} ${path}`] ??= []).push(claimed)
    return fn(request)
  }) as typeof fetch
})
afterAll(() => {
  globalThis.fetch = realFetch
})

const { l7 } = await import('../src/lib/l7-api')

async function newWorkspace(name: string): Promise<string> {
  const res = await handlers.workspaces.POST!(
    new Request('http://localhost/api/workspaces', {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'create', name }),
    }),
  )
  const body = (await res.json()) as { workspace: { id: string } }
  return body.workspace.id
}

const rule = (name: string) => ({
  name,
  trigger: { type: 'event', event: 'quest.completed' },
  conditions: [],
  actions: [{ type: 'send_notification', params: { title: name } }],
})

it('reads the workspace it is given, not a literal, over the real route and a real database', async () => {
  const first = await newWorkspace('Scope A')
  const second = await newWorkspace('Scope B')
  // Neither workspace is the literal the client used to send.
  expect(first).not.toBe('local')
  expect(second).not.toBe('local')
  await l7.createRule(first, rule('in A'))
  await l7.createRule(second, rule('in B'))
  const inFirst = await l7.rules(first)
  const inSecond = await l7.rules(second)
  expect(inFirst.map((r) => r.name)).toEqual(['in A'])
  expect(inSecond.map((r) => r.name)).toEqual(['in B'])
})

it('writes into the workspace it is given', async () => {
  const target = await newWorkspace('Scope C')
  const other = await newWorkspace('Scope D')
  const made = await l7.createRule(target, rule('only here'))
  expect(made.rule.name).toBe('only here')
  expect(await l7.rules(other)).toEqual([])
  expect((await l7.rules(target)).map((r) => r.name)).toEqual(['only here'])
})

it('has no module-level identity left to fall back to', () => {
  // The web app cannot be typechecked on these boxes, so the compiler cannot be the guard here:
  // this reads the source instead. Deleting the constant is what made every call site pass a real
  // id; this fails if one comes back.
  const source = readFileSync(new URL('../src/lib/l7-api.ts', import.meta.url), 'utf8')
  expect(source).not.toMatch(/const\s+WORKSPACE_ID\s*=/)
  expect(source).not.toMatch(/const\s+ACTOR_ID\s*=/)
  expect(source).not.toMatch(/workspaceId=local/)
  expect(source).not.toMatch(/ownerId=\$\{/)
})

it('does not hand a literal workspace id to a panel that takes a real one', () => {
  const pages = ['../app/automations/page.tsx', '../app/sites/page.tsx']
  for (const page of pages) {
    const source = readFileSync(new URL(page, import.meta.url), 'utf8')
    expect(source).not.toMatch(/workspaceId="local"/)
    expect(source).toContain('loadActiveWorkspaceId')
  }
  expect(ownerActorId()).toBeTruthy()
  expect(typeof vi.fn).toBe('function')
})

/**
 * The routes the first version of this file did not bridge. Each call below goes through the real
 * handler and a real database. Two things make it able to fail: the request must name the
 * workspace the caller passed (recorded by the bridge, so a route that answers an empty list for
 * any workspace is still caught), and the routes that keep rows are seeded in one workspace and
 * read from another.
 */
it('names the workspace it is given on webhooks, api-keys, messages and notices', async () => {
  const w = await newWorkspace('Scope E')
  await l7.endpoints(w)
  await l7.keys(w)
  await l7.messages(w)
  await l7.notices(w)
  for (const route of [
    'GET webhooks',
    'GET api-keys',
    'GET automation-messages',
    'GET automation-notices',
  ]) {
    expect(named[route], route).toBeDefined()
    expect(new Set(named[route]), route).toEqual(new Set([w]))
  }
})

it('keeps webhook endpoints and api keys in the workspace they were made in', async () => {
  const a = await newWorkspace('Scope F')
  const b = await newWorkspace('Scope G')
  await l7.createEndpoint(a, 'https://example.com/l7-scope', ['quest.completed'])
  const [scope] = await l7.scopes(a)
  await l7.createKey(a, 'scope key', [scope!.scope])
  expect((await l7.endpoints(a)).length).toBe(1)
  expect(await l7.endpoints(b)).toEqual([])
  expect((await l7.keys(a)).map((k) => k.label)).toEqual(['scope key'])
  expect(await l7.keys(b)).toEqual([])
  expect(named['POST webhooks']).toEqual([a])
  expect(named['POST api-keys']).toEqual([a])
})

it('names the workspace it is given on the admin export routes, as its owner', async () => {
  const db = await import('@learning-hub/db')
  const actor = ownerActorId()
  const made = db.createWorkspace({
    name: 'Scope Admin',
    slug: 'scope-admin',
    creatorId: actor,
    creatorEmail: 'owner@scope-admin.test',
    creatorLanguage: 'en',
  })
  const w = made.workspaceId
  // The export routes name the acting owner by member row and bind it to the session's actor.
  // One owner is paired per install, so the creator's member row is given that actor's id.
  const { eq } = await import('drizzle-orm')
  db.getDb()
    .update(db.workspaceMembers)
    .set({ id: actor })
    .where(eq(db.workspaceMembers.workspaceId, w))
    .run()
  await l7.bundles(w, actor)
  await l7.exportSchedule(w, actor)
  await l7.auditExports(w)
  for (const route of ['GET admin/export-bundles', 'GET admin/export-schedule', 'GET admin/audit-export']) {
    expect(named[route], route).toBeDefined()
    expect(new Set(named[route]), route).toEqual(new Set([w]))
  }
})
