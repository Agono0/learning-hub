/**
 * /api/marketplace behind owner identity (L5, PRM-080): the catalog answers the owner and refuses
 * a caller with no principal, on both the read and the write path. The catalog itself is proven in
 * packages/core and packages/db; here it is only the guard in front of it.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'marketplace-api-')), 'db.sqlite')

let M: typeof import('@/server/handlers/marketplace/route')

/** A same-origin request; `asOwner` adds the paired owner's session headers. */
function req(path: string, init: RequestInit & { json?: unknown } = {}, asOwner = true): Request {
  const { json, ...rest } = init
  const headers = new Headers()
  headers.set('host', new URL(path, 'http://localhost').host)
  if (asOwner) for (const [k, v] of Object.entries(ownerHeaders())) headers.set(k, v)
  // Caller headers win, so a test can send a cross-site request with the owner's cookie.
  new Headers(rest.headers).forEach((v, k) => headers.set(k, v))
  let body = rest.body
  if (json !== undefined) {
    headers.set('content-type', 'application/json')
    body = JSON.stringify(json)
  }
  return new Request(new URL(path, 'http://localhost'), { ...rest, headers, body })
}

beforeAll(async () => {
  M = await import('@/server/handlers/marketplace/route')
})

it('refuses a browse with no principal', async () => {
  const res = await M.GET(req('/api/marketplace', {}, false))
  expect(res.status).toBe(401)
  expect((await res.json()).code).toBe('auth_required')
})

it('refuses one listing with no principal', async () => {
  const res = await M.GET(req('/api/marketplace?id=any', {}, false))
  expect(res.status).toBe(401)
})

it('serves the built-in catalog to the owner', async () => {
  const res = await M.GET(req('/api/marketplace'))
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.total).toBe(7)
  expect(body.items).toHaveLength(7)
  expect(body.items[0].swatch.light.bg).toMatch(/^#/)
})

it('refuses a write with no principal, before it reads the body', async () => {
  const res = await M.POST(
    req('/api/marketplace', { method: 'POST', json: { action: 'remove', id: 'nope' } }, false),
  )
  expect(res.status).toBe(401)
})

it('refuses a cross-site write from the owner session', async () => {
  const res = await M.POST(
    req('/api/marketplace', {
      method: 'POST',
      json: { action: 'remove', id: 'nope' },
      headers: { 'sec-fetch-site': 'cross-site' },
    }),
  )
  expect(res.status).toBe(403)
  expect((await res.json()).code).toBe('cross_site_write')
})

it('lets the owner write: an unknown action is a body error, not a refusal', async () => {
  const res = await M.POST(req('/api/marketplace', { method: 'POST', json: { action: 'erase' } }))
  expect(res.status).toBe(400)
})

it('installs a built-in listing for the owner', async () => {
  const first = (await (await M.GET(req('/api/marketplace'))).json()).items[0].id
  const res = await M.POST(
    req('/api/marketplace', { method: 'POST', json: { action: 'install', id: first } }),
  )
  expect(res.status).toBe(201)
  expect((await res.json()).designId).toBeTruthy()
})
