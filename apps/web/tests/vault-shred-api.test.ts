/**
 * Erasing a vault from the product (spec 27, ENC-1204, ENC-1206, ENC-1210): the dialog's sentences
 * and confirmation word come from the route, a wrong word erases nothing, a right one destroys the
 * key rows first and leaves a record that names this device and claims nothing about anywhere else.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'vault-shred-')), 'db.sqlite')

let H: { shred: typeof import('@/server/handlers/vault/shred/route') }

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const anonymous = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  H = { shred: await import('@/server/handlers/vault/shred/route') }
})

it('refuses an anonymous caller', async () => {
  expect((await H.shred.GET(anonymous('vault/shred'))).status).toBe(401)
  expect(
    (await H.shred.POST(anonymous('vault/shred', 'POST', { scope: 'vault_reset', confirmation: 'delete' })))
      .status,
  ).toBe(401)
})

it('gives the dialog its sentences, the word it asks for, and the record', async () => {
  const body = await (await H.shred.GET(req('vault/shred'))).json()
  expect(body.confirmWord).toBe('delete')
  expect(body.notice.unreadable.length).toBeGreaterThan(0)
  expect(body.notice.mediumLimit).toMatch(/flash|storage medium/i)
  expect(Array.isArray(body.record)).toBe(true)
})

it('erases nothing when the word does not match', async () => {
  const res = await H.shred.POST(
    req('vault/shred', 'POST', { scope: 'vault_reset', confirmation: 'erase' }),
  )
  expect(res.status).toBe(422)
  expect((await res.json()).code).toBe('shred.confirm_required')

  const after = await (await H.shred.GET(req('vault/shred'))).json()
  expect(after.record).toEqual([])
})

it('runs the key-first plan and leaves a record that claims only this device', async () => {
  const res = await H.shred.POST(
    req('vault/shred', 'POST', { scope: 'vault_reset', confirmation: 'delete', vaultName: 'Notes' }),
  )
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.result.scope).toBe('vault_reset')
  expect(body.result.keysDestroyed).toEqual(['vault-key-records'])
  expect(body.record).toMatch(/this device/i)
  expect(body.record).toMatch(/no earlier copy/i)

  const after = await (await H.shred.GET(req('vault/shred'))).json()
  expect(after.record).toHaveLength(1)
  expect(after.record[0].result).toBe('done')
})
