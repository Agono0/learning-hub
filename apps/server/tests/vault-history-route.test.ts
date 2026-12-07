/**
 * The headless server's vault history routes (spec 27.39 ENC-380 to ENC-389, ENC-1076 to ENC-1083).
 *
 * The same rules are stated twice - once in the web handlers, once here - and a divergence between
 * them is the kind nobody notices: a desktop would keep a different count from a browser on the same
 * database. So this suite asserts the shape the web suite asserts, through the headless dispatcher:
 * the list is metadata only, a sync is idempotent, the count is clamped with its sentence, the pin
 * limit is refused with its key and number, and a body is fetched by version or 404s.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  MAX_VERSIONS_PER_ITEM,
  MIN_VERSIONS_PER_ITEM,
  PINNED_VERSIONS_LIMIT,
} from '@learning-hub/core/private-vault/versions'
import { prototypeExemplarRouteJson } from '../src/routes'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-vault-history-route-')),
  'db.sqlite',
)

const WS = 'ws-headless'
const VAULT = 'vault-1'

function version(n: number, overrides: Record<string, unknown> = {}) {
  return {
    version: n,
    savedAt: 1_700_000_000_000 + n * 1_000,
    author: 'Ag Lok',
    fingerprint: `fp-${n}`,
    bytes: 64,
    iv: `iv-${n}`,
    ciphertext: `ct-${n}`,
    wrappedKeyIv: `wkiv-${n}`,
    wrappedKey: `wk-${n}`,
    ...overrides,
  }
}

const sync = (itemId: string, versions: unknown[], limit?: number) =>
  prototypeExemplarRouteJson('POST', '/vault/history/sync', {
    workspaceId: WS,
    vaultId: VAULT,
    itemId,
    versions,
    limit,
  })

const list = (itemId: string, limit?: number) =>
  prototypeExemplarRouteJson(
    'GET',
    `/vault/history?workspaceId=${WS}&vaultId=${VAULT}&itemId=${itemId}${
      limit === undefined ? '' : `&limit=${limit}`
    }`,
  )

describe('GET /vault/history', () => {
  it('lists metadata only, newest first, with the count in force', async () => {
    await sync('headless-list', [version(1), version(2)])
    const { status, data } = await list('headless-list')
    expect(status).toBe(200)
    expect(data).toMatchObject({ count: 2, carriesContent: false })
    const entries = data.entries as Array<Record<string, unknown>>
    expect(entries.map((entry) => entry.version)).toEqual([2, 1])
    expect(Object.keys(entries[0]!).sort()).toEqual(
      ['author', 'pinned', 'savedAt', 'sizeBand', 'version'].sort(),
    )
  })

  it('clamps a count it was handed and names the range', async () => {
    const { data } = await list('headless-list', 500)
    expect(data).toMatchObject({
      limit: MAX_VERSIONS_PER_ITEM,
      limitRefusal: 'out-of-range',
      limitParams: { min: MIN_VERSIONS_PER_ITEM, max: MAX_VERSIONS_PER_ITEM },
    })
  })
})

describe('POST /vault/history/sync', () => {
  it('is idempotent and applies the count it was given', async () => {
    const first = await sync(
      'headless-count',
      Array.from({ length: 15 }, (_, i) => version(i + 1)),
      10,
    )
    expect(first.status).toBe(200)
    expect(first.data).toMatchObject({ imported: Array.from({ length: 15 }, (_, i) => i + 1) })
    // 15 sent, 10 kept: the newest ten survive.
    expect(first.data).toMatchObject({ count: 10, limit: 10 })
    const retry = await sync('headless-count', [version(15)], 10)
    expect(retry.data).toMatchObject({ imported: [], skipped: [15], count: 10 })
  })
})

describe('POST /vault/history/pin', () => {
  it('refuses the pin past the limit with the sentence key and the number', async () => {
    await sync(
      'headless-pin',
      Array.from({ length: PINNED_VERSIONS_LIMIT + 1 }, (_, i) => version(i + 1)),
    )
    for (let n = 1; n <= PINNED_VERSIONS_LIMIT; n += 1) {
      const pinned = await prototypeExemplarRouteJson('POST', '/vault/history/pin', {
        workspaceId: WS,
        vaultId: VAULT,
        itemId: 'headless-pin',
        version: n,
        pinned: true,
      })
      expect(pinned.data).toMatchObject({ pinned: true, refusal: null })
    }
    const refused = await prototypeExemplarRouteJson('POST', '/vault/history/pin', {
      workspaceId: WS,
      vaultId: VAULT,
      itemId: 'headless-pin',
      version: PINNED_VERSIONS_LIMIT + 1,
      pinned: true,
    })
    expect(refused.status).toBe(200)
    expect(refused.data).toMatchObject({
      pinned: false,
      refusal: 'pin-limit',
      key: 'vaultitems.history.pinLimit',
      params: { max: PINNED_VERSIONS_LIMIT },
    })
  })
})

describe('GET /vault/history/body', () => {
  it('serves the sealed row by version and 404s one that is not there', async () => {
    const found = await prototypeExemplarRouteJson(
      'GET',
      `/vault/history/body?workspaceId=${WS}&vaultId=${VAULT}&itemId=headless-list&version=1`,
    )
    expect(found.status).toBe(200)
    expect(found.data).toMatchObject({
      version: 1,
      sealed: { iv: 'iv-1', ciphertext: 'ct-1', wrappedKey: { iv: 'wkiv-1', wrapped: 'wk-1' } },
    })
    const missing = await prototypeExemplarRouteJson(
      'GET',
      `/vault/history/body?workspaceId=${WS}&vaultId=${VAULT}&itemId=headless-list&version=99`,
    )
    expect(missing.status).toBe(404)
  })
})

describe('POST /vault/history/delete', () => {
  it('takes every version of the item and answers how many went', async () => {
    const gone = await prototypeExemplarRouteJson('POST', '/vault/history/delete', {
      workspaceId: WS,
      vaultId: VAULT,
      itemId: 'headless-list',
    })
    expect(gone.data).toMatchObject({ deleted: 2 })
    const after = await list('headless-list')
    expect(after.data).toMatchObject({ count: 0 })
  })
})
