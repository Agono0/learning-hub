/**
 * Erasing a vault from the product (spec 27, ENC-1204, ENC-1206, ENC-1210): the dialog's sentences
 * and confirmation word come from the route, a wrong word erases nothing, a right one destroys the
 * key rows first and leaves a record that names this device and claims nothing about anywhere else.
 *
 * The order is not the caller's to choose: every scope's plan puts the key step first, the ciphertext
 * step re-checks the key rows itself, and a key step that fails leaves the server ciphertext exactly
 * where it was. Each run leaves a record whose digest the route recomputes, so a row edited afterwards
 * is reported as broken instead of passing as history.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { and, eq } from 'drizzle-orm'
import {
  createOneTimeSecret,
  getDb,
  getOwnerActorId,
  oneTimeSecrets,
  vaultShredLog,
  vaultKeysRepo,
} from '@learning-hub/db'
import { assertKeysFirst, runShred } from '@learning-hub/core/private-vault/shred'
import { runServerShred, serverShredDeps, serverShredPlan } from '@/lib/vault-shred-server'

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

/** One wrapped slot. The rows hold ciphertext the shred never reads, so the bytes do not matter. */
const slot = (method: 'passphrase' | 'recovery', vaultId: string) => ({
  v: 1 as const,
  method,
  kdf: 'PBKDF2-SHA256' as const,
  iterations: 600_000,
  cipher: 'AES-256-GCM' as const,
  salt: 'salt',
  iv: 'iv',
  wrapped: 'wrapped',
  vaultId,
  createdAt: '2026-01-01T00:00:00.000Z',
})

const seedKeyRing = (vaultId: string) =>
  vaultKeysRepo.saveKeyRing({
    passphrase: slot('passphrase', vaultId),
    recovery: slot('recovery', vaultId),
  })

const ownerId = () => {
  const id = getOwnerActorId({ db: getDb() })
  if (!id) throw new Error('the suite has no owner yet')
  return id
}

const seedSecret = (ciphertext: string) =>
  createOneTimeSecret({ ownerId: ownerId(), ciphertext, readLimit: 1, expiry: 'one_day' })

const secretCount = () => getDb().select().from(oneTimeSecrets).all().length

beforeAll(async () => {
  H = { shred: await import('@/server/handlers/vault/shred/route') }
})

it('refuses an anonymous caller', async () => {
  expect((await H.shred.GET(anonymous('vault/shred'))).status).toBe(401)
  expect(
    (
      await H.shred.POST(
        anonymous('vault/shred', 'POST', { scope: 'vault_reset', confirmation: 'delete' }),
      )
    ).status,
  ).toBe(401)
})

it('gives the dialog its sentences, the word it asks for, and the record', async () => {
  const body = await (await H.shred.GET(req('vault/shred'))).json()
  expect(body.confirmWord).toBe('delete')
  expect(body.notice.unreadable.length).toBeGreaterThan(0)
  expect(body.notice.mediumLimit).toMatch(/flash|storage medium/i)
  expect(Array.isArray(body.record)).toBe(true)
  expect(body.proof).toMatchObject({ valid: true, brokenAt: null })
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
    req('vault/shred', 'POST', {
      scope: 'vault_reset',
      confirmation: 'delete',
      vaultName: 'Notes',
    }),
  )
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.result.scope).toBe('vault_reset')
  expect(body.result.keysDestroyed).toEqual(['vault-key-records-all'])
  expect(body.record).toMatch(/this device/i)
  expect(body.record).toMatch(/no earlier copy/i)
  expect(body.steps).toEqual([{ kind: 'key', name: 'vault-key-records-all', rows: 0 }])
  expect(body.digest).toMatch(/^[0-9a-f]{64}$/)
  expect(body.proof).toMatchObject({ valid: true, brokenAt: null })

  const after = await (await H.shred.GET(req('vault/shred'))).json()
  expect(after.record).toHaveLength(1)
  expect(after.record[0].result).toBe('done')
  expect(after.record[0].digest).toBe(body.digest)
  expect(after.proof).toMatchObject({ valid: true, checked: 1, brokenAt: null })
})

