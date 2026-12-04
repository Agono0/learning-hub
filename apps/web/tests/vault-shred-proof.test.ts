/**
 * The check behind the proof of erasure (spec 27, ENC-1210). A record verifies only while the fields
 * it stored are the fields its digest covers and the row before it is the row it links to, so these
 * tests edit a stored record and expect the check to say so rather than pass it.
 */
import { expect, it } from 'vitest'
import {
  SHRED_GENESIS,
  parseShredSteps,
  shredRecordDigest,
  shortDigest,
  verifyShredChain,
  type ShredChainRow,
  type ShredRecordFields,
} from '@/lib/vault-shred-proof'

const fields = (over: Partial<ShredRecordFields> = {}): ShredRecordFields => ({
  scope: 'vault_reset',
  at: '2026-12-01T10:00:00.000Z',
  result: 'done',
  failedStep: null,
  vaultId: null,
  vaultName: 'Notes',
  steps: [
    { kind: 'key', name: 'vault-key-records-all', rows: 2 },
    { kind: 'ciphertext', name: 'server-ciphertext', rows: 3 },
  ],
  ...over,
})

/** A chain of rows with real digests, the way the route writes them. */
function chain(entries: ShredRecordFields[]): ShredChainRow[] {
  let previous: string | null = null
  return entries.map((entry, index) => {
    const digest = shredRecordDigest(entry, previous)
    const row: ShredChainRow = {
      id: index + 1,
      fields: entry,
      digest,
      prevDigest: previous ?? SHRED_GENESIS,
    }
    previous = digest
    return row
  })
}

it('verifies a chain it wrote itself and counts every row it checked', () => {
  const rows = chain([fields(), fields({ scope: 'device_wipe' })])
  expect(verifyShredChain(rows)).toEqual({ valid: true, checked: 2, brokenAt: null, unproven: 0 })
})

it('reports the row whose fields were changed after the digest was taken', () => {
  const rows = chain([fields(), fields({ scope: 'device_wipe' })])
  rows[1]!.fields = { ...rows[1]!.fields, at: '2020-01-01T00:00:00.000Z' }
  expect(verifyShredChain(rows)).toMatchObject({ valid: false, brokenAt: 2, checked: 1 })
})

it('reports a row whose step counts were rewritten', () => {
  const rows = chain([fields()])
  rows[0]!.fields = {
    ...rows[0]!.fields,
    steps: [{ kind: 'key', name: 'vault-key-records-all', rows: 0 }],
  }
  expect(verifyShredChain(rows)).toMatchObject({ valid: false, brokenAt: 1 })
})

it('reports a row that does not link to the one before it', () => {
  const rows = chain([fields(), fields({ scope: 'device_wipe' })])
  rows[1]!.prevDigest = SHRED_GENESIS
  expect(verifyShredChain(rows)).toMatchObject({ valid: false, brokenAt: 2 })
})

it('counts rows written before the columns existed as unproven, not as broken', () => {
  const rows = chain([fields()])
  const legacy: ShredChainRow = {
    id: 0,
    fields: fields({ scope: 'account_delete' }),
    digest: null,
    prevDigest: null,
  }
  expect(verifyShredChain([legacy, ...rows])).toEqual({
    valid: true,
    checked: 1,
    brokenAt: null,
    unproven: 1,
  })
})

it('keeps the digest stable across field order and shortens it for the line on screen', () => {
  const one = shredRecordDigest(fields(), null)
  expect(one).toBe(shredRecordDigest({ ...fields() }, null))
  expect(one).toMatch(/^[0-9a-f]{64}$/)
  expect(shredRecordDigest(fields(), SHRED_GENESIS)).toBe(one)
  expect(shortDigest(one)).toBe(one.slice(0, 12))
  expect(shortDigest(null)).toBeNull()
})

it('reads a stored steps column and ignores anything malformed', () => {
  expect(parseShredSteps(null)).toEqual([])
  expect(parseShredSteps('not json')).toEqual([])
  expect(parseShredSteps('{"kind":"key"}')).toEqual([])
  expect(parseShredSteps('[{"kind":"key","name":"k","rows":1},{"kind":"nope"}]')).toEqual([
    { kind: 'key', name: 'k', rows: 1 },
  ])
})
