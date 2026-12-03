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

type Handler = { GET?: (r: Request) => Promise<Response>; POST?: (r: Request) => Promise<Response> }
let handlers: Record<string, Handler>

/** The bridge: /api/<path> is dispatched to the handler that owns it, with the owner's headers. */
const realFetch = globalThis.fetch
beforeAll(async () => {
  handlers = {
    automations: await import('@/server/handlers/automations/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  }
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost')
    const path = url.pathname.replace(/^\/api\//, '')
    const handler = handlers[path]
    if (!handler) throw new Error(`no handler bridged for /api/${path}`)
    const method = (init?.method ?? 'GET').toUpperCase()
    const request = new Request(url, {
      ...init,
      headers: { ...ownerHeaders(), ...((init?.headers as Record<string, string>) ?? {}) },
    })
    const fn = method === 'GET' ? handler.GET : handler.POST
    if (!fn) throw new Error(`no ${method} for /api/${path}`)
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
