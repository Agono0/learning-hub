/**
 * Callout kind metadata and the `> [!kind] Title` first-line grammar (PR-A, lane IDE).
 */
import { describe, expect, it } from 'vitest'
import {
  CALLOUT_KIND_META,
  CALLOUT_LABEL_KEYS,
  parseCalloutFirstLine,
} from '../src/blocks/callouts'
import { CALLOUT_KINDS } from '../src/blocks/specs'

describe('callout kind metadata', () => {
  it('covers every registered kind exactly once', () => {
    expect(Object.keys(CALLOUT_KIND_META).sort()).toEqual([...CALLOUT_KINDS].sort())
    expect(CALLOUT_LABEL_KEYS).toHaveLength(CALLOUT_KINDS.length)
  })

  it('points every kind at its own editor.render.callout.* key', () => {
    for (const kind of CALLOUT_KINDS) {
      expect(CALLOUT_KIND_META[kind].labelKey).toBe(`editor.render.callout.${kind}`)
    }
  })
})

describe('parseCalloutFirstLine', () => {
  it('reads a bare marker', () => {
    expect(parseCalloutFirstLine('[!note]')).toEqual({
      kind: 'note',
      rawKind: 'note',
      known: true,
      title: '',
    })
  })

  it('reads a marker with a custom title', () => {
    const p = parseCalloutFirstLine('[!warning] Read this first')
    expect(p).toEqual({
      kind: 'warning',
      rawKind: 'warning',
      known: true,
      title: 'Read this first',
    })
  })

  it('lowercases the kind and keeps an empty title when only spaces follow', () => {
    const p = parseCalloutFirstLine('[!TIP] ')
    expect(p?.kind).toBe('tip')
    expect(p?.title).toBe('')
  })

  it('keeps an Arabic title as-is', () => {
    const p = parseCalloutFirstLine('[!question] لماذا؟')
    expect(p?.title).toBe('لماذا؟')
  })

  it('falls back to note for an unknown kind but reports it', () => {
    const p = parseCalloutFirstLine('[!abstract] Summary')
    expect(p).toEqual({ kind: 'note', rawKind: 'abstract', known: false, title: 'Summary' })
  })

  it('returns null for a plain quote line and for a malformed marker', () => {
    expect(parseCalloutFirstLine('just a quote')).toBeNull()
    expect(parseCalloutFirstLine('[!]')).toBeNull()
    expect(parseCalloutFirstLine(' [!note]')).toBeNull()
  })
})
