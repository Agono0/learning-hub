import { describe, expect, it } from 'vitest'
import {
  ARCHIVE_CONFLICT_CHOICES,
  ARCHIVE_FORMAT,
  ARCHIVE_ITEM_CAP,
  ARCHIVE_MAX_BYTES,
  ARCHIVE_PASSPHRASE_MIN,
  ARCHIVE_REFUSAL_KEY,
  ARCHIVE_TITLE_MAX,
  ArchiveError,
  openVaultArchive,
  planArchiveImport,
  resolveArchiveImport,
  sealVaultArchive,
  validateArchiveItems,
  type ArchiveItem,
} from '../src/vault-items/sealed-archive'

/** Fast PBKDF2 cost for tests; production leaves the default. */
const FAST = { iterations: 10_000 }

function item(over: Partial<ArchiveItem> = {}): ArchiveItem {
  return {
    id: 'item-1',
    title: 'School portal',
    body: 'user: ahmed\npassword: hunter2 correct horse',
    updatedAt: 1_700_000_000_000,
    expiry: null,
    ...over,
  }
}

describe('archive items are validated before anything is sealed or written (ENC-036 rule 3)', () => {
  it('accepts a well formed item and trims the title', () => {
    const r = validateArchiveItems([item({ title: '  Bank  ' })])
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.items[0].title).toBe('Bank')
  })

  it('names the position and the field, never the value', () => {
    const secret = 'not-a-real-secret-value-9f2'
    const r = validateArchiveItems([item({ title: '', body: secret })])
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.problems).toEqual([{ index: 0, field: 'title', code: 'title_required' }])
      expect(JSON.stringify(r.problems)).not.toContain(secret)
    }
  })

  it('refuses a title past the editor bound', () => {
    const r = validateArchiveItems([item({ title: 'x'.repeat(ARCHIVE_TITLE_MAX + 1) })])
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.problems[0].code).toBe('title_too_long')
  })

  it('refuses a file that repeats an id, and says which earlier position it repeats', () => {
    const r = validateArchiveItems([item(), item({ title: 'Second' })])
    expect(r.ok).toBe(false)
    if (!r.ok)
      expect(r.problems).toEqual([{ index: 1, field: 'id', code: 'duplicate_id', position: 0 }])
  })

  it('refuses a bad expiry and a non numeric time', () => {
    const r = validateArchiveItems([
      item({ expiry: { kind: 'nonsense' } as never }),
      item({ id: 'item-2', updatedAt: Number.NaN }),
    ])
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.problems.map((p) => p.code)).toEqual(['expiry_bad', 'updated_at_bad'])
  })
})

describe('a sealed archive round trips (ENC-036 rules 1 and 2)', () => {
  it('carries the format and the version in the clear and every title inside the ciphertext', async () => {
    const file = await sealVaultArchive(
      [item({ title: 'Cairo exam portal' })],
      'correct horse battery',
      FAST,
    )
    const outer = JSON.parse(file) as Record<string, unknown>
    expect(outer.format).toBe(ARCHIVE_FORMAT)
    expect(outer.v).toBe(1)
    expect(outer.envelope).toBeTruthy()
    expect(file).not.toContain('Cairo exam portal')
    expect(file).not.toContain('hunter2')
  })

  it('opens with the passphrase and returns the same items', async () => {
    const items = [
      item(),
      item({ id: 'item-2', title: 'Recovery codes', expiry: { kind: 'after-first-open' } }),
    ]
    const file = await sealVaultArchive(items, 'correct horse battery', FAST)
    const opened = await openVaultArchive(file, 'correct horse battery')
    expect(opened.items).toEqual(items)
    expect(opened.exportedAt).toMatch(/^\d{4}-/)
  })

  it('refuses a short passphrase before it seals anything', async () => {
    await expect(
      sealVaultArchive([item()], 'x'.repeat(ARCHIVE_PASSPHRASE_MIN - 1), FAST),
    ).rejects.toMatchObject({
      code: 'passphrase_short',
    })
  })

  it('refuses an empty vault, so an empty file is never mistaken for a backup', async () => {
    await expect(sealVaultArchive([], 'correct horse battery', FAST)).rejects.toMatchObject({
      code: 'no_items',
    })
  })

  it('refuses more items than the vault cap', async () => {
    const many = Array.from({ length: ARCHIVE_ITEM_CAP + 1 }, (_, i) => item({ id: `i-${i}` }))
    await expect(sealVaultArchive(many, 'correct horse battery', FAST)).rejects.toMatchObject({
      code: 'too_many',
    })
  })
})

