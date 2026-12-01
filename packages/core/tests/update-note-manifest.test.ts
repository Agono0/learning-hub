/**
 * The update note inside a published manifest (spec 10.112 UPN-001): a version may carry one, a
 * manifest written before notes existed still parses, and the note is bounded like the wire body.
 */
import { describe, expect, it } from 'vitest'
import { ChannelManifestSchema, ChannelVersionSchema } from '../src/share-channels/engine'

const version = {
  version: 1,
  publishedAt: '2026-12-01T00:00:00.000Z',
  checksum: 'abcd',
  items: [],
}

describe('a manifest version and its update note', () => {
  it('parses without a note, so older manifests keep working (UPN-001.2)', () => {
    expect(ChannelVersionSchema.parse(version).updateNote).toBeUndefined()
  })

  it('carries the note when the publisher wrote one (UPN-001.1)', () => {
    const parsed = ChannelVersionSchema.parse({ ...version, updateNote: 'fixed two answers' })
    expect(parsed.updateNote).toBe('fixed two answers')
  })

  it('refuses a note past the cap', () => {
    expect(() => ChannelVersionSchema.parse({ ...version, updateNote: 'x'.repeat(200) })).toThrow()
  })

  it('keeps a whole manifest valid with a note on its newest version', () => {
    const manifest = {
      v: 2 as const,
      schema: 'lh-share/v2' as const,
      channelId: 'chan-1',
      type: 'deck' as const,
      title: 'Biology',
      authorHandle: 'teach',
      visibility: 'link' as const,
      createdAt: '2026-11-01T00:00:00.000Z',
      currentVersion: 1,
      versions: [{ ...version, updateNote: 'first release' }],
    }
    expect(ChannelManifestSchema.parse(manifest).versions[0]!.updateNote).toBe('first release')
  })
})
