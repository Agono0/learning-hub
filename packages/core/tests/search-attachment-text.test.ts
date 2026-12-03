/**
 * The text inside an attachment (COL-120): a Word document and the plain-text family are read
 * exactly, and a file this module cannot read comes back with a reason instead of guessed text.
 */
import { expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import {
  ATTACHMENT_TEXT_MAX_CHARS,
  extractAttachmentText,
  supportsAttachmentText,
} from '../src/search/attachment-text'

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'

/** A .docx is a ZIP with `word/document.xml` in it; that is all this reader needs. */
function docx(parts: Record<string, string>): Uint8Array {
  const files: Record<string, Uint8Array> = {}
  for (const [name, text] of Object.entries(parts)) files[name] = strToU8(text)
  return zipSync(files)
}

function documentXml(body: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="${W}"><w:body>${body}</w:body></w:document>`
}

const run = (text: string) => `<w:r><w:t xml:space="preserve">${text}</w:t></w:r>`

it('reads a .docx paragraph by paragraph, joining the runs and decoding entities', () => {
  const bytes = docx({
    'word/document.xml': documentXml(
      `<w:p>${run('Mitochondria are the')}${run(' powerhouse')}</w:p>` +
        `<w:p>${run('Krebs &amp; the citric cycle')}</w:p>`,
    ),
  })
  expect(extractAttachmentText({ name: 'handout.DOCX', bytes })).toEqual({
    ok: true,
    text: 'Mitochondria are the powerhouse\nKrebs & the citric cycle',
    truncated: false,
  })
})

it('keeps tabs and breaks, and leaves out tracked deletions and field codes', () => {
  const bytes = docx({
    'word/document.xml': documentXml(
      `<w:p>${run('Before')}<w:tab/>${run('after')}<w:br/>${run('next line')}</w:p>` +
        `<w:p><w:del><w:r><w:delText>deleted words</w:delText></w:r></w:del>${run('kept words')}</w:p>` +
        `<w:p><w:r><w:instrText>PAGE</w:instrText></w:r>${run('body')}</w:p>`,
    ),
  })
  const result = extractAttachmentText({ name: 'notes.docx', bytes })
  expect(result.ok && result.text).toBe('Before after\nnext line\nkept words\nbody')
})

it('reads the plain-text family as UTF-8 and drops a byte-order mark', () => {
  const bytes = strToU8('\uFEFFWeek 3\r\n\r\nMitochondria, ATP, and the Krebs cycle\r\n')
  const result = extractAttachmentText({ name: 'week3.md', bytes })
  expect(result.ok && result.text).toBe('Week 3\n\nMitochondria, ATP, and the Krebs cycle')
})

it('reads a csv row by row', () => {
  const result = extractAttachmentText({
    name: 'vocab.csv',
    bytes: strToU8('term,meaning\nanabolism,build up\ncatabolism,break down\n'),
  })
  expect(result.ok && result.text).toBe('term,meaning\nanabolism,build up\ncatabolism,break down')
})

it('says why a file has no text instead of guessing at it', () => {
  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13])
  expect(supportsAttachmentText('scan.png')).toBe(false)
  expect(supportsAttachmentText('handout.docx')).toBe(true)
  expect(supportsAttachmentText('notes.md')).toBe(true)
  expect(extractAttachmentText({ name: 'scan.png', bytes: png })).toEqual({
    ok: false,
    reason: 'unsupported',
  })
  expect(extractAttachmentText({ name: 'empty.txt', bytes: new Uint8Array(0) })).toEqual({
    ok: false,
    reason: 'empty',
  })
  // A binary file someone named `.txt`: NUL bytes are not text to index.
  expect(extractAttachmentText({ name: 'fake.txt', bytes: new Uint8Array([1, 0, 2]) })).toEqual({
    ok: false,
    reason: 'unsupported',
  })
  expect(extractAttachmentText({ name: 'broken.docx', bytes: strToU8('not a zip') })).toEqual({
    ok: false,
    reason: 'corrupt',
  })
  // A ZIP that is not a Word document has no document part to read.
  expect(
    extractAttachmentText({ name: 'other.docx', bytes: docx({ 'word/styles.xml': '<x/>' }) }),
  ).toEqual({ ok: false, reason: 'corrupt' })
  expect(
    extractAttachmentText({
      name: 'blank.docx',
      bytes: docx({ 'word/document.xml': documentXml('<w:p></w:p>') }),
    }),
  ).toEqual({ ok: false, reason: 'empty' })
})

it('caps what one attachment contributes to the index', () => {
  const result = extractAttachmentText({
    name: 'long.txt',
    bytes: strToU8('a'.repeat(ATTACHMENT_TEXT_MAX_CHARS + 500)),
  })
  expect(result.ok).toBe(true)
  expect(result.ok && result.text.length).toBe(ATTACHMENT_TEXT_MAX_CHARS)
  expect(result.ok && result.truncated).toBe(true)
})
