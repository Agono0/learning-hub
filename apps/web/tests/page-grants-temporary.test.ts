/**
 * Temporary page grants (spec 09 COL-1170 to COL-1175) through the route: a grant with an end time,
 * the split between live and lapsed rows, extending, ending, and the caps.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'grant-expiry-')), 'db.sqlite')

let store: typeof import('@learning-hub/db')
let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  grants: typeof import('@/server/handlers/pages/[id]/grants/route')
}

const req = (path: string, method = 'GET', body?: unknown, headers = ownerHeaders()) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    grants: await import('@/server/handlers/pages/[id]/grants/route'),
  }
})

async function page(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const created = await (
    await H.pages.POST(req(`pages?workspaceId=${workspace.id}`, 'POST', { title: 'Shared' }))
  ).json()
  return {
    workspaceId: workspace.id as string,
    scope: `workspaceId=${workspace.id}`,
    id: created.page.id as string,
  }
}

describe('temporary grants', () => {
  it('answers 401 without an owner session', async () => {
    const { scope, id } = await page('Grants auth')
    const res = await H.grants.POST(
      req(`pages/${id}/grants?${scope}`, 'POST', { principalId: 'nour', level: 'view' }, {}),
      ctx(id),
    )
    expect(res.status).toBe(401)
  })

  it('answers 404 for a page in another workspace', async () => {
    const first = await page('Grants one')
    const second = await page('Grants two')
    const res = await H.grants.POST(
      req(`pages/${first.id}/grants?${second.scope}`, 'POST', {
        principalId: 'nour',
        level: 'view',
      }),
      ctx(first.id),
    )
    expect(res.status).toBe(404)
  })

  it('gives a grant an end time from a preset, and a permanent one without', async () => {
    const { scope, id } = await page('Grants preset')
    const before = Date.now()
    const timed = await (
      await H.grants.POST(
        req(`pages/${id}/grants?${scope}`, 'POST', {
          principalId: 'nour',
          level: 'comment',
          expiresIn: '1h',
        }),
        ctx(id),
      )
    ).json()
    expect(timed.grant.expiresAt).toBeGreaterThan(before + 55 * 60 * 1000)
    expect(timed.grant.expiresAt).toBeLessThanOrEqual(before + 61 * 60 * 1000)

    const permanent = await (
      await H.grants.POST(
        req(`pages/${id}/grants?${scope}`, 'POST', { principalId: 'sam', level: 'view' }),
        ctx(id),
      )
    ).json()
    expect(permanent.grant.expiresAt).toBeNull()
  })

  it('drops a lapsed grant from the active list without a job running', async () => {
    const { scope, id } = await page('Grants lapsed')
    const now = Date.now()
    store.setPageGrant({ pageId: id, principalId: 'nour', level: 'view', expiresAt: now - 1000 })
    store.setPageGrant({ pageId: id, principalId: 'sam', level: 'view', expiresAt: now + 60_000 })

    const view = await (await H.grants.GET(req(`pages/${id}/grants?${scope}`), ctx(id))).json()
    expect(view.active.map((grant: { principalId: string }) => grant.principalId)).toEqual(['sam'])
    expect(view.expired.map((grant: { principalId: string }) => grant.principalId)).toEqual([
      'nour',
    ])
  })

  it('extends up to ninety days from now and keeps the change', async () => {
    const { scope, id } = await page('Grants extend')
    await H.grants.POST(
      req(`pages/${id}/grants?${scope}`, 'POST', {
        principalId: 'nour',
        level: 'edit',
        expiresIn: '1h',
      }),
      ctx(id),
    )
    const now = Date.now()
    const extended = await (
      await H.grants.PATCH(
        req(`pages/${id}/grants?${scope}`, 'PATCH', {
          principalId: 'nour',
          action: 'extend',
          expiresAt: now + 400 * 24 * 60 * 60 * 1000,
        }),
        ctx(id),
      )
    ).json()
    expect(extended.grant.expiresAt).toBeLessThanOrEqual(now + 90 * 24 * 60 * 60 * 1000 + 5000)
    expect(extended.change).toMatchObject({ kind: 'extended', principalId: 'nour' })
    expect(extended.changes.length).toBeGreaterThan(0)
  })

  it('ends a grant at once', async () => {
    const { scope, id } = await page('Grants end')
    await H.grants.POST(
      req(`pages/${id}/grants?${scope}`, 'POST', {
        principalId: 'nour',
        level: 'view',
        expiresIn: '1d',
      }),
      ctx(id),
    )
    const ended = await (
      await H.grants.PATCH(
        req(`pages/${id}/grants?${scope}`, 'PATCH', { principalId: 'nour', action: 'end' }),
        ctx(id),
      )
    ).json()
    expect(ended.change.kind).toBe('ended')
    expect(ended.expired.map((grant: { principalId: string }) => grant.principalId)).toEqual([
      'nour',
    ])
  })

  it('records the session owner as the actor and refuses extending your own grant', async () => {
    const { scope, id } = await page('Grants actor')
    const me = ownerActorId()
    store.setPageGrant({
      pageId: id,
      principalId: me,
      level: 'full',
      expiresAt: Date.now() + 3600000,
    })
    store.setPageGrant({
      pageId: id,
      principalId: 'nour',
      level: 'view',
      expiresAt: Date.now() + 3600000,
    })
    const ended = await (
      await H.grants.PATCH(
        req(`pages/${id}/grants?${scope}`, 'PATCH', { principalId: 'nour', action: 'end' }),
        ctx(id),
      )
    ).json()
    expect(ended.change.actorId).toBe(me)
    expect(me).not.toBe('local')
    const self = await H.grants.PATCH(
      req(`pages/${id}/grants?${scope}`, 'PATCH', { principalId: me, action: 'extend' }),
      ctx(id),
    )
    expect(self.status).toBe(422)
  })

  it('refuses the fifty first live grant on a page', async () => {
    const { scope, id } = await page('Grants cap')
    const now = Date.now()
    for (let index = 0; index < 50; index += 1) {
      store.setPageGrant({
        pageId: id,
        principalId: `person-${index}`,
        level: 'view',
        expiresAt: now + 60 * 60 * 1000,
      })
    }
    const res = await H.grants.POST(
      req(`pages/${id}/grants?${scope}`, 'POST', { principalId: 'one-too-many', level: 'view' }),
      ctx(id),
    )
    expect(res.status).toBe(422)
    expect(await res.json()).toMatchObject({ code: 'grant_limit' })
  })
})
