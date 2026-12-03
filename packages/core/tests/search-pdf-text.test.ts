/**
 * The text layer of a PDF (COL-120): a real, hand-built file is read exactly, and a file this
 * module cannot read comes back with a named reason instead of guessed text.
 */
import { expect, it } from 'vitest'
import { strToU8, zlibSync } from 'fflate'
import { extractPdfText } from '../src/search/pdf-text'
import { extractAttachmentText, supportsAttachmentText } from '../src/search/attachment-text'

/** A one-page PDF whose content stream is `content`, optionally Flate-compressed. */
function pdf(
  content: string,
  opts: { flate?: boolean; extraObjects?: string; trailer?: string } = {},
): Uint8Array {
  const body = strToU8(content)
  const stream = opts.flate ? zlibSync(body) : body
  const filter = opts.flate ? ' /Filter /FlateDecode' : ''
  const head = strToU8(
    '%PDF-1.7\n1 0 obj\n<< /Type /Page /Contents 2 0 R >>\nendobj\n' + (opts.extraObjects ?? ''),
  )
  const open = strToU8(`2 0 obj\n<< /Length ${stream.length}${filter} >>\nstream\n`)
  const close = strToU8(
    `\nendstream\nendobj\n${opts.trailer ?? ''}trailer\n<< /Root 1 0 R >>\n%%EOF\n`,
  )
  const out = new Uint8Array(head.length + open.length + stream.length + close.length)
  out.set(head, 0)
  out.set(open, head.length)
  out.set(stream, head.length + open.length)
  out.set(close, head.length + open.length + stream.length)
  return out
}

it('reads the words a page shows with Tj and TJ', () => {
  const bytes = pdf('BT /F1 12 Tf 72 712 Td (Mitochondria are the powerhouse of the cell.) Tj ET')
  expect(extractPdfText(bytes)).toEqual({
    ok: true,
    text: 'Mitochondria are the powerhouse of the cell.',
  })
})

it('reads a Flate-compressed content stream and keeps line moves and kerned words', () => {
  const bytes = pdf(
    'BT /F1 12 Tf 14 TL 72 712 Td [(The Krebs) -250 (cycle)] TJ T* (ATP synthase) Tj ET',
    { flate: true },
  )
  const result = extractPdfText(bytes)
  expect(result.ok && result.text).toContain('The Krebs cycle')
  expect(result.ok && result.text).toContain('ATP synthase')
  // The line move is a newline, not a run of words on one line.
  expect(result.ok && result.text.split('\n').length).toBeGreaterThan(1)
})

it('undoes PDF string escapes and reads hex strings', () => {
  const bytes = pdf('BT /F1 12 Tf 72 712 Td (a\\(b\\) \\101 \\\\ c) Tj <4B72656273> Tj ET')
  const result = extractPdfText(bytes)
  expect(result.ok && result.text).toBe('a(b) A \\ cKrebs')
})

it('refuses a scan by name instead of inventing rows', () => {
  // A page that only draws an image: no text operators at all.
  const bytes = pdf('q 72 0 0 72 0 0 cm /Im1 Do Q', {
    extraObjects:
      '3 0 obj\n<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /Filter /DCTDecode /Length 4 >>\nstream\n\ufffd\ufffd\ufffd\ufffd\nendstream\nendobj\n',
  })
  expect(extractPdfText(bytes)).toEqual({ ok: false, reason: 'no-text-layer' })
})

it('names an encrypted file, a stream it cannot undo, and a file that is not a PDF', () => {
  const encrypted = pdf('BT (secret) Tj ET', { trailer: 'trailer\n<< /Encrypt 9 0 R >>\n' })
  expect(extractPdfText(encrypted)).toEqual({ ok: false, reason: 'encrypted' })

  const lzw = pdf('', {
    extraObjects: '3 0 obj\n<< /Filter /LZWDecode /Length 4 >>\nstream\nabcd\nendstream\nendobj\n',
  })
  expect(extractPdfText(lzw)).toEqual({ ok: false, reason: 'unreadable-encoding' })

  expect(extractPdfText(strToU8('this is not a PDF'))).toEqual({ ok: false, reason: 'corrupt' })
})

it('drops a stream whose bytes are glyph ids rather than characters', () => {
  // What a subset or CID font yields: bytes outside ASCII, so nothing a reader could select.
  const bytes = pdf('BT /F1 12 Tf 72 712 Td (\u0001\u0002\u00a0\u0003\u00a0\u0004) Tj ET')
  expect(extractPdfText(bytes)).toEqual({ ok: false, reason: 'no-text-layer' })
})

it('is reached through the attachment reader, under the same cap', () => {
  expect(supportsAttachmentText('handout.pdf')).toBe(true)
  const bytes = pdf('BT /F1 12 Tf 72 712 Td (Office hours are on Thursday) Tj ET', {
    flate: true,
  })
  const result = extractAttachmentText({ name: 'HANDOUT.PDF', bytes })
  expect(result.ok && result.text).toBe('Office hours are on Thursday')
  expect(result.ok && result.truncated).toBe(false)
})
