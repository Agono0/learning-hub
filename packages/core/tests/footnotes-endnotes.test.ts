import { describe, expect, it } from 'vitest'
import {
  endnoteLinks,
  missingMarkerNotice,
  numeralsLabel,
  returnTo,
  type Marker,
} from '../src/footnotes/endnotes'

const MARKERS: Marker[] = [
  { id: 'm1', label: '1', chapterId: 'ch1', offset: 40 },
  { id: 'm2', label: '٢', chapterId: 'ch2', offset: 90 },
]

describe('two way links (FTR-002 rules 1 and 2)', () => {
  it('pairs each note with its marker and returns the marker position', () => {
    const links = endnoteLinks(
      [
        { id: 'n1', label: '1', text: 'first' },
        { id: 'n2', label: '٢', text: 'second' },
      ],
      MARKERS,
    )
    expect(links.map((link) => link.markerId)).toEqual(['m1', 'm2'])
    expect(returnTo(links[1]!, MARKERS)).toEqual({ chapterId: 'ch2', offset: 90 })
  })

  it('keeps a note whose marker is gone, marked and counted', () => {
    const links = endnoteLinks([{ id: 'n3', label: '9', text: 'orphan' }], MARKERS)
    expect(links[0]!.broken).toBe(true)
    expect(returnTo(links[0]!, MARKERS)).toBeNull()
    expect(missingMarkerNotice(links)).toEqual({ key: 'l6.footnotes.missing', count: 1 })
    expect(
      missingMarkerNotice(endnoteLinks([{ id: 'n1', label: '1', text: 'x' }], MARKERS)),
    ).toBeNull()
  })
})

describe('numbering is the book own (FTR-002 rules 3 and 5)', () => {
  it('keeps the printed label unless the reader asks for another numeral style', () => {
    expect(numeralsLabel('٢')).toBe('٢')
    expect(numeralsLabel('٢', 'western')).toBe('2')
    expect(numeralsLabel('2', 'arabicIndic')).toBe('٢')
    expect(numeralsLabel('4a', 'western')).toBe('4a')
  })
})
