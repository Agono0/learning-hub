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
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'l7-scope-')), 'db.sqlite')

type Fn = (r: Request, c?: unknown) => Promise<Response>
type Handler = Partial<Record<'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', Fn>>
let handlers: Record<string, Handler>
/** Routes with an id in the path: the pattern, and the handler folder it is served from. */
const DYNAMIC: [RegExp, string][] = [
  [/^automations\/([^/]+)\/upcoming$/, 'automations/[id]/upcoming'],
  [/^automations\/([^/]+)\/enable$/, 'automations/[id]/enable'],
  [/^automations\/([^/]+)\/backfill$/, 'automations/[id]/backfill'],
  [/^automations\/([^/]+)\/runs$/, 'automations/[id]/runs'],
  [/^automations\/([^/]+)$/, 'automations/[id]'],
  [/^webhooks\/([^/]+)\/rotate$/, 'webhooks/[id]/rotate'],
  [/^webhooks\/([^/]+)\/deliveries$/, 'webhooks/[id]/deliveries'],
  [/^webhooks\/([^/]+)$/, 'webhooks/[id]'],
  [/^api-keys\/([^/]+)$/, 'api-keys/[id]'],
  [/^admin\/export-bundles\/([^/]+)\/download$/, 'admin/export-bundles/[id]/download'],
  [/^admin\/export-bundles\/([^/]+)$/, 'admin/export-bundles/[id]'],
]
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
    'admin/members-export': await import('@/server/handlers/admin/members-export/route'),
    'automation-index': await import('@/server/handlers/automation-index/route'),
    'automations/templates': await import('@/server/handlers/automations/templates/route'),
    'automations/from-template': await import('@/server/handlers/automations/from-template/route'),
    'automations/dry-run': await import('@/server/handlers/automations/dry-run/route'),
    'automations/date-sources': await import('@/server/handlers/automations/date-sources/route'),
    'webhooks/catalog': await import('@/server/handlers/webhooks/catalog/route'),
  }
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost')
    const path = url.pathname.replace(/^\/api\//, '')
    let handler = handlers[path]
    let key = path
    let ctx: unknown
    if (!handler) {
      for (const [re, route] of DYNAMIC) {
        const m = re.exec(path)
        if (!m) continue
        handler = await import(/* @vite-ignore */ `@/server/handlers/${route}/route`)
        key = route.replace('[id]', ':id')
        ctx = { params: Promise.resolve({ id: decodeURIComponent(m[1]!) }) }
        break
      }
    }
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
    const claims: string[] = []
    const fromQuery = url.searchParams.get('workspaceId')
    if (fromQuery) claims.push(fromQuery)
    if (typeof init?.body === 'string') {
      try {
        const fromBody = (JSON.parse(init.body) as { workspaceId?: string }).workspaceId
        if (fromBody) claims.push(fromBody)
      } catch {
        // a body that is not JSON names no workspace
      }
    }
    for (const c of claims) (named[`${method} ${key}`] ??= []).push(c)
    return (fn as (r: Request, c?: unknown) => Promise<Response>)(request, ctx)
  }) as typeof fetch
})
afterAll(() => {
  globalThis.fetch = realFetch
})
// Each test reads only the requests it made itself.
beforeEach(() => {
  for (const k of Object.keys(named)) delete named[k]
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

/**
 * A workspace whose owner member row carries the test owner's actor id. The export routes name the
 * acting owner by member row and bind it to the session's actor; one owner is paired per install,
 * so the creator's member row is given that actor's id, once.
 */
let owned: { w: string; actor: string } | null = null
async function ownedWorkspace(): Promise<{ w: string; actor: string }> {
  if (owned) return owned
  const db = await import('@learning-hub/db')
  const { eq } = await import('drizzle-orm')
  const actor = ownerActorId()
  const made = db.createWorkspace({
    name: 'Scope Owned',
    slug: 'scope-owned',
    creatorId: actor,
    creatorEmail: 'owner@scope-owned.test',
    creatorLanguage: 'en',
  })
  db.getDb()
    .update(db.workspaceMembers)
    .set({ id: actor })
    .where(eq(db.workspaceMembers.workspaceId, made.workspaceId))
    .run()
  owned = { w: made.workspaceId, actor }
  return owned
}

const rule_ = (name: string) => ({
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
  await l7.createRule(first, rule_('in A'))
  await l7.createRule(second, rule_('in B'))
  const inFirst = await l7.rules(first)
  const inSecond = await l7.rules(second)
  expect(inFirst.map((r) => r.name)).toEqual(['in A'])
  expect(inSecond.map((r) => r.name)).toEqual(['in B'])
})

it('writes into the workspace it is given', async () => {
  const target = await newWorkspace('Scope C')
  const other = await newWorkspace('Scope D')
  const made = await l7.createRule(target, rule_('only here'))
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
  expect(new Set(named['POST webhooks'])).toEqual(new Set([a]))
  expect(new Set(named['POST api-keys'])).toEqual(new Set([a]))
})

it('names the workspace it is given on the admin export routes, as its owner', async () => {
  const { w, actor } = await ownedWorkspace()
  await l7.bundles(w, actor)
  await l7.exportSchedule(w, actor)
  await l7.auditExports(w)
  for (const route of [
    'GET admin/export-bundles',
    'GET admin/export-schedule',
    'GET admin/audit-export',
  ]) {
    expect(named[route], route).toBeDefined()
    expect(new Set(named[route]), route).toEqual(new Set([w]))
  }
})

/**
 * Every remaining workspace-scoped call in the client. Each is made once against a real workspace
 * with a real rule, webhook endpoint, api key and bundle, and the bridge records what workspace the
 * request named. A call may be refused by its handler (a bad body, a draft that does not
 * validate): the claim is recorded before the handler runs, so that does not hide a wrong id.
 * What cannot pass is a route that was never reached, or one that named any other workspace.
 */
it('names the workspace it is given on every other scoped route in the client', async () => {
  const { w, actor } = await ownedWorkspace()

  // A browser download needs a document to click; the bytes are not what is under test.
  const g = globalThis as unknown as Record<string, unknown>
  const savedDocument = g.document
  g.document = { createElement: () => ({ click() {}, remove() {} }), body: { appendChild() {} } }
  const url = URL as unknown as Record<string, unknown>
  const savedCreate = url.createObjectURL
  const savedRevoke = url.revokeObjectURL
  url.createObjectURL = () => 'blob:l7'
  url.revokeObjectURL = () => {}

  const ignore = <T>(p: Promise<T>) => p.catch(() => undefined)
  try {
    const { rule } = await l7.createRule(w, rule_('all routes'))
    const { endpoint } = await l7.createEndpoint(w, 'https://example.com/l7-all', [
      'quest.completed',
    ])
    const scopes = await l7.scopes(w)
    const { key } = await l7.createKey(w, 'all routes key', [scopes[0]!.scope])
    const { bundle } = await l7.createBundle(w, actor)

    await ignore(l7.upcoming(w, rule.id))
    await ignore(l7.setRuleEnabled(w, rule.id, true))
    await ignore(l7.backfillPreview(w, rule.id))
    await ignore(l7.backfill(w, rule.id))
    await ignore(l7.runs(w, rule.id))
    await ignore(l7.templates(w))
    await ignore(l7.createFromTemplate(w, 'no-such-template', {}))
    await ignore(l7.dryRun(w, rule_('dry'), {}))
    await ignore(l7.dateSources(w))
    await ignore(l7.automationIndex(w))
    await ignore(l7.catalog(w))
    await ignore(l7.patchEndpoint(w, endpoint.id, { enabled: false }))
    await ignore(l7.rotateEndpoint(w, endpoint.id))
    await ignore(l7.deliveries(w, endpoint.id))
    await ignore(l7.rotateKey(w, key.id))
    await ignore(l7.pinBundle(w, actor, bundle.id, true))
    await ignore(l7.downloadBundle(w, actor, bundle.id))
    await ignore(l7.setExportSchedule(w, actor, { cadence: 'weekly' } as never))
    await ignore(l7.clearExportSchedule(w, actor))
    await ignore(l7.downloadRoster(w, actor))
    await ignore(
      l7.downloadAudit(w, {
        workspaceId: w,
        actorId: actor,
        from: '2026-01-01',
        to: '2026-01-02',
        utcOffsetMinutes: 0,
      }),
    )
    await ignore(l7.dismissMessage(w, 'none'))
    await ignore(l7.dismissNotice(w, 'none'))
    await ignore(l7.revokeKey(w, key.id))
    await ignore(l7.deleteEndpoint(w, endpoint.id))
    await ignore(l7.deleteRule(w, rule.id))
  } finally {
    g.document = savedDocument
    url.createObjectURL = savedCreate
    url.revokeObjectURL = savedRevoke
  }

  const expected = [
    'GET automations/:id/upcoming',
    'POST automations/:id/enable',
    'GET automations/:id/backfill',
    'POST automations/:id/backfill',
    'GET automations/:id/runs',
    'GET automations/templates',
    'POST automations/from-template',
    'POST automations/dry-run',
    'GET automations/date-sources',
    'GET automation-index',
    'GET webhooks/catalog',
    'PATCH webhooks/:id',
    'POST webhooks/:id/rotate',
    'GET webhooks/:id/deliveries',
    'POST api-keys/:id',
    'PATCH admin/export-bundles/:id',
    'GET admin/export-bundles/:id/download',
    'PUT admin/export-schedule',
    'DELETE admin/export-schedule',
    'GET admin/members-export',
    'POST automations',
    'GET api-keys/scopes',
    'POST admin/export-bundles',
    'POST admin/audit-export',
    'POST automation-messages',
    'POST automation-notices',
    'DELETE api-keys/:id',
    'DELETE webhooks/:id',
    'DELETE automations/:id',
  ]
  for (const route of expected) {
    expect(named[route], route).toBeDefined()
    expect(new Set(named[route]), route).toEqual(new Set([w]))
  }
})
