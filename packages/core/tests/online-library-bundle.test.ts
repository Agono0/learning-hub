/** Moving a workspace library between workspaces (MKT-505). */
import { describe, expect, it } from 'vitest'
import {
  BUNDLE_MAX_BYTES,
  BUNDLE_MAX_ITEMS,
  importBundle,
  importItem,
  validateBundle,
  type BundleEntry,
  type BundleManifest,
} from '../src/online/library-bundle'

const entry: BundleEntry = {
  originId: 'calm-exams',
  originWorkspace: 'ws-1',
  name: 'Calm for exams',
  version: 2,
  license: 'CC-BY-4.0',
  authorHandle: '@ahmed',
  bytes: 4_000,
}

const manifest: BundleManifest = { version: 1, entries: [entry], totalBytes: 4_000 }

describe('bundle caps', () => {
  it('passes a small bundle', () => {
    expect(validateBundle(manifest)).toEqual([])
  })

  it('refuses more than five hundred items', () => {
    const many = Array.from({ length: BUNDLE_MAX_ITEMS + 1 }, () => entry)
    expect(validateBundle({ ...manifest, entries: many })).toContain('too_many_items')
  })

  it('refuses a bundle over fifty megabytes', () => {
    expect(validateBundle({ ...manifest, totalBytes: BUNDLE_MAX_BYTES + 1 })).toContain('too_large')
  })
})

describe('importing one item', () => {
  it('gives a new local id and keeps the origin for credit', () => {
    expect(importItem(entry, 'local-1', true)).toEqual({
      ok: true,
      item: {
        localId: 'local-1',
        originId: 'calm-exams',
        originWorkspace: 'ws-1',
        license: 'CC-BY-4.0',
        creditHandle: '@ahmed',
        version: 2,
      },
    })
  })

  it('blocks an item whose licence forbids reuse and reports it', () => {
    expect(importItem({ ...entry, license: 'ARR' }, 'local-1', true)).toEqual({
      ok: false,
      originId: 'calm-exams',
      reason: 'license_blocks_reuse',
    })
  })

  it('reports an invalid item without stopping the others', () => {
    const outcome = importBundle(
      [entry, { ...entry, originId: 'quiet', license: 'ARR' }, { ...entry, originId: 'bad' }],
      (_entry, index) => `local-${index}`,
      (candidate) => candidate.originId !== 'bad',
    )
    expect(outcome.imported).toBe(1)
    expect(outcome.failed).toBe(2)
    expect(
      outcome.results.map((result) => (result.ok ? result.item.originId : result.reason)),
    ).toEqual(['calm-exams', 'license_blocks_reuse', 'invalid'])
  })

  it('activates nothing and never changes the workspace default', () => {
    const outcome = importBundle(
      [entry],
      () => 'local-1',
      () => true,
    )
    expect(outcome.activated).toBe(false)
    expect(outcome.changedDefault).toBe(false)
  })
})
