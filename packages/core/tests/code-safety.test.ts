/**
 * QRS-008 fixtures: a table of scanned payload to the kind it must be classified as, plus the
 * barcode note, contact text and history preview rules (QRS-004, QRS-005, QRS-006).
 */
import { describe, expect, it } from 'vitest'
import {
  barcodeNote,
  classifyScan,
  contactAsText,
  scanHistoryPreview,
  type ScanKind,
} from '../src/capture'

const FIXTURES: ReadonlyArray<readonly [string, string, ScanKind]> = [
  ['https link', 'https://example.com/path?q=1', 'url'],
  ['http link', 'http://example.com', 'url'],
  ['shortener link', 'https://bit.ly/abc', 'url'],
  ['ip host link', 'http://192.168.0.1/admin', 'url'],
  ['javascript scheme', 'javascript:alert(1)', 'blocked'],
  ['data scheme', 'data:text/html;base64,PHNjcmlwdD4=', 'blocked'],
  ['file scheme', 'file:///etc/passwd', 'blocked'],
  ['wifi', 'WIFI:T:WPA;S:Cafe;P:secret123;;', 'wifi'],
  ['wifi without a name', 'WIFI:T:WPA;P:secret123;;', 'text'],
  ['vcard', 'BEGIN:VCARD\nVERSION:3.0\nFN:Sam Lee\nTEL:+1555\nEND:VCARD', 'contact'],
  ['mecard', 'MECARD:N:Lee,Sam;TEL:+1555;;', 'contact'],
  ['isbn-13 with dashes', '978-0-306-40615-7', 'isbn'],
  ['isbn-10', '0-306-40615-2', 'isbn'],
  ['isbn-10 with X', '080442957X', 'isbn'],
  ['ean-13', '4006381333931', 'ean'],
  ['bad check digit', '4006381333932', 'text'],
  ['plain text', 'hello there', 'text'],
  ['email', 'mailto:a@b.co', 'text'],
  ['empty-ish digits', '12345', 'text'],
]

describe('scan fixtures (QRS-008)', () => {
  it.each(FIXTURES)('%s', (_name, payload, kind) => {
    expect(classifyScan(payload).kind).toBe(kind)
  })
})

describe('barcode notes (QRS-005)', () => {
  it('titles a product barcode with the code and offers no lookup', () => {
    const note = barcodeNote(classifyScan('4006381333931'))
    expect(note).toMatchObject({ title: '4006381333931', lookupUrl: null })
  })
  it('titles an ISBN with the code and offers a lookup link only as an address', () => {
    const note = barcodeNote(classifyScan('978-0-306-40615-7'))
    expect(note?.title).toBe('9780306406157')
    expect(note?.lookupUrl).toBe('https://openlibrary.org/isbn/9780306406157')
  })
  it('gives nothing for other kinds', () => {
    expect(barcodeNote(classifyScan('hello'))).toBeNull()
  })
})

describe('contact text (QRS-004)', () => {
  it('returns the card as unparsed text', () => {
    const r = contactAsText(classifyScan('BEGIN:VCARD\nFN:Sam\nEND:VCARD'))
    expect(r).toEqual({ text: 'BEGIN:VCARD\nFN:Sam\nEND:VCARD', parsed: false })
  })
  it('is null for a non-contact', () => {
    expect(contactAsText(classifyScan('https://example.com'))).toBeNull()
  })
})

describe('history preview (QRS-006)', () => {
  it('keeps no password, no card text and nothing for a blocked payload', () => {
    expect(scanHistoryPreview(classifyScan('WIFI:T:WPA;S:Cafe;P:secret123;;'))).toBe('Cafe')
    expect(scanHistoryPreview(classifyScan('BEGIN:VCARD\nFN:Sam\nEND:VCARD'))).toBe('')
    expect(scanHistoryPreview(classifyScan('javascript:alert(1)'))).toBe('')
  })
  it('cuts long text', () => {
    expect(scanHistoryPreview(classifyScan('a'.repeat(500)))).toHaveLength(200)
  })
})
