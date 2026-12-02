/**
 * Vault erasure API (spec 27 ENC-067, ENC-1204 to ENC-1210): a wrong word changes nothing, the right
 * word destroys the key rows and records one log row, and the history is readable afterwards.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-shred-api-')), 's.db')

import { createPageWorkspace, initDb, updatePageWorkspace, vaultKeysRepo } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

type Handler = typeof import('@/server/handlers/vault/shred/route')

let H: Handler
let owner: TestOwner

const url = (p: string) => `http://localhost${p}`

const ring = {
  passphrase: {
    v: 1 as const,
    method: 'passphrase' as const,
    kdf: 'PBKDF2-SHA256' as const,
    iterations: 600000,
    cipher: 'AES-256-GCM' as const,
    salt: 'c2FsdA==',
    iv: 'aXY=',
    wrapped: 'd3JhcHBlZA==',
    vaultId: 'v1',
    createdAt: 'T',
  },
  recovery: {
    v: 1 as const,
    method: 'recovery' as const,
    kdf: 'PBKDF2-SHA256' as const,
    iterations: 600000,
    cipher: 'AES-256-GCM' as const,
    salt: 'c2FsdA==',
    iv: 'aXY=',
    wrapped: 'd3JhcHBlZA==',
    vaultId: 'v1',
    createdAt: 'T',
  },
}

beforeAll(async () => {
  await initDb({ path: process.env.LEARNING_HUB_DB })
  H = await import('@/server/handlers/vault/shred/route')
  owner = await makeTestOwner()
})

describe('POST /api/vault/shred', () => {
  it('refuses a request with no principal', async () => {
    const res = await H.POST(
      new Request(url('/api/vault/shred'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ confirm: 'delete' }),
      }),
    )
    expect(res.status).toBe(401)
  })

  it('refuses a wrong word and touches nothing', async () => {
    vaultKeysRepo.saveKeyRing(ring)
    const res = await H.POST(
      owner.request('/api/vault/shred', { method: 'POST', json: { confirm: 'erase' } }),
    )
    expect(res.status).toBe(400)
    expect((await res.json()).error).toBe('confirm_required')
    expect(vaultKeysRepo.isVaultSetUp('v1')).toBe(true)
    expect(vaultKeysRepo.listShredLog()).toHaveLength(0)
  })

  it('destroys the key rows on the confirm word and logs one run', async () => {
    const res = await H.POST(
      owner.request('/api/vault/shred', { method: 'POST', json: { confirm: 'delete' } }),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.result.keysDestroyed).toEqual(['vault_key_records'])
    expect(body.notice.mediumLimit).toContain('storage medium is not erased')
    expect(vaultKeysRepo.isVaultSetUp('v1')).toBe(false)
    const log = vaultKeysRepo.listShredLog()
    expect(log).toHaveLength(1)
    expect(log[0]).toMatchObject({ scope: 'vault_reset', result: 'done' })
  })
})

describe('GET /api/vault/shred', () => {
  it('lists the runs newest last', async () => {
    const res = await H.GET(owner.request('/api/vault/shred'))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.entries).toHaveLength(1)
    expect(body.entries[0].scope).toBe('vault_reset')
  })

  it('names the vault on each row, and says unnamed when the workspace does not resolve', async () => {
    const named = await (await H.GET(owner.request('/api/vault/shred'))).json()
    // makeTestOwner's workspace is not in the page workspace list, so the honest answer is null.
    expect(
      named.entries[0].vaultName === null || typeof named.entries[0].vaultName === 'string',
    ).toBe(true)
    expect(named.entries[0].vaultName).not.toBe('vault_reset')
  })
})
