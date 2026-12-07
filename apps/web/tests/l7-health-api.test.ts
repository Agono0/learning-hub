/** Lane L7: the automation index and owner notices through the route handlers. */
import { type RouteModules, routes } from './helpers/json'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'
import { OwnerRequest as Request } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'l7-health-')), 'db.sqlite')
let H: RouteModules
const req = (path: string, method = 'GET', body?: unknown) =>
  Req(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const rule = (name: string) => ({
  name,
  trigger: { type: 'event', event: 'quest.completed' },
  conditions: [],
  actions: [{ type: 'send_notification', params: { title: 'x' } }],
})
beforeAll(async () => {
  seatWorkspace('w')
  // The empty-index case is about a workspace with no rules, not about a workspace the caller never
  // joined: an id with no row behind it is refused by `requireSeat` (403), which is the guard
  // working, so this id is seated like every other id the lane names.
  seatWorkspace('empty')
  H = routes({
    auto: await import('@/server/handlers/automations/route'),
    enable: await import('@/server/handlers/automations/[id]/enable/route'),
    index: await import('@/server/handlers/automation-index/route'),
    notices: await import('@/server/handlers/automation-notices/route'),
  })
})

it('an empty workspace has an empty index', async () => {
  const res = await H.index.GET(req('automation-index?workspaceId=empty'))
  expect((await res.json()).rules).toEqual([])
})

it('lists rules with state and the no-runs flag, scoped to the viewer on request', async () => {
  const { automationsRepo } = await import('@learning-hub/db')
  const me = ownerActorId()
  // Another person's rule is made at the service level: a route call can only act as the session.
  const other = automationsRepo.createRule({
    workspaceId: 'w',
    ownerId: 'u2',
    draft: rule('Theirs') as never,
  })
  for (const [owner, name] of [
    [me, 'Mine'],
    ['u2', 'Theirs'],
  ]) {
    if (owner === 'u2') {
      await H.enable.POST(req('x', 'POST', { workspaceId: 'w', enabled: true }), {
        params: Promise.resolve({ id: other.id }),
      })
      continue
    }
    const res = await H.auto.POST(
      req('automations', 'POST', { workspaceId: 'w', actorId: owner, rule: rule(name!) }),
    )
    const { rule: made } = await res.json()
    await H.enable.POST(req('x', 'POST', { workspaceId: 'w', enabled: true }), {
      params: Promise.resolve({ id: made.id }),
    })
  }
  const all = (await (await H.index.GET(req('automation-index?workspaceId=w'))).json()).rules
  expect(all).toHaveLength(2)
  expect(all[0]).toMatchObject({ state: 'active', flags: ['no_runs_yet'], missedTriggers: 0 })
  const mine = (
    await (await H.index.GET(req(`automation-index?workspaceId=w&viewerId=${me}`))).json()
  ).rules
  expect(mine.map((r: { name: string }) => r.name)).toEqual(['Mine'])
})

it('lists no notices for a quiet owner and refuses to dismiss one that is not theirs', async () => {
  expect((await (await H.notices.GET(req('automation-notices'))).json()).notices).toEqual([])
  const res = await H.notices.POST(req('automation-notices', 'POST', { id: 'nope' }))
  expect((await res.json()).dismissed).toBe(false)
})

it('takes the owner from the session: another ownerId is a 403', async () => {
  const res = await H.notices.GET(req('automation-notices?ownerId=u1'))
  expect(res.status).toBe(403)
})