it('builds a key-first plan for every scope, and the runner refuses one that is not', () => {
  const deps = serverShredDeps
  const tally = { keyRows: 0, ciphertextRows: 0 }
  for (const scope of ['vault_reset', 'device_wipe', 'account_delete'] as const) {
    const plan = serverShredPlan({ scope, ownerId: 'actor', deleteServerCopy: true }, deps, tally)
    expect(plan[0]!.kind).toBe('key')
    expect(plan.some((step) => step.kind === 'ciphertext')).toBe(true)
    expect(plan[plan.length - 1]!.kind).toBe('ciphertext')
    expect(() => assertKeysFirst(plan)).not.toThrow()
  }
  // The route's runner enforces the order rather than trusting the plan it was handed.
  return expect(
    runShred(
      {
        stepsFor: () => [
          { kind: 'ciphertext' as const, name: 'server-ciphertext', run: () => {} },
          { kind: 'key' as const, name: 'vault-key-records-all', run: () => {} },
        ],
        logAction: () => {},
      },
      'vault_reset',
      'delete',
    ),
  ).rejects.toMatchObject({ code: 'bad_order' })
})

it('deletes the server ciphertext after the key step and records both in order', async () => {
  seedKeyRing('vault-alpha')
  seedSecret('sealed-one')
  seedSecret('sealed-two')
  expect(secretCount()).toBe(2)

  const res = await H.shred.POST(
    req('vault/shred', 'POST', { scope: 'account_delete', confirmation: 'delete' }),
  )
  expect(res.status).toBe(200)
  const body = await res.json()

  expect(body.result.keysDestroyed).toEqual(['vault-key-records-all'])
  expect(body.result.ciphertextRemoved).toEqual(['server-ciphertext'])
  expect(body.steps.map((step: { kind: string }) => step.kind)).toEqual(['key', 'ciphertext'])
  expect(body.steps[0].rows).toBe(2)
  expect(body.steps[1].rows).toBe(2)
  expect(vaultKeysRepo.countKeyRecords(null)).toBe(0)
  expect(secretCount()).toBe(0)
  expect(body.proof).toMatchObject({ valid: true, brokenAt: null })
})

it('leaves the server ciphertext untouched when the key step fails', async () => {
  seedKeyRing('vault-beta')
  seedSecret('sealed-three')
  const before = secretCount()

  await expect(
    runServerShred({ scope: 'account_delete', ownerId: ownerId() }, 'delete', {
      ...serverShredDeps,
      shredEveryVaultKey: () => {
        throw new Error('disk full')
      },
    }),
  ).rejects.toMatchObject({ code: 'step_failed', step: 'vault-key-records-all' })

  // Nothing else ran: the ciphertext is still there and so is the key row that failed to go.
  expect(secretCount()).toBe(before)
  expect(vaultKeysRepo.countKeyRecords('vault-beta')).toBe(2)

  const rows = vaultKeysRepo.listShredLog()
  const failed = rows[rows.length - 1]!
  expect(failed.result).toBe('failed')
  expect(failed.failedStep).toBe('vault-key-records-all')
  expect(failed.steps).toBeTruthy()
  expect(JSON.parse(failed.steps!).map((step: { kind: string }) => step.kind)).toEqual([
    'key',
    'ciphertext',
  ])
  expect(failed.digest).toMatch(/^[0-9a-f]{64}$/)
})

it('refuses the ciphertext step while a key row is still standing', async () => {
  const before = secretCount()
  await expect(
    runServerShred(
      { scope: 'account_delete', ownerId: ownerId() },
      'delete',
      // A key step that reports success without clearing the rows: the ciphertext step has to
      // notice for itself rather than trust the step before it.
      { ...serverShredDeps, shredEveryVaultKey: () => 0 },
    ),
  ).rejects.toMatchObject({ code: 'step_failed', step: 'server-ciphertext' })

  expect(secretCount()).toBe(before)
  const rows = vaultKeysRepo.listShredLog()
  expect(rows[rows.length - 1]!.failedStep).toBe('server-ciphertext')
  // Put the device back so the remaining tests start from no key rows.
  vaultKeysRepo.shredEveryVaultKey()
  expect(vaultKeysRepo.countKeyRecords(null)).toBe(0)
})

it('reports a record that no longer matches its digest', async () => {
  const res = await H.shred.POST(
    req('vault/shred', 'POST', { scope: 'device_wipe', confirmation: 'delete' }),
  )
  expect(res.status).toBe(200)
  const run = await res.json()
  expect(run.proof).toMatchObject({ valid: true, brokenAt: null })

  // Edit the row behind the route's back, the way a rewritten history would look.
  getDb()
    .update(vaultShredLog)
    .set({ at: '2020-01-01T00:00:00.000Z' })
    .where(and(eq(vaultShredLog.id, run.recordId)))
    .run()

  const after = await (await H.shred.GET(req('vault/shred'))).json()
  expect(after.proof.valid).toBe(false)
  expect(after.proof.brokenAt).toBe(run.recordId)
})
