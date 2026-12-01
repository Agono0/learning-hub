/**
 * A card's content history (spec 10.106 CVH-001): an edit that changes nothing records nothing, a
 * real edit does, and the list keeps only the newest cap.
 */
import { describe, expect, it } from 'vitest'
import {
  VERSION_CAP,
  contentChanged,
  trimVersions,
  versionSourceKey,
} from '../src/cards/versions'

describe('contentChanged', () => {
  it('is false when the save leaves the words and the format alone', () => {
    expect(
      contentChanged(
        { content: { basic: { front: 'q', back: 'a' } }, type: 'basic' },
        { content: { basic: { front: 'q', back: 'a' } }, type: 'basic' },
      ),
    ).toBe(false)
  })

  it('is true when the words or the format change', () => {
    expect(
      contentChanged(
        { content: { basic: { front: 'q', back: 'a' } }, type: 'basic' },
        { content: { basic: { front: 'q', back: 'b' } }, type: 'basic' },
      ),
    ).toBe(true)
    expect(
      contentChanged(
        { content: { basic: { front: 'q', back: 'a' } }, type: 'basic' },
        { content: { basic: { front: 'q', back: 'a' } }, type: 'cloze' },
      ),
    ).toBe(true)
  })
})

describe('trimVersions', () => {
  const versions = Array.from({ length: VERSION_CAP + 5 }, (_, i) => ({
    id: i + 1,
    createdAt: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(),
  }))

  it('keeps the newest cap and drops the oldest', () => {
    const kept = trimVersions(versions)
    expect(kept).toHaveLength(VERSION_CAP)
    expect(kept[0]!.id).toBe(versions[versions.length - 1]!.id)
    expect(kept.map((v) => v.id)).not.toContain(1)
  })

  it('leaves a short list alone', () => {
    expect(trimVersions(versions.slice(0, 3))).toHaveLength(3)
  })
})

describe('versionSourceKey', () => {
  it('names each source so the view can localise it', () => {
    expect(versionSourceKey('bulk')).toBe('l11b.versions.source.bulk')
    expect(versionSourceKey('restore')).toBe('l11b.versions.source.restore')
  })
})