describe('one refusal covers a wrong passphrase and a tampered file (ENC-036 rule 5)', () => {
  it('gives the same code for a wrong passphrase', async () => {
    const file = await sealVaultArchive([item()], 'correct horse battery', FAST)
    await expect(openVaultArchive(file, 'wrong horse battery')).rejects.toMatchObject({
      code: 'refused',
    })
  })

  it('gives the same code for a changed byte, and the same sentence key', async () => {
    const file = await sealVaultArchive([item()], 'correct horse battery', FAST)
    const outer = JSON.parse(file) as { envelope: { ciphertext: string } }
    const bytes = outer.envelope.ciphertext
    outer.envelope.ciphertext = `${bytes.slice(0, 4)}${bytes[4] === 'A' ? 'B' : 'A'}${bytes.slice(5)}`
    await expect(
      openVaultArchive(JSON.stringify(outer), 'correct horse battery'),
    ).rejects.toMatchObject({
      code: 'refused',
    })
    expect(ARCHIVE_REFUSAL_KEY).toBe('vaultArchive.refused')
  })

  it('tells a file that is not an archive apart from a refusal', async () => {
    await expect(openVaultArchive('{"hello":true}', 'correct horse battery')).rejects.toMatchObject(
      {
        code: 'not_an_archive',
      },
    )
    await expect(
      openVaultArchive('not json at all', 'correct horse battery'),
    ).rejects.toMatchObject({
      code: 'not_an_archive',
    })
  })

  it('refuses a version this build cannot read', async () => {
    const file = await sealVaultArchive([item()], 'correct horse battery', FAST)
    const outer = JSON.parse(file) as { v: number }
    outer.v = 2
    await expect(
      openVaultArchive(JSON.stringify(outer), 'correct horse battery'),
    ).rejects.toMatchObject({
      code: 'unsupported_version',
    })
  })

  it('refuses a file above the size ceiling before parsing it', async () => {
    const huge = 'x'.repeat(ARCHIVE_MAX_BYTES + 1)
    await expect(openVaultArchive(huge, 'correct horse battery')).rejects.toBeInstanceOf(
      ArchiveError,
    )
  })

  it('keeps a payload that decrypts to something other than this format out of the items path', async () => {
    // A file sealed by this product for another purpose must not be read as a vault archive.
    const { encryptSyncPayload } = await import('../src/sync-crypto')
    const envelope = await encryptSyncPayload(
      JSON.stringify({ hello: 'world' }),
      'correct horse battery',
      {
        iterations: 10_000,
      },
    )
    const file = JSON.stringify({ format: ARCHIVE_FORMAT, v: 1, exportedAt: 'x', envelope })
    await expect(openVaultArchive(file, 'correct horse battery')).rejects.toMatchObject({
      code: 'not_an_archive',
    })
  })
})

