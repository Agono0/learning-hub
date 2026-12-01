/** Lane L7: automations, webhooks and API keys through the route handlers. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'l7-api-')), 'db.sqlite')
type Handler = (req: Request, ctx?: unknown) => Promise<Response>
let H: Record<string, Record<string, Handler>>
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const W = 'ws-l7'
beforeAll(async () => {
  H = {
    auto: await import('@/server/handlers/automations/route'),
    autoId: await import('@/server/handlers/automations/[id]/route'),
    autoEnable: await import('@/server/handlers/automations/[id]/enable/route'),
    autoRuns: await import('@/server/handlers/automations/[id]/runs/route'),
    dry: await import('@/server/handlers/automations/dry-run/route'),
    hooks: await import('@/server/handlers/webhooks/route'),
    hookId: await import('@/server/handlers/webhooks/[id]/route'),
    rotate: await import('@/server/handlers/webhooks/[id]/rotate/route'),
    deliveries: await import('@/server/handlers/webhooks/[id]/deliveries/route'),
    catalog: await import('@/server/handlers/webhooks/catalog/route'),
    templates: await import('@/server/handlers/automations/templates/route'),
    fromTemplate: await import('@/server/handlers/automations/from-template/route'),
    events: await import('@/server/handlers/webhooks/events/route'),
    keys: await import('@/server/handlers/api-keys/route'),
    keyId: await import('@/server/handlers/api-keys/[id]/route'),
    scopes: await import('@/server/handlers/api-keys/scopes/route'),
  }
})

const rule = {
  name: 'Ping',
  trigger: { type: 'event', event: 'quest.completed' },
  conditions: [{ path: 'payload.questId', operator: 'is', value: 'daily' }],
  actions: [{ type: 'send_notification', params: { title: 'Done {{payload.questId}}' } }],
}

it('creates a disabled rule, rejects a bad draft with a code, enables, lists and deletes', async () => {
  const bad = await H.auto.POST(
    req('automations', 'POST', { workspaceId: W, actorId: 'u', rule: { ...rule, actions: [] } }),
  )
  expect(bad.status).toBe(422)
  expect((await bad.json()).detail.code).toBe('rule_actions')
  const res = await H.auto.POST(req('automations', 'POST', { workspaceId: W, actorId: 'u', rule }))
  expect(res.status).toBe(201)
  const { rule: made } = await res.json()
  expect(made.enabled).toBe(false)
  const on = await H.autoEnable.POST(
    req('x', 'POST', { workspaceId: W, enabled: true }),
    ctx(made.id),
  )
  expect((await on.json()).rule.enabled).toBe(true)
  expect((await (await H.auto.GET(req(`automations?workspaceId=${W}`))).json()).rules).toHaveLength(
    1,
  )
  // Another workspace sees nothing and gets a plain 404.
  expect(
    (await H.autoId.GET(req(`automations/${made.id}?workspaceId=other`), ctx(made.id))).status,
  ).toBe(404)
  expect(
    (await (await H.autoRuns.GET(req(`x?workspaceId=${W}`), ctx(made.id))).json()).runs,
  ).toEqual([])
  expect((await H.autoId.DELETE(req(`x?workspaceId=${W}`, 'DELETE'), ctx(made.id))).status).toBe(
    200,
  )
})

it('dry run reports what would happen and what resolved to nothing', async () => {
  const ok = await (
    await H.dry.POST(
      req('automations/dry-run', 'POST', {
        rule,
        sample: { data: { payload: { questId: 'daily' } } },
      }),
    )
  ).json()
  expect(ok.wouldRun).toBe(true)
  expect(ok.actions[0].params.title).toBe('Done daily')
  const skip = await (
    await H.dry.POST(
      req('automations/dry-run', 'POST', { rule, sample: { data: { payload: { questId: 'x' } } } }),
    )
  ).json()
  expect(skip).toMatchObject({ wouldRun: false, reason: 'conditions' })
})

it('webhook secret is shown once, never read back, rotates and refuses bad input', async () => {
  const bad = await H.hooks.POST(
    req('webhooks', 'POST', {
      workspaceId: W,
      url: 'http://example.com/x',
      events: ['goal.completed'],
    }),
  )
  expect(bad.status).toBe(422)
  const own = await H.hooks.POST(
    req('webhooks', 'POST', {
      workspaceId: W,
      url: 'https://localhost/x',
      events: ['goal.completed'],
    }),
  )
  expect(own.status).toBe(422)
  const res = await H.hooks.POST(
    req('webhooks', 'POST', {
      workspaceId: W,
      url: 'https://hooks.example.com/in',
      events: ['goal.completed'],
    }),
  )
  expect(res.status).toBe(201)
  const { endpoint, secret } = await res.json()
  const read = JSON.stringify([
    await (await H.hooks.GET(req(`webhooks?workspaceId=${W}`))).json(),
    await (await H.hookId.GET(req(`x?workspaceId=${W}`), ctx(endpoint.id))).json(),
  ])
  expect(read).not.toContain(secret)
  const rot = await (
    await H.rotate.POST(req('x', 'POST', { workspaceId: W }), ctx(endpoint.id))
  ).json()
  expect(rot.secret).not.toBe(secret)
  expect(rot.endpoint.rotating).toBe(true)
  const off = await (
    await H.hookId.PATCH(req('x', 'PATCH', { workspaceId: W, enabled: false }), ctx(endpoint.id))
  ).json()
  expect(off.endpoint.enabled).toBe(false)
  expect(
    (await (await H.deliveries.GET(req(`x?workspaceId=${W}`), ctx(endpoint.id))).json()).deliveries,
  ).toEqual([])
  expect((await H.hookId.GET(req('x?workspaceId=nope'), ctx(endpoint.id))).status).toBe(404)
  expect(
    (await H.hookId.DELETE(req(`x?workspaceId=${W}`, 'DELETE'), ctx(endpoint.id))).status,
  ).toBe(200)
})

it('serves the catalog without billing, identity or audit events, and refuses a bad cursor', async () => {
  const cat = await (await H.catalog.GET(req('webhooks/catalog'))).json()
  expect(cat.events).toContain('goal.completed')
  expect(cat.events.some((e: string) => /^(billing|plan|identity|auth|audit)\./.test(e))).toBe(
    false,
  )
  const page = await H.events.GET(req(`webhooks/events?workspaceId=${W}`))
  expect((await page.json()).events).toEqual([])
  expect((await H.events.GET(req(`webhooks/events?workspaceId=${W}&cursor=%3F%3F`))).status).toBe(
    422,
  )
})

it('API keys: value once, scopes validated, admin scopes refused, rotate and revoke', async () => {
  const scopes = await (await H.scopes.GET(req('api-keys/scopes'))).json()
  expect(scopes.scopes.map((s: { scope: string }) => s.scope)).toContain('row:write')
  expect(
    (
      await H.keys.POST(
        req('api-keys', 'POST', {
          workspaceId: W,
          actorId: 'u',
          label: 'x',
          scopes: ['key:write'],
        }),
      )
    ).status,
  ).toBe(422)
  const res = await H.keys.POST(
    req('api-keys', 'POST', { workspaceId: W, actorId: 'u', label: 'ci', scopes: ['row:write'] }),
  )
  expect(res.status).toBe(201)
  const { key, value } = await res.json()
  expect(
    JSON.stringify(await (await H.keys.GET(req(`api-keys?workspaceId=${W}`))).json()),
  ).not.toContain(value)
  const narrow = await (
    await H.keyId.PATCH(req('x', 'PATCH', { workspaceId: W, scopes: ['row:read'] }), ctx(key.id))
  ).json()
  expect(narrow.key.scopes).toEqual(['row:read'])
  const rot = await H.keyId.POST(req('x', 'POST', { workspaceId: W, actorId: 'u' }), ctx(key.id))
  expect(rot.status).toBe(201)
  const { key: next } = await rot.json()
  expect((await H.keyId.DELETE(req(`x?workspaceId=${W}`, 'DELETE'), ctx(next.id))).status).toBe(200)
  expect((await H.keyId.DELETE(req(`x?workspaceId=${W}`, 'DELETE'), ctx(next.id))).status).toBe(404)
})

it('lists starter templates with their placeholders and samples (AUA-003)', async () => {
  const res = await H.templates.GET(req('automations/templates'))
  expect(res.status).toBe(200)
  const { templates } = (await res.json()) as {
    templates: {
      id: string
      writesPerEvent: boolean
      placeholders: { key: string }[]
    }[]
  }
  expect(templates.length).toBeGreaterThanOrEqual(3)
  const track = templates.find((x) => x.id === 'track-in-database')
  expect(track?.writesPerEvent).toBe(true)
  expect(track?.placeholders.map((p) => p.key)).toEqual(['databaseId'])
  // No template carries a secret-shaped field.
  expect(JSON.stringify(templates)).not.toMatch(/token|password|secret/i)
})

it('creates a disabled rule from a template and keeps its provenance', async () => {
  const bad = await H.fromTemplate.POST(
    req('automations/from-template', 'POST', {
      workspaceId: W,
      actorId: 'u',
      templateId: 'track-in-database',
      fills: {},
    }),
  )
  expect(bad.status).toBe(422)
  expect((await bad.json()).detail.code).toBe('template_fill')
  const res = await H.fromTemplate.POST(
    req('automations/from-template', 'POST', {
      workspaceId: W,
      actorId: 'u',
      templateId: 'weekly-review',
      fills: { weekday: '5', hour: '18', timeZone: 'Africa/Cairo' },
    }),
  )
  expect(res.status).toBe(201)
  const { rule } = await res.json()
  expect(rule.enabled).toBe(false)
  expect(rule.templateId).toBe('weekly-review')
  expect(rule.templateVersion).toBe(1)
  expect(rule.trigger.schedule.timeZone).toBe('Africa/Cairo')
  // The created rule is ordinary: it lists with the workspace's rules.
  const list = (await (await H.auto.GET(req(`automations?workspaceId=${W}`))).json()) as {
    rules: { id: string }[]
  }
  expect(list.rules.some((r) => r.id === rule.id)).toBe(true)
})

it('rejects an unknown template id', async () => {
  const res = await H.fromTemplate.POST(
    req('automations/from-template', 'POST', {
      workspaceId: W,
      actorId: 'u',
      templateId: 'nope',
      fills: {},
    }),
  )
  expect(res.status).toBe(422)
  expect((await res.json()).detail.code).toBe('template_unknown')
})
