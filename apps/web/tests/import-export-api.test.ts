/**
 * Import & Export API handler integration test (F-16)
 *
 * Verifies deck import (POST /api/import for txt and json formats) and export
 * (GET /api/export for txt and json attachments).
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exportDeckToJSON } from '@learning-hub/core/anki-export'
import { OwnerRequest as Request } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-import-export-')), 'impexp.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  importHandler: typeof import('../src/server/handlers/import/route')
  exportHandler: typeof import('../src/server/handlers/export/route')
  db: typeof import('@learning-hub/db')
}

let M: Modules

beforeAll(async () => {
  const dbMod = await import('@learning-hub/db')
  const importMod = await import('../src/server/handlers/import/route')
  const exportMod = await import('../src/server/handlers/export/route')
  M = { importHandler: importMod, exportHandler: exportMod, db: dbMod }
})

describe('Import & Export API Handlers (/api/import, /api/export)', () => {
  let createdDeckId: number

  it('POST /api/import creates a deck and cards from JSON payload', async () => {
    const payload = JSON.stringify(
      exportDeckToJSON({
        name: 'Imported Medical Deck',
        cards: [
          {
            type: 'basic',
            content: { basic: { front: 'Primary pacemaker of the heart?', back: 'SA node' } },
            tags: ['cardio', 'anatomy'],
          },
          {
            type: 'cloze',
            content: {
              cloze: {
                text: 'The {{c1::hippocampus}} is crucial for episodic memory.',
                answers: ['hippocampus'],
                mode: 'basic',
              },
            },
            tags: ['neuro'],
          },
        ],
      }),
    )

    const req = new Request('http://localhost/api/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        kind: 'json',
        payload,
      }),
    })

    const res = await M.importHandler.POST(req)
    expect(res.status).toBe(201)

    const data = (await res.json()) as {
      ok: boolean
      deckId: number
      deckName: string
      imported: number
    }
    expect(data.ok).toBe(true)
    expect(data.deckId).toBeDefined()
    expect(data.imported).toBe(2)
    createdDeckId = data.deckId
  })

  it('POST /api/import parses Anki plain-text TSV format', async () => {
    const tsvText = `#separator:tab\n#html:true\nFront question\tBack answer\ttag1 tag2`
    const req = new Request('http://localhost/api/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        kind: 'txt',
        payload: tsvText,
        deckName: 'TSV Imported Deck',
      }),
    })

    const res = await M.importHandler.POST(req)
    expect(res.status).toBe(201)
    const data = (await res.json()) as { ok: boolean; imported: number }
    expect(data.ok).toBe(true)
    expect(data.imported).toBe(1)
  })

  it('POST /api/import returns the first rejection reasons (IRS-001 rule 8)', async () => {
    // Two good cards and two broken ones: the response must name the broken positions with the
    // validator's own words, and leave a clean import's response unchanged (asserted below).
    // Built through the real export shape, then two broken entries spliced in, so the payload is a
    // deck this importer accepts and the only failures are the ones under test.
    const deck = exportDeckToJSON({
      name: 'Partly broken deck',
      cards: [
        { type: 'basic', content: { basic: { front: 'ok one', back: 'a' } } },
        { type: 'basic', content: { basic: { front: 'ok two', back: 'b' } } },
      ],
    } as never) as unknown as { cards: unknown[] }
    deck.cards.splice(1, 0, { type: 'basic', content: { basic: { back: 'no front' } } })
    deck.cards.push({ type: 'cloze', content: { cloze: { answers: ['x'], mode: 'basic' } } })
    const payload = JSON.stringify(deck)
    const req = new Request('http://localhost/api/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'json', payload }),
    })
    const res = await M.importHandler.POST(req)
    expect(res.status).toBe(201)
    const data = (await res.json()) as {
      imported: number
      rejectedCards: number
      rejections?: { index: number; reason: string }[]
      rejectionsTruncated?: boolean
    }
    expect(data.imported).toBe(2)
    expect(data.rejectedCards).toBe(2)
    expect(data.rejections).toHaveLength(2)
    // 1-based positions in the file: the second and fourth cards were refused.
    expect(data.rejections!.map((r) => r.index)).toEqual([2, 4])
    expect(data.rejections!.every((r) => r.reason.length > 0 && r.reason !== 'unknown')).toBe(true)
    expect(data.rejectionsTruncated).toBe(false)
  })

  it('leaves a clean import response without a rejections field', async () => {
    const payload = JSON.stringify(
      exportDeckToJSON({
        name: 'Clean deck',
        cards: [{ type: 'basic', content: { basic: { front: 'q', back: 'a' } } }],
      } as never),
    )
    const req = new Request('http://localhost/api/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'json', payload }),
    })
    const res = await M.importHandler.POST(req)
    expect(res.status).toBe(201)
    const data = (await res.json()) as Record<string, unknown>
    expect(data.imported).toBe(1)
    expect('rejections' in data).toBe(false)
  })

  it('POST /api/import reports cards the file listed twice, and keeps both (IRS-001 rule 2)', async () => {
    // Three cards, the first and third identical. Both are imported — an import must not quietly drop a
    // card the learner wrote — and the response says which one repeats which.
    const payload = JSON.stringify(
      exportDeckToJSON({
        name: 'Deck with a repeat',
        cards: [
          { type: 'basic', content: { basic: { front: 'same', back: 'a' } } },
          { type: 'basic', content: { basic: { front: 'other', back: 'b' } } },
          { type: 'basic', content: { basic: { front: 'same', back: 'a' } } },
        ],
      } as never),
    )
    const req = new Request('http://localhost/api/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'json', payload }),
    })
    const res = await M.importHandler.POST(req)
    expect(res.status).toBe(201)
    const data = (await res.json()) as {
      imported: number
      duplicateCards?: number
      duplicates?: { index: number; firstIndex: number }[]
      duplicatesTruncated?: boolean
    }
    expect(data.imported).toBe(3)
    expect(data.duplicateCards).toBe(1)
    expect(data.duplicates).toEqual([{ index: 3, firstIndex: 1 }])
    expect(data.duplicatesTruncated).toBe(false)
  })

  it('leaves a clean import response without a duplicates field', async () => {
    const payload = JSON.stringify(
      exportDeckToJSON({
        name: 'No repeats',
        cards: [
          { type: 'basic', content: { basic: { front: 'q1', back: 'a' } } },
          { type: 'basic', content: { basic: { front: 'q2', back: 'b' } } },
        ],
      } as never),
    )
    const req = new Request('http://localhost/api/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'json', payload }),
    })
    const res = await M.importHandler.POST(req)
    expect(res.status).toBe(201)
    const data = (await res.json()) as Record<string, unknown>
    expect('duplicates' in data).toBe(false)
    expect('duplicateCards' in data).toBe(false)
  })

  it('POST /api/import dry run writes nothing and matches the real import (IRS-003)', async () => {
    const payload = JSON.stringify(
      exportDeckToJSON({
        name: 'Preview me',
        cards: [
          { type: 'basic', content: { basic: { front: 'first card', back: 'a' } } },
          { type: 'basic', content: { basic: { front: 'second card', back: 'b' } } },
        ],
      } as never),
    )
    const post = (body: Record<string, unknown>) =>
      M.importHandler.POST(
        new Request('http://localhost/api/import', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }),
      )
    const before = await M.db.db.select({ id: M.db.decks.id }).from(M.db.decks).all()
    const preview = await post({ kind: 'json', payload, dryRun: true })
    expect(preview.status).toBe(200)
    const previewed = (await preview.json()) as {
      dryRun: boolean
      deckName: string
      wouldImport: number
      wouldReject: number
      samples: { type: string; front: string }[]
    }
    expect(previewed.dryRun).toBe(true)
    expect(previewed.wouldImport).toBe(2)
    expect(previewed.wouldReject).toBe(0)
    expect(previewed.samples.map((s) => s.front)).toEqual(['first card', 'second card'])
    // Nothing was written: the deck count is unchanged after the dry run.
    const after = await M.db.db.select({ id: M.db.decks.id }).from(M.db.decks).all()
    expect(after.length).toBe(before.length)

    const real = await post({ kind: 'json', payload, deckName: previewed.deckName })
    expect(real.status).toBe(201)
    const imported = (await real.json()) as { deckName: string; imported: number }
    // The preview's name and counts are the ones the real import produced.
    expect(imported.deckName).toBe(previewed.deckName)
    expect(imported.imported).toBe(previewed.wouldImport)
  })

  it('POST /api/import dry run of a second deck with the same name previews the suffix (IRS-003)', async () => {
    const payload = JSON.stringify(
      exportDeckToJSON({
        name: 'Suffix preview',
        cards: [{ type: 'basic', content: { basic: { front: 'q', back: 'a' } } }],
      } as never),
    )
    const post = (body: Record<string, unknown>) =>
      M.importHandler.POST(
        new Request('http://localhost/api/import', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }),
      )
    const first = (await (await post({ kind: 'json', payload })).json()) as { deckName: string }
    const preview = (await (await post({ kind: 'json', payload, dryRun: true })).json()) as {
      deckName: string
    }
    expect(first.deckName).toBe('Suffix preview')
    expect(preview.deckName).toBe('Suffix preview (import 2)')
  })

  it('POST /api/import dry run reports a bad base64 payload as an error (IRS-003)', async () => {
    const res = await M.importHandler.POST(
      new Request('http://localhost/api/import', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'apkg', payload: 'not base64 !!', dryRun: true }),
      }),
    )
    expect(res.status).toBe(400)
  })

  it('POST /api/import dry run works for a plain-text export too (IRS-003)', async () => {
    // The dry run has to hold on every path, not only the JSON one: a text export is the file a learner
    // most often gets from Anki, and it is the one whose counts surprise people.
    const txt = ['front one\tback one', 'front two\tback two', 'only a front'].join('\n')
    const before = await M.db.db.select({ id: M.db.decks.id }).from(M.db.decks).all()
    const res = await M.importHandler.POST(
      new Request('http://localhost/api/import', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'txt', payload: txt, dryRun: true }),
      }),
    )
    expect(res.status).toBe(200)
    const data = (await res.json()) as {
      dryRun: boolean
      wouldImport: number
      wouldReject: number
      samples: { front: string }[]
    }
    expect(data.dryRun).toBe(true)
    expect(data.wouldImport).toBeGreaterThan(0)
    expect(data.samples[0]!.front).toBe('front one')
    const after = await M.db.db.select({ id: M.db.decks.id }).from(M.db.decks).all()
    expect(after.length).toBe(before.length)
  })

  it('GET /api/export downloads deck in JSON format with attachment header', async () => {
    const req = new Request(`http://localhost/api/export?deckId=${createdDeckId}&format=json`)
    const res = await M.exportHandler.GET(req)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('application/json')
    expect(res.headers.get('content-disposition')).toContain('attachment')

    const data = (await res.json()) as { name: string; cards: unknown[] }
    expect(data.name).toBe('Imported Medical Deck')
    expect(data.cards).toHaveLength(2)
  })

  it('GET /api/export downloads deck in Anki txt format', async () => {
    const req = new Request(`http://localhost/api/export?deckId=${createdDeckId}&format=txt`)
    const res = await M.exportHandler.GET(req)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/plain')
    expect(res.headers.get('content-disposition')).toContain('.anki.txt')

    const text = await res.text()
    expect(text).toContain('#separator:tab')
    expect(text).toContain('Primary pacemaker')
  })

  it('rejects export for non-existent deck with 404', async () => {
    const req = new Request('http://localhost/api/export?deckId=999999&format=json')
    const res = await M.exportHandler.GET(req)
    expect(res.status).toBe(404)
  })
})