describe('the import asks one question and writes nothing until it is answered (ENC-036 rule 4)', () => {
  const existing = ['item-1', 'item-9']
  const incoming = [item(), item({ id: 'item-2', title: 'New' })]

  it('reports what will be added and what collides, and asks once', () => {
    const plan = planArchiveImport({ existingIds: existing, incoming })
    expect(plan.counts).toEqual({ add: 1, replace: 1, keepBoth: 1, total: 2 })
    expect(plan.collisions.map((i) => i.id)).toEqual(['item-1'])
    expect(plan.question?.choices).toEqual(ARCHIVE_CONFLICT_CHOICES)
  })

  it('asks nothing when no id is already in the vault', () => {
    const plan = planArchiveImport({ existingIds: [], incoming })
    expect(plan.question).toBeNull()
  })

  it('refuses to resolve before the question is answered', () => {
    const plan = planArchiveImport({ existingIds: existing, incoming })
    expect(resolveArchiveImport(plan, null, () => 'x')).toMatchObject({
      ok: false,
      error: 'needs_choice',
    })
  })

  it('replace all rewrites the colliding row and adds the rest', () => {
    const plan = planArchiveImport({ existingIds: existing, incoming })
    const r = resolveArchiveImport(plan, 'replace_all', () => 'new')
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.writes.map((w) => w.op)).toEqual(['replace', 'add'])
      expect(r.counts).toMatchObject({ add: 1, replace: 1, keepBoth: 0, skipped: 0 })
    }
  })

  it('keep both gives the colliding item a fresh id and keeps every row', () => {
    const plan = planArchiveImport({ existingIds: existing, incoming })
    let n = 0
    const r = resolveArchiveImport(plan, 'keep_both', () => `fresh-${++n}`)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.writes.every((w) => w.op === 'add')).toBe(true)
      expect(r.writes.map((w) => w.item.id)).toContain('fresh-1')
      expect(r.counts).toMatchObject({ add: 1, keepBoth: 1, replace: 0 })
    }
  })

  it('cancel writes nothing and counts everything as skipped', () => {
    const plan = planArchiveImport({ existingIds: existing, incoming })
    const r = resolveArchiveImport(plan, 'cancel', () => 'new')
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.writes).toEqual([])
      expect(r.counts.skipped).toBe(2)
    }
  })

  it('keeps the file order so the preview and the write agree', () => {
    const plan = planArchiveImport({
      existingIds: ['b'],
      incoming: [item({ id: 'a' }), item({ id: 'b' }), item({ id: 'c' })],
    })
    const r = resolveArchiveImport(plan, 'replace_all', () => 'new')
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.writes.map((w) => w.item.id)).toEqual(['a', 'b', 'c'])
  })

  it('refuses the whole import when it would pass the cap, rather than importing part of it', () => {
    const plan = planArchiveImport({
      existingIds: ['a', 'b'],
      incoming: [item({ id: 'c' })],
      cap: 2,
    })
    expect(plan.capExceeded).toBe(true)
    expect(resolveArchiveImport(plan, 'keep_both', () => 'new')).toMatchObject({
      ok: false,
      error: 'cap_exceeded',
      cap: 2,
    })
  })

  it('a replace inside the cap still writes when the vault is at the cap', () => {
    const plan = planArchiveImport({ existingIds: ['item-1'], incoming: [item()], cap: 1 })
    const r = resolveArchiveImport(plan, 'replace_all', () => 'new')
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.writes).toHaveLength(1)
  })

  it('an invalid archive plans no writes', () => {
    const plan = planArchiveImport({ existingIds: [], incoming: [item({ title: '' })] })
    expect(plan.problems).toHaveLength(1)
    expect(resolveArchiveImport(plan, null, () => 'x')).toMatchObject({
      ok: false,
      error: 'invalid_items',
    })
  })
})

describe('the archive is not a way around the item rules', () => {
  it('an item past the body bound never reaches the file', async () => {
    await expect(
      sealVaultArchive([item({ body: 'x'.repeat(20_001) })], 'correct horse battery', FAST),
    ).rejects.toMatchObject({ code: 'invalid_items' })
  })

  it('a sealed file opened twice gives two independent item arrays', async () => {
    const file = await sealVaultArchive([item()], 'correct horse battery', FAST)
    const a = await openVaultArchive(file, 'correct horse battery')
    const b = await openVaultArchive(file, 'correct horse battery')
    expect(a.items).toEqual(b.items)
    expect(a.items).not.toBe(b.items)
  })
})
