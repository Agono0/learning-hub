import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import {
  clearPageTextLayerStale,
  dropPageTextLayers,
  latestPageTextLayer,
  markAllPageTextLayersStale,
  markPageTextLayerStale,
  pageTextLayerRevisions,
  savePageTextLayer,
  stalePageIds,
} from '../src/repos/page-text-layers'
import type { WordBox } from '@learning-hub/core/ocr/layer'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-layers-')), 'l.db') })
  setDb(db)
})

const boxes: WordBox[] = [
  { text: 'hello', x0: 10, y0: 20, x1: 50, y1: 32, line: 0, word: 0 },
  { text: 'world', x0: 60, y0: 20, x1: 100, y1: 32, line: 0, word: 1 },
]

describe('page_text_layers (TLR-003, migration 701)', () => {
  it('writes a recognized layer and reads it back with its boxes intact', () => {
    const saved = savePageTextLayer(
      {
        pageId: 'doc-1:p1',
        kind: 'recognized',
        text: 'hello world',
        boxes,
        modelVersion: 'model-1',
        confidence: 0.9,
        rtl: false,
        nowMs: 1000,
      },
      { db },
    )
    expect(saved.revision).toBe(0)
    const read = latestPageTextLayer('doc-1:p1', { db })
    expect(read).not.toBeNull()
    expect(read!.kind).toBe('recognized')
    expect(read!.text).toBe('hello world')
    expect(read!.boxes).toEqual(boxes)
    expect(read!.modelVersion).toBe('model-1')
    expect(read!.confidence).toBe(0.9)
    expect(read!.staleAtMs).toBeNull()
  })

  it('rule 7: a second write is a new revision and the older one is still readable', () => {
    const second = savePageTextLayer(
      { pageId: 'doc-1:p1', kind: 'recognized', text: 'hello there', boxes, nowMs: 2000 },
      { db },
    )
    expect(second.revision).toBe(1)
    const revisions = pageTextLayerRevisions('doc-1:p1', { db })
    expect(revisions.map((l) => l.revision)).toEqual([1, 0])
    expect(revisions[1]!.text).toBe('hello world')
    expect(latestPageTextLayer('doc-1:p1', { db })!.text).toBe('hello there')
  })

  it('stores a right to left page with its flag and no model', () => {
    savePageTextLayer(
      { pageId: 'doc-2:p1', kind: 'native', text: 'كلمات', boxes, rtl: true, nowMs: 3000 },
      { db },
    )
    const read = latestPageTextLayer('doc-2:p1', { db })!
    expect(read.rtl).toBe(true)
    expect(read.kind).toBe('native')
    expect(read.modelVersion).toBeNull()
    expect(read.confidence).toBeNull()
  })

  it('rules 2 and 3 of TLR-008: marks stale once and keeps the first time', () => {
    expect(markPageTextLayerStale('doc-1:p1', 5000, { db })).toBe(2)
    expect(latestPageTextLayer('doc-1:p1', { db })!.staleAtMs).toBe(5000)
    // A second change does not move the mark that is already there.
    expect(markPageTextLayerStale('doc-1:p1', 9000, { db })).toBe(0)
    expect(latestPageTextLayer('doc-1:p1', { db })!.staleAtMs).toBe(5000)
    expect(stalePageIds({ db })).toEqual(['doc-1:p1'])
  })

  it('rule 3 of TLR-008: a re-filed document marks every layer, then a rebuild clears one page', () => {
    expect(markAllPageTextLayersStale(6000, { db })).toBe(1)
    expect(stalePageIds({ db }).sort()).toEqual(['doc-1:p1', 'doc-2:p1'])
    expect(clearPageTextLayerStale('doc-2:p1', { db })).toBe(1)
    expect(stalePageIds({ db })).toEqual(['doc-1:p1'])
    expect(latestPageTextLayer('doc-2:p1', { db })!.staleAtMs).toBeNull()
  })

  it('rule 6 of TLR-003: the layers go with their page and no other page is touched', () => {
    expect(dropPageTextLayers('doc-1:p1', { db })).toBe(2)
    expect(latestPageTextLayer('doc-1:p1', { db })).toBeNull()
    expect(latestPageTextLayer('doc-2:p1', { db })).not.toBeNull()
  })

  it('answers null for a page that has no layer', () => {
    expect(latestPageTextLayer('nothing:here', { db })).toBeNull()
    expect(pageTextLayerRevisions('nothing:here', { db })).toEqual([])
  })
})
