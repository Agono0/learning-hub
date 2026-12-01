import { describe, expect, it } from 'vitest'
import {
  DISPLAY_NAME_MAX,
  checkDisplayName,
  generatedMark,
  workspaceIdentity,
} from '../src/workspace/identity'

describe('display name (WIC-001)', () => {
  it('accepts any script and trims and collapses spaces', () => {
    expect(checkDisplayName('  مساحة   العمل ')).toEqual({ ok: true, name: 'مساحة العمل' })
    expect(checkDisplayName('研究チーム')).toEqual({ ok: true, name: '研究チーム' })
  })
  it('refuses empty, control, forced-direction and over-long names', () => {
    expect(checkDisplayName('   ').ok).toBe(false)
    expect(checkDisplayName('a\u0000b').ok).toBe(false)
    expect(checkDisplayName('ab\u202Ecd').ok).toBe(false)
    expect(checkDisplayName('x'.repeat(DISPLAY_NAME_MAX)).ok).toBe(true)
    expect(checkDisplayName('x'.repeat(DISPLAY_NAME_MAX + 1)).ok).toBe(false)
    expect(checkDisplayName(42).ok).toBe(false)
  })
})

describe('generated mark (WIC-001 rule 4)', () => {
  it('uses the first letters of the first two words, upper-cased', () => {
    expect(generatedMark('acme learning lab')).toEqual({ text: 'AL', dir: 'ltr' })
    expect(generatedMark('Acme')).toEqual({ text: 'A', dir: 'ltr' })
  })
  it('follows the name script and direction', () => {
    expect(generatedMark('مساحة العمل')).toEqual({ text: 'مع', dir: 'rtl' })
  })
  it('skips leading punctuation and never returns an empty mark', () => {
    expect(generatedMark('(the) lab').text).toBe('TL')
    expect(generatedMark('***').text).toBe('\u2022')
  })
})

describe('identity (WIC-001 rule 2)', () => {
  it('keeps name and slug as separate fields with no icon', () => {
    expect(workspaceIdentity({ name: 'Acme Lab', slug: 'acme' })).toEqual({
      displayName: 'Acme Lab',
      slug: 'acme',
      iconId: null,
      mark: { text: 'AL', dir: 'ltr' },
    })
  })
})
