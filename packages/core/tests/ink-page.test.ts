import { describe, expect, it } from 'vitest'
import { encodeStroke, type InkStroke } from '../src/ink/index'
import {
  MAX_BATCH_STROKES,
  cleanPageSize,
  isInkOwnerType,
  isInkSourceOwnerType,
  parsePdfPageOwnerId,
  pdfPageOwnerId,
  sourceIdOfInkOwner,
  validateStrokeBatch,
} from '../src/ink/page'

const stroke = (id: string): InkStroke => ({
  id,
  kind: 'pen',
  color: '#000000',
  width: 2,
  points: [
    { x: 1, y: 2, p: 0.5, t: 0 },
    { x: 3, y: 4, p: 0.6, t: 10 },
  ],
})
const item = (id: string) => ({ id, payload: encodeStroke(stroke(id)) })

describe('validateStrokeBatch', () => {
  it('accepts a batch and decodes each stroke', () => {
    const r = validateStrokeBatch([item('a'), item('b')])
    expect(r.ok && r.strokes.map((s) => s.stroke.points.length)).toEqual([2, 2])
  })
  it('refuses the whole batch when one stroke is bad', () => {
    const r = validateStrokeBatch([item('a'), { id: 'b', payload: { v: 9 } }])
    expect(r).toEqual({ ok: false, error: 'bad-payload', index: 1 })
  })
  it('refuses empty, oversized, duplicate and badly named batches', () => {
    expect(validateStrokeBatch([])).toEqual({ ok: false, error: 'empty' })
    expect(validateStrokeBatch('x')).toEqual({ ok: false, error: 'empty' })
    const big = Array.from({ length: MAX_BATCH_STROKES + 1 }, (_, i) => item(`s${i}`))
    expect(validateStrokeBatch(big)).toEqual({ ok: false, error: 'too-large' })
    expect(validateStrokeBatch([item('a'), item('a')])).toEqual({
      ok: false,
      error: 'duplicate-id',
      index: 1,
    })
    expect(validateStrokeBatch([{ id: 'bad id', payload: encodeStroke(stroke('x')) }])).toEqual({
      ok: false,
      error: 'bad-id',
      index: 0,
    })
  })
  it('refuses a stroke with no points', () => {
    const empty = { ...encodeStroke(stroke('e')), d: [] }
    expect(validateStrokeBatch([{ id: 'e', payload: empty }]).ok).toBe(false)
  })
})

describe('owner types and page size', () => {
  it('knows its owner types', () => {
    expect(isInkOwnerType('note')).toBe(true)
    expect(isInkOwnerType('hacker')).toBe(false)
  })
  it('takes a page of a PDF as an owner (#5116)', () => {
    expect(isInkOwnerType('pdf-page')).toBe(true)
    expect(isInkSourceOwnerType('pdf-page')).toBe(true)
    expect(isInkSourceOwnerType('source')).toBe(true)
    expect(isInkSourceOwnerType('note')).toBe(false)
    expect(isInkSourceOwnerType('page')).toBe(false)
  })
  it('builds and reads a PDF page owner id the same way', () => {
    const id = pdfPageOwnerId(42, 7)
    expect(id).toBe('42-7')
    expect(parsePdfPageOwnerId(id)).toEqual({ sourceId: 42, page: 7 })
    // The reader's pages are 1-based, so page 0 names no page of any document.
    expect(parsePdfPageOwnerId('42-0')).toBeNull()
    expect(parsePdfPageOwnerId('42')).toBeNull()
    expect(parsePdfPageOwnerId('pdf-page-1')).toBeNull()
    expect(parsePdfPageOwnerId('42-7-1')).toBeNull()
  })
  it('names the document an owner belongs to, and none for an owner that is not a document', () => {
    expect(sourceIdOfInkOwner('pdf-page', '42-7')).toBe(42)
    expect(sourceIdOfInkOwner('pdf-page', 'nope')).toBeNull()
    expect(sourceIdOfInkOwner('source', '42')).toBe(42)
    expect(sourceIdOfInkOwner('document', '0')).toBeNull()
    expect(sourceIdOfInkOwner('note', 'n1')).toBeNull()
    expect(sourceIdOfInkOwner('page', 'ink-main')).toBeNull()
  })
  it('cleans a page size', () => {
    expect(cleanPageSize(1000, 640)).toEqual({ width: 1000, height: 640 })
    expect(cleanPageSize(0, 640)).toBeNull()
    expect(cleanPageSize(Infinity, 1)).toBeNull()
    expect(cleanPageSize('1', 1)).toBeNull()
    expect(cleanPageSize(20001, 1)).toBeNull()
  })
})
