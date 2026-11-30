import { describe, expect, it } from 'vitest'
import {
  DEFAULT_LINK_TYPE,
  INVERSE_LABEL,
  LINK_TYPES,
  MAX_LINK_CONTEXT,
  clampLinkContext,
  countLinkTypes,
  inverseLabelKey,
  linkAnnotationKey,
  linkContextLength,
  normalizeLinkContext,
  parseLinkType,
  relatedLinkCount,
  typeLabelKey,
} from '../src/pages/link-types'

describe('link types', () => {
  it('accepts the six types and refuses anything else', () => {
    expect(LINK_TYPES).toHaveLength(6)
    for (const type of LINK_TYPES) expect(parseLinkType(type)).toBe(type)
    expect(parseLinkType('causes')).toBeNull()
    expect(parseLinkType('')).toBeNull()
    expect(parseLinkType(null)).toBeNull()
    expect(parseLinkType(7)).toBeNull()
  })

  it('defaults to related, so a quick link never waits for a choice', () => {
    expect(DEFAULT_LINK_TYPE).toBe('related')
    expect(parseLinkType(undefined) ?? DEFAULT_LINK_TYPE).toBe('related')
  })

  it('gives the target side the inverse word, never the source word', () => {
    for (const type of LINK_TYPES) {
      const inverse = INVERSE_LABEL[type]
      expect(inverseLabelKey(type)).toBe(`links.type.inverse.${inverse}`)
      // related is the one symmetric type; every directional type reads differently backwards.
      if (type !== 'related') expect(inverse).not.toBe(type)
    }
    expect(INVERSE_LABEL.related).toBe('related')
    expect(INVERSE_LABEL.supports).toBe('supportedBy')
    expect(INVERSE_LABEL['parent-of']).toBe('childOf')
    expect(typeLabelKey('supports')).toBe('links.type.supports')
  })

  it('counts each type and keeps untyped links apart', () => {
    const counts = countLinkTypes([
      { type: 'supports' },
      { type: 'supports' },
      { type: 'prereq' },
      { type: null },
      {},
    ])
    expect(counts.supports).toBe(2)
    expect(counts.prereq).toBe(1)
    expect(counts.untyped).toBe(2)
    expect(counts.contradicts).toBe(0)
  })

  it('keeps a prerequisite out of the related count', () => {
    const links = [{ type: 'prereq' }, { type: 'related' }, {}, { type: 'supports' }]
    expect(relatedLinkCount(links)).toBe(2)
  })

  it('caps context on a grapheme boundary, not a code unit', () => {
    const long = 'ا'.repeat(MAX_LINK_CONTEXT + 20)
    expect(linkContextLength(long)).toBe(MAX_LINK_CONTEXT + 20)
    expect(linkContextLength(clampLinkContext(long))).toBe(MAX_LINK_CONTEXT)
    // a family emoji is one cluster but several code units
    const emoji = '👩‍👩‍👧'
    expect(linkContextLength(emoji)).toBe(1)
    const exact = 'ن'.repeat(MAX_LINK_CONTEXT)
    expect(clampLinkContext(exact)).toBe(exact)
  })

  it('treats a blank line as no context and trims the rest', () => {
    expect(normalizeLinkContext('   ')).toBeNull()
    expect(normalizeLinkContext(null)).toBeNull()
    expect(normalizeLinkContext(' because the proof needs it ')).toBe('because the proof needs it')
  })

  it('identifies a link by where it was written, so a rebuild keeps the annotation', () => {
    expect(linkAnnotationKey('block-1', 0)).toBe('block-1:0')
    expect(linkAnnotationKey('block-1', 0)).not.toBe(linkAnnotationKey('block-1', 1))
  })
})
