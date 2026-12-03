/**
 * GET /api/recovery/deletions (HIS-073): the JSON shape, title search and the CSV export with
 * its byte order mark. Deletions are seeded through the same logDeletion the delete routes call.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-deletions-test-')), 'deletions.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  route: typeof import('../src/server/handlers/recovery/deletions/route')
  db: typeof import('@learning-hub/db')
}

let M: Modules

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const route = await import('../src/server/handlers/recovery/deletions/route')
  M = { route, db }
  M.db.logDeletion({ itemType: 'page', itemId: 'p1', title: 'Quantum notes', trashEntryId: 'p1' })
  M.db.logDeletion({ itemType: 'deck', itemId: '9', title: 'Old chemistry deck', permanent: true })
})

async function getJson(path: string) {
  const res = await M.route.GET(new Request(`http://localhost${path}`))
  expect(res.status).toBe(200)
  return res
}

describe('GET /api/recovery/deletions', () => {
  it('lists deletions newest first with the restorable flag', async () => {
    const res = await getJson('/api/recovery/deletions')
    const body = (await res.json()) as {
      ok: boolean
      deletions: Array<Record<string, unknown>>
    }
    expect(body.ok).toBe(true)
    expect(body.deletions).toHaveLength(2)
    expect(body.deletions[0]!.title).toBe('Old chemistry deck')
    expect(body.deletions[0]!.permanent).toBe(true)
    expect(body.deletions[0]!.trashEntryId).toBeNull()
    expect(body.deletions[1]!.title).toBe('Quantum notes')
    expect(body.deletions[1]!.permanent).toBe(false)
    // Metadata only: no content-shaped keys.
    for (const row of body.deletions) {
      expect(Object.keys(row).sort()).toEqual(
        ['deletedAt', 'id', 'itemId', 'itemType', 'permanent', 'title', 'trashEntryId'].sort(),
      )
    }
  })

  it('filters by title with ?q=', async () => {
    const res = await getJson('/api/recovery/deletions?q=quantum')
    const body = (await res.json()) as { deletions: Array<{ title: string }> }
    expect(body.deletions.map((r) => r.title)).toEqual(['Quantum notes'])
  })

  it('exports CSV with a byte order mark, titles and times only', async () => {
    const res = await getJson('/api/recovery/deletions?format=csv')
    expect(res.headers.get('content-type')).toContain('text/csv')
    // Response.text() strips a leading BOM per the encoding spec, so assert it on the raw bytes.
    const bytes = new Uint8Array(await res.arrayBuffer())
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)
    expect(text.charCodeAt(0)).toBe(0xfeff)
    expect(text).toContain('type,title,deleted_at,restorable')
    expect(text).toContain('Quantum notes')
    expect(text).not.toContain('p1')
  })

  it('the CSV export honors the same search', async () => {
    const res = await getJson('/api/recovery/deletions?format=csv&q=chemistry')
    const text = await res.text()
    expect(text).toContain('Old chemistry deck')
    expect(text).not.toContain('Quantum notes')
  })
})
