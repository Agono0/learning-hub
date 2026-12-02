import { describe, expect, it } from 'vitest'
import {
  EXCLUDED_BY_DESIGN,
  buildExportManifest,
  type BuildManifestInput,
} from '../src/export/manifest'

/**
 * The manifest's exclusion list is a promise to the person reading the archive: secrets are
 * absent because the file says so, not because nobody mentioned them (XAR-001 rule 5). No
 * test named `EXCLUDED_BY_DESIGN` before, so a later change could have emptied the list and
 * left every export silently quiet about what it left out.
 */

const input = (over: Partial<BuildManifestInput> = {}): BuildManifestInput => ({
  appVersion: '1.0.0',
  exportedAt: '2026-06-01T10:00:00Z',
  scope: { kind: 'workspace', workspaceId: 'w1' } as BuildManifestInput['scope'],
  requestedBy: 'member-1',
  tables: { notes: [{ id: 1 }, { id: 2 }], note_links: [] },
  ...over,
})

describe('the exclusions every export states (XAR-001 rule 5)', () => {
  it('names each excluded type once, with a reason a person can read', () => {
    const types = EXCLUDED_BY_DESIGN.map((e) => e.type)
    expect(new Set(types).size).toBe(types.length)
    for (const entry of EXCLUDED_BY_DESIGN) {
      expect(entry.reason.trim().length).toBeGreaterThan(0)
    }
  })

  it('calls secrets out by name rather than leaving them silently absent', () => {
    expect(EXCLUDED_BY_DESIGN.some((e) => e.type === 'secrets')).toBe(true)
  })

  it('carries every by-design exclusion even when the caller adds none', () => {
    const manifest = buildExportManifest(input())
    for (const entry of EXCLUDED_BY_DESIGN) {
      expect(manifest.excluded).toContainEqual(entry)
    }
  })

  it("appends the caller's own exclusions after the by-design ones, replacing none", () => {
    const extra = { type: 'scratch_pages' as never, reason: 'drafts the exporter marked private' }
    const manifest = buildExportManifest(input({ excluded: [extra] }))
    expect(manifest.excluded.length).toBe(EXCLUDED_BY_DESIGN.length + 1)
    expect(manifest.excluded.slice(0, EXCLUDED_BY_DESIGN.length)).toEqual([...EXCLUDED_BY_DESIGN])
    expect(manifest.excluded[manifest.excluded.length - 1]).toEqual(extra)
  })

  it('never lists an excluded type among the included ones', () => {
    const manifest = buildExportManifest(input())
    const includedTypes = manifest.included.map((e) => e.type)
    for (const entry of manifest.excluded) {
      expect(includedTypes).not.toContain(entry.type)
    }
  })

  it('counts the rows it is given, so a quiet omission would show up as a count of zero', () => {
    const manifest = buildExportManifest(input())
    const notes = manifest.included.find((e) => e.type === 'notes')
    expect(notes?.count).toBe(2)
  })
})
