/**
 * Backup manifest (spec 27 ENC-056): the four fields, a checksum that excludes itself, mismatch and
 * truncation detection with both values named, count checks, legacy files, and key-order invariance.
 */
import { describe, expect, it } from 'vitest'
import {
  INTEGRITY_OK_TEXT,
  countTables,
  manifestChecksum,
  verifyBackupManifest,
  withManifest,
} from '../src/backup-manifest'

const doc = () => ({
  version: 1,
  exportedAt: '2026-12-01T10:00:00.000Z',
  tables: {
    notes: [
      { id: 1, title: 'a' },
      { id: 2, title: 'ب' },
    ],
    cards: [{ id: 1, front: 'x' }],
    empty: [],
  },
})

describe('withManifest', () => {
  it('adds the four fields and does not change the input', () => {
    const d = doc()
    const out = withManifest(d, { schemaVersion: 7 })
    expect(Object.keys(out.manifest).sort()).toEqual([
      'checksum',
      'createdAt',
      'schemaVersion',
      'tableCounts',
    ])
    expect(out.manifest.schemaVersion).toBe(7)
    expect(out.manifest.createdAt).toBe(d.exportedAt)
    expect(out.manifest.tableCounts).toEqual({ cards: 1, empty: 0, notes: 2 })
    expect(out.manifest.checksum).toMatch(/^[0-9a-f]{64}$/)
    expect((d as Record<string, unknown>).manifest).toBeUndefined()
  })

  it('replaces an old manifest instead of nesting it', () => {
    const once = withManifest(doc(), { schemaVersion: 1 })
    const twice = withManifest(once, { schemaVersion: 1 })
    expect(twice.manifest.checksum).toBe(once.manifest.checksum)
  })
})

describe('checksum', () => {
  it('excludes only manifest.checksum, so the other manifest fields are covered', () => {
    const out = withManifest(doc(), { schemaVersion: 1 })
    expect(manifestChecksum(out)).toBe(out.manifest.checksum)
    const bumped = { ...out, manifest: { ...out.manifest, schemaVersion: 2 } }
    expect(manifestChecksum(bumped)).not.toBe(out.manifest.checksum)
  })

  it('does not depend on key order', () => {
    const a = withManifest(doc(), { schemaVersion: 1 })
    const reordered = {
      tables: {
        empty: [],
        cards: [{ front: 'x', id: 1 }],
        notes: [
          { title: 'a', id: 1 },
          { title: 'ب', id: 2 },
        ],
      },
      exportedAt: a.exportedAt,
      version: 1,
      manifest: {
        checksum: a.manifest.checksum,
        tableCounts: { notes: 2, cards: 1, empty: 0 },
        createdAt: a.manifest.createdAt,
        schemaVersion: 1,
      },
    }
    expect(verifyBackupManifest(reordered)).toMatchObject({ ok: true, kind: 'manifest' })
  })
})

describe('verifyBackupManifest', () => {
  it('passes a clean document', () => {
    const out = withManifest(doc(), { schemaVersion: 1 })
    const r = verifyBackupManifest(JSON.parse(JSON.stringify(out)))
    expect(r).toMatchObject({ ok: true, kind: 'manifest' })
    expect(INTEGRITY_OK_TEXT).not.toMatch(/sign/i)
  })

  it('refuses an edited row with both checksum values', () => {
    const out = withManifest(doc(), { schemaVersion: 1 })
    const edited = JSON.parse(JSON.stringify(out))
    edited.tables.notes[0].title = 'changed'
    const r = verifyBackupManifest(edited)
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.code).toBe('checksum_mismatch')
      expect(r.expected).toBe(out.manifest.checksum)
      expect(r.actual).toMatch(/^[0-9a-f]{64}$/)
      expect(r.actual).not.toBe(r.expected)
    }
  })

  it('refuses a truncated table list', () => {
    const out = withManifest(doc(), { schemaVersion: 1 })
    const cut = JSON.parse(JSON.stringify(out))
    cut.tables.notes.pop()
    expect(verifyBackupManifest(cut)).toMatchObject({ ok: false, code: 'checksum_mismatch' })
  })

  it('names the tables whose counts disagree when the checksum was re-stamped', () => {
    const out = withManifest(doc(), { schemaVersion: 1 })
    const forged = JSON.parse(JSON.stringify(out))
    forged.manifest.tableCounts.notes = 5
    forged.manifest.checksum = manifestChecksum(forged)
    expect(verifyBackupManifest(forged)).toEqual({
      ok: false,
      code: 'count_mismatch',
      tables: ['notes'],
    })
  })

  it('refuses a document with no manifest that is not a legacy export', () => {
    expect(verifyBackupManifest({ hello: 'world' })).toEqual({ ok: false, code: 'not_a_backup' })
    expect(verifyBackupManifest(null)).toEqual({ ok: false, code: 'not_a_backup' })
    expect(verifyBackupManifest([1, 2])).toEqual({ ok: false, code: 'not_a_backup' })
    expect(verifyBackupManifest('text')).toEqual({ ok: false, code: 'not_a_backup' })
  })

  it('accepts a legacy export as legacy, never as verified', () => {
    expect(verifyBackupManifest(doc())).toEqual({ ok: true, kind: 'legacy' })
  })

  it('refuses a malformed manifest', () => {
    const bad = [
      { ...doc(), manifest: 'x' },
      {
        ...doc(),
        manifest: { schemaVersion: 0, createdAt: 'a', tableCounts: {}, checksum: 'a'.repeat(64) },
      },
      {
        ...doc(),
        manifest: { schemaVersion: 1, createdAt: 'a', tableCounts: {}, checksum: 'ABC' },
      },
      {
        ...doc(),
        manifest: {
          schemaVersion: 1,
          createdAt: 'a',
          tableCounts: { t: -1 },
          checksum: 'a'.repeat(64),
        },
      },
      {
        ...doc(),
        manifest: { schemaVersion: 1, createdAt: '', tableCounts: {}, checksum: 'a'.repeat(64) },
      },
    ]
    for (const b of bad)
      expect(verifyBackupManifest(b)).toEqual({ ok: false, code: 'manifest_invalid' })
  })

  it('countTables counts rows per table in sorted order', () => {
    expect(Object.keys(countTables(doc().tables))).toEqual(['cards', 'empty', 'notes'])
  })
})
